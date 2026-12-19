# Sajag Nepal | सजग नेपाल

A bilingual (English and Nepali) flood-preparedness website prototype for Nepal. It is designed to make alerts, source information, update times and practical safety steps easy to understand on desktop and mobile.

## Map and monitoring

The interactive map includes all 77 district boundaries, district search/filtering, DHM river and rainfall stations, and BIPAD river stations where the source provides supported readings. River stations use round markers, DHM rainfall stations use squares, and BIPAD river stations use diamonds; source-reported danger, warning, below-warning, and unknown/stale readings have distinct colors. Markers open details including station name, district, latest observation, source, observation time, and river thresholds when supplied. OSM tiles provide the basemap and mapped rivers with attribution.

District boundary geometries are bundled from [openknowledgenp/localboundaries](https://github.com/openknowledgenp/localboundaries), based on OCHA COD-AB / Survey Department data and distributed under CC BY 4.0. The district selector and search cover all 77 districts. Station districts use a source-provided name when it matches the boundaries, otherwise coordinates are matched to the district polygons. If a district has no DHM river station, the UI may show up to three stations within 50 km of that district's map center, clearly labelled as nearby rather than in-district. Priority-area pins remain approximate references, not official flood boundaries, verified hazard classifications, or gauge readings.

The backend adapter reads DHM's public gauge catalogue at `https://dhm.gov.np/home/getAPIData/3`, which returns separate `river_watch` and `rainfall_watch` station lists with their latest observations. The previous rainfall filter endpoint returned HTTP 404 in the live Render deployment. The replacement endpoint is used by other current integrations, but **the official host could not be reached from this development environment to verify the live response**. Confirm its response and freshness in the deployed service before relying on any displayed data.

The site queries BIPAD's latest river-station (`/api/v1/river-stations/?latest=true`) and rain-station (`/api/v1/rain-stations/?latest=true`) catalogues plus its verified-alert API through separate same-origin proxy routes. `latest=true` means the latest record available for a station, not necessarily a recent observation. River data older than 30 minutes or without a timestamp/value is excluded from the active BIPAD feed. BIPAD station district IDs are resolved from station coordinates against the bundled district boundaries when a recognized district name is not supplied. BIPAD readings remain separate from DHM. River levels use fresh published thresholds when available; a fresh reading with missing thresholds may use BIPAD's explicit status, which is labelled as BIPAD-reported and never treated as proof of safety. Relative comparisons against gauges on the same named river remain context only, not warnings. Rainfall uses the API's 1-hour average. Flood-related reports are included only when BIPAD marks them verified, they are recent (24 hours), active, and can be assigned to a Nepal district. Affected settlements are shown only when named by the source; otherwise the UI says they were not reported. No returned report does not mean no incident occurred. The public BIPAD host could not be reached from this development environment, so endpoint parameters and response-field mappings still need confirmation from the deployed host.

The Emergency Support directory reads official emergency contact numbers from `data/emergency-contacts.json`. Numbers link directly to the phone dialer, and each entry links to its listed source. Availability may vary by location; users should contact official services directly.

## Community incident reports

Community reports are submitted to the same-origin Node server and stored in a private directory outside the public static-file tree. The default local directory is `.community-data/`, which is excluded from Git. Reports are public in the site, start as **Unverified**, and are never treated as official DHM or BIPAD warnings. Reporter names are optional; the form asks submitters to acknowledge that report details, location and any photo may be displayed publicly. Submissions are size-limited, rate-limited, validated on the server, and photos are limited to JPEG/PNG with metadata removed.

The default storage is local filesystem storage: it survives browser refreshes and server restarts on the same persistent filesystem, but the Render free service uses an ephemeral filesystem. To retain reports across Render redeploys or instance replacement, provision a persistent disk and set `SAJAG_DATA_DIR` to its private mount path. The current Render Blueprint does not provision paid storage automatically. The server ignores client-supplied statuses and always saves new reports as Unverified; no moderation UI or status-edit API is included. Add an authenticated moderation workflow before using verified states operationally.

River markers are classified only when an observation has a timestamp within 30 minutes and the DHM response contains valid warning and danger thresholds. District monitoring lists all DHM river stations assigned to the selected district with reading, thresholds, timestamp and coordinates. If none are assigned, it may show the nearest three within 50 km of the district's map center and labels them as nearby. DHM threshold crossings displayed by the site are calculated from DHM gauge readings; they are not a separate DHM bulletin/alert feed, so users must check DHM bulletins directly. Rainfall markers show a source-reported classification only when one is provided; absent classification stays unknown. Statuses mean:

- **Danger / warning:** the reported water level meets or exceeds the corresponding DHM station threshold.
- **Below warning:** the reported level is under its DHM warning threshold. This does **not** mean the wider area is safe.
- **Unknown:** reading, timestamp or thresholds are missing, invalid or stale. No risk status is inferred.

Rainfall readings are displayed only when the station provides a timestamped value no older than 30 minutes. River stations with stale or missing observations remain identifiable as unknown, and old observation times are explicitly labelled outdated; stale rainfall values are hidden. Times are generated from the source timestamps and the server clock, not a hardcoded calendar date. These are station observations, not weather forecasts. The DHM link remains available for official forecasts and bulletins. No data does not mean no rain or no flood risk.

The 30-minute display cutoff is a conservative software default, not an official DHM freshness guarantee. Before operational use, verify station update frequency, coverage, threshold units, response schema, location labels, data terms and local-language interpretation with DHM and local disaster-management officials. This prototype is not an emergency service and does not provide authoritative safe-area boundaries.

## Current status

This is an early prototype, **not an operational warning service**. Server-side DHM and BIPAD connectors are implemented, but the official hosts could not be reached from this development environment, so live readings and data freshness have not yet been verified. Each source fails independently; unverified, unmatched, missing or stale data is not displayed as a current status. The site does not infer a safe area from missing data or below-threshold gauge readings. Confirm warnings with DHM, BIPAD and local authorities.

## Run locally / in Codespaces

Use Node.js 18 or newer; no npm dependencies are required:

```sh
node server.js
```

In Codespaces, forward port `8000` and open the forwarded site. The same-origin backend requests DHM and BIPAD data, avoiding browser CORS restrictions. If an official source is unreachable or returns an unrecognized response, that source shows no current status instead of guessed data. Opening `index.html` through a static server will not provide the monitoring API routes.

The page checks the feeds every minute while visible and checks again when brought back to the foreground; **this is polling, not a guaranteed real-time emergency alert service**. New readings can only appear after DHM or BIPAD publishes them, so more frequent checks cannot speed up the source itself. A public deployment needs a persistent, monitored backend, feed-health monitoring, official review, coverage validation and an independently tested alert/notification process.

The hydrology observation API may require credentials; this project does not call it or include credentials. Never place API keys or secrets in `config.js` or other browser-served files.

## Deploy to Render

The `render.yaml` Blueprint config creates a free Node web service that runs `node server.js`. To deploy, sign in to Render, create a new Blueprint from this GitHub repository, review the service, and approve creation. Render will provide the public URL; later pushes to `main` can redeploy the service. Free services may spin down while idle, so this setup is for a prototype and must not be relied on for emergency alerts. DHM and BIPAD live feed responses still need verification.

The GitHub Actions workflow `.github/workflows/deploy.yml` creates a `production` deployment record and triggers Render. After creating the Render service, copy its deploy hook into the repository Actions secret `RENDER_DEPLOY_HOOK`; optionally set the Actions variable `SITE_URL` to the Render URL. Then run **Actions → Deploy Sajag Nepal → Run workflow**. The workflow is manual until the Render hook is configured.

## Files

- `index.html` — accessible site structure and English/Nepali content hooks
- `styles.css` — responsive visual design
- `app.js` — language switch, map markers, monitoring status and browser flood notifications
- `flood-alerts.js` — fresh-reading alert classification and active/recent alert state
- `config.js` — same-origin monitoring API paths and polling interval
- `server.js` — static server, private community-report storage, district matching and fixed-host DHM/BIPAD proxies with strict parsing
- `data/emergency-contacts.json` — bilingual emergency service numbers, verification dates and source URLs
- `data/hospitals.json` — locally bundled hospital contact directory shown in the Health Facilities dialog
- `server.test.js` — offline tests for district boundaries, monitoring freshness, verified reports and flood alert classification
- `render.yaml` — Render Blueprint for the free prototype web service
- `.github/workflows/deploy.yml` — manually triggered Render deployment recorded in GitHub
