const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const communityDataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sajag-community-test-'));
process.env.SAJAG_DATA_DIR = communityDataDirectory;
const {
  normalizeBipadAlerts,
  normalizeBipadRainfallStations,
  normalizeBipadRiverStations,
  filterFreshBipadRiverStations,
  normalizeRainfallStations,
  normalizeRiverStations,
  sanitizeCommunityPhoto,
  validateCommunityReport,
  server
} = require('./server');
const { buildFloodAlerts, findNewActiveAlerts } = require('./flood-alerts');

const now = Date.parse('2026-12-18T09:00:00+05:45');

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  const crcBytes = Buffer.concat([typeBytes, data]);
  let crc = 0xffffffff;
  for (const byte of crcBytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, data.length + 8);
  return chunk;
}

function tinyPngWithText() {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const header = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
  const pixels = zlib.deflateSync(Buffer.from([0, 0, 0, 0, 0]));
  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('tEXt', Buffer.from('Comment\0private metadata')),
    pngChunk('IDAT', pixels),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

test('bundled district boundary data covers all 77 named districts', () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/nepal-districts.geojson'), 'utf8'));
  assert.equal(data.type, 'FeatureCollection');
  assert.equal(data.features.length, 77);
  assert.equal(new Set(data.features.map((feature) => feature.properties.district)).size, 77);
  assert.ok(data.features.every((feature) =>
    typeof feature.properties.district === 'string' &&
    ['Polygon', 'MultiPolygon'].includes(feature.geometry.type)
  ));
});

test('emergency contacts include the supplied official numbers and source metadata', () => {
  const contacts = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/emergency-contacts.json'), 'utf8'));
  assert.equal(contacts.length, 7);
  assert.deepEqual(contacts.map((contact) => contact.phone), ['100', '101', '102', '103', '1114', '1234', '1115']);
  assert.ok(contacts.every((contact) =>
    typeof contact.id === 'string' &&
    typeof contact.nameEn === 'string' &&
    typeof contact.nameNe === 'string' &&
    typeof contact.category === 'string' &&
    /^https:\/\//.test(contact.sourceUrl) &&
    contact.verificationStatus === 'verified' &&
    /^\d{4}-\d{2}-\d{2}$/.test(contact.lastVerified)
  ));
});

test('hospital directory keeps the supplied records and explicit unknown location fields', () => {
  const hospitals = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/hospitals.json'), 'utf8'));
  assert.equal(hospitals.length, 39);
  assert.ok(hospitals.every((hospital) =>
    typeof hospital.name === 'string' &&
    (hospital.province === null || typeof hospital.province === 'string') &&
    (hospital.district === null || typeof hospital.district === 'string') &&
    typeof hospital.location === 'string' &&
    typeof hospital.phone === 'string' &&
    /^[\d-]+$/.test(hospital.phone) &&
    typeof hospital.source === 'string'
  ));
  assert.equal(hospitals[0].name, 'Bir Hospital');
  assert.equal(hospitals[0].province, null);
  assert.equal(hospitals.at(-1).name, 'Mahakali Hospital');
  assert.equal(hospitals.at(-1).province, 'Sudurpashchim Province');
});

test('health facilities open the hospital list in a separate dialog', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mainStart = html.indexOf('<main id="home">');
  const hospitalDialog = html.indexOf('<dialog class="emergency-dialog hospital-dialog" id="hospital-dialog"');
  assert.notEqual(hospitalDialog, -1);
  assert.ok(hospitalDialog < mainStart);
  assert.match(html, /<div class="directory-actions">\s*<button[^>]*id="open-emergency-dialog"[\s\S]*?<button[^>]*id="open-hospital-dialog" data-i18n="hospitalNav"/);
  assert.match(html, /id="close-hospital-dialog"/);
  assert.doesNotMatch(html, /href="#hospitals"/);
});

test('community reporting opens below Health Facilities and stays separate from the page scroll', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mainStart = html.indexOf('<main id="home">');
  const communityDialog = html.indexOf('<dialog class="emergency-dialog community-dialog" id="community-dialog"');
  assert.notEqual(communityDialog, -1);
  assert.ok(communityDialog < mainStart);
  assert.match(html, /id="open-hospital-dialog"[\s\S]*?id="open-community-dialog"/);
  assert.match(html, /id="reporter-name"/);
  assert.match(html, /id="incident-type"/);
  assert.match(html, /id="report-district"/);
  assert.match(html, /id="report-municipality"/);
  assert.match(html, /id="report-location"/);
  assert.match(html, /id="report-incident-time"/);
  assert.match(html, /id="report-description"/);
  assert.match(html, /id="report-photo"/);
  assert.match(html, /Community reports are not official DHM or BIPAD warnings/);
});

test('community report validation rejects spoofed statuses, unsafe locations and missing locations', () => {
  const valid = {
    incidentType: 'flooding',
    district: 'Kathmandu',
    municipality: 'Kathmandu Metropolitan City',
    location: 'Basantapur',
    description: 'Water is entering homes near the square.',
    incidentAt: new Date().toISOString(),
    latitude: null,
    longitude: null,
    status: 'verified'
  };
  const accepted = validateCommunityReport(valid);
  assert.equal(accepted.error, undefined);
  assert.equal(accepted.report.status, 'unverified');
  assert.equal(validateCommunityReport({ ...valid, latitude: 27.7172, longitude: 85.3240 }).error, undefined);
  assert.equal(validateCommunityReport({ ...valid, latitude: 28, longitude: 80 }).error, 'invalid_coordinates');
  assert.equal(validateCommunityReport({ ...valid, location: '', latitude: null, longitude: null }).error, 'invalid_report');
  assert.equal(validateCommunityReport({ ...valid, latitude: 'invalid', longitude: 'invalid' }).error, 'invalid_report');
  assert.equal(validateCommunityReport({ ...valid, website: 'bot.example' }).error, 'spam_detected');
});

test('community photo validation strips JPEG metadata and rejects SVG content', () => {
  const jpegWithExif = Buffer.from([
    0xff, 0xd8,
    0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x01, 0x02, 0xff, 0xd9
  ]);
  const sanitized = sanitizeCommunityPhoto(jpegWithExif.toString('base64'));
  assert.equal(sanitized.contentType, 'image/jpeg');
  assert.equal(sanitized.data.includes(Buffer.from('Exif')), false);
  assert.equal(sanitizeCommunityPhoto(Buffer.from('<svg onload="alert(1)"/>').toString('base64')), null);
  const png = sanitizeCommunityPhoto(tinyPngWithText().toString('base64'));
  assert.equal(png.contentType, 'image/png');
  assert.equal(png.data.includes(Buffer.from('private metadata')), false);
});

test('community reports and validated photos persist across API requests', async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const png = tinyPngWithText().toString('base64');
  const response = await fetch(`${origin}/api/community-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reporterName: '',
      incidentType: 'rising-river',
      district: 'Kathmandu',
      municipality: 'Kathmandu Metropolitan City',
      location: 'Basantapur',
      description: 'The river is rising near the community.',
      incidentAt: new Date().toISOString(),
      latitude: null,
      longitude: null,
      photoData: png,
      website: '',
      consent: true
    })
  });
  assert.equal(response.status, 201);
  const submitted = await response.json();
  assert.equal(submitted.report.status, 'unverified');
  assert.equal(submitted.report.photoUrl, `/api/community-reports/${submitted.report.id}/photo`);

  const listed = await fetch(`${origin}/api/community-reports`, { cache: 'no-store' });
  const reports = await listed.json();
  assert.equal(reports.reports.length, 1);
  assert.equal(reports.reports[0].id, submitted.report.id);
  assert.equal(reports.reports[0].status, 'unverified');

  const image = await fetch(`${origin}${submitted.report.photoUrl}`);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.match(image.headers.get('x-content-type-options'), /nosniff/);
  const reportFile = path.join(communityDataDirectory, 'reports.json');
  const stored = fs.readFileSync(reportFile, 'utf8');
  assert.equal(stored.includes(png), false);
  const storedReport = JSON.parse(stored)[0];
  assert.equal(fs.statSync(reportFile).mode & 0o077, 0);
  assert.equal(fs.statSync(path.join(communityDataDirectory, storedReport.photo.filename)).mode & 0o077, 0);
  await new Promise((resolve) => server.close(resolve));

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const restartedOrigin = `http://127.0.0.1:${server.address().port}`;
  const afterRestart = await fetch(`${restartedOrigin}/api/community-reports`);
  assert.equal((await afterRestart.json()).reports[0].id, submitted.report.id);
  await new Promise((resolve) => server.close(resolve));
});

test.after(() => {
  if (server.listening) server.close();
  fs.rmSync(communityDataDirectory, { recursive: true, force: true });
});

function station(overrides = {}) {
  return {
    id: 21,
    name: 'Test gauge',
    river_name: 'Bhotekoshi',
    district: 'Sindhupalchok',
    latitude: 27.95,
    longitude: 85.88,
    waterLevel: { value: '3.2', datetime: '2026-12-18T08:55:00+05:45' },
    warning_level: '3.0',
    danger_level: '4.0',
    ...overrides
  };
}

test('river readings are classified only against fresh published DHM thresholds', () => {
  const rows = normalizeRiverStations({
    data: {
      0: [
        station(),
        station({ id: 22, name: 'High gauge', waterLevel: { value: '4.2', datetime: '2026-12-18T08:55:00+05:45' } }),
        station({ id: 23, name: 'Low gauge', waterLevel: { value: '2.1', datetime: '2026-12-18T08:55:00+05:45' } })
      ]
    }
  }, now);

  assert.deepEqual(rows.map((row) => row.status), ['warning', 'danger', 'below-warning']);
  assert.equal(rows[0].river, 'Bhotekoshi');
  assert.equal(rows[0].district, 'Sindhupalchok');
});

test('DHM gauge catalogue river observations are normalized from the current feed shape', () => {
  const rows = normalizeRiverStations({
    river_watch: [
      station({
        waterLevel: { value: '3.2', datetime: '2026-12-18T08:55:00+05:45' }
      })
    ]
  }, now);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].level, 3.2);
  assert.equal(rows[0].observedAt, '2026-12-18T03:10:00.000Z');
  assert.equal(rows[0].status, 'warning');
});

test('stale or incomplete river readings remain unknown', () => {
  const rows = normalizeRiverStations([
    station({ waterLevel: { value: '3.2', datetime: '2026-12-18T08:00:00+05:45' } }),
    station({ id: 22, waterLevel: { value: '3.2' } }),
    station({ id: 23, warning_level: null }),
    station({ id: 24, warning_level: '4.0', danger_level: '3.0' }),
    station({ id: 25, waterLevel: { value: '3.2', datetime: '2026-12-18T08:55:00' } })
  ], now);

  assert.deepEqual(rows.map((row) => row.status), ['unknown', 'unknown', 'unknown', 'unknown', 'unknown']);
});

test('stations with coordinates outside Nepal are excluded', () => {
  const rows = normalizeRiverStations([station({ latitude: 40, longitude: 10 })], now);
  assert.deepEqual(rows, []);
});

test('rainfall readings require a recent observation timestamp', () => {
  const rows = normalizeRainfallStations({
    data: {
      0: [
        { id: 5, name: 'Rain gauge', latitude: 27.7, longitude: 85.3, value: '12.5', datetime: '2026-12-18T08:55:00+05:45' },
        { id: 6, name: 'Untimed gauge', latitude: 27.8, longitude: 85.4, value: '8.0' }
      ]
    }
  }, now);

  assert.equal(rows[0].current, true);
  assert.equal(rows[0].value, 12.5);
  assert.equal(rows[1].current, false);
});

test('DHM gauge catalogue rainfall observations use latest_observation', () => {
  const rows = normalizeRainfallStations({
    rainfall_watch: [
      {
        id: 5,
        name: 'Rain gauge',
        latitude: 27.7,
        longitude: 85.3,
        latest_observation: {
          value: '12.5',
          datetime: '2026-12-18T08:55:00+05:45'
        }
      }
    ]
  }, now);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].value, 12.5);
  assert.equal(rows[0].observedAt, '2026-12-18T03:10:00.000Z');
  assert.equal(rows[0].current, true);
});

test('rainfall markers use only explicit source classifications and preserve unknown status', () => {
  const rows = normalizeRainfallStations({
    rainfall_watch: [
      {
        id: 1, name: 'Danger gauge', latitude: 27.7, longitude: 85.3,
        latest_observation: { value: 12.5, datetime: '2026-12-18T08:55:00+05:45' },
        averages: [{ status: { danger: true } }]
      },
      {
        id: 2, name: 'Warning gauge', latitude: 27.8, longitude: 85.4,
        latest_observation: { value: 8, datetime: '2026-12-18T08:55:00+05:45' },
        averages: [{ status: { warning: true } }]
      },
      {
        id: 3, name: 'Unclassified gauge', latitude: 27.9, longitude: 85.5,
        latest_observation: { value: 3, datetime: '2026-12-18T08:55:00+05:45' }
      },
      {
        id: 4, name: 'No warning gauge', latitude: 28, longitude: 85.6,
        latest_observation: { value: 3, datetime: '2026-12-18T08:55:00+05:45' },
        status: 'No warning'
      }
    ]
  }, now);

  assert.deepEqual(rows.map((row) => row.status), ['danger', 'warning', 'unknown', 'unknown']);
});

test('BIPAD river readings are classified for any named district, including stale observations', () => {
  const rows = normalizeBipadRiverStations({
    results: [
      {
        id: 501,
        title: 'Trishuli at Bidur',
        district: 'Nuwakot',
        point: { type: 'Point', coordinates: [85.16, 27.90] },
        waterLevel: 4.2,
        warningLevel: 3,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 502,
        title: 'Babai at Gulariya',
        district: 'Bardiya',
        waterLevel: 4.2,
        warningLevel: 3,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 503,
        title: 'Old gauge at Nuwakot',
        district: 'Nuwakot',
        waterLevel: 4.2,
        warningLevel: 3,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:00:00+05:45'
      }
    ]
  }, now);

  assert.equal(rows.length, 3);
  assert.equal(rows[0].district, 'Nuwakot');
  assert.equal(rows[0].status, 'danger');
  assert.equal(rows[0].lat, 27.9);
  assert.equal(rows[0].lon, 85.16);
  assert.equal(rows[1].district, 'Bardiya');
  assert.equal(rows[2].status, 'unknown');
});

test('BIPAD live river feed excludes stale, untimed, and valueless readings', () => {
  const priorityStation = (overrides = {}) => ({
    id: 21,
    title: 'Priority river gauge',
    district: 'Nuwakot',
    point: { type: 'Point', coordinates: [85.16, 27.9] },
    river: 'Trishuli',
    waterLevel: 3.2,
    waterLevelOn: '2026-12-18T08:55:00+05:45',
    ...overrides
  });
  const rows = normalizeBipadRiverStations([
    priorityStation(),
    priorityStation({ id: 22, waterLevelOn: '2026-12-18T08:00:00+05:45' }),
    priorityStation({ id: 23, waterLevelOn: null }),
    priorityStation({ id: 24, waterLevel: null })
  ], now);

  assert.deepEqual(filterFreshBipadRiverStations(rows, now).map((row) => row.id), ['21']);
});

test('BIPAD numeric district IDs are resolved from district boundaries nationwide', () => {
  const rows = normalizeBipadRiverStations({
    results: [
      {
        id: 520,
        title: 'Trishuli gauge station',
        district: 999,
        point: { type: 'Point', coordinates: [85.16, 27.90] },
        waterLevel: 4.2,
        warningLevel: 3,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45',
        status: 'DANGER LEVEL'
      },
      {
        id: 521,
        title: 'Babai gauge outside focus area',
        district: 70,
        point: { type: 'Point', coordinates: [81.7, 28.35] },
        waterLevel: 4.2,
        warningLevel: 3,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45',
        status: 'DANGER LEVEL'
      }
    ]
  }, now);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].district, 'Nuwakot');
  assert.equal(rows[0].status, 'danger');
  assert.ok(rows[1].district);
  assert.notEqual(rows[1].district, 'Nuwakot');
});

test('unlocated BIPAD records return empty district data instead of a source failure', () => {
  const record = { id: 700, title: 'Unlocated record', district: 999 };
  assert.deepEqual(normalizeBipadRiverStations([record], now), []);
  assert.deepEqual(normalizeBipadRainfallStations([record], now), []);
});

test('BIPAD-reported status fills missing thresholds only for fresh readings with a numeric level', () => {
  const rows = normalizeBipadRiverStations({
    results: [
      {
        id: 510,
        title: 'Narayani at Devghat',
        district: 'Tanahun',
        waterLevel: 4.7,
        warningLevel: 7.3,
        dangerLevel: null,
        waterLevelOn: '2026-12-18T08:55:00+05:45',
        status: 'BELOW WARNING LEVEL'
      },
      {
        id: 511,
        title: 'Narayani at Devghat old',
        district: 'Tanahun',
        waterLevel: 4.7,
        warningLevel: null,
        dangerLevel: null,
        waterLevelOn: '2026-12-18T08:00:00+05:45',
        status: 'DANGER LEVEL'
      },
      {
        id: 512,
        title: 'Narayani at Devghat missing value',
        district: 'Tanahun',
        waterLevel: null,
        warningLevel: null,
        dangerLevel: null,
        waterLevelOn: '2026-12-18T08:55:00+05:45',
        status: 'DANGER LEVEL'
      }
    ]
  }, now);

  assert.equal(rows[0].status, 'below-warning');
  assert.equal(rows[0].statusSource, 'BIPAD-reported');
  assert.equal(rows[1].status, 'unknown');
  assert.equal(rows[2].status, 'unknown');
});

test('unknown BIPAD stations receive same-river relative comparisons without changing warning status', () => {
  const rows = normalizeBipadRiverStations({
    results: [
      {
        id: 601,
        title: 'Lower gauge with missing thresholds',
        district: 'Nuwakot',
        river: 'Trishuli',
        point: { type: 'Point', coordinates: [85.16, 27.90] },
        waterLevel: 2,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 604,
        title: 'Middle gauge with missing thresholds',
        district: 'Nuwakot',
        river: 'Trishuli',
        point: { type: 'Point', coordinates: [85.15, 27.90] },
        waterLevel: 3.5,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 605,
        title: 'Higher gauge with missing thresholds',
        district: 'Nuwakot',
        river: 'Trishuli',
        point: { type: 'Point', coordinates: [85.14, 27.90] },
        waterLevel: 5,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 602,
        title: 'Lower reference gauge',
        district: 'Nuwakot',
        river: 'Trishuli',
        point: { type: 'Point', coordinates: [85.12, 27.88] },
        waterLevel: 3,
        warningLevel: 2.5,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 606,
        title: 'Upper reference gauge',
        district: 'Nuwakot',
        river: 'Trishuli',
        point: { type: 'Point', coordinates: [85.11, 27.88] },
        waterLevel: 4.2,
        warningLevel: 2.5,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 603,
        title: 'Other river gauge',
        district: 'Nuwakot',
        river: 'Seti',
        point: { type: 'Point', coordinates: [85.14, 27.89] },
        waterLevel: 3,
        warningLevel: 2.5,
        dangerLevel: 4,
        waterLevelOn: '2026-12-18T08:55:00+05:45'
      }
    ]
  }, now);

  assert.equal(rows[0].status, 'unknown');
  assert.deepEqual(rows[0].relativeComparison, { relation: 'lower', peerCount: 2 });
  assert.equal(rows[1].status, 'unknown');
  assert.deepEqual(rows[1].relativeComparison, { relation: 'within', peerCount: 2 });
  assert.equal(rows[2].status, 'unknown');
  assert.deepEqual(rows[2].relativeComparison, { relation: 'higher', peerCount: 2 });
});

test('BIPAD rainfall uses the hourly interval and observed time', () => {
  const rows = normalizeBipadRainfallStations({
    results: [{
      title: 'Rain gauge at Ichchhakamana',
      district: 'Chitwan',
      measuredOn: '2026-12-18T08:55:00+05:45',
      averages: [
        { interval: 1, value: '8.5' },
        { interval: 24, value: '20.0' }
      ]
    }]
  }, now);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].district, 'Chitwan');
  assert.equal(rows[0].value, 8.5);
  assert.equal(rows[0].current, true);
  assert.equal(rows[0].unit, 'mm / 1h');
});

test('BIPAD rainfall alert classification uses only the hourly source status', () => {
  const rows = normalizeBipadRainfallStations({
    results: [{
      title: 'Rain gauge',
      district: 'Chitwan',
      measuredOn: '2026-12-18T08:55:00+05:45',
      averages: [
        { interval: 1, value: '8.5', status: { warning: true } },
        { interval: 24, value: '20.0', status: { danger: true } }
      ]
    }]
  }, now);

  assert.equal(rows[0].status, 'warning');
  assert.equal(rows[0].statusSource, 'BIPAD-reported');
});

test('flood alert builder uses only fresh source data and published river thresholds', () => {
  const at = Date.parse('2026-12-19T10:00:00Z');
  const fresh = new Date(at).toISOString();
  const source = (stations) => ({ generatedAt: fresh, source: 'DHM test source', sourceUrl: 'https://dhm.gov.np/test', stations });
  const snapshot = buildFloodAlerts({
    dhmRiver: source([
      { id: 'warn', name: 'Warning gauge', district: 'Nuwakot', level: 3.2, warningLevel: 3, dangerLevel: 4, observedAt: fresh },
      { id: 'danger', name: 'Danger gauge', district: 'Rasuwa', level: 4.2, warningLevel: 3, dangerLevel: 4, observedAt: fresh },
      { id: 'stale', name: 'Stale gauge', district: 'Nuwakot', level: 5, warningLevel: 3, dangerLevel: 4, observedAt: '2026-12-19T09:00:00Z' },
      { id: 'unknown', name: 'Unknown gauge', district: 'Nuwakot', level: 5, warningLevel: null, dangerLevel: null, observedAt: fresh }
    ]),
    dhmRainfall: source([
      { id: 'rain', name: 'Rain gauge', district: 'Chitwan', value: 12, unit: 'mm', status: 'warning', current: true, observedAt: fresh },
      { id: 'unclassified', name: 'Unclassified rain gauge', district: 'Chitwan', value: 50, unit: 'mm', status: 'unknown', current: true, observedAt: fresh }
    ]),
    bipadRainfall: {
      ...source([
        { id: 'stale-feed-rain', name: 'Stale feed rain gauge', district: 'Chitwan', value: 80, unit: 'mm', status: 'danger', statusSource: 'BIPAD-reported', current: true, observedAt: fresh }
      ]),
      generatedAt: '2026-12-19T09:00:00Z'
    }
  }, at);

  assert.deepEqual(snapshot.activeAlerts.map((alert) => alert.level), ['warning', 'danger', 'warning']);
  assert.deepEqual(snapshot.activeAlerts.map((alert) => alert.sourceKind), ['generated', 'generated', 'generated']);
  assert.equal(snapshot.monitoredCount, 3);
  assert.equal(snapshot.currentLevel, 'danger');
  assert.equal(snapshot.checkedSources.bipadRainfall, false);
});

test('flood alert builder distinguishes BIPAD-reported statuses and verified reports', () => {
  const at = Date.parse('2026-12-19T10:00:00Z');
  const fresh = new Date(at).toISOString();
  const snapshot = buildFloodAlerts({
    bipadRiver: {
      generatedAt: fresh,
      source: 'BIPAD river observations',
      sourceUrl: 'https://bipadportal.gov.np/api/v1/river-stations/',
      stations: [{
        id: 'bipad-river',
        name: 'BIPAD gauge',
        district: 'Bardiya',
        level: 5,
        warningLevel: null,
        dangerLevel: null,
        status: 'danger',
        statusSource: 'BIPAD-reported',
        observedAt: fresh
      }]
    },
    bipadAlerts: {
      generatedAt: fresh,
      source: 'Verified BIPAD alerts',
      sourceUrl: 'https://bipadportal.gov.np/api/v1/alert/',
      alerts: [{
        id: 'report-1',
        title: 'Verified flood report',
        district: 'Bardiya',
        observedAt: fresh,
        active: true
      }]
    }
  }, at);

  assert.deepEqual(snapshot.activeAlerts.map((alert) => alert.sourceKind), ['official', 'official']);
  assert.equal(snapshot.activeAlerts.find((alert) => alert.sourceKey === 'bipadAlerts').level, 'watch');
  assert.equal(snapshot.currentLevel, 'danger');
});

test('flood notifications only trigger for newly active alerts from previously checked sources', () => {
  const activeAlerts = [
    { id: 'dhmRiver:gauge:warning', sourceKey: 'dhmRiver' },
    { id: 'dhmRiver:gauge:danger', sourceKey: 'dhmRiver' },
    { id: 'bipadAlerts:new-report:watch', sourceKey: 'bipadAlerts' }
  ];
  const checkedSources = { dhmRiver: true, bipadAlerts: false };
  const knownActive = new Map([
    ['dhmRiver', new Set(['dhmRiver:gauge:warning'])]
  ]);

  assert.deepEqual(
    findNewActiveAlerts(activeAlerts, checkedSources, knownActive).map((alert) => alert.id),
    ['dhmRiver:gauge:danger']
  );
});

test('BIPAD latest rain-station readings map using GeoJSON location and interval averages', () => {
  const rows = normalizeBipadRainfallStations({
    results: [
      {
        id: 88,
        station: 88,
        title: 'AWS station',
        district: 999,
        point: { type: 'Point', coordinates: [84.57, 27.74] },
        measuredOn: '2026-12-18T08:55:00+05:45',
        averages: [{ interval: 1, value: '6.25' }]
      },
      {
        id: 89,
        title: 'Bardiya rain gauge',
        district: 999,
        point: { type: 'Point', coordinates: [81.7, 28.35] },
        measuredOn: '2026-12-18T08:55:00+05:45',
        averages: [{ interval: 1, value: '4.5' }]
      }
    ]
  }, now);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].district, 'Chitwan');
  assert.equal(rows[0].value, 6.25);
  assert.equal(rows[0].current, true);
  assert.equal(rows[1].district, 'Bardiya');
  assert.equal(rows[1].value, 4.5);
});

test('BIPAD flood reports require verification, a Nepal district, and current timestamps', () => {
  const alerts = normalizeBipadAlerts({
    results: [
      {
        id: 1,
        title: 'Flood warning for Bidur',
        referenceType: 'river',
        district: 'Nuwakot',
        verified: true,
        startedOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 5,
        title: 'River flooding reported near Gulariya',
        referenceType: 'river',
        district: 70,
        point: { type: 'Point', coordinates: [81.7, 28.35] },
        verified: true,
        startedOn: '2026-12-18T08:55:00+05:45',
        affectedSettlements: ['Gulariya', 'Rajapur']
      },
      {
        id: 6,
        title: 'Flood report in Bardiya',
        referenceType: 'river',
        district: 'Bardiya',
        verified: true,
        active: false,
        startedOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 7,
        title: 'Ongoing river flood in Bardiya',
        referenceType: 'river',
        district: 'Bardiya',
        verified: true,
        status: 'active',
        startedOn: '2026-12-17T00:00:00+05:45'
      },
      {
        id: 2,
        title: 'Flood warning in Rasuwa',
        referenceType: 'river',
        district: 'Rasuwa',
        verified: false,
        startedOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 3,
        title: 'Earthquake update for Nuwakot',
        referenceType: 'earthquake',
        district: 'Nuwakot',
        verified: true,
        startedOn: '2026-12-18T08:55:00+05:45'
      },
      {
        id: 4,
        title: 'Old flood warning for Rasuwa',
        referenceType: 'river',
        district: 'Rasuwa',
        verified: true,
        startedOn: '2026-12-17T08:55:00+05:45'
      }
    ]
  }, now);

  assert.equal(alerts.length, 3);
  assert.equal(alerts[0].id, '1');
  assert.equal(alerts[0].district, 'Nuwakot');
  assert.equal(alerts[1].district, 'Bardiya');
  assert.deepEqual(alerts[1].affectedSettlements, ['Gulariya', 'Rajapur']);
  assert.equal(alerts[2].id, '7');
  assert.equal(alerts[2].active, true);
});
