const { test, expect } = require('@playwright/test');

const origin = 'http://127.0.0.1:4174';
const pages = [
  '/index.html',
  '/people.html',
  '/research.html',
  '/publications.html',
  '/media.html',
  '/photo-gallery.html',
  '/contact.html',
  '/news.html',
  '/privacy.html',
  '/cookies.html'
];

async function mockThirdParties(page, requests) {
  page.on('request', request => {
    if (!request.url().startsWith(origin + '/')) requests.push(request.url());
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* mocked analytics tag */' });
    }
    if (url.hostname === 'www.google.com' && url.pathname.startsWith('/maps')) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Mock map</title>' });
    }
    return route.abort();
  });
}

async function setChoices(page, choices) {
  await page.locator('.cookie-banner [data-action="manage"]').click();
  if (choices.analytics) await page.locator('.preference-analytics').check();
  if (choices.maps) await page.locator('.preference-maps').check();
  await page.locator('.cookie-save').click();
}

test('first visit makes no third-party requests on every public page', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  for (const path of pages) {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    expect(await page.locator('.cookie-banner').isVisible()).toBeTruthy();
    expect(await page.locator('iframe').count()).toBe(0);
    expect(await page.evaluate(() => localStorage.getItem('beholderlab_consent_v1'))).toBeNull();
    expect(await page.evaluate(() => document.cookie)).not.toMatch(/_ga/i);
    await expect(page.locator('.site-footer a[href="/privacy.html"]')).toBeVisible();
    await expect(page.locator('.site-footer a[href="/cookies.html"]')).toBeVisible();
    await expect(page.locator('.site-footer [data-open-privacy-preferences]')).toBeVisible();
  }
  expect(requests).toEqual([]);
});

test('Reject all persists rejection across navigation and sends no third-party requests', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/index.html');
  await page.locator('.cookie-banner [data-action="reject"]').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('beholderlab_consent_v1')));
  expect(saved.choices).toEqual({ necessary: true, analytics: false, maps: false });
  await page.goto('/research.html');
  expect(await page.locator('.cookie-banner').isVisible()).toBeFalsy();
  expect(requests).toEqual([]);
});

test('closing the banner persists disabled optional choices', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/contact.html');
  await page.locator('.cookie-close').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('beholderlab_consent_v1')));
  expect(saved.choices).toEqual({ necessary: true, analytics: false, maps: false });
  expect(await page.locator('iframe').count()).toBe(0);
  expect(requests).toEqual([]);
});

test('Analytics-only consent loads the tag after opt-in and keeps advertising denied', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/research.html');
  await setChoices(page, { analytics: true, maps: false });
  await expect.poll(() => requests.some(url => url.includes('googletagmanager.com/gtag/js'))).toBeTruthy();
  await page.locator('.cookie-manage').click();
  await page.locator('.cookie-save').click();
  expect(requests.filter(url => url.includes('googletagmanager.com/gtag/js'))).toHaveLength(1);
  expect(requests.some(url => /google-analytics\.com|analytics\.google\.com/.test(url))).toBeFalsy();
  expect(await page.locator('iframe').count()).toBe(0);
  const data = await page.evaluate(() => ({
    commands: Array.from(window.dataLayer || [], command => Array.from(command)),
    disabled: window['ga-disable-G-0D3V5E3Z25']
  }));
  expect(data.disabled).toBe(false);
  const config = data.commands.find(command => command[0] === 'config');
  expect(config[2]).toMatchObject({
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: false,
    cookie_expires: 15552000,
    cookie_update: false
  });
  const consentUpdates = data.commands.filter(command => command[0] === 'consent').map(command => command[2]);
  expect(consentUpdates.every(value =>
    value.ad_storage === 'denied' &&
    value.ad_user_data === 'denied' &&
    value.ad_personalization === 'denied'
  )).toBeTruthy();
});

test('consented Analytics and Maps resources are allowed by the site CSP', async ({ page }) => {
  const requests = [];
  const violations = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => {
    window.__cspViolations = [];
    window.addEventListener('securitypolicyviolation', event => {
      window.__cspViolations.push({
        blockedURI: event.blockedURI,
        violatedDirective: event.violatedDirective
      });
    });
  });
  await page.goto('/contact.html');
  await page.locator('.cookie-banner [data-action="accept"]').click();
  await expect(page.locator('.map-embed iframe')).toHaveCount(1);
  await expect.poll(() => requests.some(url => url.includes('googletagmanager.com/gtag/js'))).toBeTruthy();
  violations.push(...await page.evaluate(() => window.__cspViolations));
  expect(violations).toEqual([]);
});

test('Maps-only consent loads the map without loading Analytics', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/contact.html');
  await page.getByRole('button', { name: 'Allow and load Google Maps' }).click();
  await expect(page.locator('.map-embed iframe')).toHaveAttribute('src', /google\.com\/maps/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('beholderlab_consent_v1')));
  expect(saved.choices).toEqual({ necessary: true, analytics: false, maps: true });
  await expect.poll(() => requests.some(url => url.includes('www.google.com/maps'))).toBeTruthy();
  expect(requests.some(url => url.includes('googletagmanager.com'))).toBeFalsy();
});

test('Accept all enables only the two disclosed services and no advertising features', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/contact.html');
  await page.locator('.cookie-banner [data-action="accept"]').click();
  await expect(page.locator('.map-embed iframe')).toHaveAttribute('src', /google\.com\/maps/);
  await expect.poll(() => requests.some(url => url.includes('googletagmanager.com/gtag/js'))).toBeTruthy();
  expect(requests.some(url => /doubleclick|googlesyndication|google-ads/.test(url))).toBeFalsy();
  const commands = await page.evaluate(() => Array.from(window.dataLayer || [], command => Array.from(command)));
  const consentUpdates = commands.filter(command => command[0] === 'consent').map(command => command[2]);
  expect(consentUpdates.every(value =>
    value.ad_storage === 'denied' &&
    value.ad_user_data === 'denied' &&
    value.ad_personalization === 'denied'
  )).toBeTruthy();
});

test('revocation removes accessible Analytics cookies, unloads Maps and persists denial', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.goto('/contact.html');
  await page.locator('.cookie-banner [data-action="accept"]').click();
  await expect(page.locator('.map-embed iframe')).toHaveCount(1);
  await expect.poll(() => requests.some(url => url.includes('www.google.com/maps'))).toBeTruthy();
  await page.evaluate(() => {
    document.cookie = '_ga=first; Path=/; SameSite=Lax';
    document.cookie = '_ga_test=second; Path=/; SameSite=Lax';
  });
  expect(await page.evaluate(() => document.cookie)).toContain('_ga');
  const requestCount = requests.length;
  await page.locator('.cookie-manage').click();
  await page.locator('.preference-analytics').uncheck();
  await page.locator('.preference-maps').uncheck();
  await page.locator('.cookie-save').click();
  await page.waitForLoadState('load');
  await expect(page.locator('.map-embed iframe')).toHaveCount(0);
  expect(await page.evaluate(() => window['ga-disable-G-0D3V5E3Z25'])).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toMatch(/_ga(?:_|=)/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('beholderlab_consent_v1')));
  expect(saved.choices).toEqual({ necessary: true, analytics: false, maps: false });
  expect(requests.slice(requestCount)).toEqual([]);
});

test('revoking in one tab disables services in another tab', async ({ page }) => {
  const firstRequests = [];
  await mockThirdParties(page, firstRequests);
  await page.goto('/contact.html');
  await page.locator('.cookie-banner [data-action="accept"]').click();
  await expect(page.locator('.map-embed iframe')).toHaveCount(1);
  await expect.poll(() => firstRequests.some(url => url.includes('googletagmanager.com/gtag/js'))).toBeTruthy();

  const secondPage = await page.context().newPage();
  const secondRequests = [];
  await mockThirdParties(secondPage, secondRequests);
  await secondPage.goto('/contact.html');
  await expect(secondPage.locator('.map-embed iframe')).toHaveCount(1);
  await secondPage.locator('.cookie-manage').click();
  await secondPage.locator('.preference-analytics').uncheck();
  await secondPage.locator('.preference-maps').uncheck();
  await secondPage.locator('.cookie-save').click();

  await expect(page.locator('.map-embed iframe')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window['ga-disable-G-0D3V5E3Z25'])).toBe(true);
  expect(firstRequests.filter(url => url.includes('googletagmanager.com/gtag/js'))).toHaveLength(1);
  await secondPage.close();
});

test('valid stored Maps preference is respected without implying Analytics consent', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => localStorage.setItem('beholderlab_consent_v1', JSON.stringify({
    policyVersion: '1.0',
    updatedAt: new Date().toISOString(),
    choices: { necessary: true, analytics: false, maps: true }
  })));
  await page.goto('/contact.html');
  await expect(page.locator('.map-embed iframe')).toHaveCount(1);
  expect(await page.locator('.cookie-banner').isVisible()).toBeFalsy();
  await expect.poll(() => requests.some(url => url.includes('www.google.com/maps'))).toBeTruthy();
  expect(requests.some(url => url.includes('googletagmanager.com'))).toBeFalsy();
});

test('invalid, expired and outdated records fail closed', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => localStorage.setItem('beholderlab_consent_v1', '{malformed'));
  await page.goto('/contact.html');
  expect(await page.locator('.cookie-banner').isVisible()).toBeTruthy();
  expect(await page.locator('iframe').count()).toBe(0);
  await page.evaluate(() => localStorage.setItem('beholderlab_consent_v1', JSON.stringify({
    policyVersion: '0.9',
    updatedAt: new Date().toISOString(),
    choices: { necessary: true, analytics: true, maps: true }
  })));
  await page.reload();
  expect(await page.locator('.cookie-banner').isVisible()).toBeTruthy();
  expect(await page.locator('iframe').count()).toBe(0);
  await page.evaluate(() => localStorage.setItem('beholderlab_consent_v1', JSON.stringify({
    policyVersion: '1.0',
    updatedAt: '2020-01-01T00:00:00.000Z',
    choices: { necessary: true, analytics: true, maps: true }
  })));
  await page.reload();
  expect(await page.locator('.cookie-banner').isVisible()).toBeTruthy();
  expect(await page.locator('iframe').count()).toBe(0);
  await page.evaluate(() => localStorage.setItem('beholderlab_consent_v1', JSON.stringify({
    policyVersion: '0.9',
    updatedAt: new Date().toISOString(),
    choices: { necessary: true, analytics: true, maps: true }
  })));
  await page.reload();
  expect(await page.locator('.cookie-banner').isVisible()).toBeTruthy();
  expect(requests).toEqual([]);
});

test('legacy grant is migrated to disabled categories, never to new consent', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => localStorage.setItem('beholderlab_cookie_consent', 'granted'));
  await page.goto('/contact.html');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('beholderlab_consent_v1')));
  expect(saved.choices).toEqual({ necessary: true, analytics: false, maps: false });
  expect(await page.evaluate(() => localStorage.getItem('beholderlab_cookie_consent'))).toBeNull();
  expect(await page.locator('iframe').count()).toBe(0);
  expect(requests).toEqual([]);
});

test('preferences work with inaccessible localStorage without enabling optional services', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Storage is blocked', 'SecurityError'); }
    });
  });
  await page.goto('/index.html');
  await expect(page.locator('.cookie-banner')).toBeVisible();
  await page.locator('.cookie-banner [data-action="reject"]').click();
  expect(await page.evaluate(() => window['ga-disable-G-0D3V5E3Z25'])).toBe(true);
  expect(requests).toEqual([]);
  await page.reload();
  await expect(page.locator('.cookie-banner')).toBeVisible();
  expect(requests).toEqual([]);
});

test('navigation, publication and gallery content, animation and preferences remain usable', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.addInitScript(() => {
    window.__animationFrames = 0;
    const requestFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => {
      window.__animationFrames += 1;
      return requestFrame(callback);
    };
  });
  await page.goto('/index.html');
  await expect(page.locator('#nav')).toBeVisible();
  await expect(page.locator('.nav-toggle')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.nav-toggle').click();
  expect(await page.locator('#nav').evaluate(element => element.classList.contains('show'))).toBeTruthy();
  await page.locator('#nav a[href="/publications.html"]').click();
  await expect(page.locator('.publist li').first()).toBeVisible();
  await page.goto('/photo-gallery.html');
  await expect(page.locator('.gallery-album').first()).toBeVisible();
  await page.goto('/index.html');
  await expect.poll(() => page.evaluate(() => window.__animationFrames)).toBeGreaterThan(0);
  await page.goto('/privacy.html');
  await expect(page.getByRole('link', { name: 'Cookie Policy' }).first()).toBeVisible();
  await page.locator('.cookie-manage').click();
  const dialog = page.locator('.privacy-dialog');
  await expect(dialog).toHaveAttribute('open', '');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toHaveAttribute('open', '');
  expect(requests).toEqual([]);
});

test('redesign pages have no horizontal overflow at desktop and mobile widths', async ({ page }) => {
  await mockThirdParties(page, []);
  for (const path of ['/index.html', '/research.html', '/news.html']) {
    await page.goto(path);
    for (const width of [1280, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBeTruthy();
    }
  }
  await page.goto('/index.html');
  await page.locator('#featured-publication-root').scrollIntoViewIfNeeded();
  await expect(page.locator('#featured-publication-root img')).toHaveJSProperty('complete', true);
  await expect.poll(() => page.locator('#featured-publication-root img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
});

test('homepage remains compact and research content stays on its own page', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  await page.locator('.cookie-banner [data-action="reject"]').click();
  await expect(page.getByRole('heading', { name: 'How does the human mind construct reality?' })).toBeVisible();
  expect(await page.locator('.hero h1').evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeLessThanOrEqual(32);
  await expect(page.locator('.hero + .cards .card')).toHaveCount(3);
  await expect(page.locator('#research-overview, #methods-technologies, .team-preview, #funded-projects-preview')).toHaveCount(0);
  await expect(page.locator('#featured-publication-root img')).toHaveAttribute('src', '/assets/featuredPNAS.webp');
  await expect(page.locator('#lp-dots button')).toHaveCount(3);
  const title = await page.locator('#latest-pub-card .lp-title').textContent();
  await page.locator('#lp-dots button').nth(1).click();
  await expect(page.locator('#latest-pub-card .lp-title')).not.toHaveText(title);
  await expect(page.locator('#lp-dots button').nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.hero a')).toHaveCount(1);
  await expect(page.locator('.hero a')).toHaveAttribute('href', '/research.html');
  await expect(page.locator('.hero-affiliation')).toHaveCount(0);
  await expect(page.locator('.cards h2 svg')).toHaveCount(3);
  await expect(page.locator('.cards + section #latest-news-card')).toHaveCount(1);
  await expect(page.locator('.cards + section + section #featured-publication-root')).toHaveCount(1);
  const news = require('../../assets/news.json');
  const updates = news.filter(item => item.category !== 'Media Coverage' && (item.date || item.homepagePinned))
    .sort((a,b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
  await expect(page.locator('#ln-dots button')).toHaveCount(updates.length);
  for (const [i, item] of updates.entries()) {
    await page.locator('#ln-dots button').nth(i).click();
    await expect(page.locator('#latest-news-card .lp-title')).toHaveText(item.title);
    if (item.image) await expect(page.locator('#latest-news-card img')).toHaveAttribute('src', item.image);
    if (item.poster) await expect(page.locator('#latest-news-card .news-poster')).toHaveAttribute('href', item.poster);
  }
  const height = selector => page.locator(selector).evaluate(el => el.getBoundingClientRect().height);
  expect(await height('#latest-news-card')).toBeGreaterThan(await height('#latest-pub-card'));
  expect(await height('#latest-news-card')).toBeLessThan(await height('.featured-publication-grid'));
  await page.goto('/research.html#beliefs-metacognition');
  await expect(page.locator('.research-full .research-card')).toHaveCount(4);
  await expect(page.locator('#beliefs-metacognition')).toBeVisible();
  await expect(page.locator('#funded-projects-root')).toContainText('Bial Foundation');
  await expect(page.locator('#methods-technologies')).toBeVisible();
  await expect(page.locator('.methods-grid img')).toHaveCount(6);
  for (const img of await page.locator('.methods-grid img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }
  await page.goto('/news.html');
  await expect(page.locator('.news-year')).toHaveCount(new Set(news.map(item => (item.date || item.archiveAfterDate)?.slice(0,4) || 'Earlier items')).size);
  await expect(page.locator('#news-archive .news-card')).toHaveCount(news.length);
  const news2026 = page.locator('.news-year[aria-labelledby="news-2026"] .news-card');
  await expect(news2026.nth(0).locator('h3')).toContainText('selected for BIAL Foundation funding');
  const bialLogo = news2026.nth(0).locator('img');
  await expect(bialLogo).toHaveAttribute('src', '/assets/bial-foundation.png');
  await expect(bialLogo).toHaveCSS('object-fit', 'contain');
  await expect.poll(() => bialLogo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(news2026.nth(0).locator('.card-link')).toHaveAttribute('href', origin + '/research.html#funded-projects');
  await expect(news2026.nth(1).locator('h3')).toContainText('Credition');
  await expect(news2026.nth(2).locator('h3')).toContainText('Martin Motylicki');
  await expect(news2026.nth(2).locator('.news-meta')).toHaveText('Lab News • 2026');
  await page.goto('/media.html');
  const meeting = page.locator('.media-section').first().locator('.media-card').first();
  await expect(meeting.locator('h3')).toHaveText('European Workshop on Cognitive Neuropsychology 2027');
  await expect(meeting.locator('img')).toHaveAttribute('src', '/assets/ewcn-2027.webp');
  await expect.poll(() => meeting.locator('img').evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(meeting).toHaveAttribute('href', 'https://sites.google.com/view/ewcn/home');
  expect(requests).toEqual([]);
});

test('publication JSON is rendered as text and unsafe links are discarded', async ({ page }) => {
  const requests = [];
  await mockThirdParties(page, requests);
  await page.route('**/assets/publications.json', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([{
      title: '<img src=x onerror=alert(1)>',
      authors: '<script>alert(2)</script>',
      venue: 'Test',
      year: 2026,
      link: 'javascript:alert(3)',
      doi: 'not-a-doi',
      pdf: 'data:text/html,alert(4)'
    }])
  }));
  await page.goto('/publications.html');
  await expect(page.locator('.publist .title')).toContainText('<img src=x onerror=alert(1)>');
  expect(await page.locator('.publist img, .publist script').count()).toBe(0);
  expect(await page.locator('.publist .title a').count()).toBe(0);
  expect(await page.locator('.publist .doi').count()).toBe(0);
  expect(await page.locator('.publist .pdf').count()).toBe(0);
  expect(requests).toEqual([]);
});

test('research cards link to distinct preselected publication areas and clear works', async ({ page }) => {
  await mockThirdParties(page, []);
  const areas = require('../../assets/research-areas.json');
  const publications = require('../../assets/publications.json');
  const representativeTitles = [
    /Decoding belief dynamics in the brain/,
    /Pupillary response reflects how subjective prior beliefs shape reinforcement learning with fake news/,
    /Meditation-Like States of Attention and Time Perception/,
    /How temperament shapes the network of attention/
  ];
  await page.goto('/research.html');
  await page.locator('.cookie-banner [data-action="reject"]').click();
  await expect(page.locator('#funded-projects-root')).toContainText('Psychophysiological Signatures of Egocentric and Allocentric Belief Revision');
  for (const [i, area] of areas.entries()) {
    await page.goto('/research.html');
    const link = page.locator('#' + area.id + ' .card-link');
    await expect(link).toHaveAttribute('href', '/publications.html?area=' + area.id);
    await link.click();
    await expect(page.locator('#area-filter')).toHaveValue(area.id);
    const shown = page.locator('.publist .pub:not([hidden])');
    await expect(shown.filter({ hasText: representativeTitles[i] })).toHaveCount(1);
    expect(await shown.count()).toBeLessThan(publications.length);
    await expect(shown.filter({ hasText: 'fNIRS estimates prefrontal cortex activation following glucose load in youths with obesity' })).toHaveCount(0);
    await expect(page.locator('#clear-filters')).toBeVisible();
    await page.locator('#clear-filters').click();
    await expect(page.locator('#area-filter')).toHaveValue('');
    await expect(shown).toHaveCount(publications.length);
    expect(new URL(page.url()).searchParams.has('area')).toBe(false);
  }
});
