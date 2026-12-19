const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const COMMUNITY_DATA_DIR = path.resolve(
  process.env.SAJAG_DATA_DIR || path.join(ROOT, '.community-data')
);
const COMMUNITY_REPORTS_FILE = path.join(COMMUNITY_DATA_DIR, 'reports.json');
const PORT = Number(process.env.PORT) || 8000;
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024;
const MAX_COMMUNITY_BODY_BYTES = 5 * 1024 * 1024;
const MAX_COMMUNITY_PHOTO_BYTES = 3 * 1024 * 1024;
const MAX_COMMUNITY_PHOTO_STORAGE_BYTES = 128 * 1024 * 1024;
const MAX_COMMUNITY_REPORTS = 5000;
const COMMUNITY_RATE_WINDOW_MS = 60 * 60 * 1000;
const COMMUNITY_RATE_LIMIT = 5;
const COMMUNITY_GLOBAL_RATE_LIMIT = 100;
const MAX_OBSERVATION_AGE_MS = 30 * 60 * 1000;
const MAX_ALERT_AGE_MS = 24 * 60 * 60 * 1000;
const DHM_GAUGE_URL = 'https://dhm.gov.np/home/getAPIData/3';
const BIPAD_API = 'https://bipadportal.gov.np/api/v1';
const DISTRICT_FEATURES = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'data/nepal-districts.geojson'), 'utf8')
).features;
const DISTRICT_NAME_OVERRIDES = {
  CHITAWAN: 'Chitwan',
  KABHREPALANCHOK: 'Kavrepalanchok',
  NAWALPARASI_E: 'East Nawalparasi',
  NAWALPARASI_W: 'West Nawalparasi',
  RUKUM_E: 'East Rukum',
  RUKUM_W: 'West Rukum',
  TANAHU: 'Tanahun',
  TERHATHUM: 'Tehrathum'
};
const districtNamesByKey = new Map();
const districtKey = (value) => String(value || '').toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
for (const feature of DISTRICT_FEATURES) {
  const rawName = feature.properties.district;
  const name = DISTRICT_NAME_OVERRIDES[rawName.toLocaleUpperCase()] ||
    rawName.toLocaleLowerCase().replace(/[_-]+/g, ' ').replace(/(^|[\s])([a-z])/g, (_, separator, letter) =>
      `${separator}${letter.toLocaleUpperCase()}`
    );
  districtNamesByKey.set(districtKey(rawName), name);
  districtNamesByKey.set(districtKey(name), name);
}
for (const [alias, name] of [
  ['Nawalpur', 'East Nawalparasi'],
  ['Nawalparasi East', 'East Nawalparasi'],
  ['Nawalparasi West', 'West Nawalparasi']
]) districtNamesByKey.set(districtKey(alias), name);

const incidentTypes = new Set([
  'flooding',
  'rising-river',
  'blocked-road',
  'damaged-bridge',
  'landslide',
  'waterlogging',
  'assistance-needed'
]);
const communitySubmissionsByAddress = new Map();
const communitySubmissionTimes = [];
let communityWriteQueue = Promise.resolve();

function isWithinDirectory(directory, filePath) {
  const relative = path.relative(directory, filePath);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function readRequestJson(request, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Request body is too large'), { statusCode: 413 }));
        request.resume();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (size > maxBytes) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON'), { statusCode: 400 }));
      }
    });
    request.on('error', reject);
    request.on('aborted', () => reject(Object.assign(new Error('Request was interrupted'), { statusCode: 400 })));
  });
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function sanitizeJpeg(image) {
  if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) return null;
  const parts = [image.subarray(0, 2)];
  let offset = 2;
  let foundEnd = false;
  let foundScan = false;
  let foundDimensions = false;
  while (offset < image.length) {
    const start = offset;
    if (image[offset] !== 0xff) return null;
    while (offset < image.length && image[offset] === 0xff) offset += 1;
    if (offset >= image.length) return null;
    const marker = image[offset];
    offset += 1;
    if (marker === 0xd9) {
      parts.push(image.subarray(start, offset));
      foundEnd = true;
      break;
    }
    if (marker === 0xda) {
      if (offset + 2 > image.length) return null;
      const length = image.readUInt16BE(offset);
      if (length < 2 || offset + length > image.length) return null;
      const scan = image.subarray(start);
      const endMarker = scan.lastIndexOf(Buffer.from([0xff, 0xd9]));
      if (endMarker < 0) return null;
      parts.push(scan.subarray(0, endMarker), scan.subarray(endMarker, endMarker + 2));
      foundScan = true;
      foundEnd = true;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(image.subarray(start, offset));
      continue;
    }
    if (offset + 2 > image.length) return null;
    const length = image.readUInt16BE(offset);
    const end = offset + length;
    if (length < 2 || end > image.length) return null;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      if (length < 7) return null;
      const height = image.readUInt16BE(offset + 3);
      const width = image.readUInt16BE(offset + 5);
      if (!width || !height || width > 10000 || height > 10000 || width * height > 20000000) return null;
      foundDimensions = true;
    }
    if (![0xe1, 0xed, 0xfe].includes(marker)) parts.push(image.subarray(start, end));
    offset = end;
  }
  if (!foundEnd || !foundScan || !foundDimensions) return null;
  return { data: Buffer.concat(parts), contentType: 'image/jpeg', extension: 'jpg' };
}

function sanitizePng(image) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (image.length < 20 || !image.subarray(0, 8).equals(signature)) return null;
  const safeChunks = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'pHYs', 'bKGD', 'sBIT']);
  const parts = [image.subarray(0, 8)];
  let offset = 8;
  let foundHeader = false;
  let foundData = false;
  let foundEnd = false;
  while (offset + 12 <= image.length) {
    const length = image.readUInt32BE(offset);
    const end = offset + length + 12;
    if (length > MAX_COMMUNITY_PHOTO_BYTES || end > image.length) return null;
    const type = image.toString('ascii', offset + 4, offset + 8);
    if (!/^[A-Za-z]{4}$/.test(type)) return null;
    if ((offset === 8 && type !== 'IHDR') || (type === 'IHDR' && offset !== 8)) return null;
    if (type === 'IHDR') {
      if (foundHeader || length !== 13) return null;
      const width = image.readUInt32BE(offset + 8);
      const height = image.readUInt32BE(offset + 12);
      if (!width || !height || width > 10000 || height > 10000 || width * height > 20000000) return null;
      foundHeader = true;
    }
    if (type === 'IDAT') foundData = true;
    if (type === 'IEND') {
      if (length !== 0 || end !== image.length) return null;
      foundEnd = true;
    }
    if (safeChunks.has(type)) parts.push(image.subarray(offset, end));
    offset = end;
    if (foundEnd) break;
  }
  if (!foundHeader || !foundData || !foundEnd || offset !== image.length) return null;
  return { data: Buffer.concat(parts), contentType: 'image/png', extension: 'png' };
}

function sanitizeCommunityPhoto(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(MAX_COMMUNITY_PHOTO_BYTES * 4 / 3) + 8) {
    return null;
  }
  const base64 = value.replace(/^data:image\/(?:jpeg|png);base64,/i, '');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) return null;
  const image = Buffer.from(base64, 'base64');
  if (!image.length || image.length > MAX_COMMUNITY_PHOTO_BYTES || image.toString('base64') !== base64) return null;
  return sanitizeJpeg(image) || sanitizePng(image);
}

function pointInRing(longitude, latitude, ring) {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const [x1, y1] = ring[previous];
    const [x2, y2] = ring[index];
    const cross = (latitude - y1) * (x2 - x1) - (longitude - x1) * (y2 - y1);
    if (Math.abs(cross) < 1e-10 &&
        longitude >= Math.min(x1, x2) - 1e-10 && longitude <= Math.max(x1, x2) + 1e-10 &&
        latitude >= Math.min(y1, y2) - 1e-10 && latitude <= Math.max(y1, y2) + 1e-10) return true;
    if ((y1 > latitude) !== (y2 > latitude) &&
        longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) {
      inside = !inside;
    }
  }
  return inside;
}

function isWithinNepal(latitude, longitude) {
  return DISTRICT_FEATURES.some((feature) => {
    const polygons = feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;
    return polygons.some(([outer, ...holes]) =>
      pointInRing(longitude, latitude, outer) &&
      !holes.some((hole) => pointInRing(longitude, latitude, hole))
    );
  });
}

function validateCommunityReport(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalid_report' };
  if (cleanText(body.website, 200)) return { error: 'spam_detected' };
  const textLimits = [
    ['reporterName', 80],
    ['municipality', 100],
    ['location', 200],
    ['description', 1000]
  ];
  if (textLimits.some(([field, maxLength]) =>
    body[field] !== undefined && body[field] !== null &&
    (typeof body[field] !== 'string' || body[field].trim().length > maxLength)
  )) return { error: 'invalid_report' };
  const reporterName = cleanText(body.reporterName, 80);
  const incidentType = typeof body.incidentType === 'string' ? body.incidentType : '';
  const district = districtNamesByKey.get(districtKey(body.district));
  const municipality = cleanText(body.municipality, 100);
  const location = cleanText(body.location, 200);
  const description = cleanText(body.description, 1000);
  const incidentTime = typeof body.incidentAt === 'string' ? Date.parse(body.incidentAt) : NaN;
  const hasLatitude = body.latitude !== '' && body.latitude !== null && body.latitude !== undefined;
  const hasLongitude = body.longitude !== '' && body.longitude !== null && body.longitude !== undefined;
  const latitude = hasLatitude ? Number(body.latitude) : null;
  const longitude = hasLongitude ? Number(body.longitude) : null;
  const hasCoordinates = hasLatitude && hasLongitude && Number.isFinite(latitude) && Number.isFinite(longitude);
  const hasPartialCoordinates = hasLatitude !== hasLongitude ||
    (hasLatitude && !Number.isFinite(latitude)) || (hasLongitude && !Number.isFinite(longitude));

  if (!incidentTypes.has(incidentType) || !district || !municipality || !description ||
      description.length < 10 || !Number.isFinite(incidentTime) ||
      incidentTime > Date.now() + 24 * 60 * 60 * 1000 ||
      hasPartialCoordinates || (!location && !hasCoordinates)) {
    return { error: 'invalid_report' };
  }
  if (hasCoordinates && !isWithinNepal(latitude, longitude)) {
    return { error: 'invalid_coordinates' };
  }
  return {
    report: {
      reporterName,
      incidentType,
      district,
      municipality,
      location,
      description,
      incidentAt: new Date(incidentTime).toISOString(),
      latitude: hasCoordinates ? latitude : null,
      longitude: hasCoordinates ? longitude : null,
      status: 'unverified',
      submittedAt: new Date().toISOString()
    }
  };
}

async function loadCommunityReports() {
  try {
    const reports = JSON.parse(await fs.promises.readFile(COMMUNITY_REPORTS_FILE, 'utf8'));
    if (!Array.isArray(reports)) throw new Error('Stored community report data is invalid');
    return reports;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function ensureCommunityDataDirectory() {
  await fs.promises.mkdir(COMMUNITY_DATA_DIR, { recursive: true, mode: 0o700 });
  await fs.promises.chmod(COMMUNITY_DATA_DIR, 0o700);
}

async function persistCommunityReports(reports) {
  await ensureCommunityDataDirectory();
  const temporaryFile = `${COMMUNITY_REPORTS_FILE}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.promises.writeFile(temporaryFile, JSON.stringify(reports), { mode: 0o600 });
    await fs.promises.rename(temporaryFile, COMMUNITY_REPORTS_FILE);
  } catch (error) {
    await fs.promises.unlink(temporaryFile).catch((unlinkError) => {
      if (unlinkError.code !== 'ENOENT') console.error('Unable to remove temporary community report data:', unlinkError);
    });
    throw error;
  }
}

function enforceCommunityRateLimit(request, now = Date.now()) {
  while (communitySubmissionTimes.length && now - communitySubmissionTimes[0] >= COMMUNITY_RATE_WINDOW_MS) {
    communitySubmissionTimes.shift();
  }
  const forwardedFor = request.headers['x-forwarded-for'];
  const forwardedAddresses = typeof forwardedFor === 'string'
    ? forwardedFor.split(',').map((value) => value.trim()).filter(Boolean)
    : [];
  const address = forwardedAddresses.at(-1) || request.socket.remoteAddress || 'unknown';
  const recent = (communitySubmissionsByAddress.get(address) || []).filter((time) => now - time < COMMUNITY_RATE_WINDOW_MS);
  if (recent.length >= COMMUNITY_RATE_LIMIT || communitySubmissionTimes.length >= COMMUNITY_GLOBAL_RATE_LIMIT) {
    communitySubmissionsByAddress.set(address, recent);
    return false;
  }
  recent.push(now);
  if (!communitySubmissionsByAddress.has(address) && communitySubmissionsByAddress.size >= 1000) {
    communitySubmissionsByAddress.delete(communitySubmissionsByAddress.keys().next().value);
  }
  communitySubmissionsByAddress.set(address, recent);
  communitySubmissionTimes.push(now);
  return true;
}

function publicCommunityReport(report) {
  const { id, photo, ...publicFields } = report;
  return {
    ...publicFields,
    id,
    photoUrl: photo ? `/api/community-reports/${id}/photo` : null
  };
}

function numberOrNull(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function dateOrNull(value) {
  if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function rowsFrom(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.results)) return payload.results;
  for (const key of ['stations', 'rainfall_watch', 'river_watch']) {
    if (payload && Array.isArray(payload[key])) return payload[key];
  }
  const data = payload && payload.data;
  if (Array.isArray(data)) return data.flatMap((entry) => Array.isArray(entry) ? entry : [entry]);
  if (!data || typeof data !== 'object') return [];
  for (const key of ['stations', 'results', 'rainfall_watch', 'river_watch', '0']) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

function textValue(value) {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') {
    return String(value.title ?? value.name ?? value.nameEn ?? value.name_en ?? '').trim();
  }
  return '';
}

function coordinatesFrom(record) {
  const station = record.station && typeof record.station === 'object' ? record.station : {};
  const point = record.point ?? record.geometry ?? station.point ?? station.geometry;
  const coordinates = Array.isArray(point) ? point : point?.coordinates;
  if (Array.isArray(coordinates) && coordinates.length >= 2) {
    return { lon: numberOrNull(coordinates[0]), lat: numberOrNull(coordinates[1]) };
  }
  return {
    lat: numberOrNull(record.latitude ?? record.lat ?? station.latitude ?? station.lat),
    lon: numberOrNull(record.longitude ?? record.lon ?? record.lng ?? station.longitude ?? station.lon ?? station.lng)
  };
}

function pointInRing(lon, lat, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [currentLon, currentLat] = ring[index];
    const [previousLon, previousLat] = ring[previous];
    const cross = (lon - currentLon) * (previousLat - currentLat) -
      (lat - currentLat) * (previousLon - currentLon);
    if (
      Math.abs(cross) < 1e-10 &&
      lon >= Math.min(currentLon, previousLon) && lon <= Math.max(currentLon, previousLon) &&
      lat >= Math.min(currentLat, previousLat) && lat <= Math.max(currentLat, previousLat)
    ) return true;
    if (
      (currentLat > lat) !== (previousLat > lat) &&
      lon < (previousLon - currentLon) * (lat - currentLat) / (previousLat - currentLat) + currentLon
    ) inside = !inside;
  }
  return inside;
}

function polygonContains(polygon, lon, lat) {
  return Boolean(polygon?.length && pointInRing(lon, lat, polygon[0]) &&
    !polygon.slice(1).some((hole) => pointInRing(lon, lat, hole)));
}

function districtAtCoordinates(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  const feature = DISTRICT_FEATURES.find(({ geometry }) => {
    if (geometry.type === 'Polygon') return polygonContains(geometry.coordinates, lon, lat);
    if (geometry.type === 'MultiPolygon') {
      return geometry.coordinates.some((polygon) => polygonContains(polygon, lon, lat));
    }
    return false;
  });
  return feature
    ? districtNamesByKey.get(districtKey(feature.properties.district)) || ''
    : '';
}

function districtFromRecord(record, lat = null, lon = null) {
  const station = record.station && typeof record.station === 'object' ? record.station : {};
  const reportedName = textValue(
    record.district ?? record.districtName ?? record.district_name ??
    station.district ?? station.districtName ?? station.district_name
  ).replace(/\s+district$/i, '').trim();
  return districtNamesByKey.get(districtKey(reportedName)) ||
    districtAtCoordinates(lat, lon);
}

function classifyRiverLevel(level, warningLevel, dangerLevel, observedAt, now) {
  const age = observedAt ? now - Date.parse(observedAt) : Infinity;
  if (
    level === null || warningLevel === null || dangerLevel === null ||
    dangerLevel < warningLevel || age < 0 || age > MAX_OBSERVATION_AGE_MS
  ) return 'unknown';
  return level >= dangerLevel ? 'danger' : level >= warningLevel ? 'warning' : 'below-warning';
}

function statusFromOfficialLabel(value) {
  const status = textValue(value).toLocaleLowerCase().replace(/\s+/g, ' ');
  if (['danger', 'danger level'].includes(status)) return 'danger';
  if (['warning', 'warning level'].includes(status)) return 'warning';
  if (['below warning', 'below warning level'].includes(status)) return 'below-warning';
  return 'unknown';
}

function isFreshObservation(observedAt, now) {
  const age = observedAt ? now - Date.parse(observedAt) : Infinity;
  return age >= 0 && age <= MAX_OBSERVATION_AGE_MS;
}

function normalizeRiverStations(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) throw new Error('DHM river response contained no station list');

  return rows.slice(0, 1000).flatMap((station) => {
    if (!station || typeof station !== 'object') return [];
    const lat = numberOrNull(station.latitude ?? station.lat);
    const lon = numberOrNull(station.longitude ?? station.lon ?? station.lng);
    if (lat === null || lon === null || lat < 26 || lat > 31.5 || lon < 80 || lon > 89.5) return [];

    const levelSource = station.waterLevel ?? station.water_level ?? station;
    const level = numberOrNull(
      typeof levelSource === 'object'
        ? levelSource.value ?? levelSource.level
        : levelSource
    );
    const observedAt = dateOrNull(
      typeof levelSource === 'object'
        ? levelSource.datetime ?? levelSource.timestamp
        : station.datetime ?? station.timestamp ?? station.updated_at
    );
    const warningLevel = numberOrNull(station.warning_level ?? station.warningLevel);
    const dangerLevel = numberOrNull(station.danger_level ?? station.dangerLevel);
    const status = classifyRiverLevel(level, warningLevel, dangerLevel, observedAt, now);

    return [{
      id: String(station.id ?? station.station_id ?? `${lat},${lon}`),
      name: String(station.name ?? station.station_name ?? 'Unnamed DHM station'),
      river: String(station.river_name ?? station.riverName ?? ''),
      district: districtFromRecord(station, lat, lon),
      basin: String(station.basin ?? ''),
      lat,
      lon,
      level,
      warningLevel,
      dangerLevel,
      observedAt,
      status
    }];
  });
}

function normalizeBipadRiverStations(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) throw new Error('BIPAD river response contained no readings');

  const stations = rows.slice(0, 1000).flatMap((reading) => {
    if (!reading || typeof reading !== 'object') return [];
    const { lat, lon } = coordinatesFrom(reading);
    const district = districtFromRecord(reading, lat, lon);
    if (!district) return [];
    const observedAt = dateOrNull(reading.waterLevelOn ?? reading.water_level_on);
    const rawLevel = numberOrNull(reading.waterLevel ?? reading.water_level);
    const level = rawLevel !== null && rawLevel < -1000 ? null : rawLevel;
    const warningLevel = numberOrNull(reading.warningLevel ?? reading.warning_level);
    const dangerLevel = numberOrNull(reading.dangerLevel ?? reading.danger_level);
    const calculatedStatus = classifyRiverLevel(level, warningLevel, dangerLevel, observedAt, now);
    const statusFromBipad = statusFromOfficialLabel(reading.status);
    const useBipadStatus = calculatedStatus === 'unknown' &&
      level !== null &&
      isFreshObservation(observedAt, now) &&
      statusFromBipad !== 'unknown';
    const status = useBipadStatus ? statusFromBipad : calculatedStatus;
    const comparisonRiver = textValue(reading.river ?? reading.riverName ?? reading.river_name);
    return [{
      id: String(reading.stationId ?? reading.station_id ?? reading.station?.id ?? reading.station ?? reading.id ?? `${district}:${reading.title}`),
      name: textValue(reading.title ?? reading.name ?? reading.station) || 'Unnamed BIPAD gauge',
      river: textValue(reading.river ?? reading.riverName ?? reading.river_name ?? reading.basin),
      district,
      lat: lat !== null && lat >= 26 && lat <= 31.5 ? lat : null,
      lon: lon !== null && lon >= 80 && lon <= 89.5 ? lon : null,
      level,
      warningLevel,
      dangerLevel,
      observedAt,
      status,
      statusSource: useBipadStatus ? 'BIPAD-reported' : 'threshold-calculated',
      comparisonRiver
    }];
  });
  return stations.map(({ comparisonRiver, ...station }) => {
    if (
      station.status !== 'unknown' ||
      station.level === null ||
      !comparisonRiver ||
      !isFreshObservation(station.observedAt, now)
    ) return station;

    const riverKey = comparisonRiver.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
    const peerLevels = stations
      .filter(({ comparisonRiver: peerRiver, ...peer }) =>
        peer.id !== station.id &&
        peer.status !== 'unknown' &&
        peer.level !== null &&
        peerRiver.toLocaleLowerCase().replace(/\s+/g, ' ').trim() === riverKey &&
        isFreshObservation(peer.observedAt, now)
      )
      .map((peer) => peer.level);
    if (!peerLevels.length) return station;

    const lowestPeer = Math.min(...peerLevels);
    const highestPeer = Math.max(...peerLevels);
    const relation = station.level < lowestPeer
      ? 'lower'
      : station.level > highestPeer
        ? 'higher'
        : 'within';
    return {
      ...station,
      relativeComparison: { relation, peerCount: peerLevels.length }
    };
  });
}

function filterFreshBipadRiverStations(stations, now = Date.now()) {
  return stations.filter((station) =>
    station.level !== null &&
    isFreshObservation(station.observedAt, now)
  );
}

function normalizeRainfallStations(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) throw new Error('DHM rainfall response contained no station list');

  return rows.slice(0, 1000).flatMap((station) => {
    if (!station || typeof station !== 'object') return [];
    const lat = numberOrNull(station.latitude ?? station.lat);
    const lon = numberOrNull(station.longitude ?? station.lon ?? station.lng);
    if (lat === null || lon === null || lat < 26 || lat > 31.5 || lon < 80 || lon > 89.5) return [];
    const observation = station.latest_observation ?? station.latestObservation ?? {};
    const observedAt = dateOrNull(
      observation.datetime ?? station.datetime ?? station.timestamp ??
      station.updated_at ?? station.recorded_at
    );
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    const value = numberOrNull(
      observation.value ?? station.value ?? station.rainfall ?? station.rainfall_mm
    );
    const district = districtFromRecord(station, lat, lon);
    const unit = String(station.unit ?? station.units ?? 'mm');
    const rawStatus = textValue(station.status).toLocaleLowerCase().replace(/\s+/g, ' ');
    const averages = Array.isArray(station.averages) ? station.averages : [];
    const hasDanger = averages.some((average) => average?.status?.danger === true);
    const hasWarning = averages.some((average) => average?.status?.warning === true);
    const status = hasDanger || ['danger', 'danger level'].includes(rawStatus)
      ? 'danger'
      : hasWarning || ['warning', 'warning level'].includes(rawStatus)
        ? 'warning'
        : ['normal', 'normal level', 'below warning', 'below warning level'].includes(rawStatus)
          ? 'below-warning'
          : 'unknown';
    return [{
      id: String(station.id ?? station.station_id ?? `${lat},${lon}`),
      name: String(station.name ?? station.station_name ?? 'Unnamed DHM station'),
      district,
      basin: String(station.basin ?? ''),
      lat,
      lon,
      value,
      unit,
      observedAt,
      status,
      current: value !== null && observedAt !== null && age >= 0 && age <= MAX_OBSERVATION_AGE_MS
    }];
  });
}

function normalizeBipadRainfallStations(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) throw new Error('BIPAD rainfall response contained no readings');

  const stations = rows.slice(0, 1000).flatMap((reading) => {
    if (!reading || typeof reading !== 'object') return [];
    const { lat, lon } = coordinatesFrom(reading);
    const district = districtFromRecord(reading, lat, lon);
    if (!district) return [];
    const observedAt = dateOrNull(reading.measuredOn ?? reading.measured_on);
    const averages = Array.isArray(reading.averages) ? reading.averages : [];
    const hourly = averages.find((average) => Number(average.interval) === 1);
    const value = numberOrNull(hourly?.value ?? reading.value ?? reading.rainfall);
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    const rawStatus = textValue(reading.status).toLocaleLowerCase().replace(/\s+/g, ' ');
    const hasDanger = hourly?.status?.danger === true;
    const hasWarning = hourly?.status?.warning === true;
    const status = hasDanger || ['danger', 'danger level'].includes(rawStatus)
      ? 'danger'
      : hasWarning || ['warning', 'warning level'].includes(rawStatus)
        ? 'warning'
        : ['normal', 'normal level', 'below warning', 'below warning level'].includes(rawStatus)
          ? 'below-warning'
          : 'unknown';
    return [{
      id: String(reading.stationId ?? reading.station_id ?? reading.station?.id ?? reading.station ?? reading.id ?? `${district}:${reading.title}`),
      name: textValue(reading.title ?? reading.stationName ?? reading.station_name ?? reading.station) || 'Unnamed BIPAD rain gauge',
      district,
      lat,
      lon,
      value,
      unit: 'mm / 1h',
      observedAt,
      status,
      statusSource: status === 'unknown' ? 'unknown' : 'BIPAD-reported',
      current: value !== null && observedAt !== null && age >= 0 && age <= MAX_OBSERVATION_AGE_MS
    }];
  });
  return stations;
}

function normalizeBipadAlerts(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) return [];

  return rows.slice(0, 1000).flatMap((alert) => {
    if (!alert || alert.verified !== true) return [];
    const { lat, lon } = coordinatesFrom(alert);
    const district = districtFromRecord(alert, lat, lon);
    if (!district) return [];
    const state = textValue(alert.status).toLocaleLowerCase();
    const explicitlyActive = alert.active === true ||
      alert.isActive === true ||
      ['active', 'open', 'ongoing'].includes(state);
    if (
      alert.active === false ||
      alert.isActive === false ||
      ['closed', 'expired', 'inactive', 'resolved', 'completed'].includes(state)
    ) return [];
    const endedAt = dateOrNull(
      alert.endedOn ?? alert.ended_on ?? alert.resolvedOn ?? alert.resolved_on
    );
    if (endedAt && Date.parse(endedAt) <= now) return [];
    const type = textValue(alert.referenceType ?? alert.reference_type ?? alert.hazard ?? alert.type).toLocaleLowerCase();
    const title = textValue(alert.title ?? alert.name);
    const description = textValue(alert.description);
    if (!/(river|flood|inundat|बाढी|नदी)/i.test(`${type} ${title} ${description}`)) return [];
    const observedAt = dateOrNull(alert.startedOn ?? alert.started_on ?? alert.createdOn ?? alert.created_on);
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    if (age < 0 || (age > MAX_ALERT_AGE_MS && !explicitlyActive)) return [];
    const affectedSettlements = alert.affectedSettlements ?? alert.affected_settlements ??
      alert.affectedPlaces ?? alert.affected_places ?? alert.settlements;
    const affectedSettlementNames = (Array.isArray(affectedSettlements) ? affectedSettlements : [affectedSettlements])
      .map(textValue)
      .filter(Boolean);
    return [{
      id: String(alert.id ?? `${district}:${title}:${observedAt}`),
      title: title || 'Verified BIPAD flood-related alert',
      description,
      district,
      type: type || 'flood',
      active: explicitlyActive,
      affectedSettlements: [...new Set(affectedSettlementNames)],
      observedAt,
      lat: lat !== null && lat >= 26 && lat <= 31.5 ? lat : null,
      lon: lon !== null && lon >= 80 && lon <= 89.5 ? lon : null
    }];
  });
}

async function fetchOfficialJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      ...options,
      redirect: 'error',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SajagNepal/0.1 (community flood preparedness prototype)',
        ...options.headers
      }
    });
    if (!response.ok) throw new Error(`Official source returned HTTP ${response.status}`);
    const contentLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
      throw new Error('Official response exceeded the size limit');
    }
    const chunks = [];
    let responseBytes = 0;
    for await (const chunk of response.body) {
      responseBytes += chunk.byteLength;
      if (responseBytes > MAX_RESPONSE_BYTES) throw new Error('Official response exceeded the size limit');
      chunks.push(Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString('utf8');
    return JSON.parse(text);
  } finally {
    clearTimeout(timeout);
  }
}

async function getRiverStations() {
  const payload = await fetchOfficialJson(DHM_GAUGE_URL);
  const generatedAt = new Date().toISOString();
  const stations = normalizeRiverStations(payload);
  return {
    source: 'Department of Hydrology and Meteorology (DHM) River Watch',
    sourceUrl: 'https://www.dhm.gov.np/hydrology/river-watch',
    generatedAt,
    freshnessLimitMinutes: MAX_OBSERVATION_AGE_MS / 60000,
    stations
  };
}

async function getRainfallStations() {
  const payload = await fetchOfficialJson(DHM_GAUGE_URL);
  return {
    source: 'Department of Hydrology and Meteorology (DHM) Rainfall Watch',
    sourceUrl: 'https://hydrology.gov.np/#/rainfall_watch',
    generatedAt: new Date().toISOString(),
    freshnessLimitMinutes: MAX_OBSERVATION_AGE_MS / 60000,
    stations: normalizeRainfallStations(payload)
  };
}

async function getBipadRiverStations() {
  const url = `${BIPAD_API}/river-stations/?latest=true&limit=500&format=json`;
  const payload = await fetchOfficialJson(url);
  const stations = normalizeBipadRiverStations(payload);
  return {
    source: 'BIPAD Portal river observations',
    sourceUrl: url,
    generatedAt: new Date().toISOString(),
    freshnessLimitMinutes: MAX_OBSERVATION_AGE_MS / 60000,
    stations: filterFreshBipadRiverStations(stations)
  };
}

async function getBipadRainfallStations() {
  const url = `${BIPAD_API}/rain-stations/?latest=true&limit=500&format=json`;
  const payload = await fetchOfficialJson(url);
  return {
    source: 'BIPAD Portal rainfall observations',
    sourceUrl: url,
    generatedAt: new Date().toISOString(),
    freshnessLimitMinutes: MAX_OBSERVATION_AGE_MS / 60000,
    stations: normalizeBipadRainfallStations(payload)
  };
}

async function getBipadAlerts() {
  const url = `${BIPAD_API}/alert/?limit=500&ordering=-createdOn&format=json`;
  const payload = await fetchOfficialJson(url);
  return {
    source: 'BIPAD Portal verified alerts',
    sourceUrl: url,
    generatedAt: new Date().toISOString(),
    alerts: normalizeBipadAlerts(payload)
  };
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function serveStatic(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }
  let requestedPath;
  try {
    requestedPath = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  } catch {
    response.writeHead(400);
    response.end('Invalid path');
    return;
  }
  const filePath = path.resolve(ROOT, `.${requestedPath}`);
  if (!filePath.startsWith(`${ROOT}${path.sep}`) && filePath !== path.join(ROOT, 'index.html')) {
    response.writeHead(403);
    response.end();
    return;
  }
  if (isWithinDirectory(COMMUNITY_DATA_DIR, filePath)) {
    response.writeHead(403);
    response.end();
    return;
  }
  let content;
  try {
    content = fs.readFileSync(filePath);
  } catch {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  const types = {
    '.css': 'text/css; charset=utf-8',
    '.geojson': 'application/geo+json; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
  };
  response.writeHead(200, {
    'Content-Type': types[path.extname(filePath)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

const server = http.createServer(async (request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, 'http://localhost').pathname;
  } catch {
    sendJson(response, 400, { error: 'invalid_request' });
    return;
  }

  if (pathname === '/api/community-reports') {
    if (request.method === 'GET') {
      try {
        const reports = await loadCommunityReports();
        sendJson(response, 200, {
          reports: reports
            .slice()
            .sort((left, right) => Date.parse(right.submittedAt) - Date.parse(left.submittedAt))
            .slice(0, 500)
            .map(publicCommunityReport)
        });
      } catch (error) {
        console.error('Unable to read community reports:', error);
        sendJson(response, 500, { error: 'community_reports_unavailable' });
      }
      return;
    }
    if (request.method !== 'POST') {
      sendJson(response, 405, { error: 'method_not_allowed' });
      return;
    }
    if (!String(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      sendJson(response, 415, { error: 'unsupported_media_type' });
      return;
    }
    try {
      const body = await readRequestJson(request, MAX_COMMUNITY_BODY_BYTES);
      const validation = validateCommunityReport(body);
      if (validation.error) {
        sendJson(response, validation.error === 'spam_detected' ? 400 : 422, { error: validation.error });
        return;
      }
      if (body.consent !== true) {
        sendJson(response, 422, { error: 'consent_required' });
        return;
      }
      if (!enforceCommunityRateLimit(request)) {
        sendJson(response, 429, { error: 'rate_limit_exceeded' });
        return;
      }

      let photo = null;
      if (body.photoData) {
        photo = sanitizeCommunityPhoto(body.photoData);
        if (!photo) {
          sendJson(response, 422, { error: 'invalid_photo' });
          return;
        }
      }

      const id = crypto.randomUUID();
      const report = { id, ...validation.report, photo: null };
      if (photo) {
        report.photo = {
          filename: `${id}.${photo.extension}`,
          contentType: photo.contentType,
          size: photo.data.length
        };
        await ensureCommunityDataDirectory();
        await fs.promises.writeFile(
          path.join(COMMUNITY_DATA_DIR, report.photo.filename),
          photo.data,
          { flag: 'wx', mode: 0o600 }
        );
      }

      const persist = async () => {
        const reports = await loadCommunityReports();
        if (reports.length >= MAX_COMMUNITY_REPORTS) {
          throw Object.assign(new Error('Community report storage is full'), { statusCode: 507 });
        }
        reports.push(report);
        const totalPhotoBytes = reports.reduce((total, entry) =>
          total + (Number.isSafeInteger(entry.photo?.size) ? entry.photo.size : 0), 0
        );
        if (totalPhotoBytes > MAX_COMMUNITY_PHOTO_STORAGE_BYTES) {
          throw Object.assign(new Error('Community photo storage is full'), { statusCode: 507 });
        }
        await persistCommunityReports(reports);
      };
      const operation = communityWriteQueue.then(persist, persist);
      communityWriteQueue = operation;
      try {
        await operation;
      } catch (error) {
        if (report.photo) {
          await fs.promises.unlink(path.join(COMMUNITY_DATA_DIR, report.photo.filename)).catch((unlinkError) => {
            if (unlinkError.code !== 'ENOENT') console.error('Unable to remove an unrecorded community photo:', unlinkError);
          });
        }
        throw error;
      }
      sendJson(response, 201, { report: publicCommunityReport(report) });
    } catch (error) {
      const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
      if (status >= 500) console.error('Unable to save community report:', error);
      sendJson(response, status, {
        error: status === 413 ? 'request_too_large' : status === 507
          ? 'community_storage_full'
          : status >= 500 ? 'community_report_unavailable' : 'invalid_request'
      });
    }
    return;
  }

  const photoMatch = pathname.match(/^\/api\/community-reports\/([0-9a-f-]{36})\/photo$/i);
  if (photoMatch) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { error: 'method_not_allowed' });
      return;
    }
    try {
      const reports = await loadCommunityReports();
      const report = reports.find((entry) => entry.id === photoMatch[1] && entry.photo);
      if (!report || !['image/jpeg', 'image/png'].includes(report.photo.contentType)) {
        sendJson(response, 404, { error: 'photo_not_found' });
        return;
      }
      const imagePath = path.join(COMMUNITY_DATA_DIR, report.photo.filename);
      const image = await fs.promises.readFile(imagePath);
      response.writeHead(200, {
        'Content-Type': report.photo.contentType,
        'Content-Length': image.length,
        'Content-Disposition': 'inline; filename="community-report-photo"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      response.end(request.method === 'HEAD' ? undefined : image);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Unable to read community report photo:', error);
      sendJson(response, 500, { error: 'community_photo_unavailable' });
    }
    return;
  }

  const sourceRoutes = {
    '/api/river-stations': getRiverStations,
    '/api/rainfall-stations': getRainfallStations,
    '/api/bipad/river': getBipadRiverStations,
    '/api/bipad/rain': getBipadRainfallStations,
    '/api/bipad/alerts': getBipadAlerts
  };
  if (Object.hasOwn(sourceRoutes, pathname)) {
    if (request.method !== 'GET') {
      sendJson(response, 405, { error: 'method_not_allowed' });
      return;
    }
    try {
      const data = await sourceRoutes[pathname]();
      sendJson(response, 200, data);
    } catch (error) {
      console.error(`Monitoring request failed for ${pathname}:`, error);
      sendJson(response, 502, {
        error: 'official_source_unavailable',
        message: 'Official data could not be verified. No current risk or safe status is available.'
      });
    }
    return;
  }

  if (pathname !== '/favicon.ico') serveStatic(request, response, pathname);
  else {
    response.writeHead(204);
    response.end();
  }
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Sajag Nepal running on http://0.0.0.0:${PORT}`);
  });
}

module.exports = {
  normalizeRiverStations,
  normalizeRainfallStations,
  normalizeBipadRiverStations,
  filterFreshBipadRiverStations,
  normalizeBipadRainfallStations,
  normalizeBipadAlerts,
  sanitizeCommunityPhoto,
  validateCommunityReport,
  server
};
