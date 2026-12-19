(() => {
  const MAX_AGE_MS = 30 * 60 * 1000;
  const HISTORY_AGE_MS = 24 * 60 * 60 * 1000;

  function isFresh(timestamp, now, maxAge = MAX_AGE_MS) {
    if (typeof timestamp !== 'string') return false;
    const observed = Date.parse(timestamp);
    const age = now - observed;
    return Number.isFinite(observed) && age >= 0 && age <= maxAge;
  }

  function feedIsFresh(feed, now) {
    return Boolean(feed && isFresh(feed.generatedAt, now));
  }

  function thresholdStatus(station) {
    if (
      !Number.isFinite(station.level) ||
      !Number.isFinite(station.warningLevel) ||
      !Number.isFinite(station.dangerLevel) ||
      station.dangerLevel < station.warningLevel
    ) return 'unknown';
    return station.level >= station.dangerLevel
      ? 'danger'
      : station.level >= station.warningLevel
        ? 'warning'
        : 'below-warning';
  }

  function makeStationAlert(sourceKey, station, level, sourceKind, feed, reading, unit, description, now) {
    if (!station.name || !station.district || !isFresh(station.observedAt, now)) return null;
    const id = `${sourceKey}:${station.id || station.name}:${level}`;
    return {
      id,
      sourceKey,
      name: station.name,
      district: station.district,
      river: station.river || '',
      level,
      sourceKind,
      source: feed.source,
      reading,
      unit,
      observedAt: station.observedAt,
      active: true,
      description,
      sourceUrl: feed.sourceUrl
    };
  }

  function buildFloodAlerts(feeds, now = Date.now()) {
    const alerts = [];
    const checkedSources = {};
    let monitoredCount = 0;
    for (const [sourceKey, feed] of Object.entries(feeds)) {
      checkedSources[sourceKey] = feedIsFresh(feed, now);
    }

    const addRiverStations = (sourceKey, feed, officialStatusesOnly = false) => {
      if (!checkedSources[sourceKey]) return;
      for (const station of feed.stations) {
        if (!isFresh(station.observedAt, now) || !station.name || !station.district || !Number.isFinite(station.level)) continue;
        const calculated = thresholdStatus(station);
        const status = officialStatusesOnly && calculated === 'unknown'
          ? station.statusSource === 'BIPAD-reported' && ['warning', 'danger', 'below-warning'].includes(station.status)
            ? station.status
            : 'unknown'
          : calculated;
        if (status === 'unknown') continue;
        monitoredCount += 1;
        if (status === 'warning' || status === 'danger') {
          const sourceKind = officialStatusesOnly && station.statusSource === 'BIPAD-reported'
            ? 'official'
            : 'generated';
          const description = sourceKind === 'official'
            ? 'alertSourceReportedRiverStatus'
            : 'alertThresholdRiskDescription';
          const alert = makeStationAlert(
            sourceKey,
            station,
            status,
            sourceKind,
            feed,
            station.level,
            station.unit || '',
            description,
            now
          );
          if (alert) alerts.push(alert);
        }
      }
    };

    addRiverStations('dhmRiver', feeds.dhmRiver);
    addRiverStations('bipadRiver', feeds.bipadRiver, true);

    const addRainfallStations = (sourceKey, feed) => {
      if (!checkedSources[sourceKey]) return;
      for (const station of feed.stations) {
        if (
          !station.current ||
          !Number.isFinite(station.value) ||
          !isFresh(station.observedAt, now) ||
          !station.name ||
          !station.district
        ) continue;
        if (station.status === 'below-warning' &&
          (sourceKey !== 'bipadRainfall' || station.statusSource === 'BIPAD-reported')) {
          monitoredCount += 1;
          continue;
        }
        if (!['warning', 'danger'].includes(station.status)) continue;
        if (sourceKey === 'bipadRainfall' && station.statusSource !== 'BIPAD-reported') continue;
        monitoredCount += 1;
        const alert = makeStationAlert(
          sourceKey,
          station,
          station.status,
          'generated',
          feed,
          station.value,
          station.unit || '',
          'alertRainfallRiskDescription',
          now
        );
        if (alert) alerts.push(alert);
      }
    };

    addRainfallStations('dhmRainfall', feeds.dhmRainfall);
    addRainfallStations('bipadRainfall', feeds.bipadRainfall);

    if (checkedSources.bipadAlerts) {
      for (const alert of feeds.bipadAlerts.alerts) {
        if (
          !alert.id ||
          !alert.title ||
          !alert.district ||
          !isFresh(alert.observedAt, now, HISTORY_AGE_MS)
        ) continue;
        alerts.push({
          id: `bipadAlerts:${alert.id}:watch`,
          sourceKey: 'bipadAlerts',
          name: alert.title,
          district: alert.district,
          river: '',
          level: 'watch',
          sourceKind: 'official',
          source: feeds.bipadAlerts.source,
          reading: null,
          unit: '',
          observedAt: alert.observedAt,
          active: alert.active === true,
          description: alert.active === true ? 'alertOfficialBipadActiveReport' : 'alertOfficialBipadRecentReport',
          sourceUrl: feeds.bipadAlerts.sourceUrl
        });
        if (alert.active === true) monitoredCount += 1;
      }
    }

    alerts.sort((left, right) => Date.parse(right.observedAt) - Date.parse(left.observedAt));
    const activeAlerts = alerts.filter((alert) => alert.active);
    const levels = { normal: 0, watch: 1, warning: 2, danger: 3 };
    const currentLevel = activeAlerts.reduce((highest, alert) =>
      levels[alert.level] > levels[highest] ? alert.level : highest, 'normal');

    return { alerts, activeAlerts, checkedSources, currentLevel, monitoredCount };
  }

  function findNewActiveAlerts(activeAlerts, checkedSources, knownActiveAlerts) {
    return activeAlerts.filter((alert) =>
      checkedSources[alert.sourceKey] &&
      knownActiveAlerts.has(alert.sourceKey) &&
      !knownActiveAlerts.get(alert.sourceKey).has(alert.id)
    );
  }

  const api = { buildFloodAlerts, findNewActiveAlerts, isFresh };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.SajagFloodAlerts = api;
})();
