// Mobile nav toggle
const btn = document.querySelector('.nav-toggle');
const nav = document.getElementById('nav');
if (btn && nav) {
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('show');
  });
}

// Evidenzia link attivo
const here = location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav a').forEach(a => {
  const file = a.getAttribute('href').split('/').pop();
  if (file === here) a.classList.add('active');
});

// Anno footer
const y = document.getElementById('year');
if (y) y.textContent = new Date().getFullYear();

// Optional services remain blocked unless a valid, current choice is available.
(function () {
  const consentKey = 'beholderlab_consent_v1';
  const legacyKey = 'beholderlab_cookie_consent';
  const sessionRevokeKey = 'beholderlab_consent_revoked';
  const policyVersion = '1.0';
  const analyticsId = 'G-0D3V5E3Z25';
  const mapUrl = 'https://www.google.com/maps?q=Department+of+Psychology,+Sapienza+University+of+Rome,+Via+dei+Marsi+78,+00185+Rome,+Italy&output=embed';
  const translations = {
    en: {
      bannerTitle: 'Privacy choices',
      bannerCopy: 'This site uses necessary local storage for your privacy choices. Optional Google Analytics and Google Maps are off unless you enable them.',
      accept: 'Accept all',
      reject: 'Reject all',
      manage: 'Manage preferences',
      close: 'Close and reject optional services',
      privacy: 'Privacy Policy',
      cookies: 'Cookie Policy',
      preferences: 'Privacy preferences',
      dialogTitle: 'Privacy preferences',
      necessary: 'Strictly necessary storage',
      necessaryCopy: 'Stores your choices on this device. Always active; it does not track you.',
      analytics: 'Google Analytics',
      analyticsCopy: 'Optional audience statistics. Google resources are loaded only after you opt in.',
      maps: 'Google Maps and external embedded content',
      mapsCopy: 'Optional interactive map. Google receives data when the map is loaded.',
      save: 'Save preferences',
      cancel: 'Cancel',
      storageError: 'Your browser could not save this choice. Optional services will stay off.',
      language: 'Language',
      mapLoad: 'Allow and load Google Maps',
      mapNeed: 'Loading the interactive map connects to Google Maps and may transfer personal data to Google. Read our',
      googlePolicy: "Google's Privacy Policy",
      mapAlternative: 'Open this address in Google Maps (opens in a new tab)',
      address: 'Department of Psychology, Sapienza University of Rome, Via dei Marsi 78, 00185 Rome, Italy'
    },
    it: {
      bannerTitle: 'Scelte sulla privacy',
      bannerCopy: 'Questo sito usa la memoria locale necessaria per ricordare le tue scelte. Google Analytics e Google Maps sono facoltativi e restano disattivati finché non li abiliti.',
      accept: 'Accetta tutti',
      reject: 'Rifiuta tutti',
      manage: 'Gestisci preferenze',
      close: 'Chiudi e rifiuta i servizi facoltativi',
      privacy: 'Informativa privacy',
      cookies: 'Informativa cookie',
      preferences: 'Preferenze privacy',
      dialogTitle: 'Preferenze privacy',
      necessary: 'Memoria strettamente necessaria',
      necessaryCopy: 'Memorizza le tue scelte su questo dispositivo. Sempre attiva; non ti traccia.',
      analytics: 'Google Analytics',
      analyticsCopy: 'Statistiche facoltative sulle visite. Le risorse Google vengono caricate solo dopo il consenso.',
      maps: 'Google Maps e contenuti incorporati esterni',
      mapsCopy: 'Mappa interattiva facoltativa. Google riceve dati quando la mappa viene caricata.',
      save: 'Salva preferenze',
      cancel: 'Annulla',
      storageError: 'Il browser non ha potuto salvare la scelta. I servizi facoltativi resteranno disattivati.',
      language: 'Lingua',
      mapLoad: 'Consenti e carica Google Maps',
      mapNeed: 'Il caricamento della mappa interattiva stabilisce una connessione con Google Maps e può trasferire dati personali a Google. Consulta la nostra',
      googlePolicy: 'Informativa sulla privacy di Google',
      mapAlternative: 'Apri questo indirizzo in Google Maps (si apre in una nuova scheda)',
      address: 'Dipartimento di Psicologia, Sapienza Università di Roma, Via dei Marsi 78, 00185 Roma, Italia'
    }
  };
  let language = 'en';
  let consent = null;
  let analyticsScript = null;
  const contactMap = document.querySelector('[data-map-placeholder]');

  function makeRecord(choices, timestamp) {
    return {
      policyVersion,
      updatedAt: timestamp || new Date().toISOString(),
      choices: {
        necessary: true,
        analytics: choices.analytics === true,
        maps: choices.maps === true
      }
    };
  }

  function isCurrentRecord(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        value.policyVersion !== policyVersion || typeof value.updatedAt !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.updatedAt) ||
        !value.choices || typeof value.choices !== 'object' ||
        value.choices.necessary !== true ||
        typeof value.choices.analytics !== 'boolean' ||
        typeof value.choices.maps !== 'boolean') return false;
    const updatedAt = new Date(value.updatedAt);
    if (!Number.isFinite(updatedAt.getTime()) || updatedAt.toISOString() !== value.updatedAt ||
        updatedAt.getTime() > Date.now() + 300000) return false;
    const expiry = new Date(updatedAt);
    const day = expiry.getDate();
    expiry.setDate(1);
    expiry.setMonth(expiry.getMonth() + 6);
    const lastDay = new Date(expiry.getFullYear(), expiry.getMonth() + 1, 0).getDate();
    expiry.setDate(Math.min(day, lastDay));
    if (Date.now() >= expiry.getTime()) return false;
    return true;
  }

  function readConsent() {
    try {
      if (sessionStorage.getItem(sessionRevokeKey) === '1') return null;
      const raw = localStorage.getItem(consentKey);
      if (raw !== null) {
        const saved = JSON.parse(raw);
        return isCurrentRecord(saved) ? saved : null;
      }
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) {
        const migrated = makeRecord({ analytics: false, maps: false });
        localStorage.setItem(consentKey, JSON.stringify(migrated));
        localStorage.removeItem(legacyKey);
        return migrated;
      }
    } catch (error) {
      console.warn('Privacy preferences could not be read; optional services remain disabled.', error);
    }
    return null;
  }

  function removeAnalyticsCookies() {
    const names = new Set(['_ga', '_gid', '_gat', '_gac_au', '_gcl_au']);
    document.cookie.split(';').map(part => part.split('=')[0].trim())
      .filter(name => /^_(ga($|_)|gid$|gat($|_)|gac_|gcl_)/i.test(name))
      .forEach(name => names.add(name));
    const host = location.hostname;
    const domains = ['', host, '.' + host];
    if (host === 'www.beholderlab.it') domains.push('beholderlab.it', '.beholderlab.it');
    const paths = ['/'];
    const segments = location.pathname.split('/').filter(Boolean);
    let path = '';
    segments.forEach(segment => {
      path += '/' + segment;
      paths.push(path, path + '/');
    });
    names.forEach(name => {
      domains.forEach(domain => {
        paths.forEach(cookiePath => {
          document.cookie = name + '=; Max-Age=0; Path=' + cookiePath +
            (domain ? '; Domain=' + domain : '') + '; SameSite=Lax; Secure';
        });
      });
    });
  }

  function disableAnalytics() {
    window['ga-disable-' + analyticsId] = true;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    }
    removeAnalyticsCookies();
  }

  function startAnalytics() {
    if (!consent || !consent.choices.analytics ||
        window['ga-disable-' + analyticsId] === true || analyticsScript) return;
    window['ga-disable-' + analyticsId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', analyticsId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 15552000,
      cookie_update: false,
      page_location: location.origin + location.pathname,
      page_referrer: location.origin
    });
    window.gtag('event', 'page_view', {
      page_location: location.origin + location.pathname,
      page_referrer: location.origin,
      page_title: document.title
    });
    analyticsScript = document.createElement('script');
    analyticsScript.async = true;
    analyticsScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + analyticsId;
    analyticsScript.onerror = function () {
      disableAnalytics();
      console.error('Google Analytics failed to load; collection has been disabled.');
    };
    document.head.appendChild(analyticsScript);
  }

  function renderMap() {
    if (!contactMap) return;
    if (!consent || !consent.choices.maps) {
      const placeholder = document.createElement('div');
      placeholder.className = 'map-placeholder';
      placeholder.innerHTML =
        '<p class="map-address"></p><p class="map-explanation"></p>' +
        '<div class="map-placeholder-links"><a class="map-privacy-link" href="/privacy.html"></a>' +
        '<a class="map-google-link" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a></div>' +
        '<button type="button" class="btn map-allow"></button>' +
        '<p><a class="map-alternative" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a></p>';
      const t = translations[language];
      placeholder.querySelector('.map-address').textContent = t.address;
      placeholder.querySelector('.map-explanation').textContent = t.mapNeed;
      placeholder.querySelector('.map-privacy-link').textContent = t.privacy;
      placeholder.querySelector('.map-google-link').textContent = t.googlePolicy;
      placeholder.querySelector('.map-alternative').textContent = t.mapAlternative;
      placeholder.querySelector('.map-alternative').href = mapUrl.replace('&output=embed', '');
      placeholder.querySelector('.map-allow').textContent = t.mapLoad;
      placeholder.querySelector('.map-allow').addEventListener('click', function () {
        saveChoices({ analytics: consent ? consent.choices.analytics : false, maps: true }, true);
      });
      contactMap.replaceChildren(placeholder);
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = language === 'it'
      ? 'Mappa del Dipartimento di Psicologia, Sapienza Università di Roma'
      : 'Map showing the Department of Psychology, Sapienza University of Rome';
    frame.src = mapUrl;
    frame.width = '100%';
    frame.height = '320';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer';
    frame.allowFullscreen = true;
    frame.style.cssText = 'border:0;display:block;';
    contactMap.replaceChildren(frame);
  }

  function saveChoices(choices, shouldReload) {
    const previousAnalytics = Boolean(consent && consent.choices.analytics);
    const record = makeRecord(choices);
    let stored = false;
    try {
      localStorage.setItem(consentKey, JSON.stringify(record));
      localStorage.removeItem(legacyKey);
      stored = true;
    } catch (error) {
      if (record.choices.analytics || record.choices.maps) {
        showStorageError();
        console.warn('Privacy preferences could not be saved; optional services remain disabled.', error);
        return false;
      }
      try {
        localStorage.removeItem(consentKey);
      } catch (_) {
        stored = false;
      }
    }
    try {
      if (stored) sessionStorage.removeItem(sessionRevokeKey);
      else sessionStorage.setItem(sessionRevokeKey, '1');
    } catch (error) {
      console.warn('Session privacy state could not be updated.', error);
    }
    consent = record;
    if (!record.choices.analytics) disableAnalytics();
    else startAnalytics();
    renderMap();
    closeBanner();
    closePreferences();
    if (previousAnalytics && !record.choices.analytics && shouldReload) location.reload();
    return true;
  }

  const banner = document.createElement('section');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-labelledby', 'cookie-banner-title');
  banner.innerHTML = `
    <button class="cookie-close" type="button" aria-label="${translations.en.close}">×</button>
    <div class="cookie-banner-copy">
      <strong id="cookie-banner-title"></strong>
      <p class="cookie-banner-description"></p>
      <p class="cookie-policy-links"><a href="/privacy.html"></a> · <a href="/cookies.html"></a></p>
      <div class="cookie-language" role="group" aria-label="Language">
        <span class="cookie-language-label">Language:</span>
        <button type="button" data-language="en" aria-pressed="true">English</button>
        <button type="button" data-language="it" aria-pressed="false">Italiano</button>
      </div>
    </div>
    <div class="cookie-banner-actions">
      <button type="button" class="cookie-btn" data-action="accept"></button>
      <button type="button" class="cookie-btn" data-action="reject"></button>
      <button type="button" class="cookie-btn" data-action="manage"></button>
    </div>`;

  const manageButton = document.createElement('button');
  manageButton.type = 'button';
  manageButton.className = 'cookie-manage';
  manageButton.setAttribute('aria-haspopup', 'dialog');

  const dialog = document.createElement('dialog');
  dialog.className = 'privacy-dialog';
  dialog.setAttribute('aria-labelledby', 'privacy-dialog-title');
  dialog.setAttribute('aria-modal', 'true');
  dialog.innerHTML = `
    <form method="dialog" class="privacy-dialog-card">
      <button type="submit" class="privacy-dialog-close" aria-label="Close">×</button>
      <h2 id="privacy-dialog-title"></h2>
      <p class="privacy-dialog-intro"></p>
      <label class="preference-row">
        <input type="checkbox" checked disabled>
        <span><strong class="preference-necessary"></strong><small class="preference-necessary-copy"></small></span>
        <span class="always-on"></span>
      </label>
      <label class="preference-row">
        <input type="checkbox" class="preference-analytics">
        <span><strong class="preference-analytics-title"></strong><small class="preference-analytics-copy"></small></span>
      </label>
      <label class="preference-row">
        <input type="checkbox" class="preference-maps">
        <span><strong class="preference-maps-title"></strong><small class="preference-maps-copy"></small></span>
      </label>
      <p class="privacy-dialog-links"><a href="/privacy.html"></a> · <a href="/cookies.html"></a></p>
      <p class="privacy-storage-error" role="alert" hidden></p>
      <div class="privacy-dialog-actions">
        <button type="button" class="cookie-btn" data-action="cancel"></button>
        <button type="button" class="cookie-btn cookie-save"></button>
      </div>
      <div class="cookie-language" role="group" aria-label="Language">
        <span class="cookie-language-label">Language:</span>
        <button type="button" data-language="en" aria-pressed="true">English</button>
        <button type="button" data-language="it" aria-pressed="false">Italiano</button>
      </div>
    </form>`;

  function showStorageError() {
    const error = dialog.querySelector('.privacy-storage-error');
    error.textContent = translations[language].storageError;
    error.hidden = false;
    if (!dialog.open) dialog.showModal();
  }

  function updateLanguage(nextLanguage) {
    language = nextLanguage === 'it' ? 'it' : 'en';
    const t = translations[language];
    banner.querySelector('#cookie-banner-title').textContent = t.bannerTitle;
    banner.querySelector('.cookie-banner-description').textContent = t.bannerCopy;
    banner.querySelector('.cookie-policy-links a:first-child').textContent = t.privacy;
    banner.querySelector('.cookie-policy-links a:last-child').textContent = t.cookies;
    banner.querySelector('[data-action="accept"]').textContent = t.accept;
    banner.querySelector('[data-action="reject"]').textContent = t.reject;
    banner.querySelector('[data-action="manage"]').textContent = t.manage;
    banner.querySelector('.cookie-close').setAttribute('aria-label', t.close);
    manageButton.textContent = t.preferences;
    manageButton.setAttribute('aria-label', t.preferences);
    document.querySelectorAll('[data-open-privacy-preferences]').forEach(button => {
      button.textContent = t.preferences;
    });
    dialog.querySelector('#privacy-dialog-title').textContent = t.dialogTitle;
    dialog.querySelector('.privacy-dialog-intro').textContent = t.bannerCopy;
    dialog.querySelector('.preference-necessary').textContent = t.necessary;
    dialog.querySelector('.preference-necessary-copy').textContent = t.necessaryCopy;
    dialog.querySelector('.preference-analytics-title').textContent = t.analytics;
    dialog.querySelector('.preference-analytics-copy').textContent = t.analyticsCopy;
    dialog.querySelector('.preference-maps-title').textContent = t.maps;
    dialog.querySelector('.preference-maps-copy').textContent = t.mapsCopy;
    dialog.querySelector('.always-on').textContent = language === 'it' ? 'Sempre attiva' : 'Always on';
    dialog.querySelector('.privacy-dialog-links a:first-child').textContent = t.privacy;
    dialog.querySelector('.privacy-dialog-links a:last-child').textContent = t.cookies;
    dialog.querySelector('[data-action="cancel"]').textContent = t.cancel;
    dialog.querySelector('.cookie-save').textContent = t.save;
    dialog.querySelector('.privacy-dialog-close').setAttribute('aria-label', language === 'it' ? 'Chiudi' : 'Close');
    banner.querySelector('.cookie-language').setAttribute('aria-label', t.language);
    banner.querySelector('.cookie-language-label').textContent = t.language + ':';
    dialog.querySelector('.cookie-language').setAttribute('aria-label', t.language);
    dialog.querySelector('.cookie-language-label').textContent = t.language + ':';
    dialog.querySelectorAll('[data-language]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    });
    const error = dialog.querySelector('.privacy-storage-error');
    if (!error.hidden) error.textContent = t.storageError;
    renderMap();
  }

  function openPreferences() {
    dialog.querySelector('.preference-analytics').checked =
      Boolean(consent && consent.choices.analytics);
    dialog.querySelector('.preference-maps').checked =
      Boolean(consent && consent.choices.maps);
    dialog.querySelector('.privacy-storage-error').hidden = true;
    if (!dialog.open) dialog.showModal();
  }

  document.querySelectorAll('[data-open-privacy-preferences]').forEach(button => {
    button.addEventListener('click', openPreferences);
  });

  function closePreferences() {
    if (dialog.open) dialog.close();
  }

  window.addEventListener('storage', event => {
    if (event.key !== consentKey && event.key !== null) return;
    let updated = null;
    try {
      const value = event.newValue ? JSON.parse(event.newValue) : null;
      if (isCurrentRecord(value)) updated = value;
      sessionStorage.removeItem(sessionRevokeKey);
    } catch (error) {
      console.warn('Updated privacy preferences could not be read; optional services remain disabled.', error);
    }
    const wasAnalyticsEnabled = Boolean(consent && consent.choices.analytics);
    consent = updated;
    if (consent && consent.choices.analytics) startAnalytics();
    else disableAnalytics();
    renderMap();
    banner.hidden = Boolean(consent);
    if (wasAnalyticsEnabled && !consent?.choices.analytics) location.reload();
  });

  function closeBanner() {
    banner.hidden = true;
  }

  banner.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.language) {
      updateLanguage(button.dataset.language);
    } else if (button.dataset.action === 'accept') {
      saveChoices({ analytics: true, maps: true }, true);
    } else if (button.dataset.action === 'reject' || button.classList.contains('cookie-close')) {
      saveChoices({ analytics: false, maps: false }, true);
    } else if (button.dataset.action === 'manage') {
      openPreferences();
    }
  });
  manageButton.addEventListener('click', openPreferences);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closePreferences();
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.language) updateLanguage(button.dataset.language);
    if (button.dataset.action === 'cancel') closePreferences();
    if (button.classList.contains('cookie-save')) {
      saveChoices({
        analytics: dialog.querySelector('.preference-analytics').checked,
        maps: dialog.querySelector('.preference-maps').checked
      }, true);
    }
  });
  dialog.addEventListener('close', () => manageButton.focus());

  consent = readConsent();
  if (consent && consent.choices.analytics) startAnalytics();
  if (consent && !consent.choices.analytics) disableAnalytics();
  document.body.append(banner, manageButton, dialog);
  updateLanguage('en');
  banner.hidden = Boolean(consent);
  renderMap();
})();

// --- Neural particles (light density, moderate speed) ---
(function(){
  const canvas = document.getElementById('neural-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let w, h, dpi = window.devicePixelRatio || 1;
  const N = 34;          // densità leggera
  const SPEED = 0.35;    // velocità moderata
  const RANGE = 140;     // distanza di collegamento
  let nodes = [];

  function resize(){
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpi); canvas.height = Math.floor(h * dpi);
    ctx.setTransform(dpi,0,0,dpi,0,0);
  }
  window.addEventListener('resize', resize, {passive:true});
  resize();

  function init(){
    nodes = [];
    for (let i=0;i<N;i++){
      nodes.push({
        x: Math.random()*w,
        y: Math.random()*h,
        vx: (Math.random()*2-1)*SPEED,
        vy: (Math.random()*2-1)*SPEED,
        r: 1.6 + Math.random()*1.6
      });
    }
  }
  init();

  function step(){
    ctx.clearRect(0,0,w,h);

    // collegamenti
    for (let i=0;i<N;i++){
      for (let j=i+1;j<N;j++){
        const a = nodes[i], b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.hypot(dx,dy);
        if (d < RANGE){
          const alpha = 1 - d/RANGE;
          ctx.strokeStyle = `rgba(0, 212, 255, ${alpha*0.13})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
        }
      }
    }

    // particelle
    for (const p of nodes){
      p.x += p.vx; p.y += p.vy;
      if (p.x<0||p.x>w) p.vx *= -1;
      if (p.y<0||p.y>h) p.vy *= -1;

      const g = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*2.2);
      g.addColorStop(0,'rgba(0,212,255,0.9)');    // turchese
      g.addColorStop(1,'rgba(181,109,255,0.85)'); // viola
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
    }

    requestAnimationFrame(step);
  }

  // avvia il loop
  step();
})();
