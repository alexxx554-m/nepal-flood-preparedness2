# Sajag Nepal | सजग नेपाल

A bilingual (English and Nepali) flood-preparedness website prototype for Nepal. It is designed to make alerts, source information, update times and practical safety steps easy to understand on desktop and mobile.

## Map and weather

The map uses Leaflet and OpenStreetMap tiles to show river features and approximate reference points for the five currently selectable Terai districts. District points are not gauge stations, flood boundaries or current risk classifications. OpenStreetMap features are not live river-level data. Map tiles require an internet connection.

The weather panel links directly to the Department of Hydrology and Meteorology (DHM). It does not yet display current forecasts inside this site: no official DHM machine-readable feed has been verified or connected. Do not treat the base map, district points or weather link as a flood warning. Official hazard zones, river gauges and weather data should be added only from verified sources and with clear timestamps and coverage.

## Current status

This is an early prototype, **not an operational warning service**. It does not currently receive live flood, rainfall or river-gauge data. The site explicitly displays that live monitoring is not connected; it does not invent readings or imply that an area is safe. Confirm warnings with the Department of Hydrology and Meteorology (DHM) and local authorities.

The monitoring panel can poll a configured HTTPS JSON feed every minute. Before enabling it for public use, the feed must be confirmed as official and maintained, its coverage and update frequency must be understood, and alert wording and evacuations must be reviewed with local disaster-management authorities and Nepali speakers. A browser feed also needs CORS support; a trusted server-side integration is preferable for production.

## Run locally

Open `index.html` in a browser, or serve this directory with any static HTTP server. The English/Nepali switch and preparedness guidance work without a backend. With `config.js` unchanged, the monitoring panel remains clearly marked as not connected.

## Monitoring feed contract

Set `feedUrl` in `config.js` only after a trusted provider and endpoint have been approved. The endpoint must use HTTPS, allow this site's origin, return JSON, and use ISO 8601 timestamps with timezone information. Example response shape (illustrative only; these are not real alerts or readings):

```json
{
  "sourceName": "Official source name",
  "updatedAt": "2026-01-01T10:00:00+05:45",
  "alerts": [
    {
      "id": "unique-alert-id",
      "locationEn": "District or local area",
      "locationNe": "स्थानीय क्षेत्र",
      "level": "warning",
      "issuedAt": "2026-01-01T09:55:00+05:45",
      "instructionEn": "Verified action from the responsible authority.",
      "instructionNe": "सम्बन्धित निकायबाट पुष्टि गरिएको निर्देशन।",
      "sourceUrl": "https://official.example/alert"
    }
  ]
}
```

Supported alert levels are `advisory`, `warning` and `emergency`. The interface rejects malformed data, hides alerts when feed data is older than the configured freshness limit (30 minutes by default), shows source and timestamps, and checks for updates every minute. **The freshness threshold is a technical safeguard, not evidence that the upstream information is accurate or complete.** The source owner must define and monitor operational freshness and coverage.

Do not treat this public client-side feed check as source authentication. Production should use a reviewed backend adapter that validates the provider, timestamps, geographic coverage and alert lifecycle; records update failures; and supports authorized corrections and expiry. Never publish an evacuation route, shelter or emergency number until a responsible local authority has verified it.

## Files

- `index.html` — accessible site structure and English/Nepali content hooks
- `styles.css` — responsive visual design
- `app.js` — language switch, district filter and fail-closed feed display
- `config.js` — monitoring feed configuration (disabled by default)
