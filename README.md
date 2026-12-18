# Sajag Nepal | सजग नेपाल

A bilingual (English and Nepali) flood-preparedness website prototype for Nepal. It is designed to make alerts, source information, update times and practical safety steps easy to understand on desktop and mobile.

## Map and monitoring

The map uses Leaflet and OpenStreetMap tiles and now focuses on the seven community-priority districts and locations supplied for this prototype: Rasuwa (Rasuwagadhi, Timure and Syafrubesi), Nuwakot (Bidur, Belkotgadhi and Trishuli settlements), Dhading (Galchhi, Gajuri and Benighat-Rorang), Gorkha (Gandaki and Shahid Lakhan), Chitwan (Ichchhakamana and downstream settlements), Tanahun (Devghat and Aanbukhaireni), and East Nawalparasi (downstream Narayani settlements).

The map pins for these places are approximate visual references, not official flood boundaries, verified hazard classifications, or DHM gauge readings. Broad river corridors and administrative areas use reference points only. The site does not label these places as currently flooded. River lines are map features, not live readings. River and rainfall station data outside these seven priority districts is filtered out; inside them, DHM stations are shown separately using the station's reported status and can be filtered by district or river.

The backend adapter targets DHM's River Watch filter endpoint (`www.dhm.gov.np/frontend_dhm/site/getRiverWatchFilter`) and rainfall filter endpoint (`www.dhm.gov.np/frontend_dhm/hydrology/getRainfallFilter`). These URLs and the river request parameters are based on the published DHM site integration pattern, but **the official hosts could not be reached from this development environment to verify the current responses**. Treat the connector as unverified until it has been run and checked in Codespaces against the live DHM sources.

River markers are classified only when an observation has a timestamp within 30 minutes and the DHM response contains valid warning and danger thresholds. Statuses mean:

- **Danger / warning:** the reported water level meets or exceeds the corresponding DHM station threshold.
- **Below warning:** the reported level is under its DHM warning threshold. This does **not** mean the wider area is safe.
- **Unknown:** reading, timestamp or thresholds are missing, invalid or stale. No risk status is inferred.

Rainfall readings are displayed only when the station provides a timestamped value no older than 30 minutes. They are station observations, not weather forecasts. The DHM link remains available for official forecasts and bulletins. No data does not mean no rain or no flood risk.

The 30-minute display cutoff is a conservative software default, not an official DHM freshness guarantee. Before operational use, verify station update frequency, coverage, threshold units, response schema, location labels, data terms and local-language interpretation with DHM and local disaster-management officials. This prototype is not an emergency service and does not provide authoritative safe-area boundaries.

## Current status

This is an early prototype, **not an operational warning service**. A server-side DHM connector is implemented, but the official hosts could not be reached from this development environment, so live readings and data freshness have not yet been verified. If either source is unavailable or its response is unexpected, the site displays no current status. It does not infer a safe area from missing data or below-threshold gauge readings. Confirm warnings with DHM and local authorities.

## Run locally / in Codespaces

Use Node.js 18 or newer; no npm dependencies are required:

```sh
node server.js
```

In Codespaces, forward port `8000` and open the forwarded site. The same-origin backend requests DHM data, avoiding browser CORS restrictions. If either official source is unreachable or returns an unrecognized response, the site shows no current status instead of guessed data. Opening `index.html` through a static server will not provide the `/api/river-stations` or `/api/rainfall-stations` routes.

The page checks the feeds every two minutes while visible; **this is polling, not a guaranteed real-time emergency alert service**. A public deployment needs a persistent, monitored backend, feed-health monitoring, official review, coverage validation and an independently tested alert/notification process.

The hydrology observation API may require credentials; this project does not call it or include credentials. Never place API keys or secrets in `config.js` or other browser-served files.

## Deploy to Render

The `render.yaml` Blueprint config creates a free Node web service that runs `node server.js`. To deploy, sign in to Render, create a new Blueprint from this GitHub repository, review the service, and approve creation. Render will provide the public URL; later pushes to `main` can redeploy the service. Free services may spin down while idle, so this setup is for a prototype and must not be relied on for emergency alerts. DHM live feed responses also still need verification.

The GitHub Actions workflow `.github/workflows/deploy.yml` creates a `production` deployment record and triggers Render. After creating the Render service, copy its deploy hook into the repository Actions secret `RENDER_DEPLOY_HOOK`; optionally set the Actions variable `SITE_URL` to the Render URL. Then run **Actions → Deploy Sajag Nepal → Run workflow**. The workflow is manual until the Render hook is configured.

## Files

- `index.html` — accessible site structure and English/Nepali content hooks
- `styles.css` — responsive visual design
- `app.js` — language switch, map markers, monitoring status and freshness handling
- `config.js` — same-origin monitoring API paths and polling interval
- `server.js` — static server and fixed-host DHM proxy with strict parsing
- `server.test.js` — offline tests for threshold, stale and incomplete station data
- `render.yaml` — Render Blueprint for the free prototype web service
- `.github/workflows/deploy.yml` — manually triggered Render deployment recorded in GitHub
