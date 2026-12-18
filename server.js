const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8000;
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024;
const MAX_OBSERVATION_AGE_MS = 30 * 60 * 1000;
const RIVER_URL = 'https://www.dhm.gov.np/frontend_dhm/site/getRiverWatchFilter';
const RAINFALL_URL = 'https://www.dhm.gov.np/frontend_dhm/hydrology/getRainfallFilter';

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
  const data = payload && payload.data;
  if (Array.isArray(data)) return data.flatMap((entry) => Array.isArray(entry) ? entry : [entry]);
  if (!data || typeof data !== 'object') return [];
  for (const key of ['stations', 'results', '0']) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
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
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    let status = 'unknown';

    if (
      level !== null &&
      warningLevel !== null &&
      dangerLevel !== null &&
      dangerLevel >= warningLevel &&
      age >= 0 &&
      age <= MAX_OBSERVATION_AGE_MS
    ) {
      status = level >= dangerLevel ? 'danger' : level >= warningLevel ? 'warning' : 'below-warning';
    }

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

function normalizeRainfallStations(payload, now = Date.now()) {
  const rows = rowsFrom(payload);
  if (!rows.length) throw new Error('DHM rainfall response contained no station list');

  return rows.slice(0, 1000).flatMap((station) => {
    if (!station || typeof station !== 'object') return [];
    const lat = numberOrNull(station.latitude ?? station.lat);
    const lon = numberOrNull(station.longitude ?? station.lon ?? station.lng);
    if (lat === null || lon === null || lat < 26 || lat > 31.5 || lon < 80 || lon > 89.5) return [];
    const observedAt = dateOrNull(station.datetime ?? station.timestamp ?? station.updated_at ?? station.recorded_at);
    const age = observedAt ? now - Date.parse(observedAt) : Infinity;
    const value = numberOrNull(station.value ?? station.rainfall ?? station.rainfall_mm);
    const unit = String(station.unit ?? station.units ?? 'mm');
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
      current: value !== null && observedAt !== null && age >= 0 && age <= MAX_OBSERVATION_AGE_MS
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
  const body = new URLSearchParams({ type: '1', 'map-value': '7' });
  const payload = await fetchOfficialJson(RIVER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Referer: 'https://www.dhm.gov.np/hydrology/river-watch'
    },
    body
  });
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
  const payload = await fetchOfficialJson(RAINFALL_URL);
  return {
    source: 'Department of Hydrology and Meteorology (DHM) Rainfall Watch',
    sourceUrl: 'https://hydrology.gov.np/#/rainfall_watch',
    generatedAt: new Date().toISOString(),
    freshnessLimitMinutes: MAX_OBSERVATION_AGE_MS / 60000,
    stations: normalizeRainfallStations(payload)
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

  if (pathname === '/api/river-stations' || pathname === '/api/rainfall-stations') {
    if (request.method !== 'GET') {
      sendJson(response, 405, { error: 'method_not_allowed' });
      return;
    }
    try {
      const data = pathname === '/api/river-stations'
        ? await getRiverStations()
        : await getRainfallStations();
      sendJson(response, 200, data);
    } catch (error) {
      console.error(`DHM request failed for ${pathname}:`, error);
      sendJson(response, 502, {
        error: 'official_source_unavailable',
        message: 'DHM data could not be verified. No current risk or safe status is available.'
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

module.exports = { normalizeRiverStations, normalizeRainfallStations, server };
