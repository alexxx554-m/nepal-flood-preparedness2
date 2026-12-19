(() => {
  const config = window.SAJAG_CONFIG || {};
  const riverApiUrl = typeof config.riverApiUrl === 'string' ? config.riverApiUrl : '/api/river-stations';
  const rainfallApiUrl = typeof config.rainfallApiUrl === 'string' ? config.rainfallApiUrl : '/api/rainfall-stations';
  const bipadRiverApiUrl = typeof config.bipadRiverApiUrl === 'string' ? config.bipadRiverApiUrl : '/api/bipad/river';
  const bipadRainfallApiUrl = typeof config.bipadRainfallApiUrl === 'string' ? config.bipadRainfallApiUrl : '/api/bipad/rain';
  const bipadAlertsApiUrl = typeof config.bipadAlertsApiUrl === 'string' ? config.bipadAlertsApiUrl : '/api/bipad/alerts';
  const pollIntervalMs = Number.isFinite(config.pollIntervalMs) ? Math.max(config.pollIntervalMs, 30000) : 60000;
  const staleAfterMs = Number.isFinite(config.staleAfterMs) ? Math.max(config.staleAfterMs, 60000) : 30 * 60 * 1000;
  const strings = {
    en: {
      prototypeBanner: 'Prototype — official live monitoring is not connected yet.', brandTag: 'Flood readiness, made clear', emergencyLink: 'Emergency contacts', emergencyClose: 'Close', emergencyEyebrow: 'OFFICIAL EMERGENCY CONTACTS', emergencyTitle: 'Emergency support', emergencyIntro: 'Use these published numbers to contact the relevant official service directly.', emergencyCallPolice: 'Call Nepal Police', emergencyLoading: 'Loading emergency contacts…', emergencyLoadError: 'Emergency contacts could not be loaded. Please try again later.', emergencyCall: 'Call', emergencyCategory: 'Service', emergencyVerified: 'Source listed as verified', emergencyLastVerified: 'Last verified', emergencyOfficialSource: 'Official source', emergencyNote: 'Contact official emergency services directly. Availability and response may vary by location; this directory does not guarantee service coverage.', prepareLink: 'Prepare', sourcesLink: 'Information sources', eyebrow: 'FLOOD INFORMATION FOR YOUR COMMUNITY', headline: 'Know what to do.<br><span>Stay one step ahead.</span>', introText: 'Straightforward updates and practical guidance for you and the people around you.', locationLabel: 'Choose your district', chooseDistrict: 'Select a district', locationHelp: 'Choose a district to see relevant updates when a trusted feed is connected.', monitorEyebrow: 'LOCAL MONITORING', monitorTitle: 'Flood alerts & river updates', notConnected: 'Not connected', stale: 'Update is old', connected: 'Feed connected', feedUnavailableTitle: 'Live information is not available yet', feedUnavailableText: 'This site is not connected to an official monitoring feed. Check the Department of Hydrology and Meteorology for current information.', refreshCopy: 'Automatic checks begin when a trusted feed is configured.', checkNow: 'Check now', checking: 'Checking…', trustOneTitle: 'Trusted sources', trustOneText: 'Warnings should come from verified authorities.', trustTwoTitle: 'Clear timing', trustTwoText: 'Every update needs an issue time and source.', trustThreeTitle: 'Useful actions', trustThreeText: 'Simple steps, not technical language.', prepareEyebrow: 'A FEW STEPS CAN MAKE A DIFFERENCE', prepareTitle: 'Be ready before water rises', prepareIntro: 'Use this as general guidance. Follow local authorities for instructions specific to your area.', stepOne: 'BEFORE FLOODING', cardOneTitle: 'Prepare essentials', cardOneText: 'Keep drinking water, essential medicines, a torch, charged phone and important documents together in a waterproof bag.', stepTwo: 'IF A WARNING IS ISSUED', cardTwoTitle: 'Plan where to go', cardTwoText: 'Agree on a safe meeting place and route with your household. Check on children, older people and anyone needing assistance.', stepThree: 'IF WATER IS RISING', cardThreeTitle: 'Move to safer ground', cardThreeText: 'Move away from rivers and rising water. Never walk, swim or drive through floodwater. Follow official evacuation instructions.', officialTitle: 'For official weather and flood information', officialText: "Check updates from Nepal's Department of Hydrology and Meteorology (DHM).", visitDhm: 'Visit DHM website', footerDisclaimer: 'Prototype for preparedness information. Not an emergency service. When in immediate danger, contact local emergency services and follow local authorities.', footerNote: 'Built for clarity. Improving with community feedback.', feedErrorTitle: 'Could not reach the monitoring feed', feedErrorText: 'No current information can be shown. Please check the official source directly.', noAlertsTitle: 'No active alerts in this feed', noAlertsText: 'This only reflects the connected feed. Check its coverage and the official source for your area.', alertTitle: 'Official update for your area', area: 'Area', issued: 'Issued', source: 'Source', staleTitle: 'Monitoring data may be out of date', staleText: 'The latest feed update is older than expected. Confirm current conditions with the official source.', sourceLink: 'View source', noDistrict: 'All areas', liveRefresh: 'Checking automatically every minute.', invalidDataTitle: 'Monitoring feed data could not be verified', invalidDataText: 'The feed response was incomplete or invalid. No alert has been published.', advisory: 'Advisory', warning: 'Warning', emergency: 'Emergency'
    },
    ne: {
      prototypeBanner: 'प्रोटोटाइप — आधिकारिक प्रत्यक्ष निगरानी अझै जोडिएको छैन।', brandTag: 'बाढीको तयारी, सजिलो जानकारी', emergencyLink: 'आपत्कालीन सम्पर्क', emergencyClose: 'बन्द गर्नुहोस्', emergencyEyebrow: 'आधिकारिक आपत्कालीन सम्पर्कहरू', emergencyTitle: 'आपत्कालीन सहयोग', emergencyIntro: 'सम्बन्धित आधिकारिक सेवामा सिधै सम्पर्क गर्न प्रकाशित नम्बरहरू प्रयोग गर्नुहोस्।', emergencyCallPolice: 'नेपाल प्रहरीलाई फोन गर्नुहोस्', emergencyLoading: 'आपत्कालीन सम्पर्कहरू लोड हुँदैछन्…', emergencyLoadError: 'आपत्कालीन सम्पर्कहरू लोड गर्न सकिएन। कृपया पछि पुनः प्रयास गर्नुहोस्।', emergencyCall: 'फोन गर्नुहोस्', emergencyCategory: 'सेवा', emergencyVerified: 'स्रोत प्रमाणित भनेर सूचीकृत', emergencyLastVerified: 'पछिल्लो प्रमाणित मिति', emergencyOfficialSource: 'आधिकारिक स्रोत', emergencyNote: 'आधिकारिक आपत्कालीन सेवामा सिधै सम्पर्क गर्नुहोस्। सेवा उपलब्धता र प्रतिक्रिया स्थानअनुसार फरक हुन सक्छ; यो सूचीले सेवा उपलब्ध हुने प्रत्याभूति गर्दैन।', prepareLink: 'तयारी', sourcesLink: 'सूचनाका स्रोत', eyebrow: 'तपाईंको समुदायका लागि बाढीसम्बन्धी जानकारी', headline: 'के गर्ने थाहा पाउनुहोस्।<br><span>समयमै तयारी गर्नुहोस्।</span>', introText: 'तपाईं र तपाईं वरपरका मानिसका लागि सरल जानकारी र उपयोगी सुझाव।', locationLabel: 'आफ्नो जिल्ला छान्नुहोस्', chooseDistrict: 'जिल्ला छान्नुहोस्', locationHelp: 'विश्वसनीय स्रोत जोडिएपछि आफ्नो जिल्लाका सूचना हेर्नुहोस्।', monitorEyebrow: 'स्थानीय निगरानी', monitorTitle: 'बाढी चेतावनी र नदीको अपडेट', notConnected: 'जडान भएको छैन', stale: 'पुरानो अपडेट', connected: 'स्रोत जोडिएको', feedUnavailableTitle: 'प्रत्यक्ष जानकारी उपलब्ध छैन', feedUnavailableText: 'यो साइट आधिकारिक निगरानी स्रोतसँग जोडिएको छैन। हालको जानकारीका लागि जल तथा मौसम विज्ञान विभाग हेर्नुहोस्।', refreshCopy: 'विश्वसनीय स्रोत जोडिएपछि स्वतः जाँच सुरु हुनेछ।', checkNow: 'अहिले जाँच्नुहोस्', checking: 'जाँच हुँदैछ…', trustOneTitle: 'विश्वसनीय स्रोत', trustOneText: 'चेतावनी आधिकारिक निकायबाट आउनुपर्छ।', trustTwoTitle: 'स्पष्ट समय', trustTwoText: 'हरेक अपडेटमा जारी समय र स्रोत हुनुपर्छ।', trustThreeTitle: 'उपयोगी कदम', trustThreeText: 'प्राविधिक भाषा होइन, सरल सुझाव।', prepareEyebrow: 'केही कदमले ठूलो फरक पार्न सक्छ', prepareTitle: 'पानी बढ्नुअघि तयार रहनुहोस्', prepareIntro: 'यी सामान्य सुझाव हुन्। आफ्नो क्षेत्रका लागि स्थानीय अधिकारीको निर्देशन पालना गर्नुहोस्।', stepOne: 'बाढी आउनुअघि', cardOneTitle: 'आवश्यक सामान तयार राख्नुहोस्', cardOneText: 'पिउने पानी, आवश्यक औषधि, टर्च, चार्ज भएको फोन र महत्त्वपूर्ण कागजात पानी नछिर्ने झोलामा राख्नुहोस्।', stepTwo: 'चेतावनी आएमा', cardTwoTitle: 'कहाँ जाने योजना बनाउनुहोस्', cardTwoText: 'परिवारसँग भेट्ने सुरक्षित ठाउँ र बाटो तय गर्नुहोस्। बालबालिका, वृद्धवृद्धा र सहयोग चाहिने व्यक्तिको ख्याल गर्नुहोस्।', stepThree: 'पानी बढ्न थालेमा', cardThreeTitle: 'सुरक्षित अग्लो ठाउँतर्फ जानुहोस्', cardThreeText: 'नदी र बढ्दो पानीबाट टाढा जानुहोस्। बाढीको पानीमा कहिल्यै नहिँड्नुहोस्, नपौडिनुहोस् वा गाडी नचलाउनुहोस्। आधिकारिक निर्देशन पालना गर्नुहोस्।', officialTitle: 'आधिकारिक मौसम तथा बाढीसम्बन्धी जानकारी', officialText: 'जल तथा मौसम विज्ञान विभाग (DHM) का अपडेट हेर्नुहोस्।', visitDhm: 'DHM वेबसाइट हेर्नुहोस्', footerDisclaimer: 'तयारीसम्बन्धी जानकारीको प्रोटोटाइप। यो आपत्कालीन सेवा होइन। तत्काल खतरा भए स्थानीय आपत्कालीन सेवामा सम्पर्क गर्नुहोस् र अधिकारीको निर्देशन पालना गर्नुहोस्।', footerNote: 'स्पष्ट जानकारीका लागि बनाइएको। समुदायको सुझावअनुसार सुधार हुँदैछ।', feedErrorTitle: 'निगरानी स्रोतमा जोडिन सकिएन', feedErrorText: 'हालको जानकारी देखाउन सकिएन। कृपया आधिकारिक स्रोतबाट जाँच गर्नुहोस्।', noAlertsTitle: 'यस स्रोतमा सक्रिय चेतावनी छैन', noAlertsText: 'यो जानकारी जोडिएको स्रोतमा मात्र आधारित छ। आफ्नो क्षेत्रको आधिकारिक स्रोत र यसको कभरेज जाँच गर्नुहोस्।', alertTitle: 'तपाईंको क्षेत्रका लागि आधिकारिक सूचना', area: 'क्षेत्र', issued: 'जारी समय', source: 'स्रोत', staleTitle: 'निगरानी जानकारी पुरानो हुन सक्छ', staleText: 'पछिल्लो अपडेट अपेक्षित समयभन्दा पुरानो छ। आधिकारिक स्रोतबाट हालको अवस्था पुष्टि गर्नुहोस्।', sourceLink: 'स्रोत हेर्नुहोस्', noDistrict: 'सबै क्षेत्र', liveRefresh: 'हरेक मिनेट स्वतः जाँच हुन्छ।', invalidDataTitle: 'निगरानी स्रोतको जानकारी जाँच गर्न सकिएन', invalidDataText: 'स्रोतबाट आएको जानकारी अपूरो वा अमान्य छ। कुनै चेतावनी प्रकाशित गरिएको छैन।', advisory: 'सल्लाह', warning: 'चेतावनी', emergency: 'आपत्कालीन'
    }
  };
  Object.assign(strings.en, {
    locationLabel: 'Choose a district or river',
    locationHelp: 'Select any Nepal district to view available DHM and BIPAD readings and verified reports.',
    prototypeBanner: 'Prototype — waiting for official DHM monitoring data.',
    mapEyebrow: 'EXPLORE YOUR AREA',
    mapTitle: 'Nepal flood monitoring map',
    mapRegion: 'Nepal · 77 districts',
    districtSearchLabel: 'Find a district',
    districtSearchPlaceholder: 'Type a district name',
    mapError: 'The map could not load. Check your connection or open the map in OpenStreetMap.',
    readingOutdated: 'Outdated reading',
    readingUnavailable: 'Reading unavailable',
    readingUnclassified: 'Status unclassified by source',
    districtLabel: 'District',
    latestReading: 'Latest reading',
    dhmRiverSource: 'Department of Hydrology and Meteorology (DHM) river station',
    dhmRainSource: 'Department of Hydrology and Meteorology (DHM) rainfall station',
    bipadRiverSourceLabel: 'BIPAD Portal river station',
    legendPin: 'Approximate flood-affected area reference',
    legendDistricts: 'District boundaries',
    legendRivers: 'Major rivers (OpenStreetMap)',
    legendRiverStations: 'DHM river gauges',
    legendRainStations: 'DHM rainfall gauges',
    legendBipadStations: 'BIPAD river gauges',
    legendRiver: 'Rivers shown on the map',
    legendDanger: 'Danger reported by source',
    legendWarning: 'Warning reported by source',
    legendBelow: 'Below published threshold (not an area safety signal)',
    legendUnknown: 'Unavailable, stale or unclassified',
    legendBipad: 'BIPAD gauges (separate source)',
    mapCaveat: 'Station colours reflect source-reported status only. Grey means missing, stale or unclassified data. River lines are OpenStreetMap features, not live readings. A below-threshold gauge does not mean the surrounding area is safe. Community pins are unverified user reports, not official warnings.',
    mapWaiting: 'Waiting for official DHM river data…',
    prototypeConnected: 'Prototype — DHM station data connected. Not an emergency service.',
    mapUpdated: 'DHM station data received at {time}. Status is for monitored stations only.',
    mapNoWarnings: 'No classifiable fresh DHM station reading is at a warning or danger threshold. Stale or unknown readings do not confirm safety.',
    mapNoStations: 'No DHM monitoring stations are listed for this selection. This is not a safe-status report.',
    mapUnavailable: 'Live DHM river data is unavailable. The map shows no current risk status.',
    priorityLegend: 'Flood-affected locations (approximate area references)',
    priorityDisclaimer: 'Highlighted places are the community-priority locations you provided. Pins are approximate references, not official flood boundaries or live risk classifications.',
    priorityLocations: 'Priority locations',
    priorityAlongRiver: 'River corridor',
    priorityAreas: [
      ['Rasuwa', 'Rasuwagadhi, Timure, Syafrubesi and surrounding settlements', 'Trishuli / Bhote Koshi'],
      ['Nuwakot', 'Bidur, Belkotgadhi and settlements along the Trishuli River', 'Trishuli'],
      ['Dhading', 'Galchhi, Gajuri and Benighat-Rorang', 'Trishuli'],
      ['Gorkha', 'Gandaki and Shahid Lakhan areas', 'Gandaki river system'],
      ['Chitwan', 'Ichchhakamana and downstream river settlements', 'Trishuli / Narayani'],
      ['Tanahun', 'Devghat and Aanbukhaireni', 'Seti / Trishuli / Narayani'],
      ['East Nawalparasi', 'Downstream settlements along the Narayani River', 'Narayani']
    ],
    mapCounts: '{danger} at danger level · {warning} at warning level · {below} below warning · {unknown} unknown',
    activeThresholds: '{count} DHM gauge(s) at or above a published warning/danger threshold',
    noAlertsTitle: 'No classifiable fresh DHM river reading is at a warning or danger threshold',
    weatherBusy: 'Checking official DHM rainfall stations…',
    rainfallEmpty: 'No current timestamped rainfall readings are available for this selection.',
    rainfallHeading: 'Rainfall observations from DHM',
    rainfallUpdated: 'Station observation at {time}',
    rainfallUnavailable: 'Official rainfall data is unavailable or its observation time could not be verified.',
    unknown: 'Unknown',
    belowWarning: 'Below warning',
    danger: 'Danger level',
    activeWarning: 'Warning level',
    gaugeValue: 'Water level',
    warningThreshold: 'Warning',
    dangerThreshold: 'Danger',
    monitorTitle: 'DHM river monitoring',
    feedUnavailableTitle: 'Waiting for DHM river monitoring data',
    feedUnavailableText: 'Current station readings and official thresholds will appear here when the DHM source is reachable.',
    refreshCopy: 'DHM stations are checked every minute while this page is open.',
    notConnected: 'Not connected',
    connected: 'DHM data received',
    stale: 'Data is old',
    checking: 'Checking DHM…',
    feedErrorTitle: 'DHM monitoring data is unavailable',
    feedErrorText: 'No current risk status can be shown. Check DHM directly.',
    liveRefresh: 'Checking DHM again in one minute.',
    noDistrict: 'All areas',
    source: 'Source',
    issued: 'Observed',
    openMap: 'Open larger map',
    weatherEyebrow: 'OFFICIAL WEATHER',
    weatherTitle: 'DHM rainfall observations',
    weatherUnavailable: 'Waiting for official DHM rainfall data…',
    weatherCopy: 'These are station observations, not a forecast. Check DHM for official weather forecasts and warnings.',
    weatherNote: 'Only timestamped, current observations are shown. No data does not mean no rain.',
    chooseDistrict: 'All areas'
  });
  Object.assign(strings.ne, {
    locationLabel: 'जिल्ला वा नदी छान्नुहोस्',
    locationHelp: 'नेपालको कुनै पनि जिल्ला छानेर उपलब्ध DHM र BIPAD मापन तथा पुष्टि भएका प्रतिवेदन हेर्नुहोस्।',
    prototypeBanner: 'प्रोटोटाइप — आधिकारिक DHM निगरानी तथ्याङ्कको प्रतीक्षामा।',
    mapEyebrow: 'आफ्नो क्षेत्र हेर्नुहोस्',
    mapTitle: 'नेपाल बाढी निगरानी नक्सा',
    mapRegion: 'नेपाल · ७७ जिल्ला',
    districtSearchLabel: 'जिल्ला खोज्नुहोस्',
    districtSearchPlaceholder: 'जिल्लाको नाम लेख्नुहोस्',
    mapError: 'नक्सा खुल्न सकेन। इन्टरनेट जाँच्नुहोस् वा OpenStreetMap मा खोल्नुहोस्।',
    readingOutdated: 'पुरानो मापन',
    readingUnavailable: 'मापन उपलब्ध छैन',
    readingUnclassified: 'स्रोतले स्थिति वर्गीकरण गरेको छैन',
    districtLabel: 'जिल्ला',
    latestReading: 'पछिल्लो मापन',
    dhmRiverSource: 'जल तथा मौसम विज्ञान विभाग (DHM) नदी केन्द्र',
    dhmRainSource: 'जल तथा मौसम विज्ञान विभाग (DHM) वर्षा केन्द्र',
    bipadRiverSourceLabel: 'BIPAD पोर्टल नदी केन्द्र',
    legendPin: 'बाढी प्रभावित क्षेत्रको अनुमानित सन्दर्भ स्थान',
    legendDistricts: 'जिल्ला सीमा',
    legendRivers: 'मुख्य नदीहरू (OpenStreetMap)',
    legendRiverStations: 'DHM नदी मापन केन्द्र',
    legendRainStations: 'DHM वर्षा मापन केन्द्र',
    legendBipadStations: 'BIPAD नदी मापन केन्द्र',
    legendRiver: 'नक्सामा देखाइएका नदीहरू',
    legendDanger: 'स्रोतले खतरा जनाएको',
    legendWarning: 'स्रोतले चेतावनी जनाएको',
    legendBelow: 'प्रकाशित सीमाभन्दा तल (क्षेत्र सुरक्षित भन्ने होइन)',
    legendUnknown: 'उपलब्ध छैन, पुरानो वा वर्गीकरण नभएको',
    legendBipad: 'BIPAD मापन केन्द्र (अलग स्रोत)',
    mapCaveat: 'मापन केन्द्रको रङ स्रोतले दिएको स्थितिमा मात्र आधारित छ। खैरो रङको अर्थ तथ्याङ्क छैन, पुरानो छ वा वर्गीकरण भएको छैन। नदी रेखा OpenStreetMap का विवरण हुन्, प्रत्यक्ष मापन होइनन्। सीमा तलको मापनले आसपासको क्षेत्र सुरक्षित छ भन्ने जनाउँदैन। समुदायका नक्सा पिन अपुष्ट प्रयोगकर्ता प्रतिवेदन हुन्, आधिकारिक चेतावनी होइनन्।',
    mapWaiting: 'आधिकारिक DHM नदी तथ्याङ्कको प्रतीक्षामा…',
    prototypeConnected: 'प्रोटोटाइप — DHM केन्द्रको तथ्याङ्क जोडिएको छ। यो आपत्कालीन सेवा होइन।',
    mapUpdated: 'DHM केन्द्रको तथ्याङ्क {time} मा प्राप्त भयो। स्थिति मापन केन्द्रमा मात्र लागू हुन्छ।',
    mapNoWarnings: 'वर्गीकरण गर्न मिल्ने ताजा DHM मापनमा चेतावनी वा खतरा सीमा पुगेको छैन। पुरानो वा अज्ञात मापनले सुरक्षा पुष्टि गर्दैन।',
    mapNoStations: 'यो छनोटका लागि DHM मापन केन्द्र सूचीमा छैन। यसले सुरक्षित भएको जनाउँदैन।',
    mapUnavailable: 'प्रत्यक्ष DHM नदी तथ्याङ्क उपलब्ध छैन। नक्साले हालको जोखिम स्थिति देखाउँदैन।',
    priorityLegend: 'बाढी प्रभावित स्थानहरू (अनुमानित क्षेत्र सन्दर्भ)',
    priorityDisclaimer: 'चिन्ह लगाइएका स्थानहरू तपाईंले दिनुभएको प्राथमिकता क्षेत्र हुन्। पिनहरू अनुमानित सन्दर्भ मात्र हुन्, आधिकारिक बाढी सीमा वा प्रत्यक्ष जोखिम वर्गीकरण होइनन्।',
    priorityLocations: 'प्राथमिकता स्थानहरू',
    priorityAlongRiver: 'नदी क्षेत्र',
    priorityAreas: [
      ['रसुवा', 'रसुवागढी, टिमुरे, स्याफ्रुबेसी र आसपासका बस्ती', 'त्रिशूली / भोटेकोशी'],
      ['नुवाकोट', 'विदुर, बेलकोटगढी र त्रिशूली नदी किनारका बस्ती', 'त्रिशूली'],
      ['धादिङ', 'गल्छी, गजुरी र बेनीघाट–रोराङ', 'त्रिशूली'],
      ['गोरखा', 'गण्डकी र शहीद लखन क्षेत्र', 'गण्डकी नदी प्रणाली'],
      ['चितवन', 'इच्छाकामना र नदीको तल्लो तटीय बस्ती', 'त्रिशूली / नारायणी'],
      ['तनहुँ', 'देवघाट र आँबुखैरेनी', 'सेती / त्रिशूली / नारायणी'],
      ['पूर्वी नवलपरासी', 'नारायणी नदीको तल्लो तटीय बस्ती', 'नारायणी']
    ],
    mapCounts: '{danger} खतरा तहमा · {warning} चेतावनी तहमा · {below} चेतावनीभन्दा तल · {unknown} अज्ञात',
    activeThresholds: '{count} DHM मापन केन्द्रमा प्रकाशित चेतावनी वा खतरा सीमा पुगेको छ',
    noAlertsTitle: 'वर्गीकरण गर्न मिल्ने ताजा DHM नदी मापन चेतावनी वा खतरा तहमा छैन',
    weatherBusy: 'आधिकारिक DHM वर्षा केन्द्र जाँच हुँदैछ…',
    rainfallEmpty: 'यो छनोटका लागि हालको समयसहितको वर्षा मापन उपलब्ध छैन।',
    rainfallHeading: 'DHM वर्षा मापन',
    rainfallUpdated: 'केन्द्रको मापन समय {time}',
    rainfallUnavailable: 'आधिकारिक वर्षा तथ्याङ्क उपलब्ध छैन वा मापन समय पुष्टि गर्न सकिएन।',
    unknown: 'अज्ञात',
    belowWarning: 'चेतावनीभन्दा तल',
    danger: 'खतरा तह',
    activeWarning: 'चेतावनी तह',
    gaugeValue: 'पानीको सतह',
    warningThreshold: 'चेतावनी',
    dangerThreshold: 'खतरा',
    monitorTitle: 'DHM नदी निगरानी',
    feedUnavailableTitle: 'DHM नदी निगरानी तथ्याङ्कको प्रतीक्षामा',
    feedUnavailableText: 'DHM स्रोत उपलब्ध भएपछि हालका मापन र आधिकारिक सीमा यहाँ देखिनेछन्।',
    refreshCopy: 'यो पृष्ठ खुला हुँदा DHM केन्द्र हरेक मिनेटमा जाँचिन्छ।',
    notConnected: 'जडान भएको छैन',
    connected: 'DHM तथ्याङ्क प्राप्त',
    stale: 'पुरानो तथ्याङ्क',
    checking: 'DHM जाँच हुँदैछ…',
    feedErrorTitle: 'DHM निगरानी तथ्याङ्क उपलब्ध छैन',
    feedErrorText: 'हालको जोखिम स्थिति देखाउन सकिएन। DHM मा प्रत्यक्ष जाँच गर्नुहोस्।',
    liveRefresh: 'एक मिनेटमा DHM पुनः जाँच हुनेछ।',
    noDistrict: 'सबै क्षेत्र',
    source: 'स्रोत',
    issued: 'मापन समय',
    openMap: 'ठूलो नक्सा खोल्नुहोस्',
    weatherEyebrow: 'आधिकारिक मौसम',
    weatherTitle: 'DHM वर्षा मापन',
    weatherUnavailable: 'आधिकारिक DHM वर्षा तथ्याङ्कको प्रतीक्षामा…',
    weatherCopy: 'यी मापन केन्द्रका तथ्याङ्क हुन्, पूर्वानुमान होइनन्। आधिकारिक पूर्वानुमान र चेतावनीका लागि DHM हेर्नुहोस्।',
    weatherNote: 'समय पुष्टि भएको हालको मापन मात्र देखाइन्छ। तथ्याङ्क नहुनु भनेको पानी नपरेको होइन।',
    chooseDistrict: 'सबै क्षेत्र'
  });
  Object.assign(strings.en, {
    bipadTitle: 'BIPAD Portal monitoring',
    bipadIndependent: 'Independent feed — shown separately from DHM',
    bipadSummary: '{available} of 3 BIPAD feeds received',
    bipadRiverTitle: 'BIPAD river readings',
    bipadRainTitle: 'BIPAD rainfall readings',
    bipadAlertTitle: 'Recent verified flood incident reports',
    bipadUnavailable: 'BIPAD data is unavailable or could not be verified.',
    bipadRiverEmpty: 'No fresh, timestamped BIPAD river readings were returned for {district}.',
    bipadRainEmpty: 'No fresh, timestamped BIPAD rainfall readings were returned for {district}.',
    bipadAlertsEmpty: 'No recent verified BIPAD flood report was returned for {district}. This does not confirm there were no incidents.',
    bipadAlertUnavailable: 'BIPAD alerts are unavailable. Check the official portal directly.',
    bipadNoThreshold: 'No threshold status can be calculated from this reading.',
    bipadFreshness: 'Only readings no older than 30 minutes are classified.',
    bipadRelativeLower: 'Lower than {count} fresh, classified gauge(s) on the same river',
    bipadRelativeHigher: 'Higher than {count} fresh, classified gauge(s) on the same river',
    bipadRelativeWithin: 'Within the range of {count} fresh, classified gauge(s) on the same river',
    bipadRelativeCaveat: 'Gauge baselines can differ; this comparison is not a flood warning or safety assessment.',
    bipadAlertSource: 'Verified BIPAD alert',
    bipadAlertActive: 'Active',
    bipadRiverSource: 'BIPAD River API',
    bipadRainSource: 'BIPAD Rain API',
    bipadStatusReported: 'Status reported by BIPAD',
    viewBipad: 'Open BIPAD Portal'
  });
  Object.assign(strings.ne, {
    bipadTitle: 'BIPAD पोर्टल निगरानी',
    bipadIndependent: 'स्वतन्त्र स्रोत — DHM भन्दा अलग देखाइएको',
    bipadSummary: '३ मध्ये {available} BIPAD स्रोतबाट तथ्याङ्क प्राप्त',
    bipadRiverTitle: 'BIPAD नदी मापन',
    bipadRainTitle: 'BIPAD वर्षा मापन',
    bipadAlertTitle: 'हालसालैका पुष्टि भएका बाढी घटना प्रतिवेदन',
    bipadUnavailable: 'BIPAD तथ्याङ्क उपलब्ध छैन वा पुष्टि गर्न सकिएन।',
    bipadRiverEmpty: '{district} का लागि समयसहितको ताजा BIPAD नदी मापन प्राप्त भएन।',
    bipadRainEmpty: '{district} का लागि समयसहितको ताजा BIPAD वर्षा मापन प्राप्त भएन।',
    bipadAlertsEmpty: '{district} का लागि हालसालैको पुष्टि भएको BIPAD बाढी प्रतिवेदन प्राप्त भएन। यसको अर्थ कुनै घटना भएको छैन भन्ने पुष्टि होइन।',
    bipadAlertUnavailable: 'BIPAD सूचना उपलब्ध छैन। आधिकारिक पोर्टलमा प्रत्यक्ष जाँच गर्नुहोस्।',
    bipadNoThreshold: 'यो मापनबाट चेतावनी तह गणना गर्न सकिएन।',
    bipadFreshness: '३० मिनेटभन्दा पुरानो नभएका मापनलाई मात्र वर्गीकरण गरिन्छ।',
    bipadRelativeLower: 'सोही नदीका {count} ताजा, वर्गीकृत मापनभन्दा कम',
    bipadRelativeHigher: 'सोही नदीका {count} ताजा, वर्गीकृत मापनभन्दा बढी',
    bipadRelativeWithin: 'सोही नदीका {count} ताजा, वर्गीकृत मापनको दायराभित्र',
    bipadRelativeCaveat: 'मापन केन्द्रका आधार फरक हुन सक्छन्; यो बाढी चेतावनी वा सुरक्षा मूल्याङ्कन होइन।',
    bipadAlertSource: 'BIPAD बाट पुष्टि भएको सूचना',
    bipadAlertActive: 'सक्रिय',
    bipadRiverSource: 'BIPAD नदी API',
    bipadRainSource: 'BIPAD वर्षा API',
    bipadStatusReported: 'BIPAD ले दिएको स्थिति',
    viewBipad: 'BIPAD पोर्टल खोल्नुहोस्'
  });
  Object.assign(strings.en, {
    monitorTitle: 'DHM river stations & threshold alerts',
    activeThresholds: '{count} DHM gauge(s) at or above a published warning/danger threshold',
    noAlertsTitle: 'No classifiable fresh DHM river reading is at a warning or danger threshold',
    rainfallEmpty: 'No fresh, timestamped DHM rainfall observations are available for {district}.',
    mapNoStations: 'No DHM river stations are listed for this selection. This is not a safety report.',
    bipadRiverEmpty: 'No fresh, timestamped BIPAD river readings were returned for {district}.',
    bipadRainEmpty: 'No fresh, timestamped BIPAD rainfall readings were returned for {district}.',
    bipadAlertsEmpty: 'No recent verified BIPAD flood report was returned for {district}. This does not confirm there were no incidents.',
    districtNoRiverStations: 'No DHM river station is assigned to this district. Nearby stations are not available in the returned feed.',
    nearbyGaugeNotice: 'No DHM river station is assigned inside this district. Showing {count} nearest gauge(s) within 50 km of its map center; these are nearby, not district readings.',
    stationDistance: '{distance} km from the district center',
    thresholdCaveat: 'These are threshold crossings calculated from DHM gauge readings, not separate DHM bulletin alerts. Check DHM bulletins directly.',
    affectedSettlements: 'Settlements named in the report',
    noSettlementsReported: 'The source did not provide a separate affected-settlement list.',
    latestObservation: 'Latest observation'
  });
  Object.assign(strings.ne, {
    monitorTitle: 'DHM नदी केन्द्र र सीमा चेतावनी',
    activeThresholds: '{count} DHM मापन केन्द्रमा प्रकाशित चेतावनी वा खतरा सीमा पुगेको छ',
    noAlertsTitle: 'वर्गीकरण गर्न मिल्ने ताजा DHM नदी मापन चेतावनी वा खतरा तहमा छैन',
    rainfallEmpty: '{district} का लागि समयसहितको ताजा DHM वर्षा मापन उपलब्ध छैन।',
    mapNoStations: 'यो छनोटका लागि DHM नदी मापन केन्द्र सूचीमा छैन। यसले सुरक्षित भएको जनाउँदैन।',
    bipadRiverEmpty: '{district} का लागि समयसहितको ताजा BIPAD नदी मापन प्राप्त भएन।',
    bipadRainEmpty: '{district} का लागि समयसहितको ताजा BIPAD वर्षा मापन प्राप्त भएन।',
    bipadAlertsEmpty: '{district} का लागि हालसालैको पुष्टि भएको BIPAD बाढी प्रतिवेदन प्राप्त भएन। यसको अर्थ कुनै घटना भएको छैन भन्ने पुष्टि होइन।',
    districtNoRiverStations: 'यो जिल्लामा DHM नदी मापन केन्द्र छैन। प्राप्त तथ्याङ्कमा नजिकका केन्द्र पनि छैनन्।',
    nearbyGaugeNotice: 'यो जिल्लाभित्र DHM नदी मापन केन्द्र छैन। नक्साको केन्द्रबाट ५० किमिभित्रका {count} नजिकका केन्द्र देखाइएका छन्; यी नजिकका केन्द्र हुन्, जिल्लाभित्रका होइनन्।',
    stationDistance: 'जिल्लाको केन्द्रबाट {distance} किमि',
    thresholdCaveat: 'यी DHM मापनका आधारमा गणना गरिएका सीमा नाघेका अवस्था हुन्, छुट्टै DHM बुलेटिन चेतावनी होइनन्। DHM बुलेटिन प्रत्यक्ष जाँच गर्नुहोस्।',
    affectedSettlements: 'प्रतिवेदनमा उल्लेखित बस्ती',
    noSettlementsReported: 'स्रोतले प्रभावित बस्तीको छुट्टै सूची दिएको छैन।',
    latestObservation: 'पछिल्लो मापन'
  });
  Object.assign(strings.en, {
    hospitalNav: 'Health Facilities',
    hospitalEyebrow: 'HOSPITAL DIRECTORY',
    hospitalTitle: 'Hospitals & Healthcare',
    hospitalIntro: 'Browse hospital contact numbers by name or location.',
    hospitalSearchLabel: 'Search hospitals',
    hospitalSearchPlaceholder: 'Search by hospital name, district or location',
    hospitalLoading: 'Loading hospital contacts…',
    hospitalLoadError: 'Hospital contacts could not be loaded. Please try again later.',
    hospitalCount: '{count} hospitals listed',
    hospitalNoResults: 'No hospitals match your search.',
    hospitalCall: 'Call',
    hospitalContactLabel: 'Hospital contact number',
    hospitalLocation: 'Location',
    hospitalDistrict: 'District',
    hospitalProvince: 'Province',
    hospitalSource: 'Source',
    hospitalUserSource: 'User-provided list (not independently verified)',
    hospitalNote: 'These are hospital contact numbers, not guaranteed emergency hotlines. Confirm contact details where necessary.',
    hospitalReferences: 'Suggested sources for confirming details: Ministry of Health – Free Health Dashboard; Koshi Province – Official hospital directory; Bagmati Province – Hospitals and health offices; HEOC – Hub hospital contact directory; United Mission Nepal – Hospital contacts.'
  });
  Object.assign(strings.ne, {
    hospitalNav: 'स्वास्थ्य संस्था',
    hospitalEyebrow: 'अस्पताल सम्पर्क सूची',
    hospitalTitle: 'अस्पताल तथा स्वास्थ्य सेवा',
    hospitalIntro: 'नाम वा स्थानअनुसार अस्पतालका सम्पर्क नम्बर हेर्नुहोस्।',
    hospitalSearchLabel: 'अस्पताल खोज्नुहोस्',
    hospitalSearchPlaceholder: 'अस्पतालको नाम, जिल्ला वा स्थानबाट खोज्नुहोस्',
    hospitalLoading: 'अस्पतालका सम्पर्क नम्बर लोड हुँदैछन्…',
    hospitalLoadError: 'अस्पतालका सम्पर्क नम्बर लोड गर्न सकिएन। कृपया पछि पुनः प्रयास गर्नुहोस्।',
    hospitalCount: '{count} अस्पताल सूचीमा छन्',
    hospitalNoResults: 'तपाईंको खोजसँग मिल्ने अस्पताल भेटिएन।',
    hospitalCall: 'फोन गर्नुहोस्',
    hospitalContactLabel: 'अस्पताल सम्पर्क नम्बर',
    hospitalLocation: 'स्थान',
    hospitalDistrict: 'जिल्ला',
    hospitalProvince: 'प्रदेश',
    hospitalSource: 'स्रोत',
    hospitalUserSource: 'प्रयोगकर्ताले दिएको सूची (स्वतन्त्र रूपमा पुष्टि गरिएको छैन)',
    hospitalNote: 'यी अस्पतालका सम्पर्क नम्बर हुन्, सुनिश्चित आपत्कालीन हटलाइन होइनन्। आवश्यक परे सम्पर्क विवरण पुष्टि गर्नुहोस्।',
    hospitalReferences: 'विवरण पुष्टि गर्न सुझाइएका स्रोतहरू: स्वास्थ्य तथा जनसंख्या मन्त्रालय – निःशुल्क स्वास्थ्य ड्यासबोर्ड; कोशी प्रदेश – आधिकारिक अस्पताल निर्देशिका; बागमती प्रदेश – अस्पताल तथा स्वास्थ्य कार्यालय; HEOC – हब अस्पताल सम्पर्क निर्देशिका; United Mission Nepal – अस्पताल सम्पर्क।'
  });
  Object.assign(strings.en, {
    floodAlertEyebrow: 'LIVE FLOOD ALERTS',
    floodAlertTitle: 'Flood Alerts & Notifications',
    floodAlertIntro: 'Current risk alerts from fresh DHM and BIPAD readings, alongside verified reports. Updates run while this page is open.',
    enableNotifications: 'Enable browser notifications',
    notificationPermissionNeeded: 'Browser notifications are off. Enable them if you want alerts.',
    notificationEnabled: 'Browser notifications are enabled.',
    notificationDenied: 'Notifications are blocked in browser settings.',
    notificationUnsupported: 'This browser does not support notifications.',
    notificationSecureContext: 'Browser notifications require a secure (HTTPS) connection.',
    notificationRequesting: 'Requesting notification permission…',
    alertDataUnavailable: 'Current status unavailable',
    alertWaiting: 'Waiting for current monitoring data…',
    alertNormal: 'Normal',
    alertWatch: 'Watch',
    alertWarning: 'Warning',
    alertDanger: 'Danger',
    alertStatusUnavailable: 'Unavailable',
    activeFloodAlerts: 'Active alerts',
    recentFloodAlerts: 'Recent alerts',
    noActiveFloodAlerts: 'No active alerts in current classified readings.',
    noRecentFloodAlerts: 'No recent alerts.',
    alertActiveSummary: '{count} active alert(s) from currently available feeds.',
    alertNormalSummary: '{count} fresh readings are currently classified below warning levels. This does not confirm area safety.',
    alertUnavailableSummary: 'No fresh, classified readings are available to assess flood risk.',
    alertOfficialKind: 'Official source status/report',
    alertGeneratedKind: 'Automatically generated risk alert',
    alertRecentLabel: 'Recent · current status not confirmed',
    alertLocation: 'District',
    alertRiver: 'River',
    alertReading: 'Latest reading',
    alertClassification: 'Source classification',
    alertThresholdRiskDescription: 'Automatically identified from a fresh reading meeting the source-published river threshold. This is not an official DHM bulletin.',
    alertSourceReportedRiverStatus: 'Status reported by BIPAD. Check the linked source for the official context.',
    alertRainfallRiskDescription: 'Potential flood-risk alert generated from a fresh source-reported rainfall warning classification; no rainfall threshold is invented by this site.',
    alertOfficialBipadActiveReport: 'Verified BIPAD flood-related report marked active by its source; severity is not assigned here.',
    alertOfficialBipadRecentReport: 'Recent verified BIPAD flood-related report; the source does not mark it active.',
    alertDhmRiverSource: 'DHM River Watch',
    alertDhmRainSource: 'DHM Rainfall Watch',
    alertBipadRiverSource: 'BIPAD river observations',
    alertBipadRainSource: 'BIPAD rainfall observations',
    alertBipadAlertsSource: 'Verified BIPAD alerts',
    alertCaveat: 'Rainfall risk is shown only when DHM or BIPAD provides an explicit warning classification. Missing, stale or unclassified readings do not create alerts. This is not an official emergency warning service.',
    alertNotificationTitle: 'Sajag Nepal flood alert: {level}',
    alertNotificationBody: '{name} · {district} · {reading} · {source}',
    notificationRequestFailed: 'Notification permission could not be requested.'
  });
  Object.assign(strings.ne, {
    floodAlertEyebrow: 'प्रत्यक्ष बाढी सूचना',
    floodAlertTitle: 'बाढी सूचना तथा नोटिफिकेसन',
    floodAlertIntro: 'ताजा DHM र BIPAD मापनबाट जोखिम सूचना र पुष्टि भएका प्रतिवेदन। यो पृष्ठ खुला रहँदा सूचना अपडेट हुन्छन्।',
    enableNotifications: 'ब्राउजर नोटिफिकेसन खोल्नुहोस्',
    notificationPermissionNeeded: 'ब्राउजर नोटिफिकेसन बन्द छन्। सूचना पाउन अनुमति दिनुहोस्।',
    notificationEnabled: 'ब्राउजर नोटिफिकेसन चालु छन्।',
    notificationDenied: 'ब्राउजर सेटिङमा नोटिफिकेसन रोकिएको छ।',
    notificationUnsupported: 'यो ब्राउजरले नोटिफिकेसन समर्थन गर्दैन।',
    notificationSecureContext: 'ब्राउजर नोटिफिकेसनका लागि सुरक्षित (HTTPS) जडान आवश्यक छ।',
    notificationRequesting: 'नोटिफिकेसन अनुमतिको अनुरोध हुँदैछ…',
    alertDataUnavailable: 'हालको स्थिति उपलब्ध छैन',
    alertWaiting: 'हालको निगरानी तथ्याङ्कको प्रतीक्षामा…',
    alertNormal: 'सामान्य',
    alertWatch: 'निगरानी',
    alertWarning: 'चेतावनी',
    alertDanger: 'खतरा',
    alertStatusUnavailable: 'उपलब्ध छैन',
    activeFloodAlerts: 'सक्रिय सूचना',
    recentFloodAlerts: 'हालसालैका सूचना',
    noActiveFloodAlerts: 'हालका वर्गीकृत मापनमा सक्रिय सूचना छैन।',
    noRecentFloodAlerts: 'हालसालैका सूचना छैनन्।',
    alertActiveSummary: 'हाल उपलब्ध स्रोतबाट {count} सक्रिय सूचना।',
    alertNormalSummary: '{count} ताजा मापन चेतावनी तहभन्दा तल वर्गीकृत छन्। यसले क्षेत्र सुरक्षित भएको पुष्टि गर्दैन।',
    alertUnavailableSummary: 'बाढी जोखिम मूल्याङ्कन गर्न ताजा र वर्गीकृत मापन उपलब्ध छैन।',
    alertOfficialKind: 'आधिकारिक स्रोतको स्थिति/प्रतिवेदन',
    alertGeneratedKind: 'स्वचालित रूपमा सिर्जना गरिएको जोखिम सूचना',
    alertRecentLabel: 'हालसालैको · हालको स्थिति पुष्टि भएको छैन',
    alertLocation: 'जिल्ला',
    alertRiver: 'नदी',
    alertReading: 'पछिल्लो मापन',
    alertClassification: 'स्रोतको वर्गीकरण',
    alertThresholdRiskDescription: 'स्रोतले प्रकाशित गरेको नदीको सीमा पुगेको ताजा मापनबाट स्वचालित रूपमा पहिचान गरिएको हो। यो DHM को आधिकारिक बुलेटिन होइन।',
    alertSourceReportedRiverStatus: 'BIPAD ले दिएको स्थिति। आधिकारिक सन्दर्भका लागि लिङ्क गरिएको स्रोत हेर्नुहोस्।',
    alertRainfallRiskDescription: 'स्रोतले दिएको ताजा वर्षा चेतावनी वर्गीकरणबाट सिर्जना गरिएको सम्भावित बाढी जोखिम सूचना; यस साइटले वर्षाको सीमा आफैं बनाएको होइन।',
    alertOfficialBipadActiveReport: 'स्रोतले सक्रिय भनेको पुष्टि भएको BIPAD बाढीसम्बन्धी प्रतिवेदन; यहाँ गम्भीरताको तह तोकिएको छैन।',
    alertOfficialBipadRecentReport: 'हालसालैको पुष्टि भएको BIPAD बाढीसम्बन्धी प्रतिवेदन; स्रोतले सक्रिय भनेको छैन।',
    alertDhmRiverSource: 'DHM नदी निगरानी',
    alertDhmRainSource: 'DHM वर्षा निगरानी',
    alertBipadRiverSource: 'BIPAD नदी मापन',
    alertBipadRainSource: 'BIPAD वर्षा मापन',
    alertBipadAlertsSource: 'पुष्टि भएका BIPAD सूचना',
    alertCaveat: 'DHM वा BIPAD ले स्पष्ट चेतावनी वर्गीकरण दिएको अवस्थामा मात्र वर्षा जोखिम देखाइन्छ। हराएको, पुरानो वा वर्गीकरण नभएको मापनबाट सूचना बनाइँदैन। यो आधिकारिक आपत्कालीन चेतावनी सेवा होइन।',
    alertNotificationTitle: 'सजग नेपाल बाढी सूचना: {level}',
    alertNotificationBody: '{name} · {district} · {reading} · {source}',
    notificationRequestFailed: 'नोटिफिकेसन अनुमति माग्न सकिएन।'
  });
  Object.assign(strings.en, {
    communityNav: 'Community Reports',
    communityMapLegend: 'Unverified community report',
    communityEyebrow: 'COMMUNITY INCIDENT REPORTS',
    communityTitle: 'Community Flood & Incident Reporting',
    communityIntro: 'Share a local incident to help neighbors. Reports are public and start as unverified.',
    communityDisclaimer: 'Community reports are not official DHM or BIPAD warnings. Contact local emergency services if anyone is in immediate danger.',
    reporterName: 'Reporter name (optional)',
    incidentType: 'Incident type',
    incidentChoose: 'Choose an incident',
    incidentFlooding: 'Local flooding',
    incidentRisingRiver: 'Rising river',
    incidentBlockedRoad: 'Blocked road',
    incidentDamagedBridge: 'Damaged bridge',
    incidentLandslide: 'Landslide',
    incidentWaterlogging: 'Waterlogging',
    incidentAssistance: 'Community needing assistance',
    reportDistrict: 'District',
    incidentChooseDistrict: 'Choose a district',
    reportMunicipality: 'Municipality',
    reportLocation: 'Exact location or landmark',
    chooseReportPin: 'Choose a pin on the map',
    reportPinOptional: 'A map pin is optional if you enter an exact location.',
    reportPinInstructions: 'The report form is closed. Click the incident location on the map.',
    reportPinSet: 'Map pin selected: {coordinates}',
    reportIncidentTime: 'Incident date and time',
    reportDescription: 'Description',
    reportPhoto: 'Photo (optional, JPEG or PNG; max 3 MB)',
    reportConsent: 'I understand this report may be displayed publicly with its location and photo.',
    reportFormReady: 'Reports are stored by the Sajag Nepal server and marked Unverified.',
    submitReport: 'Submit report',
    communityRecent: 'Recent community reports',
    refreshReports: 'Refresh',
    reportsLoading: 'Loading community reports…',
    reportsEmpty: 'No community reports have been submitted yet.',
    reportsUnavailable: 'Community reports could not be loaded. Please try again.',
    reportSubmitting: 'Submitting report…',
    reportSubmitted: 'Report submitted and marked Unverified.',
    reportSubmitError: 'The report could not be submitted. Please check the form and try again.',
    reportRateLimited: 'Too many reports from this connection. Please try again later.',
    reportStorageFull: 'Community report storage is full. Please try again later.',
    reportPhotoInvalid: 'Choose a JPEG or PNG image no larger than 3 MB.',
    reportPhotoTooLarge: 'The selected photo is larger than 3 MB.',
    reportLocationRequired: 'Enter an exact location or choose a map pin.',
    reportPinLabel: 'Select location',
    reportCoordinates: 'Map pin: {coordinates}',
    reportBy: 'Reported by {name}',
    reportUnknownReporter: 'Community member',
    reportStatusUnverified: 'Unverified',
    reportStatusUnderReview: 'Under Review',
    reportStatusVerified: 'Verified',
    reportStatusNote: 'Community-submitted report · not an official warning',
    incidentTypeFloodingLabel: 'Local flooding',
    incidentTypeRisingRiverLabel: 'Rising river',
    incidentTypeBlockedRoadLabel: 'Blocked road',
    incidentTypeDamagedBridgeLabel: 'Damaged bridge',
    incidentTypeLandslideLabel: 'Landslide',
    incidentTypeWaterloggingLabel: 'Waterlogging',
    incidentTypeAssistanceNeededLabel: 'Assistance needed'
  });
  Object.assign(strings.ne, {
    communityNav: 'समुदायका प्रतिवेदन',
    communityMapLegend: 'अपुष्ट समुदाय प्रतिवेदन',
    communityEyebrow: 'समुदायका घटना प्रतिवेदन',
    communityTitle: 'समुदायको बाढी तथा घटना प्रतिवेदन',
    communityIntro: 'छिमेकीलाई जानकारी दिन स्थानीय घटना साझा गर्नुहोस्। प्रतिवेदन सार्वजनिक हुन्छन् र सुरुमा अपुष्ट हुन्छन्।',
    communityDisclaimer: 'समुदायका प्रतिवेदन आधिकारिक DHM वा BIPAD चेतावनी होइनन्। कसैलाई तत्काल खतरा भए स्थानीय आपत्कालीन सेवामा सम्पर्क गर्नुहोस्।',
    reporterName: 'प्रतिवेदकको नाम (वैकल्पिक)',
    incidentType: 'घटनाको प्रकार',
    incidentChoose: 'घटना छान्नुहोस्',
    incidentFlooding: 'स्थानीय बाढी',
    incidentRisingRiver: 'नदीको सतह बढ्दै',
    incidentBlockedRoad: 'सडक अवरुद्ध',
    incidentDamagedBridge: 'पुलमा क्षति',
    incidentLandslide: 'पहिरो',
    incidentWaterlogging: 'पानी जमेको',
    incidentAssistance: 'सहयोग आवश्यक भएको समुदाय',
    reportDistrict: 'जिल्ला',
    incidentChooseDistrict: 'जिल्ला छान्नुहोस्',
    reportMunicipality: 'नगरपालिका/गाउँपालिका',
    reportLocation: 'ठ्याक्कै स्थान वा चिन्ह',
    chooseReportPin: 'नक्सामा स्थान छान्नुहोस्',
    reportPinOptional: 'ठ्याक्कै स्थान लेखेमा नक्साको पिन वैकल्पिक हुन्छ।',
    reportPinInstructions: 'प्रतिवेदन फाराम बन्द गरिएको छ। नक्सामा घटनास्थल छान्नुहोस्।',
    reportPinSet: 'नक्सामा स्थान छानियो: {coordinates}',
    reportIncidentTime: 'घटना भएको मिति र समय',
    reportDescription: 'विवरण',
    reportPhoto: 'तस्बिर (वैकल्पिक, JPEG वा PNG; अधिकतम ३ MB)',
    reportConsent: 'यो प्रतिवेदन स्थान र तस्बिरसहित सार्वजनिक देखिन सक्छ भन्ने म बुझ्छु।',
    reportFormReady: 'प्रतिवेदन Sajag Nepal सर्भरमा सुरक्षित हुन्छ र अपुष्ट रूपमा चिन्हित हुन्छ।',
    submitReport: 'प्रतिवेदन पठाउनुहोस्',
    communityRecent: 'हालसालैका समुदायका प्रतिवेदन',
    refreshReports: 'पुनः लोड गर्नुहोस्',
    reportsLoading: 'समुदायका प्रतिवेदन लोड हुँदैछन्…',
    reportsEmpty: 'अहिलेसम्म कुनै समुदाय प्रतिवेदन पठाइएको छैन।',
    reportsUnavailable: 'समुदायका प्रतिवेदन लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।',
    reportSubmitting: 'प्रतिवेदन पठाउँदै…',
    reportSubmitted: 'प्रतिवेदन पठाइयो र अपुष्ट रूपमा चिन्हित गरियो।',
    reportSubmitError: 'प्रतिवेदन पठाउन सकिएन। फाराम जाँचेर पुनः प्रयास गर्नुहोस्।',
    reportRateLimited: 'यो जडानबाट धेरै प्रतिवेदन पठाइएको छ। कृपया पछि पुनः प्रयास गर्नुहोस्।',
    reportStorageFull: 'समुदाय प्रतिवेदन भण्डारण भरिएको छ। कृपया पछि पुनः प्रयास गर्नुहोस्।',
    reportPhotoInvalid: '३ MB भन्दा सानो JPEG वा PNG तस्बिर छान्नुहोस्।',
    reportPhotoTooLarge: 'छानिएको तस्बिर ३ MB भन्दा ठूलो छ।',
    reportLocationRequired: 'ठ्याक्कै स्थान लेख्नुहोस् वा नक्सामा स्थान छान्नुहोस्।',
    reportPinLabel: 'स्थान छान्नुहोस्',
    reportCoordinates: 'नक्साको स्थान: {coordinates}',
    reportBy: '{name} द्वारा प्रतिवेदित',
    reportUnknownReporter: 'समुदायका सदस्य',
    reportStatusUnverified: 'अपुष्ट',
    reportStatusUnderReview: 'समीक्षामा',
    reportStatusVerified: 'पुष्टि भएको',
    reportStatusNote: 'समुदायबाट पठाइएको प्रतिवेदन · आधिकारिक चेतावनी होइन',
    incidentTypeFloodingLabel: 'स्थानीय बाढी',
    incidentTypeRisingRiverLabel: 'नदीको सतह बढ्दै',
    incidentTypeBlockedRoadLabel: 'सडक अवरुद्ध',
    incidentTypeDamagedBridgeLabel: 'पुलमा क्षति',
    incidentTypeLandslideLabel: 'पहिरो',
    incidentTypeWaterloggingLabel: 'पानी जमेको',
    incidentTypeAssistanceNeededLabel: 'सहयोग आवश्यक'
  });
  const districtsNe = {
    Achham: 'अछाम', Arghakhanchi: 'अर्घाखाँची', Baglung: 'बागलुङ', Baitadi: 'बैतडी',
    Bajhang: 'बझाङ', Bajura: 'बाजुरा', Banke: 'बाँके', Bara: 'बारा',
    Bardiya: 'बर्दिया', Bhaktapur: 'भक्तपुर', Bhojpur: 'भोजपुर', Chitwan: 'चितवन',
    Dadeldhura: 'डडेल्धुरा', Dailekh: 'दैलेख', Dang: 'दाङ', Darchula: 'दार्चुला',
    Dhading: 'धादिङ', Dhankuta: 'धनकुटा', Dhanusha: 'धनुषा', Dolakha: 'दोलखा',
    Dolpa: 'डोल्पा', Doti: 'डोटी', 'East Nawalparasi': 'पूर्वी नवलपरासी',
    'East Rukum': 'पूर्वी रुकुम', Gorkha: 'गोरखा', Gulmi: 'गुल्मी', Humla: 'हुम्ला',
    Ilam: 'इलाम', Jajarkot: 'जाजरकोट', Jhapa: 'झापा', Jumla: 'जुम्ला',
    Kailali: 'कैलाली', Kalikot: 'कालिकोट', Kanchanpur: 'कञ्चनपुर', Kapilvastu: 'कपिलवस्तु',
    Kaski: 'कास्की', Kathmandu: 'काठमाडौं', Kavrepalanchok: 'काभ्रेपलाञ्चोक',
    Kapilbastu: 'कपिलवस्तु', Khotang: 'खोटाङ', Lalitpur: 'ललितपुर', Lamjung: 'लमजुङ', Mahottari: 'महोत्तरी',
    Makawanpur: 'मकवानपुर', Makwanpur: 'मकवानपुर', Manang: 'मनाङ', Morang: 'मोरङ', Mugu: 'मुगु',
    Mustang: 'मुस्ताङ', Myagdi: 'म्याग्दी', Nawalpur: 'नवलपुर',
    'Nawalparasi East': 'पूर्वी नवलपरासी', 'Nawalparasi West': 'पश्चिम नवलपरासी',
    Nuwakot: 'नुवाकोट', Okhaldhunga: 'ओखलढुङ्गा', Palpa: 'पाल्पा', Panchthar: 'पाँचथर',
    Parbat: 'पर्वत', Parsa: 'पर्सा', Pyuthan: 'प्युठान', Ramechhap: 'रामेछाप',
    Rasuwa: 'रसुवा', Rautahat: 'रौतहट', Rolpa: 'रोल्पा', Rukum: 'रुकुम',
    'Rukum East': 'पूर्वी रुकुम', 'Rukum West': 'पश्चिम रुकुम', 'West Rukum': 'पश्चिम रुकुम',
    Rupandehi: 'रुपन्देही', Salyan: 'सल्यान', Sankhuwasabha: 'संखुवासभा', Sunsari: 'सुनसरी',
    Saptari: 'सप्तरी', Sarlahi: 'सर्लाही', Sindhuli: 'सिन्धुली',
    Sindhupalchok: 'सिन्धुपाल्चोक', Siraha: 'सिराहा', Solukhumbu: 'सोलुखुम्बु',
    Surkhet: 'सुर्खेत', Syangja: 'स्याङ्जा', Tanahun: 'तनहुँ', Taplejung: 'ताप्लेजुङ',
    Tehrathum: 'तेह्रथुम', Udayapur: 'उदयपुर', 'West Nawalparasi': 'पश्चिम नवलपरासी'
  };
  const riversNe = { Bhotekoshi: 'भोटेकोशी', 'Bhote Koshi': 'भोटेकोशी', Trishuli: 'त्रिशूली', Narayani: 'नारायणी', Koshi: 'कोशी', Karnali: 'कर्णाली', Bagmati: 'बागमती' };
  const districtNameOverrides = {
    CHITAWAN: 'Chitwan',
    KABHREPALANCHOK: 'Kavrepalanchok',
    NAWALPARASI_E: 'East Nawalparasi',
    NAWALPARASI_W: 'West Nawalparasi',
    RUKUM_E: 'East Rukum',
    RUKUM_W: 'West Rukum',
    TANAHU: 'Tanahun',
    TERHATHUM: 'Tehrathum'
  };
  const districtNameAliases = new Map();
  const districtBoundaryLayers = new Map();
  let districtFeatures = [];
  const priorityLocations = [
    { district: 'Rasuwa', name: 'Rasuwagadhi', nameNe: 'रसुवागढी', coordinates: [28.285, 85.369] },
    { district: 'Rasuwa', name: 'Timure', nameNe: 'टिमुरे', coordinates: [28.254, 85.375] },
    { district: 'Rasuwa', name: 'Syafrubesi', nameNe: 'स्याफ्रुबेसी', coordinates: [28.166, 85.364] },
    { district: 'Nuwakot', name: 'Bidur', nameNe: 'विदुर', coordinates: [27.902, 85.166] },
    { district: 'Nuwakot', name: 'Belkotgadhi', nameNe: 'बेलकोटगढी', coordinates: [27.862, 85.075] },
    { district: 'Dhading', name: 'Galchhi', nameNe: 'गल्छी', coordinates: [27.819, 84.934] },
    { district: 'Dhading', name: 'Gajuri', nameNe: 'गजुरी', coordinates: [27.770, 84.879] },
    { district: 'Dhading', name: 'Benighat-Rorang', nameNe: 'बेनीघाट–रोराङ', coordinates: [27.783, 84.806] },
    { district: 'Gorkha', name: 'Gandaki area', nameNe: 'गण्डकी क्षेत्र', coordinates: [27.923, 84.771] },
    { district: 'Gorkha', name: 'Shahid Lakhan area', nameNe: 'शहीद लखन क्षेत्र', coordinates: [27.880, 84.730] },
    { district: 'Chitwan', name: 'Ichchhakamana', nameNe: 'इच्छाकामना', coordinates: [27.740, 84.570] },
    { district: 'Tanahun', name: 'Devghat', nameNe: 'देवघाट', coordinates: [27.720, 84.420] },
    { district: 'Tanahun', name: 'Aanbukhaireni', nameNe: 'आँबुखैरेनी', coordinates: [27.870, 84.530] },
    { district: 'East Nawalparasi', name: 'Narayani downstream area', nameNe: 'नारायणी तल्लो तटीय क्षेत्र', coordinates: [27.640, 84.080] }
  ];
  let language = 'en';
  let latestRiverData = null;
  let latestRainfallData = null;
  let latestBipadRiverData = null;
  let latestBipadRainfallData = null;
  let latestBipadAlertsData = null;
  let requestInFlight = false;
  let districtMap = null;
  const priorityMarkers = [];
  let priorityLayer = null;
  let districtBoundaryLayer = null;
  let riverStationLayer = null;
  let rainfallStationLayer = null;
  let bipadRiverLayer = null;
  let communityReportLayer = null;
  let reportPinMarker = null;
  let communityReports = [];
  let communityReportsFailed = false;
  let communityReportRequestId = 0;
  let communityFormStateKey = 'reportFormReady';
  let reportPinPicking = false;
  let closingCommunityDialogForPin = false;
  let selectedReportPin = null;
  const $ = (selector) => document.querySelector(selector);
  let emergencyContacts = null;
  let emergencyContactsFailed = false;
  let hospitals = null;
  let hospitalsFailed = false;
  const floodAlertHistory = new Map();
  const knownActiveFloodAlerts = new Map();
  let hasFloodAlertBaseline = false;
  let floodAlertSnapshot = {
    alerts: [],
    activeAlerts: [],
    checkedSources: {},
    currentLevel: 'unavailable',
    monitoredCount: 0
  };

  function applyLanguage(next) {
    language = next;
    try { localStorage.setItem('sajag-language', language); } catch (error) { console.warn('Language preference could not be saved.', error); }
    document.documentElement.lang = language === 'ne' ? 'ne' : 'en';
    document.body.classList.toggle('lang-ne', language === 'ne');
    $('#map-district-search').placeholder = strings[language].districtSearchPlaceholder;
    $('#hospital-search').placeholder = strings[language].hospitalSearchPlaceholder;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const value = strings[language][element.dataset.i18n];
      if (value !== undefined) element.innerHTML = value;
    });
    updateReportDistrictOptions();
    setCommunityFormState(communityFormStateKey);
    if (selectedReportPin) {
      const coordinates = `${selectedReportPin.latitude.toFixed(5)}, ${selectedReportPin.longitude.toFixed(5)}`;
      $('#report-pin-status').textContent = strings[language].reportPinSet.replace('{coordinates}', coordinates);
    } else if (!reportPinPicking) {
      $('#report-pin-status').textContent = strings[language].reportPinOptional;
    }
    renderCommunityReports();
    renderCommunityMapMarkers();
    document.querySelectorAll('[data-language]').forEach((button) => {
      const active = button.dataset.language === language;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('#district option').forEach((option) => {
      if (!option.value) option.textContent = strings[language].noDistrict;
      else if (option.dataset.labelEn) {
        option.textContent = language === 'ne' && option.dataset.labelNe ? option.dataset.labelNe : option.dataset.labelEn;
      } else {
        option.textContent = language === 'ne' && districtsNe[option.value] ? districtsNe[option.value] : option.value;
      }
    });
    renderEmergencyContacts();
    renderHospitals();
    updateDistrictOptions([
      ...(latestRiverData?.stations ?? []),
      ...(latestRainfallData?.stations ?? []),
      ...(latestBipadRiverData?.stations ?? [])
    ]);
    updateMapLabels();
    renderMonitoring();
  }

  function renderEmergencyContacts() {
    const state = $('#emergency-directory-state');
    const list = $('#emergency-contact-list');
    if (!state || !list) return;
    list.replaceChildren();
    if (!Array.isArray(emergencyContacts)) {
      state.textContent = strings[language][emergencyContactsFailed ? 'emergencyLoadError' : 'emergencyLoading'];
      return;
    }

    state.textContent = '';
    emergencyContacts.forEach((contact) => {
      const card = document.createElement('article');
      card.className = 'emergency-contact-card';

      const category = document.createElement('p');
      category.className = 'emergency-contact-category';
      category.textContent = `${strings[language].emergencyCategory}: ${language === 'ne' ? contact.categoryNe : contact.category}`;

      const name = document.createElement('h3');
      name.className = 'emergency-contact-name';
      name.textContent = contact.nameEn;

      const nameNe = document.createElement('p');
      nameNe.className = 'emergency-contact-name-ne';
      nameNe.lang = 'ne';
      nameNe.textContent = contact.nameNe;

      const phone = document.createElement('a');
      phone.className = 'emergency-contact-call';
      phone.href = `tel:${contact.phone}`;
      phone.setAttribute('aria-label', `${strings[language].emergencyCall} ${contact.nameEn} ${contact.phone}`);
      const callLabel = document.createElement('span');
      callLabel.textContent = strings[language].emergencyCall;
      const number = document.createElement('strong');
      number.textContent = contact.phone;
      phone.append(callLabel, number);

      const verified = document.createElement('p');
      verified.className = 'emergency-contact-verified';
      verified.textContent = `${strings[language].emergencyVerified} · ${strings[language].emergencyLastVerified}: ${contact.lastVerified}`;

      const source = document.createElement('a');
      source.className = 'emergency-contact-source';
      source.href = contact.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = strings[language].emergencyOfficialSource;

      card.append(category, name, nameNe, phone, verified, source);
      list.append(card);
    });
  }

  async function loadEmergencyContacts() {
    try {
      const contacts = await fetchJson('/data/emergency-contacts.json');
      const valid = Array.isArray(contacts) && contacts.length > 0 && contacts.every((contact) =>
        contact &&
        typeof contact.id === 'string' &&
        typeof contact.nameEn === 'string' &&
        typeof contact.nameNe === 'string' &&
        typeof contact.phone === 'string' &&
        /^\d+$/.test(contact.phone) &&
        typeof contact.category === 'string' &&
        typeof contact.categoryNe === 'string' &&
        typeof contact.sourceUrl === 'string' &&
        new URL(contact.sourceUrl).protocol === 'https:' &&
        contact.verificationStatus === 'verified' &&
        /^\d{4}-\d{2}-\d{2}$/.test(contact.lastVerified)
      );
      if (!valid) throw new Error('Emergency contact data did not match the expected format');
      emergencyContacts = contacts;
      emergencyContactsFailed = false;
      renderEmergencyContacts();
    } catch (error) {
      emergencyContactsFailed = true;
      console.error('Unable to load emergency contact directory:', error);
      renderEmergencyContacts();
    }
  }

  function renderHospitals() {
    const state = $('#hospital-directory-state');
    const list = $('#hospital-list');
    const search = $('#hospital-search');
    if (!state || !list || !search) return;
    list.replaceChildren();
    if (!Array.isArray(hospitals)) {
      state.textContent = strings[language][hospitalsFailed ? 'hospitalLoadError' : 'hospitalLoading'];
      return;
    }

    const query = search.value.trim().toLocaleLowerCase();
    const matching = hospitals.filter((hospital) => {
      const terms = [hospital.name, hospital.province, hospital.district, hospital.location, hospital.phone]
        .filter((term) => typeof term === 'string');
      Object.entries(districtsNe).forEach(([district, districtNe]) => {
        if (terms.some((term) => term.toLocaleLowerCase().includes(district.toLocaleLowerCase()))) {
          terms.push(districtNe);
        }
      });
      return !query || terms.some((term) => term.toLocaleLowerCase().includes(query));
    });

    state.textContent = matching.length
      ? strings[language].hospitalCount.replace('{count}', String(matching.length))
      : strings[language].hospitalNoResults;
    matching.forEach((hospital) => {
      const card = document.createElement('article');
      card.className = 'hospital-card';

      const name = document.createElement('h3');
      name.textContent = hospital.name;

      const location = document.createElement('p');
      location.className = 'hospital-card-location';
      location.textContent = `${strings[language].hospitalLocation}: ${hospital.location}`;

      const details = [hospital.district, hospital.province].filter(Boolean);
      if (details.length) {
        const area = document.createElement('p');
        area.className = 'hospital-card-area';
        area.textContent = [
          hospital.district && `${strings[language].hospitalDistrict}: ${hospital.district}`,
          hospital.province && `${strings[language].hospitalProvince}: ${hospital.province}`
        ].filter(Boolean).join(' · ');
        card.append(name, location, area);
      } else {
        card.append(name, location);
      }

      const contactLabel = document.createElement('p');
      contactLabel.className = 'hospital-contact-label';
      contactLabel.textContent = strings[language].hospitalContactLabel;

      const phone = document.createElement('a');
      phone.className = 'hospital-call';
      phone.href = `tel:${hospital.phone.replace(/[^\d+]/g, '')}`;
      phone.setAttribute('aria-label', `${strings[language].hospitalCall} ${hospital.name} ${hospital.phone}`);
      const callText = document.createElement('span');
      callText.textContent = strings[language].hospitalCall;
      const number = document.createElement('strong');
      number.textContent = hospital.phone;
      phone.append(callText, number);

      const source = document.createElement('p');
      source.className = 'hospital-card-source';
      const sourceDescription = hospital.source === 'User-provided list (not independently verified)'
        ? strings[language].hospitalUserSource
        : hospital.source;
      source.textContent = `${strings[language].hospitalSource}: ${sourceDescription}`;
      card.append(contactLabel, phone, source);
      list.append(card);
    });
  }

  async function loadHospitals() {
    try {
      const records = await fetchJson('/data/hospitals.json');
      const valid = Array.isArray(records) && records.length > 0 && records.every((hospital) =>
        hospital &&
        typeof hospital.name === 'string' &&
        (hospital.province === null || typeof hospital.province === 'string') &&
        (hospital.district === null || typeof hospital.district === 'string') &&
        typeof hospital.location === 'string' &&
        typeof hospital.phone === 'string' &&
        /^[\d-]+$/.test(hospital.phone) &&
        typeof hospital.source === 'string'
      );
      if (!valid) throw new Error('Hospital data did not match the expected format');
      hospitals = records;
      hospitalsFailed = false;
      renderHospitals();
    } catch (error) {
      hospitalsFailed = true;
      console.error('Unable to load hospital directory:', error);
      renderHospitals();
    }
  }

  function reportTypeLabel(type) {
    const key = {
      flooding: 'incidentTypeFloodingLabel',
      'rising-river': 'incidentTypeRisingRiverLabel',
      'blocked-road': 'incidentTypeBlockedRoadLabel',
      'damaged-bridge': 'incidentTypeDamagedBridgeLabel',
      landslide: 'incidentTypeLandslideLabel',
      waterlogging: 'incidentTypeWaterloggingLabel',
      'assistance-needed': 'incidentTypeAssistanceNeededLabel'
    }[type];
    return key ? strings[language][key] : type;
  }

  function reportStatusLabel(status) {
    const key = {
      unverified: 'reportStatusUnverified',
      'under-review': 'reportStatusUnderReview',
      verified: 'reportStatusVerified'
    }[status] || 'reportStatusUnverified';
    return strings[language][key];
  }

  function setCommunityFormState(key) {
    communityFormStateKey = key;
    $('#community-form-state').textContent = strings[language][key];
  }

  function communityReportError(key) {
    return Object.assign(new Error(strings[language][key]), { translationKey: key });
  }

  function renderCommunityReports() {
    const list = $('#community-report-list');
    const state = $('#community-reports-state');
    if (!list || !state) return;
    list.replaceChildren();
    if (communityReportsFailed) {
      state.textContent = strings[language].reportsUnavailable;
      return;
    }
    if (!communityReports.length) {
      state.textContent = strings[language].reportsEmpty;
      return;
    }
    state.textContent = '';
    communityReports.forEach((report) => {
      const card = document.createElement('article');
      card.className = 'community-report-card';
      const heading = document.createElement('div');
      heading.className = 'community-report-card-heading';
      const title = document.createElement('h4');
      title.textContent = reportTypeLabel(report.incidentType);
      const status = document.createElement('span');
      status.className = `community-report-status ${report.status === 'verified' ? 'verified' : report.status === 'under-review' ? 'under-review' : 'unverified'}`;
      status.textContent = reportStatusLabel(report.status);
      heading.append(title, status);

      const area = document.createElement('p');
      area.className = 'community-report-area';
      const district = language === 'ne' && districtsNe[report.district]
        ? districtsNe[report.district]
        : report.district;
      area.textContent = `${report.municipality}, ${district}`;

      const description = document.createElement('p');
      description.className = 'community-report-description';
      description.textContent = report.description;

      const locationText = report.location ||
        (Number.isFinite(report.latitude) && Number.isFinite(report.longitude)
          ? strings[language].reportCoordinates.replace(
            '{coordinates}',
            `${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}`
          )
          : '');
      const location = document.createElement('p');
      location.className = 'community-report-location';
      location.textContent = locationText;

      const reporter = document.createElement('p');
      reporter.className = 'community-report-byline';
      reporter.textContent = strings[language].reportBy.replace(
        '{name}',
        report.reporterName || strings[language].reportUnknownReporter
      );

      const time = document.createElement('time');
      time.className = 'community-report-time';
      time.dateTime = report.incidentAt;
      time.textContent = new Date(report.incidentAt).toLocaleString(language === 'ne' ? 'ne-NP' : 'en-NP');

      const statusNote = document.createElement('p');
      statusNote.className = 'community-report-note';
      statusNote.textContent = strings[language].reportStatusNote;
      card.append(heading, area, description);
      if (locationText) card.append(location);
      card.append(reporter, time, statusNote);
      if (typeof report.photoUrl === 'string') {
        const image = document.createElement('img');
        image.className = 'community-report-photo';
        image.src = report.photoUrl;
        image.alt = strings[language].reportPhoto;
        image.loading = 'lazy';
        card.append(image);
      }
      list.append(card);
    });
  }

  function renderCommunityMapMarkers() {
    if (!districtMap || !communityReportLayer || !window.L) return;
    communityReportLayer.clearLayers();
    communityReports.forEach((report) => {
      if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)) return;
      const marker = window.L.circleMarker([report.latitude, report.longitude], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#805b8f',
        fillOpacity: 0.95
      }).addTo(communityReportLayer);
      const popup = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = reportTypeLabel(report.incidentType);
      const area = document.createElement('p');
      const district = language === 'ne' && districtsNe[report.district]
        ? districtsNe[report.district]
        : report.district;
      area.textContent = `${report.municipality}, ${district}`;
      const details = document.createElement('p');
      details.textContent = report.description;
      const status = document.createElement('small');
      status.textContent = strings[language].reportStatusNote;
      popup.append(title, area, details, status);
      marker.bindPopup(popup);
    });
  }

  async function loadCommunityReports() {
    const requestId = ++communityReportRequestId;
    const state = $('#community-reports-state');
    state.textContent = strings[language].reportsLoading;
    try {
      const response = await fetch('/api/community-reports', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Community reports returned HTTP ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload.reports) || payload.reports.some((report) =>
        !report || typeof report.id !== 'string' ||
        typeof report.incidentType !== 'string' ||
        typeof report.district !== 'string' ||
        typeof report.description !== 'string' ||
        typeof report.status !== 'string'
      )) throw new Error('Community report response did not match the expected format');
      if (requestId !== communityReportRequestId) return;
      communityReports = payload.reports;
      communityReportsFailed = false;
      renderCommunityReports();
      renderCommunityMapMarkers();
    } catch (error) {
      if (requestId !== communityReportRequestId) return;
      communityReportsFailed = true;
      console.error('Unable to load community reports:', error);
      renderCommunityReports();
    }
  }

  function setDefaultIncidentTime() {
    const localDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    $('#report-incident-time').value = localDate.toISOString().slice(0, 16);
  }

  async function submitCommunityReport(event) {
    event.preventDefault();
    const form = $('#community-report-form');
    if (!form.reportValidity()) return;
    const location = $('#report-location').value.trim();
    if (!location && !selectedReportPin) {
      setCommunityFormState('reportLocationRequired');
      $('#report-location').focus();
      return;
    }
    const photoFile = $('#report-photo').files[0];
    if (photoFile && (photoFile.size > 3 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(photoFile.type))) {
      setCommunityFormState(photoFile.size > 3 * 1024 * 1024 ? 'reportPhotoTooLarge' : 'reportPhotoInvalid');
      return;
    }
    const submitButton = $('#community-submit');
    submitButton.disabled = true;
    setCommunityFormState('reportSubmitting');
    try {
      let photoData = null;
      if (photoFile) {
        const bytes = new Uint8Array(await photoFile.arrayBuffer());
        let binary = '';
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
        }
        photoData = btoa(binary);
      }
      const response = await fetch('/api/community-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterName: $('#reporter-name').value,
          incidentType: $('#incident-type').value,
          district: $('#report-district').value,
          municipality: $('#report-municipality').value,
          location,
          description: $('#report-description').value,
          incidentAt: new Date($('#report-incident-time').value).toISOString(),
          latitude: selectedReportPin?.latitude ?? null,
          longitude: selectedReportPin?.longitude ?? null,
          photoData,
          website: $('#report-website').value,
          consent: $('#report-consent').checked
        })
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 429) throw communityReportError('reportRateLimited');
        if (response.status === 507) throw communityReportError('reportStorageFull');
        if (result.error === 'invalid_photo') throw communityReportError('reportPhotoInvalid');
        throw communityReportError('reportSubmitError');
      }
      communityReportRequestId += 1;
      communityReports = [result.report, ...communityReports.filter((report) => report.id !== result.report.id)];
      communityReportsFailed = false;
      form.reset();
      selectedReportPin = null;
      reportPinPicking = false;
      $('#report-map-pick-help').hidden = true;
      if (reportPinMarker) reportPinMarker.remove();
      reportPinMarker = null;
      $('#report-pin-status').textContent = strings[language].reportPinOptional;
      setDefaultIncidentTime();
      renderCommunityReports();
      renderCommunityMapMarkers();
      setCommunityFormState('reportSubmitted');
    } catch (error) {
      console.error('Unable to submit community report:', error);
      setCommunityFormState(error.translationKey || 'reportSubmitError');
    } finally {
      submitButton.disabled = false;
    }
  }

  function fitMapToSelection() {
    if (!districtMap) return;
    const selection = $('#district').value;
    if (!selection && districtBoundaryLayer) {
      districtMap.fitBounds(districtBoundaryLayer.getBounds(), { padding: [12, 12], maxZoom: 7, animate: false });
      return;
    }
    if (selection && !selection.startsWith('river:')) {
      const districtLayer = districtBoundaryLayers.get(canonicalDistrict(selection));
      if (districtLayer?.getBounds().isValid()) {
        districtMap.fitBounds(districtLayer.getBounds(), { padding: [20, 20], maxZoom: 9, animate: false });
        return;
      }
    }
    const stations = selectedStations([
      ...(latestRiverData?.stations ?? []),
      ...(latestRainfallData?.stations ?? []),
      ...(latestBipadRiverData?.stations ?? [])
    ]).filter((station) => Number.isFinite(station.lat) && Number.isFinite(station.lon));
    const locations = selection && !selection.startsWith('river:')
      ? priorityLocations.filter((location) => canonicalDistrict(location.district) === canonicalDistrict(selection))
      : [];
    const coordinates = [
      ...stations.map((station) => [station.lat, station.lon]),
      ...locations.map((location) => location.coordinates)
    ];
    if (coordinates.length) {
      districtMap.fitBounds(window.L.latLngBounds(coordinates), { padding: [20, 20], maxZoom: 9, animate: false });
    } else if (districtBoundaryLayer) {
      districtMap.fitBounds(districtBoundaryLayer.getBounds(), { padding: [12, 12], maxZoom: 7, animate: false });
    } else {
      districtMap.setView([28.25, 84.0], 6, { animate: false });
    }
  }

  function updateMapLabels() {
    for (const { marker, location } of priorityMarkers) {
      const name = language === 'ne' ? location.nameNe : location.name;
      marker.setTooltipContent(name);
      marker.setPopupContent(`<strong>${name}</strong><br>${language === 'ne' ? districtsNe[location.district] : location.district}<br>${strings[language].priorityDisclaimer}`);
    }
    districtBoundaryLayers.forEach((layer, district) => {
      if (layer) layer.setTooltipContent(language === 'ne' && districtsNe[district] ? districtsNe[district] : district);
    });
    renderRiverMap();
  }

  function initializeMap() {
    if (!window.L) {
      $('#map-error').hidden = false;
      $('#district-map').hidden = true;
      return;
    }
    try {
      districtMap = window.L.map('district-map', {
        scrollWheelZoom: false,
        preferCanvas: true,
        tap: true
      }).setView([28.25, 84.0], 6);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).addTo(districtMap);
      districtMap.createPane('districtBoundaries');
      districtMap.getPane('districtBoundaries').style.zIndex = '350';
      priorityLayer = window.L.layerGroup().addTo(districtMap);
      riverStationLayer = window.L.layerGroup().addTo(districtMap);
      rainfallStationLayer = window.L.layerGroup().addTo(districtMap);
      bipadRiverLayer = window.L.layerGroup().addTo(districtMap);
      communityReportLayer = window.L.layerGroup().addTo(districtMap);
      for (const location of priorityLocations) {
        const districtLabel = language === 'ne' ? districtsNe[location.district] : location.district;
        const name = language === 'ne' ? location.nameNe : location.name;
        const marker = window.L.circleMarker(location.coordinates, {
          radius: 6,
          color: '#ffffff',
          weight: 2,
          fillColor: '#347c91',
          fillOpacity: 1
        }).addTo(priorityLayer);
        marker.bindTooltip(name, { direction: 'top', offset: [0, -7] });
        marker.bindPopup(`<strong>${name}</strong><br>${districtLabel}<br>${strings[language].priorityDisclaimer}`);
        marker.on('click', () => {
          if (!reportPinPicking) selectDistrict(location.district);
        });
        priorityMarkers.push({ marker, location });
      }
      districtMap.on('tileerror', () => {
        if (!districtMap._tilesLoaded) $('#map-error').hidden = false;
      });
      districtMap.on('click', (event) => {
        if (!reportPinPicking) return;
        reportPinPicking = false;
        const { lat, lng } = event.latlng;
        selectedReportPin = { latitude: lat, longitude: lng };
        if (reportPinMarker) reportPinMarker.remove();
        reportPinMarker = window.L.marker(event.latlng).addTo(districtMap);
        $('#report-map-pick-help').hidden = true;
        const coordinates = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        $('#report-pin-status').textContent = strings[language].reportPinSet.replace('{coordinates}', coordinates);
        $('#community-dialog').showModal();
      });
      window.setTimeout(() => districtMap && districtMap.invalidateSize(), 0);
      updateMapLabels();
      renderCommunityMapMarkers();
    } catch (error) {
      $('#map-error').hidden = false;
      console.error('Unable to initialize the district map:', error);
    }
  }

  async function loadDistrictBoundaries() {
    try {
      const response = await fetch('/data/nepal-districts.geojson', { cache: 'force-cache' });
      if (!response.ok) throw new Error(`District boundaries returned HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.features) || data.features.length !== 77) {
        throw new Error('District boundary data did not contain all 77 districts');
      }
      districtFeatures = data.features.filter((feature) =>
        typeof feature.properties?.district === 'string' &&
        ['Polygon', 'MultiPolygon'].includes(feature.geometry?.type)
      );
      if (districtFeatures.length !== 77) throw new Error('District boundary data contains invalid features');
      districtFeatures.forEach((feature) => {
        const district = displayDistrictName(feature.properties.district);
        registerDistrictName(feature.properties.district, district);
        districtBoundaryLayers.set(district, null);
      });
      registerDistrictName('Nawalparasi East', 'East Nawalparasi');
      registerDistrictName('Nawalpur', 'East Nawalparasi');
      priorityLocations.forEach((location) => registerDistrictName(location.district));
      updateDistrictOptions([
        ...(latestRiverData?.stations ?? []),
        ...(latestRainfallData?.stations ?? []),
        ...(latestBipadRiverData?.stations ?? [])
      ]);
      if (!districtMap || !window.L) return;
      districtBoundaryLayer = window.L.geoJSON(data, {
        pane: 'districtBoundaries',
        style: (feature) => ({
          color: districtKey(canonicalDistrict(feature.properties.district)) === districtKey(canonicalDistrict($('#district').value))
            ? '#347c91'
            : '#738a87',
          weight: districtKey(canonicalDistrict(feature.properties.district)) === districtKey(canonicalDistrict($('#district').value))
            ? 2
            : 0.8,
          opacity: 0.85,
          fillColor: '#ffffff',
          fillOpacity: 0.015
        }),
        onEachFeature: (feature, layer) => {
          const district = displayDistrictName(feature.properties.district);
          districtBoundaryLayers.set(district, layer);
          const label = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
          layer.bindTooltip(label, { sticky: true, direction: 'auto' });
          layer.on('click', () => {
            if (!reportPinPicking) selectDistrict(district);
          });
        }
      }).addTo(districtMap);
      updateDistrictOptions([
        ...(latestRiverData?.stations ?? []),
        ...(latestRainfallData?.stations ?? []),
        ...(latestBipadRiverData?.stations ?? [])
      ]);
      renderRiverMap();
      fitMapToSelection();
    } catch (error) {
      $('#map-error').hidden = false;
      console.error('Unable to load district boundary data:', error);
    }
  }

  function selectDistrict(district) {
    if (!district) {
      $('#district').value = '';
      $('#district').dispatchEvent(new Event('change'));
      return;
    }
    const canonical = canonicalDistrict(district);
    const option = [...$('#district').options].find((item) =>
      item.value && districtKey(canonicalDistrict(item.value)) === districtKey(canonical)
    );
    if (!option) return;
    $('#district').value = option.value;
    $('#map-district-search').value = language === 'ne' && districtsNe[canonical]
      ? districtsNe[canonical]
      : option.dataset.labelEn || option.value;
    $('#district').dispatchEvent(new Event('change'));
  }

  function setConnection(state, labelKey) {
    const badge = $('#connection-state');
    badge.dataset.state = state;
    $('#connection-label').textContent = strings[language][labelKey];
  }

  function displayTime(value) {
    return new Intl.DateTimeFormat(language === 'ne' ? 'ne-NP' : 'en-NP', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kathmandu'
    }).format(new Date(value));
  }

  function selectedStations(stations) {
    const selection = $('#district').value;
    if (!selection) return stations;
    if (selection.startsWith('river:')) {
      const riverName = selection.slice(6).toLocaleLowerCase();
      return stations.filter((station) => (station.river || '').toLocaleLowerCase() === riverName);
    }
    const selectedDistrict = canonicalDistrict(selection);
    return stations.filter((station) =>
      districtKey(canonicalDistrict(station.district)) === districtKey(selectedDistrict)
    );
  }

  function selectedDistrictLabel() {
    const selection = $('#district').value;
    if (!selection) return strings[language].noDistrict;
    if (selection.startsWith('river:')) return selection.slice(6);
    const district = canonicalDistrict(selection);
    return language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
  }

  function districtCenter(district) {
    const layer = districtBoundaryLayers.get(canonicalDistrict(district));
    if (layer?.getBounds().isValid()) {
      const center = layer.getBounds().getCenter();
      return { lat: center.lat, lon: center.lng };
    }
    const feature = districtFeatures.find((item) =>
      districtKey(canonicalDistrict(item.properties.district)) === districtKey(canonicalDistrict(district))
    );
    if (!feature) return null;
    const points = [];
    const collect = (coordinates) => {
      if (!Array.isArray(coordinates)) return;
      if (coordinates.length >= 2 && Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1])) {
        points.push(coordinates);
        return;
      }
      coordinates.forEach(collect);
    };
    collect(feature.geometry.coordinates);
    if (!points.length) return null;
    const longitudes = points.map(([lon]) => lon);
    const latitudes = points.map(([, lat]) => lat);
    return {
      lon: (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
      lat: (Math.min(...latitudes) + Math.max(...latitudes)) / 2
    };
  }

  function distanceKm(left, right) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const deltaLat = radians(right.lat - left.lat);
    const deltaLon = radians(right.lon - left.lon);
    const a = Math.sin(deltaLat / 2) ** 2 +
      Math.cos(radians(left.lat)) * Math.cos(radians(right.lat)) * Math.sin(deltaLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function nearbyRiverStations(district, stations) {
    const center = districtCenter(district);
    if (!center) return [];
    return stations
      .filter((station) => Number.isFinite(station.lat) && Number.isFinite(station.lon))
      .map((station) => ({ station, distance: distanceKm(center, { lat: station.lat, lon: station.lon }) }))
      .filter(({ distance }) => distance <= 50)
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 3)
      .map(({ station, distance }) => ({ ...station, nearbyDistanceKm: Math.round(distance * 10) / 10 }));
  }

  function districtKey(district) {
    return String(district || '').toLocaleLowerCase().replaceAll(/[^a-z0-9]/g, '');
  }

  function displayDistrictName(value) {
    const raw = String(value || '').trim();
    const override = districtNameOverrides[raw.toLocaleUpperCase()];
    if (override) return override;
    return raw.toLocaleLowerCase().replaceAll(/(^|[\s_-])([a-z])/g, (_, separator, letter) =>
      `${separator}${letter.toLocaleUpperCase()}`
    );
  }

  function registerDistrictName(rawName, canonicalName = displayDistrictName(rawName)) {
    if (!rawName || !canonicalName) return;
    districtNameAliases.set(districtKey(rawName), canonicalName);
    districtNameAliases.set(districtKey(canonicalName), canonicalName);
    if (canonicalName === 'East Nawalparasi') {
      ['Nawalparasi East', 'Nawalpur'].forEach((alias) =>
        districtNameAliases.set(districtKey(alias), canonicalName)
      );
    } else if (canonicalName === 'West Nawalparasi') {
      districtNameAliases.set(districtKey('Nawalparasi West'), canonicalName);
    }
  }

  function canonicalDistrict(district) {
    const key = districtKey(district);
    if (districtNameAliases.has(key)) return districtNameAliases.get(key);
    const priority = priorityLocations.find((location) => districtKey(location.district) === key);
    return priority ? priority.district : displayDistrictName(district);
  }

  function currentRiverStatus(station) {
    if (station.status === 'unknown' || !station.observedAt) return 'unknown';
    const age = Date.now() - Date.parse(station.observedAt);
    return age >= 0 && age <= staleAfterMs ? station.status : 'unknown';
  }

  function isFreshBipadRiverReading(station) {
    if (station.level === null || !station.observedAt) return false;
    const age = Date.now() - Date.parse(station.observedAt);
    return age >= 0 && age <= staleAfterMs;
  }

  function updateDistrictOptions(stations) {
    const select = $('#district');
    const previous = select.value;
    const districts = [...new Set([
      ...districtFeatures.map((feature) => displayDistrictName(feature.properties.district)),
      ...stations.map((station) => canonicalDistrict(station.district)).filter(Boolean),
      ...priorityLocations.map((location) => location.district)
    ])].sort((left, right) => left.localeCompare(right));
    const rivers = [...new Set(stations.map((station) => station.river).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right));
    const allAreas = new Option(strings[language].noDistrict, '');
    select.replaceChildren(allAreas);
    for (const district of districts) {
      const option = new Option(district, district);
      option.dataset.labelEn = district;
      if (districtsNe[district]) option.dataset.labelNe = districtsNe[district];
      if (language === 'ne' && option.dataset.labelNe) option.textContent = option.dataset.labelNe;
      select.add(option);
    }
    const districtSearchOptions = $('#district-search-options');
    districtSearchOptions.replaceChildren();
    districts.forEach((district) => {
      const option = new Option(district);
      option.label = districtsNe[district] || district;
      districtSearchOptions.append(option);
    });
    for (const river of rivers) {
      const option = new Option(river, `river:${river}`);
      option.dataset.labelEn = river;
      const translation = Object.entries(riversNe).find(([key]) => key.toLocaleLowerCase().replaceAll(' ', '') === river.toLocaleLowerCase().replaceAll(' ', ''));
      if (translation) option.dataset.labelNe = translation[1];
      if (language === 'ne' && option.dataset.labelNe) option.textContent = option.dataset.labelNe;
      select.add(option);
    }
    if ([...select.options].some((option) => option.value === previous)) select.value = previous;
    if (document.activeElement !== $('#map-district-search')) {
      const district = canonicalDistrict(previous);
      $('#map-district-search').value = previous && !previous.startsWith('river:')
        ? language === 'ne' && districtsNe[district] ? districtsNe[district] : previous
        : '';
    }
    updateReportDistrictOptions();
  }

  function updateReportDistrictOptions() {
    const select = $('#report-district');
    if (!select) return;
    const previous = select.value;
    const districts = [...new Set(districtFeatures.map((feature) =>
      displayDistrictName(feature.properties.district)
    ))].sort((left, right) => left.localeCompare(right));
    select.replaceChildren(new Option(strings[language].incidentChooseDistrict, ''));
    districts.forEach((district) => {
      const option = new Option(
        language === 'ne' && districtsNe[district] ? districtsNe[district] : district,
        district
      );
      select.add(option);
    });
    if (districts.includes(previous)) select.value = previous;
  }

  function markerColor(status) {
    return {
      danger: '#a63d35',
      warning: '#d58a27',
      'below-warning': '#34829a',
      unknown: '#74858a'
    }[status] || '#74858a';
  }

  function stationIcon(shape, status) {
    const statusClass = ['danger', 'warning', 'below-warning', 'unknown'].includes(status) ? status : 'unknown';
    const shapeClass = shape === 'rain' ? 'station-symbol-rain' : 'station-symbol-bipad';
    return window.L.divIcon({
      className: 'station-div-icon',
      html: `<span class="station-symbol ${shapeClass} station-status-${statusClass}" aria-hidden="true"></span>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }

  function createStationPopup(station, sourceLabel, readingType = 'river') {
    const content = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = station.name;
    const status = document.createElement('p');
    const currentStatus = currentRiverStatus(station);
    const age = station.observedAt ? Date.now() - Date.parse(station.observedAt) : Infinity;
    const statusLabel = currentStatus === 'unknown'
      ? !station.observedAt ? strings[language].readingUnavailable
        : age < 0 || age > staleAfterMs ? strings[language].readingOutdated
          : strings[language].readingUnclassified
      : strings[language][currentStatus === 'warning' ? 'activeWarning' : currentStatus === 'below-warning' ? 'belowWarning' : currentStatus];
    status.textContent = statusLabel || strings[language].unknown;
    content.append(title, status);
    if (station.district) {
      const district = document.createElement('p');
      const districtName = canonicalDistrict(station.district);
      district.textContent = `${strings[language].districtLabel}: ${language === 'ne' && districtsNe[districtName] ? districtsNe[districtName] : districtName}`;
      content.append(district);
    }
    if (station.river) {
      const river = document.createElement('p');
      river.textContent = station.river;
      content.append(river);
    }
    const value = readingType === 'rainfall' ? station.value : station.level;
    if (value !== null && value !== undefined) {
      const level = document.createElement('p');
      const unit = station.unit ? ` ${station.unit}` : '';
      level.textContent = `${strings[language].latestReading}: ${value}${unit}`;
      content.append(level);
    } else {
      const noValue = document.createElement('p');
      noValue.textContent = strings[language].readingUnavailable;
      content.append(noValue);
    }
    if (readingType === 'river') {
      if (station.warningLevel !== null && station.warningLevel !== undefined) {
        const warning = document.createElement('p');
        warning.textContent = `${strings[language].warningThreshold}: ${station.warningLevel}`;
        content.append(warning);
      }
      if (station.dangerLevel !== null && station.dangerLevel !== undefined) {
        const danger = document.createElement('p');
        danger.textContent = `${strings[language].dangerThreshold}: ${station.dangerLevel}`;
        content.append(danger);
      }
    }
    const source = document.createElement('p');
    source.textContent = `${strings[language].source}: ${sourceLabel}`;
    content.append(source);
    if (station.observedAt) {
      const observed = document.createElement('p');
      observed.textContent = `${strings[language].issued}: ${displayTime(station.observedAt)}`;
      content.append(observed);
    }
    return content;
  }

  function updateDistrictBoundaryStyles() {
    if (!districtBoundaryLayer) return;
    const selected = $('#district').value && !$('#district').value.startsWith('river:')
      ? districtKey(canonicalDistrict($('#district').value))
      : '';
    districtBoundaryLayer.setStyle((feature) => {
      const isSelected = selected &&
        districtKey(canonicalDistrict(feature.properties.district)) === selected;
      return {
        color: isSelected ? '#347c91' : '#738a87',
        weight: isSelected ? 2 : 0.8,
        opacity: 0.85,
        fillColor: isSelected ? '#72a9b5' : '#ffffff',
        fillOpacity: isSelected ? 0.12 : 0.015
      };
    });
  }

  function renderRiverMap() {
    if (!districtMap || !riverStationLayer || !rainfallStationLayer || !bipadRiverLayer || !priorityLayer) return;
    riverStationLayer.clearLayers();
    rainfallStationLayer.clearLayers();
    bipadRiverLayer.clearLayers();
    const selection = $('#district').value;
    const selectedPriorityLocations = priorityLocations.filter((location) =>
      !selection || (!selection.startsWith('river:') && canonicalDistrict(location.district) === canonicalDistrict(selection))
    );
    priorityLayer.clearLayers();
    for (const { marker, location } of priorityMarkers) {
      if (selectedPriorityLocations.includes(location)) marker.addTo(priorityLayer);
    }
    const dhmStations = latestRiverData
      ? selectedStations(latestRiverData.stations)
      : [];
    const rainfallStations = latestRainfallData
      ? selectedStations(latestRainfallData.stations)
      : [];
    const bipadStations = latestBipadRiverData
      ? selectedStations(latestBipadRiverData.stations).filter((station) =>
        isFreshBipadRiverReading(station) &&
        Number.isFinite(station.lat) && Number.isFinite(station.lon)
      )
      : [];
    for (const station of dhmStations) {
      const marker = window.L.circleMarker([station.lat, station.lon], {
        radius: currentRiverStatus(station) === 'danger' || currentRiverStatus(station) === 'warning' ? 8 : 6,
        color: '#ffffff',
        weight: 2,
        fillColor: markerColor(currentRiverStatus(station)),
        fillOpacity: 1
      }).addTo(riverStationLayer);
      const tooltip = document.createElement('span');
      tooltip.textContent = station.name;
      marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -7] });
      marker.bindPopup(createStationPopup(station, strings[language].dhmRiverSource));
    }
    for (const station of rainfallStations) {
      if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
      const marker = window.L.marker([station.lat, station.lon], {
        icon: stationIcon('rain', currentRiverStatus(station)),
        keyboard: true,
        title: station.name
      }).addTo(rainfallStationLayer);
      const tooltip = document.createElement('span');
      tooltip.textContent = station.name;
      marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -7] });
      marker.bindPopup(createStationPopup(station, strings[language].dhmRainSource, 'rainfall'));
    }
    for (const station of bipadStations) {
      const marker = window.L.marker([station.lat, station.lon], {
        icon: stationIcon('bipad', currentRiverStatus(station)),
        keyboard: true,
        title: station.name
      }).addTo(bipadRiverLayer);
      const tooltip = document.createElement('span');
      tooltip.textContent = station.name;
      marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -7] });
      marker.bindPopup(createStationPopup(station, strings[language].bipadRiverSourceLabel));
    }
    updateDistrictBoundaryStyles();
    const center = districtMap.getCenter();
    $('#open-map-link').href = `https://www.openstreetmap.org/#map=${districtMap.getZoom()}/${center.lat}/${center.lng}`;
  }

  function createStationCard(station, sourceLabel = strings[language].dhmRiverSource) {
    const card = document.createElement('article');
    card.className = 'alert-card';
    const level = document.createElement('span');
    const currentStatus = currentRiverStatus(station);
    level.className = `alert-level ${currentStatus === 'danger' ? 'emergency' : currentStatus}`;
    level.textContent = strings[language][currentStatus === 'below-warning' ? 'belowWarning' : currentStatus === 'warning' ? 'activeWarning' : currentStatus] || strings[language].unknown;
    const copy = document.createElement('div');
    copy.className = 'alert-copy';
    const title = document.createElement('h3');
    title.textContent = station.name;
    const details = document.createElement('p');
    const value = station.level === null ? strings[language].unknown : `${station.level}`;
    details.textContent = `${strings[language].gaugeValue}: ${value}${station.warningLevel === null ? '' : ` · ${strings[language].warningThreshold}: ${station.warningLevel}`}${station.dangerLevel === null ? '' : ` · ${strings[language].dangerThreshold}: ${station.dangerLevel}`}`;
    const source = document.createElement('span');
    source.className = 'alert-source';
    const districtName = canonicalDistrict(station.district);
    const districtLabel = language === 'ne' && districtsNe[districtName] ? districtsNe[districtName] : districtName;
    const statusSource = station.statusSource === 'BIPAD-reported'
      ? ` · ${strings[language].bipadStatusReported}`
      : '';
    const coordinates = Number.isFinite(station.lat) && Number.isFinite(station.lon)
      ? ` · ${station.lat.toFixed(3)}, ${station.lon.toFixed(3)}`
      : '';
    const nearbyDistance = Number.isFinite(station.nearbyDistanceKm)
      ? ` · ${strings[language].stationDistance.replace('{distance}', station.nearbyDistanceKm)}`
      : '';
    source.textContent = `${station.river ? `${station.river} · ` : ''}${station.district ? `${districtLabel} · ` : ''}${strings[language].source}: ${sourceLabel}${statusSource}${coordinates}${nearbyDistance}`;
    copy.append(title, details, source);
    const observationAge = station.observedAt ? Date.now() - Date.parse(station.observedAt) : Infinity;
    if (
      currentStatus === 'unknown' &&
      station.relativeComparison &&
      observationAge >= 0 &&
      observationAge <= staleAfterMs
    ) {
      const { relation, peerCount } = station.relativeComparison;
      const comparisonText = strings[language][`bipadRelative${relation[0].toUpperCase()}${relation.slice(1)}`];
      if (comparisonText && Number.isInteger(peerCount) && peerCount > 0) {
        const comparison = document.createElement('p');
        comparison.className = 'alert-source';
        comparison.textContent = `${comparisonText.replace('{count}', peerCount)}. ${strings[language].bipadRelativeCaveat}`;
        copy.append(comparison);
      }
    }
    const time = document.createElement('time');
    time.className = 'alert-time';
    if (station.observedAt) {
      time.dateTime = station.observedAt;
      const age = Date.now() - Date.parse(station.observedAt);
      const staleLabel = age < 0 || age > staleAfterMs
        ? `${strings[language].readingOutdated} · `
        : '';
      time.textContent = `${staleLabel}${strings[language].issued}: ${displayTime(station.observedAt)}`;
    } else {
      time.textContent = strings[language].readingUnavailable;
    }
    card.append(level, copy, time);
    return card;
  }

  function renderRainfall() {
    const list = $('#rainfall-list');
    list.replaceChildren();
    if (!latestRainfallData) {
      $('#rainfall-state span:last-child').textContent = strings[language].rainfallUnavailable;
      return;
    }
    const stations = selectedStations(latestRainfallData.stations).filter((station) => {
      const age = station.observedAt ? Date.now() - Date.parse(station.observedAt) : Infinity;
      return station.current && station.observedAt && age >= 0 && age <= staleAfterMs && station.value !== null;
    }).sort((left, right) => Date.parse(right.observedAt) - Date.parse(left.observedAt));
    if (!stations.length) {
      $('#rainfall-state span:last-child').textContent = strings[language].rainfallEmpty
        .replace('{district}', selectedDistrictLabel());
      return;
    }
    $('#rainfall-state span:last-child').textContent = `${latestRainfallData.source} · ${strings[language].issued}: ${displayTime(latestRainfallData.generatedAt)}`;
    stations.slice(0, $('#district').value ? 25 : 8).forEach((station) => {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      const district = canonicalDistrict(station.district);
      const districtName = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
      name.textContent = districtName ? `${station.name} · ${districtName}` : station.name;
      const value = document.createElement('span');
      value.textContent = `${station.value} ${station.unit}`;
      const time = document.createElement('time');
      time.dateTime = station.observedAt;
      time.textContent = `${strings[language].latestObservation}: ${displayTime(station.observedAt)}`;
      const source = document.createElement('small');
      const coordinates = Number.isFinite(station.lat) && Number.isFinite(station.lon)
        ? ` · ${station.lat.toFixed(3)}, ${station.lon.toFixed(3)}`
        : '';
      source.textContent = `${strings[language].source}: ${latestRainfallData.source}${coordinates}`;
      item.append(name, value, time, source);
      list.append(item);
    });
  }

  function renderBipadMonitoring() {
    const successCount = [latestBipadRiverData, latestBipadRainfallData, latestBipadAlertsData]
      .filter(Boolean).length;
    const formattedCount = language === 'ne'
      ? String(successCount).replace(/\d/g, (digit) => '०१२३४५६७८९'[Number(digit)])
      : new Intl.NumberFormat('en-NP').format(successCount);
    $('#bipad-state').textContent = strings[language].bipadSummary.replace('{available}', formattedCount);

    const riverList = $('#bipad-river-list');
    riverList.replaceChildren();
    const riverStations = latestBipadRiverData
      ? selectedStations(latestBipadRiverData.stations).filter(isFreshBipadRiverReading)
      : [];
    if (!latestBipadRiverData) {
      $('#bipad-river-state').textContent = strings[language].bipadUnavailable;
    } else if (!riverStations.length) {
      $('#bipad-river-state').textContent = strings[language].bipadRiverEmpty
        .replace('{district}', selectedDistrictLabel());
    } else {
      $('#bipad-river-state').textContent = `${strings[language].bipadRiverSource} · ${strings[language].issued}: ${displayTime(latestBipadRiverData.generatedAt)} · ${strings[language].bipadFreshness}`;
      riverStations.slice(0, 25).forEach((station) => {
        riverList.append(createStationCard(station, strings[language].bipadRiverSource));
      });
    }

    const rainfallList = $('#bipad-rainfall-list');
    rainfallList.replaceChildren();
    const rainStations = latestBipadRainfallData
      ? selectedStations(latestBipadRainfallData.stations).filter((station) => {
        const age = station.observedAt ? Date.now() - Date.parse(station.observedAt) : Infinity;
        return station.current && age >= 0 && age <= staleAfterMs && station.value !== null;
      })
      : [];
    if (!latestBipadRainfallData) {
      $('#bipad-rain-state').textContent = strings[language].bipadUnavailable;
    } else if (!rainStations.length) {
      $('#bipad-rain-state').textContent = strings[language].bipadRainEmpty
        .replace('{district}', selectedDistrictLabel());
    } else {
      $('#bipad-rain-state').textContent = `${strings[language].bipadRainSource} · ${strings[language].issued}: ${displayTime(latestBipadRainfallData.generatedAt)}`;
      rainStations.slice(0, 25).forEach((station) => {
        const item = document.createElement('li');
        const name = document.createElement('strong');
        const district = canonicalDistrict(station.district);
        const districtName = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
        name.textContent = `${station.name} · ${districtName}`;
        const value = document.createElement('span');
        value.textContent = `${station.value} ${station.unit}`;
        const time = document.createElement('time');
        time.dateTime = station.observedAt;
        time.textContent = `${strings[language].latestObservation}: ${displayTime(station.observedAt)}`;
        const source = document.createElement('small');
        const coordinates = Number.isFinite(station.lat) && Number.isFinite(station.lon)
          ? ` · ${station.lat.toFixed(3)}, ${station.lon.toFixed(3)}`
          : '';
        source.textContent = `${strings[language].source}: ${latestBipadRainfallData.source}${coordinates}`;
        item.append(name, value, time, source);
        rainfallList.append(item);
      });
    }

    const alertList = $('#bipad-alert-list');
    alertList.replaceChildren();
    const alerts = latestBipadAlertsData
      ? selectedStations(latestBipadAlertsData.alerts)
      : [];
    if (!latestBipadAlertsData) {
      $('#bipad-alert-state').textContent = strings[language].bipadAlertUnavailable;
    } else if (!alerts.length) {
      $('#bipad-alert-state').textContent = strings[language].bipadAlertsEmpty
        .replace('{district}', selectedDistrictLabel());
    } else {
      $('#bipad-alert-state').textContent = `${strings[language].bipadAlertSource} · ${strings[language].issued}: ${displayTime(latestBipadAlertsData.generatedAt)}`;
      alerts.slice(0, 20).forEach((alert) => {
        const card = document.createElement('article');
        card.className = 'alert-card';
        const badge = document.createElement('span');
        badge.className = 'alert-level bipad-verified';
        badge.textContent = alert.active
          ? `${strings[language].bipadAlertActive} · ${strings[language].bipadAlertSource}`
          : strings[language].bipadAlertSource;
        const copy = document.createElement('div');
        copy.className = 'alert-copy';
        const title = document.createElement('h3');
        title.textContent = alert.title;
        const description = document.createElement('p');
        const district = canonicalDistrict(alert.district);
        const districtName = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
        description.textContent = `${districtName} · ${alert.description || alert.type}`;
        copy.append(title, description);
        const settlements = document.createElement('span');
        settlements.className = 'alert-source';
        settlements.textContent = alert.affectedSettlements?.length
          ? `${strings[language].affectedSettlements}: ${alert.affectedSettlements.join(', ')}`
          : strings[language].noSettlementsReported;
        copy.append(settlements);
        const time = document.createElement('time');
        time.className = 'alert-time';
        time.dateTime = alert.observedAt;
        time.textContent = `${strings[language].issued}: ${displayTime(alert.observedAt)}`;
        card.append(badge, copy, time);
        alertList.append(card);
      });
    }
  }

  function formatAlertCount(count) {
    const formatted = new Intl.NumberFormat(language === 'ne' ? 'ne-NP' : 'en-NP').format(count);
    return formatted;
  }

  function sourceNameForAlert(alert) {
    const sourceKeys = {
      dhmRiver: 'alertDhmRiverSource',
      dhmRainfall: 'alertDhmRainSource',
      bipadRiver: 'alertBipadRiverSource',
      bipadRainfall: 'alertBipadRainSource',
      bipadAlerts: 'alertBipadAlertsSource'
    };
    return strings[language][sourceKeys[alert.sourceKey]] || alert.source;
  }

  function createFloodAlertCard(alert, recent = false) {
    const card = document.createElement('article');
    card.className = `flood-alert-card${recent ? ' is-recent' : ''}`;

    const badge = document.createElement('span');
    badge.className = `alert-level flood-level-${alert.level}`;
    badge.textContent = strings[language][`alert${alert.level[0].toUpperCase()}${alert.level.slice(1)}`];

    const copy = document.createElement('div');
    copy.className = 'flood-alert-copy';
    const title = document.createElement('h4');
    title.textContent = alert.name;
    const location = document.createElement('p');
    const district = canonicalDistrict(alert.district);
    const districtName = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
    const locationParts = [`${strings[language].alertLocation}: ${districtName}`];
    const riverName = language === 'ne' && riversNe[alert.river] ? riversNe[alert.river] : alert.river;
    if (riverName) locationParts.push(`${strings[language].alertRiver}: ${riverName}`);
    location.textContent = locationParts.join(' · ');
    copy.append(title, location);

    if (alert.reading !== null) {
      const reading = document.createElement('p');
      reading.className = 'flood-alert-reading';
      reading.textContent = `${strings[language].alertReading}: ${alert.reading}${alert.unit ? ` ${alert.unit}` : ''}`;
      copy.append(reading);
    }

    const description = document.createElement('p');
    description.className = 'flood-alert-description';
    description.textContent = strings[language][alert.description] || '';
    copy.append(description);

    const kind = document.createElement('span');
    kind.className = 'flood-alert-kind';
    kind.textContent = strings[language][alert.sourceKind === 'official' ? 'alertOfficialKind' : 'alertGeneratedKind'];
    copy.append(kind);

    const source = document.createElement('a');
    source.className = 'flood-alert-source';
    source.href = alert.sourceUrl;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = `${strings[language].source}: ${sourceNameForAlert(alert)}`;
    copy.append(source);

    if (recent) {
      const recentLabel = document.createElement('span');
      recentLabel.className = 'flood-alert-recent-label';
      recentLabel.textContent = strings[language].alertRecentLabel;
      copy.append(recentLabel);
    }

    const time = document.createElement('time');
    time.className = 'alert-time';
    time.dateTime = alert.observedAt;
    time.textContent = `${strings[language].issued}: ${displayTime(alert.observedAt)}`;
    card.append(badge, copy, time);
    return card;
  }

  function updateNotificationControls() {
    const button = $('#enable-notifications');
    const status = $('#notification-status');
    if (!('Notification' in window)) {
      status.textContent = strings[language].notificationUnsupported;
      button.disabled = true;
    } else if (!window.isSecureContext) {
      status.textContent = strings[language].notificationSecureContext;
      button.disabled = true;
    } else if (window.Notification.permission === 'granted') {
      status.textContent = strings[language].notificationEnabled;
      button.textContent = strings[language].notificationEnabled;
      button.disabled = true;
    } else if (window.Notification.permission === 'denied') {
      status.textContent = strings[language].notificationDenied;
      button.disabled = true;
    } else {
      status.textContent = strings[language].notificationPermissionNeeded;
      button.textContent = strings[language].enableNotifications;
      button.disabled = false;
    }
  }

  async function requestNotificationPermission() {
    if (!('Notification' in window) || !window.isSecureContext) {
      updateNotificationControls();
      return;
    }
    $('#notification-status').textContent = strings[language].notificationRequesting;
    try {
      await window.Notification.requestPermission();
      updateNotificationControls();
    } catch (error) {
      console.error('Unable to request browser notification permission:', error);
      $('#notification-status').textContent = strings[language].notificationRequestFailed;
    }
  }

  function sendFloodAlertNotification(alert) {
    if (!('Notification' in window) || window.Notification.permission !== 'granted' || !window.isSecureContext) return;
    const level = strings[language][`alert${alert.level[0].toUpperCase()}${alert.level.slice(1)}`];
    const district = canonicalDistrict(alert.district);
    const districtName = language === 'ne' && districtsNe[district] ? districtsNe[district] : district;
    const reading = alert.reading === null
      ? strings[language][alert.description]
      : `${alert.reading}${alert.unit ? ` ${alert.unit}` : ''}`;
    const title = strings[language].alertNotificationTitle.replace('{level}', level);
    const body = strings[language].alertNotificationBody
      .replace('{name}', alert.name)
      .replace('{district}', districtName)
      .replace('{reading}', reading)
      .replace('{source}', sourceNameForAlert(alert));
    try {
      const notification = new window.Notification(title, {
        body,
        tag: `sajag-flood-${alert.id}`,
        renotify: false
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch (error) {
      console.error('Unable to display browser flood notification:', error);
    }
  }

  function updateFloodAlertState() {
    const now = Date.now();
    floodAlertSnapshot = window.SajagFloodAlerts.buildFloodAlerts({
      dhmRiver: latestRiverData,
      dhmRainfall: latestRainfallData,
      bipadRiver: latestBipadRiverData,
      bipadRainfall: latestBipadRainfallData,
      bipadAlerts: latestBipadAlertsData
    }, now);

    const currentBySource = new Map();
    floodAlertSnapshot.activeAlerts.forEach((alert) => {
      if (!currentBySource.has(alert.sourceKey)) currentBySource.set(alert.sourceKey, new Set());
      currentBySource.get(alert.sourceKey).add(alert.id);
    });

    if (hasFloodAlertBaseline) {
      window.SajagFloodAlerts.findNewActiveAlerts(
        floodAlertSnapshot.activeAlerts,
        floodAlertSnapshot.checkedSources,
        knownActiveFloodAlerts
      ).forEach(sendFloodAlertNotification);
    }
    Object.entries(floodAlertSnapshot.checkedSources).forEach(([sourceKey, checked]) => {
      if (checked) knownActiveFloodAlerts.set(sourceKey, currentBySource.get(sourceKey) || new Set());
    });
    if (Object.values(floodAlertSnapshot.checkedSources).some(Boolean)) hasFloodAlertBaseline = true;

    floodAlertSnapshot.alerts.forEach((alert) => {
      floodAlertHistory.set(alert.id, { ...alert, lastSeenAt: now });
    });
    const activeIds = new Set(floodAlertSnapshot.activeAlerts.map((alert) => alert.id));
    floodAlertHistory.forEach((alert, id) => {
      alert.active = activeIds.has(id);
      if (!alert.active && now - alert.lastSeenAt > 24 * 60 * 60 * 1000) floodAlertHistory.delete(id);
    });
  }

  function renderFloodAlerts() {
    const activeList = $('#active-flood-alerts');
    const recentList = $('#recent-flood-alerts');
    if (!activeList || !recentList) return;
    activeList.replaceChildren();
    recentList.replaceChildren();

    const now = Date.now();
    const currentSnapshot = window.SajagFloodAlerts.buildFloodAlerts({
      dhmRiver: latestRiverData,
      dhmRainfall: latestRainfallData,
      bipadRiver: latestBipadRiverData,
      bipadRainfall: latestBipadRainfallData,
      bipadAlerts: latestBipadAlertsData
    }, now);
    const level = $('#flood-overall-level');
    const active = currentSnapshot.activeAlerts;
    const activeIds = new Set(active.map((alert) => alert.id));
    const recent = [...floodAlertHistory.values()]
      .filter((alert) => !activeIds.has(alert.id) && now - alert.lastSeenAt <= 24 * 60 * 60 * 1000)
      .sort((left, right) => Date.parse(right.observedAt) - Date.parse(left.observedAt))
      .slice(0, 20);
    const currentLevel = currentSnapshot.monitoredCount
      ? currentSnapshot.currentLevel
      : 'unavailable';
    level.className = `flood-overall-level ${currentLevel}`;
    level.textContent = strings[language][currentLevel === 'unavailable'
      ? 'alertDataUnavailable'
      : `alert${currentLevel[0].toUpperCase()}${currentLevel.slice(1)}`];

    const summary = $('#flood-alert-summary');
    summary.textContent = !currentSnapshot.monitoredCount
      ? strings[language].alertUnavailableSummary
      : active.length
        ? strings[language].alertActiveSummary.replace('{count}', formatAlertCount(active.length))
        : strings[language].alertNormalSummary.replace('{count}', formatAlertCount(currentSnapshot.monitoredCount));

    if (active.length) active.forEach((alert) => activeList.append(createFloodAlertCard(alert)));
    else {
      const empty = document.createElement('p');
      empty.className = 'no-active-alerts';
      empty.textContent = currentSnapshot.monitoredCount
        ? strings[language].noActiveFloodAlerts
        : strings[language].alertUnavailableSummary;
      activeList.append(empty);
    }
    if (recent.length) recent.forEach((alert) => recentList.append(createFloodAlertCard(alert, true)));
    else {
      const empty = document.createElement('p');
      empty.className = 'no-active-alerts';
      empty.textContent = strings[language].noRecentFloodAlerts;
      recentList.append(empty);
    }
    updateNotificationControls();
  }

  function renderPriorityLocations() {
    const list = $('#priority-locations-list');
    list.replaceChildren();
    strings[language].priorityAreas.forEach(([district, places, river]) => {
      const item = document.createElement('li');
      const heading = document.createElement('strong');
      heading.textContent = district;
      const description = document.createElement('span');
      description.textContent = places;
      const riverLabel = document.createElement('small');
      riverLabel.textContent = `${strings[language].priorityAlongRiver}: ${river}`;
      item.append(heading, description, riverLabel);
      list.append(item);
    });
  }

  function renderMonitoring() {
    renderFloodAlerts();
    renderPriorityLocations();
    renderBipadMonitoring();
    const list = $('#alert-list');
    list.replaceChildren();
    const meta = $('#feed-meta');
    const mapStatus = $('#map-data-status');
    if (!latestRiverData) {
      setConnection('error', 'notConnected');
      $('#feed-message').textContent = strings[language].feedErrorTitle;
      $('#feed-description').textContent = strings[language].feedErrorText;
      $('#refresh-copy').textContent = strings[language].refreshCopy;
      mapStatus.textContent = strings[language].mapUnavailable;
      meta.hidden = true;
      renderRiverMap();
      renderRainfall();
      return;
    }
    const allStations = [
      ...latestRiverData.stations,
      ...(latestRainfallData?.stations ?? []),
      ...(latestBipadRiverData?.stations ?? [])
    ];
    updateDistrictOptions(allStations);
    const selection = $('#district').value;
    const districtSelected = selection && !selection.startsWith('river:');
    const stations = selectedStations(latestRiverData.stations);
    const nearbyStations = districtSelected && !stations.length
      ? nearbyRiverStations(selection, latestRiverData.stations)
      : [];
    const displayStations = stations.length ? stations : nearbyStations;
    const danger = stations.filter((station) => currentRiverStatus(station) === 'danger').length;
    const warning = stations.filter((station) => currentRiverStatus(station) === 'warning').length;
    const below = stations.filter((station) => currentRiverStatus(station) === 'below-warning').length;
    const unknown = stations.length - danger - warning - below;
    const hasCurrent = danger + warning + below > 0;
    setConnection(hasCurrent ? 'connected' : 'stale', hasCurrent ? 'connected' : 'stale');
    $('#feed-message').textContent = danger || warning
      ? strings[language].activeThresholds.replace('{count}', danger + warning)
      : districtSelected && !stations.length
        ? nearbyStations.length
          ? strings[language].nearbyGaugeNotice.replace('{count}', nearbyStations.length)
          : strings[language].districtNoRiverStations
        : stations.length ? strings[language].noAlertsTitle : strings[language].mapNoStations;
    const counts = strings[language].mapCounts
      .replace('{danger}', danger)
      .replace('{warning}', warning)
      .replace('{below}', below)
      .replace('{unknown}', unknown);
    $('#feed-description').textContent = `${stations.length ? counts : districtSelected && nearbyStations.length ? counts : strings[language].mapNoStations} ${strings[language].thresholdCaveat}`;
    $('#refresh-copy').textContent = strings[language].liveRefresh;
    meta.hidden = false;
    meta.textContent = `${strings[language].source}: ${strings[language].dhmRiverSource} · ${strings[language].issued}: ${displayTime(latestRiverData.generatedAt)}`;
    mapStatus.textContent = stations.length
      ? `${strings[language].mapUpdated.replace('{time}', displayTime(latestRiverData.generatedAt))} ${danger || warning ? strings[language].mapCounts.replace('{danger}', danger).replace('{warning}', warning).replace('{below}', below).replace('{unknown}', unknown) : strings[language].mapNoWarnings}`
      : strings[language].mapNoStations;
    if (districtSelected && displayStations.length) {
      displayStations
        .sort((left, right) => {
          const order = { danger: 0, warning: 1, 'below-warning': 2, unknown: 3 };
          return order[currentRiverStatus(left)] - order[currentRiverStatus(right)];
        })
        .slice(0, 30)
        .forEach((station) => list.append(createStationCard(station)));
    } else if (districtSelected) {
      const noStations = document.createElement('p');
      noStations.className = 'no-active-alerts';
      noStations.textContent = strings[language].districtNoRiverStations;
      list.append(noStations);
    } else if (danger || warning) {
      stations.filter((station) => ['danger', 'warning'].includes(currentRiverStatus(station)))
        .sort((left, right) => (currentRiverStatus(left) === 'danger' ? -1 : 1) - (currentRiverStatus(right) === 'danger' ? -1 : 1))
        .forEach((station) => list.append(createStationCard(station)));
    } else if (stations.length) {
      const noWarnings = document.createElement('p');
      noWarnings.className = 'no-active-alerts';
      noWarnings.textContent = strings[language].mapNoWarnings;
      list.append(noWarnings);
    }
    renderRiverMap();
    renderRainfall();
  }

  function validRiverResponse(data) {
    return data && data.sourceUrl === 'https://www.dhm.gov.np/hydrology/river-watch' &&
      Number.isFinite(Date.parse(data.generatedAt)) && Array.isArray(data.stations) &&
      data.stations.every((station) => station && typeof station.name === 'string' &&
        Number.isFinite(station.lat) && Number.isFinite(station.lon) &&
        ['danger', 'warning', 'below-warning', 'unknown'].includes(station.status) &&
        (station.observedAt === null || Number.isFinite(Date.parse(station.observedAt))));
  }

  function validRainfallResponse(data) {
    return data && data.sourceUrl === 'https://hydrology.gov.np/#/rainfall_watch' &&
      Number.isFinite(Date.parse(data.generatedAt)) && Array.isArray(data.stations) &&
      data.stations.every((station) => station && typeof station.name === 'string' &&
        Number.isFinite(station.lat) && Number.isFinite(station.lon) &&
        ['danger', 'warning', 'below-warning', 'unknown'].includes(station.status) &&
        (station.observedAt === null || Number.isFinite(Date.parse(station.observedAt))) &&
        (station.value === null || Number.isFinite(station.value)) && typeof station.current === 'boolean');
  }

  function validBipadRiverResponse(data) {
    return data && typeof data.sourceUrl === 'string' &&
      data.sourceUrl.startsWith('https://bipadportal.gov.np/api/v1/river-stations/') &&
      typeof data.source === 'string' && Number.isFinite(Date.parse(data.generatedAt)) && Array.isArray(data.stations) &&
      data.stations.every((station) => station && typeof station.name === 'string' &&
        typeof station.district === 'string' &&
        (station.lat === null || Number.isFinite(station.lat)) &&
        (station.lon === null || Number.isFinite(station.lon)) &&
        ['danger', 'warning', 'below-warning', 'unknown'].includes(station.status) &&
        (station.observedAt === null || Number.isFinite(Date.parse(station.observedAt))) &&
        (station.relativeComparison === undefined ||
          (station.relativeComparison &&
            ['lower', 'higher', 'within'].includes(station.relativeComparison.relation) &&
            Number.isInteger(station.relativeComparison.peerCount) &&
            station.relativeComparison.peerCount > 0)));
  }

  function validBipadRainfallResponse(data) {
    return data && typeof data.sourceUrl === 'string' &&
      data.sourceUrl.startsWith('https://bipadportal.gov.np/api/v1/rain-stations/') &&
      typeof data.source === 'string' && Number.isFinite(Date.parse(data.generatedAt)) && Array.isArray(data.stations) &&
      data.stations.every((station) => station && typeof station.name === 'string' &&
        typeof station.district === 'string' &&
        (station.observedAt === null || Number.isFinite(Date.parse(station.observedAt))) &&
        (station.value === null || Number.isFinite(station.value)) &&
        ['danger', 'warning', 'below-warning', 'unknown'].includes(station.status) &&
        ['BIPAD-reported', 'unknown'].includes(station.statusSource) &&
        typeof station.current === 'boolean');
  }

  function validBipadAlertsResponse(data) {
    return data && typeof data.sourceUrl === 'string' &&
      data.sourceUrl.startsWith('https://bipadportal.gov.np/api/v1/alert/') &&
      typeof data.source === 'string' && Number.isFinite(Date.parse(data.generatedAt)) && Array.isArray(data.alerts) &&
      data.alerts.every((alert) => alert && typeof alert.title === 'string' &&
        typeof alert.district === 'string' && Number.isFinite(Date.parse(alert.observedAt)) &&
        (alert.active === undefined || typeof alert.active === 'boolean') &&
        (alert.affectedSettlements === undefined || Array.isArray(alert.affectedSettlements)));
  }

  function updateBanner(connected) {
    const key = connected ? 'prototypeConnected' : 'prototypeBanner';
    const banner = $('.prototype-banner [data-i18n]');
    if (banner) banner.textContent = strings[language][key];
  }

  async function fetchJson(url) {
    const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Monitoring request failed with status ${response.status}`);
    return response.json();
  }

  async function checkMonitoring() {
    if (requestInFlight) return;
    requestInFlight = true;
    const button = $('#refresh-button');
    button.disabled = true;
    $('#refresh-copy').textContent = strings[language].checking;
    $('#rainfall-state span:last-child').textContent = strings[language].weatherBusy;
    try {
      const [
        riverResult,
        rainfallResult,
        bipadRiverResult,
        bipadRainfallResult,
        bipadAlertsResult
      ] = await Promise.allSettled([
        fetchJson(riverApiUrl),
        fetchJson(rainfallApiUrl),
        fetchJson(bipadRiverApiUrl),
        fetchJson(bipadRainfallApiUrl),
        fetchJson(bipadAlertsApiUrl)
      ]);
      if (riverResult.status === 'fulfilled' && validRiverResponse(riverResult.value)) {
        latestRiverData = riverResult.value;
        updateBanner(true);
      } else {
        latestRiverData = null;
        updateBanner(false);
        console.error('Unable to load verified DHM river station data:', riverResult.status === 'rejected' ? riverResult.reason : 'Invalid API response');
      }
      latestRainfallData = rainfallResult.status === 'fulfilled' && validRainfallResponse(rainfallResult.value)
        ? rainfallResult.value
        : null;
      if (!latestRainfallData && rainfallResult.status === 'rejected') {
        console.error('Unable to load DHM rainfall station data:', rainfallResult.reason);
      }
      latestBipadRiverData = bipadRiverResult.status === 'fulfilled' && validBipadRiverResponse(bipadRiverResult.value)
        ? bipadRiverResult.value
        : null;
      latestBipadRainfallData = bipadRainfallResult.status === 'fulfilled' && validBipadRainfallResponse(bipadRainfallResult.value)
        ? bipadRainfallResult.value
        : null;
      latestBipadAlertsData = bipadAlertsResult.status === 'fulfilled' && validBipadAlertsResponse(bipadAlertsResult.value)
        ? bipadAlertsResult.value
        : null;
      if (!latestBipadRiverData) {
        console.error('Unable to load verified BIPAD river readings:', bipadRiverResult.status === 'rejected' ? bipadRiverResult.reason : 'Invalid API response');
      }
      if (!latestBipadRainfallData) {
        console.error('Unable to load verified BIPAD rainfall readings:', bipadRainfallResult.status === 'rejected' ? bipadRainfallResult.reason : 'Invalid API response');
      }
      if (!latestBipadAlertsData) {
        console.error('Unable to load verified BIPAD alerts:', bipadAlertsResult.status === 'rejected' ? bipadAlertsResult.reason : 'Invalid API response');
      }
      updateFloodAlertState();
      renderMonitoring();
    } finally {
      requestInFlight = false;
      button.disabled = false;
    }
  }

  try { language = localStorage.getItem('sajag-language') === 'ne' ? 'ne' : 'en'; } catch (error) { console.warn('Saved language preference could not be read.', error); }
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => applyLanguage(button.dataset.language)));
  $('#enable-notifications').addEventListener('click', requestNotificationPermission);
  $('#hospital-search').addEventListener('input', renderHospitals);
  $('#open-emergency-dialog').addEventListener('click', () => $('#emergency-dialog').showModal());
  $('#close-emergency-dialog').addEventListener('click', () => $('#emergency-dialog').close());
  $('#emergency-dialog').addEventListener('click', (event) => {
    if (event.target === $('#emergency-dialog')) $('#emergency-dialog').close();
  });
  $('#open-hospital-dialog').addEventListener('click', () => $('#hospital-dialog').showModal());
  $('#close-hospital-dialog').addEventListener('click', () => $('#hospital-dialog').close());
  $('#hospital-dialog').addEventListener('click', (event) => {
    if (event.target === $('#hospital-dialog')) $('#hospital-dialog').close();
  });
  $('#open-community-dialog').addEventListener('click', () => {
    $('#community-dialog').showModal();
    loadCommunityReports();
  });
  $('#close-community-dialog').addEventListener('click', () => $('#community-dialog').close());
  $('#community-dialog').addEventListener('click', (event) => {
    if (event.target === $('#community-dialog')) $('#community-dialog').close();
  });
  $('#community-dialog').addEventListener('close', () => {
    if (closingCommunityDialogForPin) {
      closingCommunityDialogForPin = false;
      return;
    }
    if (selectedReportPin) {
      selectedReportPin = null;
      if (reportPinMarker) reportPinMarker.remove();
      reportPinMarker = null;
      $('#report-pin-status').textContent = strings[language].reportPinOptional;
    }
    if (reportPinPicking) {
      reportPinPicking = false;
      $('#report-map-pick-help').hidden = true;
    }
  });
  $('#community-report-form').addEventListener('submit', submitCommunityReport);
  $('#refresh-community-reports').addEventListener('click', loadCommunityReports);
  $('#report-photo').addEventListener('change', () => {
    const file = $('#report-photo').files[0];
    if (file && file.size > 3 * 1024 * 1024) {
      setCommunityFormState('reportPhotoTooLarge');
    }
  });
  $('#choose-report-pin').addEventListener('click', () => {
    if (!districtMap) {
      setCommunityFormState('mapError');
      return;
    }
    closingCommunityDialogForPin = true;
    $('#community-dialog').close();
    reportPinPicking = true;
    $('#report-map-pick-help').hidden = false;
    $('#district-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => districtMap && districtMap.invalidateSize(), 200);
  });
  $('#refresh-button').addEventListener('click', checkMonitoring);
  $('#district').addEventListener('change', () => {
    const selected = $('#district').value;
    const district = canonicalDistrict(selected);
    $('#map-district-search').value = selected && !selected.startsWith('river:')
      ? language === 'ne' && districtsNe[district] ? districtsNe[district] : selected
      : '';
    updateMapLabels();
    renderMonitoring();
    fitMapToSelection();
  });
  $('#map-district-search').addEventListener('change', () => {
    const search = $('#map-district-search').value.trim();
    if (!search) {
      selectDistrict('');
      return;
    }
    const match = [...$('#district').options].find((option) =>
      option.value && (
        districtKey(canonicalDistrict(option.value)) === districtKey(canonicalDistrict(search)) ||
        districtsNe[canonicalDistrict(option.value)] === search
      )
    );
    if (match) selectDistrict(match.value);
    else $('#map-district-search').value = $('#district').value;
  });
  updateDistrictOptions([]);
  applyLanguage(language);
  setDefaultIncidentTime();
  loadEmergencyContacts();
  loadHospitals();
  loadCommunityReports();
  initializeMap();
  loadDistrictBoundaries();
  checkMonitoring();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      renderMonitoring();
      checkMonitoring();
    }
  }, pollIntervalMs);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      renderMonitoring();
      checkMonitoring();
    }
  });
  window.addEventListener('beforeunload', () => window.clearInterval(timer), { once: true });
})();
