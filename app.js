(() => {
  const config = window.SAJAG_CONFIG || {};
  const feedUrl = typeof config.feedUrl === 'string' ? config.feedUrl.trim() : '';
  const pollIntervalMs = Number.isFinite(config.pollIntervalMs) ? Math.max(config.pollIntervalMs, 15000) : 60000;
  const staleAfterMs = Number.isFinite(config.staleAfterMs) ? Math.max(config.staleAfterMs, 60000) : 30 * 60 * 1000;
  const strings = {
    en: {
      prototypeBanner: 'Prototype — official live monitoring is not connected yet.', brandTag: 'Flood readiness, made clear', prepareLink: 'Prepare', sourcesLink: 'Information sources', eyebrow: 'FLOOD INFORMATION FOR YOUR COMMUNITY', headline: 'Know what to do.<br><span>Stay one step ahead.</span>', introText: 'Straightforward updates and practical guidance for you and the people around you.', locationLabel: 'Choose your district', chooseDistrict: 'Select a district', locationHelp: 'Choose a district to see relevant updates when a trusted feed is connected.', monitorEyebrow: 'LOCAL MONITORING', monitorTitle: 'Flood alerts & river updates', notConnected: 'Not connected', stale: 'Update is old', connected: 'Feed connected', feedUnavailableTitle: 'Live information is not available yet', feedUnavailableText: 'This site is not connected to an official monitoring feed. Check the Department of Hydrology and Meteorology for current information.', refreshCopy: 'Automatic checks begin when a trusted feed is configured.', checkNow: 'Check now', checking: 'Checking…', trustOneTitle: 'Trusted sources', trustOneText: 'Warnings should come from verified authorities.', trustTwoTitle: 'Clear timing', trustTwoText: 'Every update needs an issue time and source.', trustThreeTitle: 'Useful actions', trustThreeText: 'Simple steps, not technical language.', prepareEyebrow: 'A FEW STEPS CAN MAKE A DIFFERENCE', prepareTitle: 'Be ready before water rises', prepareIntro: 'Use this as general guidance. Follow local authorities for instructions specific to your area.', stepOne: 'BEFORE FLOODING', cardOneTitle: 'Prepare essentials', cardOneText: 'Keep drinking water, essential medicines, a torch, charged phone and important documents together in a waterproof bag.', stepTwo: 'IF A WARNING IS ISSUED', cardTwoTitle: 'Plan where to go', cardTwoText: 'Agree on a safe meeting place and route with your household. Check on children, older people and anyone needing assistance.', stepThree: 'IF WATER IS RISING', cardThreeTitle: 'Move to safer ground', cardThreeText: 'Move away from rivers and rising water. Never walk, swim or drive through floodwater. Follow official evacuation instructions.', officialTitle: 'For official weather and flood information', officialText: "Check updates from Nepal's Department of Hydrology and Meteorology (DHM).", visitDhm: 'Visit DHM website', footerDisclaimer: 'Prototype for preparedness information. Not an emergency service. When in immediate danger, contact local emergency services and follow local authorities.', footerNote: 'Built for clarity. Improving with community feedback.', feedErrorTitle: 'Could not reach the monitoring feed', feedErrorText: 'No current information can be shown. Please check the official source directly.', noAlertsTitle: 'No active alerts in this feed', noAlertsText: 'This only reflects the connected feed. Check its coverage and the official source for your area.', alertTitle: 'Official update for your area', area: 'Area', issued: 'Issued', source: 'Source', staleTitle: 'Monitoring data may be out of date', staleText: 'The latest feed update is older than expected. Confirm current conditions with the official source.', sourceLink: 'View source', noDistrict: 'All areas', liveRefresh: 'Checking automatically every minute.', invalidDataTitle: 'Monitoring feed data could not be verified', invalidDataText: 'The feed response was incomplete or invalid. No alert has been published.', advisory: 'Advisory', warning: 'Warning', emergency: 'Emergency'
    },
    ne: {
      prototypeBanner: 'प्रोटोटाइप — आधिकारिक प्रत्यक्ष निगरानी अझै जोडिएको छैन।', brandTag: 'बाढीको तयारी, सजिलो जानकारी', prepareLink: 'तयारी', sourcesLink: 'सूचनाका स्रोत', eyebrow: 'तपाईंको समुदायका लागि बाढीसम्बन्धी जानकारी', headline: 'के गर्ने थाहा पाउनुहोस्।<br><span>समयमै तयारी गर्नुहोस्।</span>', introText: 'तपाईं र तपाईं वरपरका मानिसका लागि सरल जानकारी र उपयोगी सुझाव।', locationLabel: 'आफ्नो जिल्ला छान्नुहोस्', chooseDistrict: 'जिल्ला छान्नुहोस्', locationHelp: 'विश्वसनीय स्रोत जोडिएपछि आफ्नो जिल्लाका सूचना हेर्नुहोस्।', monitorEyebrow: 'स्थानीय निगरानी', monitorTitle: 'बाढी चेतावनी र नदीको अपडेट', notConnected: 'जडान भएको छैन', stale: 'पुरानो अपडेट', connected: 'स्रोत जोडिएको', feedUnavailableTitle: 'प्रत्यक्ष जानकारी उपलब्ध छैन', feedUnavailableText: 'यो साइट आधिकारिक निगरानी स्रोतसँग जोडिएको छैन। हालको जानकारीका लागि जल तथा मौसम विज्ञान विभाग हेर्नुहोस्।', refreshCopy: 'विश्वसनीय स्रोत जोडिएपछि स्वतः जाँच सुरु हुनेछ।', checkNow: 'अहिले जाँच्नुहोस्', checking: 'जाँच हुँदैछ…', trustOneTitle: 'विश्वसनीय स्रोत', trustOneText: 'चेतावनी आधिकारिक निकायबाट आउनुपर्छ।', trustTwoTitle: 'स्पष्ट समय', trustTwoText: 'हरेक अपडेटमा जारी समय र स्रोत हुनुपर्छ।', trustThreeTitle: 'उपयोगी कदम', trustThreeText: 'प्राविधिक भाषा होइन, सरल सुझाव।', prepareEyebrow: 'केही कदमले ठूलो फरक पार्न सक्छ', prepareTitle: 'पानी बढ्नुअघि तयार रहनुहोस्', prepareIntro: 'यी सामान्य सुझाव हुन्। आफ्नो क्षेत्रका लागि स्थानीय अधिकारीको निर्देशन पालना गर्नुहोस्।', stepOne: 'बाढी आउनुअघि', cardOneTitle: 'आवश्यक सामान तयार राख्नुहोस्', cardOneText: 'पिउने पानी, आवश्यक औषधि, टर्च, चार्ज भएको फोन र महत्त्वपूर्ण कागजात पानी नछिर्ने झोलामा राख्नुहोस्।', stepTwo: 'चेतावनी आएमा', cardTwoTitle: 'कहाँ जाने योजना बनाउनुहोस्', cardTwoText: 'परिवारसँग भेट्ने सुरक्षित ठाउँ र बाटो तय गर्नुहोस्। बालबालिका, वृद्धवृद्धा र सहयोग चाहिने व्यक्तिको ख्याल गर्नुहोस्।', stepThree: 'पानी बढ्न थालेमा', cardThreeTitle: 'सुरक्षित अग्लो ठाउँतर्फ जानुहोस्', cardThreeText: 'नदी र बढ्दो पानीबाट टाढा जानुहोस्। बाढीको पानीमा कहिल्यै नहिँड्नुहोस्, नपौडिनुहोस् वा गाडी नचलाउनुहोस्। आधिकारिक निर्देशन पालना गर्नुहोस्।', officialTitle: 'आधिकारिक मौसम तथा बाढीसम्बन्धी जानकारी', officialText: 'जल तथा मौसम विज्ञान विभाग (DHM) का अपडेट हेर्नुहोस्।', visitDhm: 'DHM वेबसाइट हेर्नुहोस्', footerDisclaimer: 'तयारीसम्बन्धी जानकारीको प्रोटोटाइप। यो आपत्कालीन सेवा होइन। तत्काल खतरा भए स्थानीय आपत्कालीन सेवामा सम्पर्क गर्नुहोस् र अधिकारीको निर्देशन पालना गर्नुहोस्।', footerNote: 'स्पष्ट जानकारीका लागि बनाइएको। समुदायको सुझावअनुसार सुधार हुँदैछ।', feedErrorTitle: 'निगरानी स्रोतमा जोडिन सकिएन', feedErrorText: 'हालको जानकारी देखाउन सकिएन। कृपया आधिकारिक स्रोतबाट जाँच गर्नुहोस्।', noAlertsTitle: 'यस स्रोतमा सक्रिय चेतावनी छैन', noAlertsText: 'यो जानकारी जोडिएको स्रोतमा मात्र आधारित छ। आफ्नो क्षेत्रको आधिकारिक स्रोत र यसको कभरेज जाँच गर्नुहोस्।', alertTitle: 'तपाईंको क्षेत्रका लागि आधिकारिक सूचना', area: 'क्षेत्र', issued: 'जारी समय', source: 'स्रोत', staleTitle: 'निगरानी जानकारी पुरानो हुन सक्छ', staleText: 'पछिल्लो अपडेट अपेक्षित समयभन्दा पुरानो छ। आधिकारिक स्रोतबाट हालको अवस्था पुष्टि गर्नुहोस्।', sourceLink: 'स्रोत हेर्नुहोस्', noDistrict: 'सबै क्षेत्र', liveRefresh: 'हरेक मिनेट स्वतः जाँच हुन्छ।', invalidDataTitle: 'निगरानी स्रोतको जानकारी जाँच गर्न सकिएन', invalidDataText: 'स्रोतबाट आएको जानकारी अपूरो वा अमान्य छ। कुनै चेतावनी प्रकाशित गरिएको छैन।', advisory: 'सल्लाह', warning: 'चेतावनी', emergency: 'आपत्कालीन'
    }
  };
  Object.assign(strings.en, {
    mapEyebrow: 'EXPLORE YOUR AREA',
    mapTitle: 'Rivers & nearby districts',
    mapRegion: 'Nepal · Terai focus',
    mapError: 'The map could not load. Check your connection or open the map in OpenStreetMap.',
    legendPin: 'Approximate district reference point',
    legendRiver: 'Rivers shown on the map',
    mapCaveat: 'Rivers are map features from OpenStreetMap, not live river readings. Pins are approximate district reference points—not flood boundaries, sensor locations or a statement of current risk.',
    openMap: 'Open larger map',
    weatherEyebrow: 'OFFICIAL WEATHER',
    weatherTitle: 'Weather from DHM',
    weatherUnavailable: 'Live district forecasts are not connected here yet.',
    weatherCopy: 'For current official weather forecasts and warnings, check Nepal’s Department of Hydrology and Meteorology (DHM) directly.',
    weatherNote: 'We’ll show updates here only after an official, reliable feed is verified.'
  });
  Object.assign(strings.ne, {
    mapEyebrow: 'आफ्नो क्षेत्र हेर्नुहोस्',
    mapTitle: 'नदी र आसपासका जिल्लाहरू',
    mapRegion: 'नेपाल · तराई क्षेत्र',
    mapError: 'नक्सा खुल्न सकेन। इन्टरनेट जाँच्नुहोस् वा OpenStreetMap मा खोल्नुहोस्।',
    legendPin: 'जिल्लाको अनुमानित सन्दर्भ स्थान',
    legendRiver: 'नक्सामा देखाइएका नदीहरू',
    mapCaveat: 'नदीहरू OpenStreetMap का नक्सा विवरण हुन्, प्रत्यक्ष नदी मापन होइनन्। पिनहरू जिल्लाका अनुमानित सन्दर्भ स्थान हुन्—बाढीको सीमा, मापन केन्द्र वा हालको जोखिमको सङ्केत होइनन्।',
    openMap: 'ठूलो नक्सा खोल्नुहोस्',
    weatherEyebrow: 'आधिकारिक मौसम',
    weatherTitle: 'जल तथा मौसम विज्ञान विभागबाट मौसम',
    weatherUnavailable: 'जिल्लागत प्रत्यक्ष मौसम पूर्वानुमान यहाँ जोडिएको छैन।',
    weatherCopy: 'हालको आधिकारिक मौसम पूर्वानुमान र चेतावनीका लागि जल तथा मौसम विज्ञान विभाग (DHM) मा हेर्नुहोस्।',
    weatherNote: 'आधिकारिक र विश्वसनीय स्रोत पुष्टि भएपछि मात्र यहाँ अपडेट देखाइनेछ।'
  });
  const districtsNe = { Bardiya: 'बर्दिया', Chitwan: 'चितवन', Rautahat: 'रौतहट', Saptari: 'सप्तरी', Sunsari: 'सुनसरी' };
  const districtLocations = {
    Bardiya: { coordinates: [28.205, 81.337], zoom: 10 },
    Chitwan: { coordinates: [27.529, 84.354], zoom: 10 },
    Rautahat: { coordinates: [26.765, 85.278], zoom: 10 },
    Saptari: { coordinates: [26.539, 86.747], zoom: 10 },
    Sunsari: { coordinates: [26.606, 87.148], zoom: 10 }
  };
  let language = 'en';
  let latestData = null;
  let requestInFlight = false;
  let districtMap = null;
  const mapMarkers = new Map();
  const $ = (selector) => document.querySelector(selector);

  function applyLanguage(next) {
    language = next;
    try { localStorage.setItem('sajag-language', language); } catch (error) { console.warn('Language preference could not be saved.', error); }
    document.documentElement.lang = language === 'ne' ? 'ne' : 'en';
    document.body.classList.toggle('lang-ne', language === 'ne');
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const value = strings[language][element.dataset.i18n];
      if (value !== undefined) element.innerHTML = value;
    });
    document.querySelectorAll('[data-language]').forEach((button) => {
      const active = button.dataset.language === language;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('#district option').forEach((option) => {
      if (option.value && districtsNe[option.value]) option.textContent = language === 'ne' ? districtsNe[option.value] : option.value;
      else option.textContent = strings[language].chooseDistrict;
    });
    updateMapLabels();
    renderData(latestData);
  }

  function selectedMapView() {
    const district = $('#district').value;
    return districtLocations[district] || { coordinates: [28.15, 84.1], zoom: 6 };
  }

  function updateMapLabels() {
    for (const [district, marker] of mapMarkers) {
      const label = language === 'ne' ? districtsNe[district] : district;
      marker.setTooltipContent(label);
      marker.setPopupContent(`<strong>${label}</strong><br>${strings[language].legendPin}`);
    }
    const view = selectedMapView();
    $('#open-map-link').href = `https://www.openstreetmap.org/#map=${view.zoom}/${view.coordinates[0]}/${view.coordinates[1]}`;
    if (districtMap) {
      districtMap.setView(view.coordinates, view.zoom, { animate: false });
    }
  }

  function initializeMap() {
    if (!window.L) {
      $('#map-error').hidden = false;
      $('#district-map').hidden = true;
      return;
    }
    try {
      districtMap = window.L.map('district-map', { scrollWheelZoom: false }).setView([28.15, 84.1], 6);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).addTo(districtMap);
      for (const [district, location] of Object.entries(districtLocations)) {
        const label = language === 'ne' ? districtsNe[district] : district;
        const marker = window.L.circleMarker(location.coordinates, {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#16745f',
          fillOpacity: 1
        }).addTo(districtMap);
        marker.bindTooltip(label, { direction: 'top', offset: [0, -7] });
        marker.bindPopup(`<strong>${label}</strong><br>${strings[language].legendPin}`);
        marker.on('click', () => {
          $('#district').value = district;
          updateMapLabels();
          renderData(latestData);
        });
        mapMarkers.set(district, marker);
      }
      districtMap.on('tileerror', () => {
        if (!districtMap._tilesLoaded) $('#map-error').hidden = false;
      });
      window.setTimeout(() => districtMap && districtMap.invalidateSize(), 0);
      updateMapLabels();
    } catch (error) {
      $('#map-error').hidden = false;
      console.error('Unable to initialize the district map:', error);
    }
  }

  function validFeed(data) {
    if (!data || typeof data.sourceName !== 'string' || !data.sourceName.trim() || !Number.isFinite(Date.parse(data.updatedAt)) || Date.parse(data.updatedAt) > Date.now() + 5 * 60 * 1000 || !Array.isArray(data.alerts) || data.alerts.length > 200) return false;
    return data.alerts.every((alert) => alert && typeof alert.id === 'string' && typeof alert.locationEn === 'string' && typeof alert.locationNe === 'string' && ['advisory', 'warning', 'emergency'].includes(alert.level) && Number.isFinite(Date.parse(alert.issuedAt)) && Date.parse(alert.issuedAt) <= Date.now() + 5 * 60 * 1000 && typeof alert.instructionEn === 'string' && typeof alert.instructionNe === 'string' && typeof alert.sourceUrl === 'string' && /^https:\/\//i.test(alert.sourceUrl));
  }

  function setConnection(state, labelKey) {
    const badge = $('#connection-state');
    badge.dataset.state = state;
    $('#connection-label').textContent = strings[language][labelKey];
  }

  function createAlert(alert, sourceName) {
    const card = document.createElement('article');
    card.className = 'alert-card';
    const level = document.createElement('span');
    level.className = `alert-level ${alert.level}`;
    level.textContent = strings[language][alert.level];
    const copy = document.createElement('div');
    copy.className = 'alert-copy';
    const title = document.createElement('h3');
    title.textContent = language === 'ne' ? alert.locationNe : alert.locationEn;
    const instruction = document.createElement('p');
    instruction.textContent = language === 'ne' ? alert.instructionNe : alert.instructionEn;
    const source = document.createElement('span');
    source.className = 'alert-source';
    source.append(`${strings[language].source}: ${sourceName} · `);
    const link = document.createElement('a');
    link.href = alert.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = strings[language].sourceLink;
    source.append(link);
    copy.append(title, instruction, source);
    const time = document.createElement('time');
    time.className = 'alert-time';
    time.dateTime = new Date(alert.issuedAt).toISOString();
    time.textContent = `${strings[language].issued}: ${new Intl.DateTimeFormat(language === 'ne' ? 'ne-NP' : 'en-NP', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(alert.issuedAt))}`;
    card.append(level, copy, time);
    return card;
  }

  function renderData(data) {
    const list = $('#alert-list');
    list.replaceChildren();
    const meta = $('#feed-meta');
    if (!feedUrl) {
      setConnection('disconnected', 'notConnected');
      $('#feed-message').textContent = strings[language].feedUnavailableTitle;
      $('#feed-description').textContent = strings[language].feedUnavailableText;
      $('#refresh-copy').textContent = strings[language].refreshCopy;
      meta.hidden = true;
      return;
    }
    if (!data) return;
    const updatedAt = new Date(data.updatedAt);
    const stale = Date.now() - updatedAt.getTime() > staleAfterMs;
    const district = $('#district').value;
    const alerts = data.alerts.filter((alert) => !district || alert.locationEn.toLowerCase().includes(district.toLowerCase()));
    setConnection(stale ? 'stale' : 'connected', stale ? 'stale' : 'connected');
    $('#feed-message').textContent = stale ? strings[language].staleTitle : alerts.length ? strings[language].alertTitle : strings[language].noAlertsTitle;
    $('#feed-description').textContent = stale ? strings[language].staleText : alerts.length ? '' : strings[language].noAlertsText;
    $('#refresh-copy').textContent = strings[language].liveRefresh;
    meta.hidden = false;
    meta.textContent = `${strings[language].source}: ${data.sourceName} · ${strings[language].issued}: ${new Intl.DateTimeFormat(language === 'ne' ? 'ne-NP' : 'en-NP', { dateStyle: 'medium', timeStyle: 'short' }).format(updatedAt)}`;
    if (!stale) alerts.forEach((alert) => list.append(createAlert(alert, data.sourceName)));
  }

  async function checkFeed() {
    if (!feedUrl || requestInFlight) { renderData(latestData); return; }
    requestInFlight = true;
    const button = $('#refresh-button');
    button.disabled = true;
    $('#refresh-copy').textContent = strings[language].checking;
    try {
      const response = await fetch(feedUrl, { cache: 'no-store', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Feed request failed: ${response.status}`);
      const data = await response.json();
      if (!validFeed(data)) {
        latestData = null;
        setConnection('error', 'notConnected');
        $('#feed-message').textContent = strings[language].invalidDataTitle;
        $('#feed-description').textContent = strings[language].invalidDataText;
        $('#alert-list').replaceChildren();
        $('#feed-meta').hidden = true;
        return;
      }
      latestData = data;
      renderData(latestData);
    } catch (error) {
      latestData = null;
      setConnection('error', 'notConnected');
      $('#feed-message').textContent = strings[language].feedErrorTitle;
      $('#feed-description').textContent = strings[language].feedErrorText;
      $('#alert-list').replaceChildren();
      $('#feed-meta').hidden = true;
      $('#refresh-copy').textContent = strings[language].refreshCopy;
      console.error('Unable to load flood monitoring feed:', error);
    } finally {
      requestInFlight = false;
      button.disabled = false;
    }
  }

  try { language = localStorage.getItem('sajag-language') === 'ne' ? 'ne' : 'en'; } catch (error) { console.warn('Saved language preference could not be read.', error); }
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => applyLanguage(button.dataset.language)));
  $('#refresh-button').addEventListener('click', checkFeed);
  $('#district').addEventListener('change', () => {
    updateMapLabels();
    renderData(latestData);
  });
  applyLanguage(language);
  initializeMap();
  if (feedUrl) {
    if (!/^https:\/\//i.test(feedUrl)) {
      setConnection('error', 'notConnected');
      $('#feed-message').textContent = strings[language].invalidDataTitle;
      $('#feed-description').textContent = strings[language].invalidDataText;
      console.error('Flood monitoring feed URL must use HTTPS.');
    } else {
      checkFeed();
      const timer = window.setInterval(checkFeed, pollIntervalMs);
      window.addEventListener('beforeunload', () => window.clearInterval(timer), { once: true });
    }
  }
})();
