const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8000;
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024;
const MAX_OBSERVATION_AGE_MS = 30 * 60 * 1000;
const MAX_ALERT_AGE_MS = 24 * 60 * 60 * 1000;
const DHM_GAUGE_URL = 'https://dhm.gov.np/home/getAPIData/3';
const BIPAD_API = 'https://bipadportal.gov.np/api/v1';
const PRIORITY_LOCATION_RADIUS_KM = 25;
const PRIORITY_DISTRICTS = [
  { name: 'Rasuwa', aliases: ['rasuwa', 'rasuwagadhi', 'timure', 'syafrubesi'] },
  { name: 'Nuwakot', aliases: ['nuwakot', 'bidur', 'belkotgadhi'] },
  { name: 'Dhading', aliases: ['dhading', 'galchhi', 'galchi', 'gajuri', 'benighat', 'rorang'] },
  { name: 'Gorkha', aliases: ['gorkha', 'shahid lakhan', 'gandaki'] },
  { name: 'Chitwan', aliases: ['chitwan', 'ichchhakamana', 'ichchhya kamana'] },
  { name: 'Tanahun', aliases: ['tanahun', 'devghat', 'aanbukhaireni', 'aanbu khaireni'] },
  { name: 'East Nawalparasi', aliases: ['east nawalparasi', 'nawalparasi east', 'nawalpur'] }
];
const PRIORITY_PLACES = [
  { district: 'Rasuwa', name: 'Rasuwagadhi', lat: 28.285, lon: 85.369 },
  { district: 'Rasuwa', name: 'Timure', lat: 28.254, lon: 85.375 },
  { district: 'Rasuwa', name: 'Syafrubesi', lat: 28.166, lon: 85.364 },
  { district: 'Nuwakot', name: 'Bidur', lat: 27.902, lon: 85.166 },
  { district: 'Nuwakot', name: 'Belkotgadhi', lat: 27.862, lon: 85.075 },
  { district: 'Dhading', name: 'Galchhi', lat: 27.819, lon: 84.934 },
  { district: 'Dhading', name: 'Gajuri', lat: 27.770, lon: 84.879 },
  { district: 'Dhading', name: 'Benighat-Rorang', lat: 27.783, lon: 84.806 },
  { district: 'Gorkha', name: 'Gandaki', lat: 27.923, lon: 84.771 },
  { district: 'Gorkha', name: 'Shahid Lakhan', lat: 27.880, lon: 84.730 },
  { district: 'Chitwan', name: 'Ichchhakamana', lat: 27.740, lon: 84.570 },
  { district: 'Tanahun', name: 'Devghat', lat: 27.720, lon: 84.420 },
  { district: 'Tanahun', name: 'Aanbukhaireni', lat: 27.870, lon: 84.530 },
  { district: 'East Nawalparasi', name: 'Narayani downstream', lat: 27.640, lon: 84.080 }
];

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

function priorityDistrictFor(record) {
  const station = record.station && typeof record.station === 'object' ? record.station : {};
  const district = textValue(
    record.district ?? record.districtName ?? record.district_name ??
    station.district ?? station.districtName ?? station.district_name
  ).toLocaleLowerCase();
  const description = [
    record.title, record.description, record.stationName, record.station_name,
    record.location, record.place, station.title, station.name, station.location
  ].map(textValue).join(' ').toLocaleLowerCase();
  for (const entry of PRIORITY_DISTRICTS) {
    if (entry.aliases.some((alias) =>
      district === alias || description.includes(alias)
    )) return entry.name;
  }
  const { lat, lon } = coordinatesFrom(record);
  if (lat === null || lon === null) return '';
  const closest = PRIORITY_PLACES
    .map((place) => ({ place, distance: distanceKm(lat, lon, place.lat, place.lon) }))
    .sort((left, right) => left.distance - right.distance)[0];
  return closest && closest.distance <= PRIORITY_LOCATION_RADIUS_KM
    ? closest.place.district
    : '';
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const deltaLat = radians(lat2 - lat1);
  const deltaLon = radians(lon2 - lon1);
  const a = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
      district: String(station.district ?? ''),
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
    const district = priorityDistrictFor(reading);
    if (!district) return [];
    const { lat, lon } = coordinatesFrom(reading);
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
  if (!stations.length) throw new Error('BIPAD river readings could not be matched to the priority districts');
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
      district: String(station.district ?? ''),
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
    const district = priorityDistrictFor(reading);
    if (!district) return [];
    const observedAt = dateOrNull(reading.measuredOn ?? reading.measured_on);
    const averages = Array.isArray(reading.averages) ? reading.averages : [];
    const hourly = averages.find((average) => Number(average.interval) === 1);
    const value = numberOrNull(hourly?.value ?? reading.value ?? reading.rainfall);
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    return [{
      id: String(reading.stationId ?? reading.station_id ?? reading.station?.id ?? reading.station ?? reading.id ?? `${district}:${reading.title}`),
      name: textValue(reading.title ?? reading.stationName ?? reading.station_name ?? reading.station) || 'Unnamed BIPAD rain gauge',
      district,
      lat: coordinatesFrom(reading).lat,
      lon: coordinatesFrom(reading).lon,
      value,
      unit: 'mm / 1h',
      observedAt,
      current: value !== null && observedAt !== null && age >= 0 && age <= MAX_OBSERVATION_AGE_MS
    }];
  });
  if (!stations.length) throw new Error('BIPAD rainfall readings could not be matched to the priority districts');
  return stations;
}

function normalizeBipadAlerts(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) return [];

  return rows.slice(0, 1000).flatMap((alert) => {
    if (!alert || alert.verified !== true) return [];
    const district = priorityDistrictFor(alert);
    if (!district) return [];
    const type = textValue(alert.referenceType ?? alert.reference_type ?? alert.hazard ?? alert.type).toLocaleLowerCase();
    const title = textValue(alert.title ?? alert.name);
    const description = textValue(alert.description);
    if (!/(river|flood|inundat|बाढी|नदी)/i.test(`${type} ${title} ${description}`)) return [];
    const observedAt = dateOrNull(alert.startedOn ?? alert.started_on ?? alert.createdOn ?? alert.created_on);
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    if (age < 0 || age > MAX_ALERT_AGE_MS) return [];
    const { lat, lon } = coordinatesFrom(alert);
    return [{
      id: String(alert.id ?? `${district}:${title}:${observedAt}`),
      title: title || 'Verified BIPAD flood-related alert',
      description,
      district,
      type: type || 'flood',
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
  const url = `${BIPAD_API}/alert/?limit=100&ordering=-createdOn&format=json`;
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
  server
};
