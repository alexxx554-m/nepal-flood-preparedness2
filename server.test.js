const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeRainfallStations, normalizeRiverStations } = require('./server');

const now = Date.parse('2026-12-18T09:00:00+05:45');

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
