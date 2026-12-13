# Beholder Lab privacy and technical audit

**Status:** second-stage technical review; policy final publication remains blocked by the explicit administrator items below. This is not a legal certification.
**Audit date:** 13 December 2026  
**Branch:** `second-stage-privacy-review`

## Executive summary

The original site loaded Google Analytics on all seven public pages before any choice, used denied Consent Mode defaults (which can still transmit cookieless pings), and embedded a Google Maps iframe directly on Contact. Consent was an unversioned `granted`/`denied` localStorage string with no Maps category. The privacy work removes those automatic connections, adds independent prior opt-in for Analytics and Maps, and documents unresolved controller/provider/legal facts instead of guessing them.

The confirmed controller is **Prof. Stefano Lasaponara, acting as a natural person** for this personally managed academic website. Sapienza University of Rome is his professional affiliation and is not the controller on that basis alone. The confirmed privacy contact is `stefano.lasaponara@uniroma1.it`. The bilingual Privacy and Cookie Policy pages remain clearly marked as blocked from final publication because the postal address, any applicable DPO details, approved legal-basis mapping, retention criteria, provider arrangements, transfer safeguards and final wording approval are still outstanding. Technical changes do not by themselves establish GDPR/ePrivacy compliance.

## Second-stage review findings

- **Controller correction:** the policy pages now identify Prof. Stefano Lasaponara as the natural-person controller and distinguish Sapienza's professional affiliation. The controller's postal address is still required under Articles 13/14.
- **Legal-basis mapping:** necessary website delivery/security, correspondence, public profiles/publications/photos, and optional services are now described with a proposed basis mapping and explicit facts that require controller approval. Analytics and Maps use affirmative consent under Article 6(1)(a) GDPR and prior consent under Article 122 of the Italian Data Protection Code.
- **Retention:** the six-calendar-month local preference interval is documented as a re-prompt safeguard, not provider retention. GitHub logs, Analytics event data/cookies, email, profiles, publications and photographs still require controller-approved criteria.
- **Provider and transfer disclosures:** no Google, GitHub or mailbox contractual role, subprocessor, destination, adequacy decision, Data Privacy Framework status or SCC is invented. The controller must document the actual arrangements and safeguards.
- **GitHub Actions `action_required`:** the merge-triggered runs `49111116334` (Deploy website) and `49111116340` (Privacy regression tests) completed with `action_required` before creating any jobs. Manual `workflow_dispatch` runs `49111155698` and `49111157957` then completed successfully. This pattern is consistent with GitHub requiring approval for a workflow run created from a pull-request/fork or workflow change, not with a build or deployment failure. The repository owner can approve the pending workflow in the Actions UI; manual dispatch is the documented workaround. Future runs should be checked for approval before treating `action_required` as a code failure.
- **Analytics revocation and cross-tab:** same-origin `storage` events update open tabs, disable Analytics, remove the map and reload a previously active Analytics tab. The browser suite covers this path. This cannot stop an already in-flight request or erase provider-side data.
- **CSP and Analytics/Maps:** the meta CSP permits the dynamically loaded Google tag, configured Analytics endpoints and Google Maps frames only after consent. CI verifies the permitted mock tag and map load, but a real deployed-domain network/CSP audit is still required because provider subresources and account settings cannot be reproduced by the local mock.
- **Enhanced measurement:** `send_page_view: false`, `allow_google_signals: false`, and `allow_ad_personalization_signals: false` are set in code. GA4 Enhanced Measurement is a property-level setting and is not disabled by these JavaScript flags; the controller must disable unnecessary enhanced-measurement events or document each enabled event and its legal basis.
- **Expiration and deletion:** records expire after six calendar months and invalid/future/outdated records fail closed. Accessible first-party Analytics cookies are removed across relevant paths/domains; HttpOnly/third-party cookies and data already transmitted cannot be removed by page JavaScript.
- **Pre-consent requests and accessibility:** local Playwright tests observe no third-party requests or map iframe on first visit across all nine pages, and policy links work without optional consent. Live-domain verification remains outstanding.

## Initial audit findings and verification

| Finding | Repository evidence | Outcome |
|---|---|---|
| All seven existing HTML pages loaded Google Analytics before consent | Each of `index.html`, `people.html`, `research.html`, `publications.html`, `media.html`, `photo-gallery.html`, and `contact.html` had an unconditional `gtag.js` script plus config call | Removed all static Analytics tags/config. Dynamic loader runs only after a valid affirmative Analytics choice. |
| Consent Mode Advanced could send cookieless pings while denied | Default denied consent was sent to a preloaded Google tag | Removed all tag contact before consent. Consent defaults and updates are issued only after opt-in; denied visits send nothing to Google. |
| Contact embedded Maps independently of consent | `contact.html` assigned a Google URL to an iframe `src` | Replaced with a local placeholder; iframe is created only after separate Maps opt-in. |
| Banner lacked policy links; Accept was emphasized over Reject | `assets/script.js` created an Italian-only banner with differently styled buttons | Added equal-prominence Accept all and Reject all, links, an accessible X that rejects optional services, and English/Italian interface controls. |
| Consent was unversioned and had no timestamp | Legacy key stored only `granted` or `denied` | New structured timestamped policy-version record; malformed, inaccessible, expired or outdated state fails closed. Legacy values never grant categories. |
| Revocation did not remove Analytics cookies | No revocation cleanup existed | Disables the Google measurement opt-out flag, updates consent, removes accessible first-party Analytics cookie names across relevant paths/domains, and reloads after Analytics revocation. |
| Privacy and Cookie Policy pages absent | No `privacy.html` or `cookies.html` existed | Added bilingual notices and links from all page footers and the sitemap; final publication remains blocked by the explicit administrator items. |
| Fonts and system stack | CSS uses system fonts; no remote font imports/resources found by source search | System font stack preserved; no external font service added. |
| Additional DOM-XSS risk | `publications.html` inserted Scopus JSON title, author, venue, link, DOI and PDF values via `innerHTML` without escaping/URL allowlisting | Values are escaped; URLs are limited to HTTP(S), unsafe schemes rejected, and malformed DOI data discarded. Latest-publication rendering also validates URLs. |
| Unnecessary URL parameters | Found `authuser=0` on two Google Sites links and an `srsltid` product referral parameter | Removed these parameters while preserving destinations. |
| Exposed image metadata | EXIF scan found GPS data in one gallery photograph and EXIF in three other published JPEGs; all EXIF orientations were default orientation 1 | Removed EXIF segments from the four JPEGs without recompressing or changing encoded image data. One image had a GPS IFD. |
| Workflow secret interpolation | Scopus workflow interpolated a GitHub secret into a shell `if` statement | Secret is now passed via the step environment and tested as a quoted shell variable; secret contents were not read or exposed. |

Source search covered all HTML, CSS, JS, SVG, JSON, YAML and Python files, including gallery and Scopus workflows. No Google Fonts, Adobe/Typekit, Font Awesome CDN, social pixels/widgets, third-party image sources, YouTube/Vimeo iframes, service workers, fingerprinting code, DNS-prefetch/preconnect/preload to tracking services, or browser-side Scopus API requests were found. External academic, publisher, university and social URLs are ordinary hyperlinks or structured-data values, not automatically loaded visitor resources. The YouTube appearance on Media is a link with a locally hosted image, not an embed. Scopus requests occur server-side in GitHub Actions, not in visitors' browsers.

## Technical changes

- Google Analytics ID `G-0D3V5E3Z25` is not present in static external script tags. The page tag is inserted after explicit Analytics opt-in only, once per page; no consent-mode tag, page event, or Analytics request runs before opt-in. The page URL sent to Analytics excludes query strings and fragments; referrer is restricted to the site's origin; titles are static. No user ID, email, name, or other identifying event parameter is set.
- `allow_google_signals` and `allow_ad_personalization_signals` are false, and `ad_storage`, `ad_user_data`, and `ad_personalization` remain denied. These client settings cannot verify or override all Google account/property settings.
- Maps requires its own opt-in. The no-network placeholder contains the address, disclosure, Privacy Policy and Google Privacy Policy links, an explicit allow button and an ordinary external map link with `rel=noopener noreferrer` and `referrerpolicy=no-referrer`. Revocation removes the iframe.
- The preference record is `beholderlab_consent_v1`, with category booleans, ISO timestamp and version. Necessary storage is always on; optional Analytics and Maps default off. Choices expire six calendar months after their last update. Only increment the policy version for a substantial change that legitimately requires a renewed choice. The legacy `beholderlab_cookie_consent` record is never treated as consent to the new categories.
- If localStorage cannot be read, optional services remain off. If it cannot persist a denial, a tab-scoped `sessionStorage` guard is used where possible; inaccessible storage must not result in optional services being enabled.
- Storage changes from another same-origin tab are observed; revocation disables Analytics and removes the map in already open pages as well.
- The local record is mutable, local to a browser and not tied to an identified person. It can show the current device's stored choice and timestamp, but does **not** prove identity, notice delivery/understanding, the person who acted, that the record was not modified, or an enduring consent audit trail. No new tracking identifier or server-side consent log was introduced.
- Revocation attempts to remove accessible first-party `_ga`, `_ga_*`, `_gid`, `_gat`, `_gac_*` and `_gcl_*` cookies across paths and relevant host/domain scopes. HttpOnly and third-party-domain cookies are not accessible to page JavaScript. Cookie deletion cannot erase information already sent to Google.
- All nine HTML pages now set a restrictive referrer policy and a Content Security Policy compatible with local assets, the existing inline code, Google Analytics after consent, and Maps after consent. `script-src 'unsafe-inline'` remains because the current site contains inline scripts. HTML meta CSP is not a substitute for HTTP response headers and cannot configure directives such as `frame-ancestors`; GitHub Pages header configuration was not changed. CSP should be rechecked against real Google requests after consent.
- `publications.html` now sanitizes JSON-derived markup and rejects unsafe external URL schemes. Scopus source synchronization and publication JSON generation remain unchanged.
- Removed EXIF segments without image re-encoding. EXIF orientation was default for the affected images; the remaining JPEG data is byte-for-byte unchanged.

## Modified files

- `.github/playwright.config.js`, `.github/tests/privacy.spec.js`, `.github/workflows/privacy-tests.yml`
- `.github/workflows/scopus-sync.yml`
- `.gitignore`, `package.json`, `package-lock.json`
- `GDPR-AUDIT.md`
- `assets/script.js`, `assets/styles.css`
- `contact.html`, `index.html`, `people.html`, `research.html`, `publications.html`, `media.html`, `photo-gallery.html`
- `privacy.html`, `cookies.html`, `sitemap.xml`
- `assets/Martin.jpg`, `assets/StePic.jpeg`, `assets/gioradio.jpg`, `photo-gallery/Credition-Meeting-Rome/IMG_0390.JPEG` (EXIF removed; photos retained)

No navigation structure, scientific descriptions, publications, Scopus API behavior, gallery generation, deployment workflow, custom domain, brand assets, or system font stack was intentionally changed.

## Consent behavior

| State/action | Before | After |
|---|---|---|
| First visit | Analytics tag loads and configures before choice; Maps iframe URL is present | No Analytics/Maps request, iframe, optional cookie or third-party font. Local site and navigation work. |
| Reject or close X | Accept/reject were one undifferentiated Analytics decision; no X | Both categories explicitly off; choice is versioned and stored for six months when browser storage works. |
| Analytics only | No independent category | Analytics starts only after affirmative choice; Maps remains local/off; advertising-related consent remains denied. |
| Maps only | Map loaded automatically | Map iframe loads only after its explicit choice; Analytics remains off. |
| Revoke | Did not remove Analytics cookies | Stops future collection, applies opt-out, removes accessible first-party cookies, unloads Maps and reloads when Analytics was active. |
| Legacy value | `granted` was accepted as current consent | Migrated to all optional categories off. |
| Invalid, expired or inaccessible record | Not validated | Optional services fail closed; prompt or temporary same-tab rejection state is used. |

## Verified storage and third-party services

### First-party browser storage

- `beholderlab_consent_v1` in localStorage: versioned choices and timestamp; six calendar-month expiry.
- `beholderlab_cookie_consent` in localStorage: legacy input only; a legacy grant never enables any new category and the key is removed when migration succeeds.
- `beholderlab_consent_revoked` in sessionStorage: temporary fail-closed guard if persistent storage cannot record denial.
- Gallery hash fragments and publications filter query parameters are used for page functionality; no visitor identifier is created.
- `assets/gallery.js` and page scripts fetch same-origin static JSON only.

### Optional visitor-side providers

- Google Analytics / Google tag: no browser request until Analytics is opted into; Google account-level configuration and actual cookie inventory require administrator/browser verification.
- Google Maps: iframe request only after independent Maps opt-in; actual Google-controlled storage requires browser verification.
- No other automatic third-party service was found. Outbound links are activated by visitors and do not load remote pages while browsing the site.
- GitHub Pages logs and stores visitor IP addresses for security purposes according to GitHub's official documentation. This provider-side collection is not a browser cookie, and its detailed retention/roles must be confirmed from applicable terms.

## Test methodology and actual results

The browser suite uses fresh Playwright browser contexts, a local Python static server, network-request observation, and route interception/mocking for Google tag and Maps endpoints. It never submits test page data to Google. The test checks requests rather than relying only on browser cookie inspection. Chromium is used headlessly; GitHub Actions installs Chromium from Playwright.

Test scenarios cover: no optional requests across nine pages; rejection and navigation persistence; close-X rejection; Analytics-only and Maps-only; Accept all and denied advertising flags; revocation in one and multiple tabs, cookie cleanup and iframe removal; valid, malformed, outdated and expired records; legacy migration; inaccessible localStorage; desktop/mobile navigation and footer links, publications, gallery, neural animation, policy access and dialog keyboard behavior; and safe rendering of hostile publication JSON.

**Local run:** `npm ci && CHROMIUM_PATH=/usr/bin/google-chrome npm run test:privacy`  
**CI run:** `npm run test:privacy`; see `.github/workflows/privacy-tests.yml`.

**Executed results:** Playwright: 15 tests passed in Chromium, including cross-tab revocation and the new CSP allowance check. Gallery generator tests: 2 passed. JavaScript syntax and `git diff --check`: passed. Local links were checked across all nine pages and resolved. Photo EXIF scan and byte-preservation comparison passed.

Tests use a local static server and mocked third-party services; they do not prove the deployed domain's response headers, Google property settings, provider behavior or exact cookie inventory. A fresh-browser network audit on `https://beholderlab.it/` after deployment is required before release.

## Hosting and security review

- `CNAME` confirms `beholderlab.it`; the deployment is GitHub Pages through `.github/workflows/pages.yml`. This code review does not inspect the live Pages/HTTPS settings or DNS. Verify GitHub Pages has **Enforce HTTPS** enabled and check for mixed content on the deployed domain.
- GitHub's Pages documentation explicitly states visitor IP addresses are logged and stored for security purposes. Verify GitHub's applicable privacy terms and any institutional procurement/data-processing terms with the administrator.
- The site uses a static root artifact. The deployment workflow and Pages behavior were not changed. No secret values were inspected or included. The Scopus API credential is referenced as a GitHub Actions secret; ensure it exists only in Actions secrets and is never placed in JSON, logs or client code.
- The HTML CSP and `strict-origin-when-cross-origin` referrer policy reduce resource/script and referrer exposure. The policy intentionally permits existing inline scripts and the Google destinations needed after opt-in. Meta CSP cannot supply unsupported response headers; GitHub Pages does not offer arbitrary header configuration from this HTML. A nonce/hash-based script CSP would require refactoring existing inline code.
- DOM-derived gallery content uses `textContent` and created elements. Publications JSON rendering now escapes text and allowlists HTTP(S) links. Continue validating future data sources and never add untrusted values to `innerHTML`.
- The website is static and contains no form submission backend. The Scopus API synchronization runs server-side in a protected GitHub Action and is not executed in visitors' browsers.
- EXIF scan found one gallery image with GPS metadata and three other JPEGs with EXIF metadata but no GPS coordinates. All four EXIF blocks were stripped without recompression; no orientation changes were needed.

## Administrator checklist — must complete before final publication/deployment

- [ ] Confirm the actual data controller's legal identity, status, postal address and whether any joint controllers exist. Do not infer this from Sapienza affiliation.
- [x] Controller identity and privacy email confirmed: Prof. Stefano Lasaponara, natural person; `stefano.lasaponara@uniroma1.it`. Postal address is still outstanding.
- [ ] Ask whether Sapienza's DPO/privacy office must be involved and confirm whether a DPO applies to the actual controller.
- [ ] Confirm the legal basis, source and Article 14 information where required for researchers' professional profiles and public scholarly details.
- [ ] Verify rights, lawful bases, permissions, notices and removal procedure for every researcher/event photograph. Confirm authorisations for people in gallery images.
- [ ] Review the Google Analytics property: disable Google Signals and advertising personalization at account level, verify no user-provided data/user ID is configured, confirm data-sharing settings, data retention and cookie expiry. Confirm the property is appropriate for the site/controller.
- [ ] Review GA4 Enhanced Measurement and disable events not needed for the stated purpose, or document each enabled event, data flow and legal basis.
- [ ] Verify the actual Analytics and Maps cookies/storage using a fresh browser after separate consent, including expiry and revocation behavior. Keep the cookie inventory synchronized with findings.
- [ ] Verify Google and GitHub contractual arrangements, provider roles, terms, subprocessors, retention and any applicable data-processing agreements.
- [ ] Verify the actual international transfer locations and safeguards for Google, GitHub and email providers. Do not state adequacy, DPF participation or SCCs without evidence.
- [ ] Confirm mailbox provider and email correspondence retention/deletion/archive policy.
- [ ] Confirm legal bases and retention criteria for server security data, profiles, photos and publication metadata.
- [ ] Complete Article 13/14 fields and approve final English and Italian Privacy and Cookie Policies; remove the draft warning only after review.
- [ ] Verify GitHub Pages HTTPS enforcement, custom-domain response behavior, no mixed content and current network requests on the deployed website. Test first visit, rejection, Analytics only, Maps only, acceptance and revocation in fresh browser profiles.
- [ ] If a run shows `action_required`, approve it in the repository Actions interface after reviewing workflow changes; the successful manual runs show that the workflows themselves are executable.
- [ ] Review the local consent record as one technical accountability measure only; decide whether a separate, proportionate consent evidence process is required. Do not add a tracking identifier.

## Remaining legal and technical limitations

- The correct controller, DPO, address, bases, source details and institutional role remain unconfirmed.
- Provider contractual roles/agreements, transfer safeguards and actual log/email retention are not knowable from this repository.
- Google Analytics retention, property switches and exact third-party cookies cannot be controlled solely by repository code.
- Browser script cannot remove cookies exclusively controlled by third-party domains or reverse provider-side collection. It attempts to remove accessible first-party Analytics cookies only.
- Local preferences demonstrate a stored state, not identity or a tamper-proof consent record.
- Consent UI intentionally uses native dialog plus localized strings; final accessibility review with assistive technology and Italian legal-text review remain recommended.
- GitHub Pages reports the custom domain as built and its certificate as approved for `beholderlab.it` and `www.beholderlab.it`; DNS/network resolution from this execution environment still failed, so deployed response headers, live CSP behavior and live network requests remain unverified. HTML meta cannot set arbitrary HTTP headers.
- Full accessibility audit, live-domain network verification and current Google account settings are outstanding.
- This work covers the public website only, not research-participant processing, consent forms, ethics review, recruitment tools or research datasets.

## Guidance for future site changes

1. Keep all nonessential remote scripts, frames, pixels, images and fonts behind a specific opt-in category. Do not add preload, preconnect, prefetch, or resource hints for them.
2. Update the service categories, privacy/cookie notices, inventory table, CSP allowlist and browser tests together before changing any provider, purpose, endpoint or storage.
3. Increment `policyVersion` only for a substantial processing or consent change that warrants renewed permission; do not use minor wording changes to re-prompt before six months.
4. Do not use page URLs, referrers, titles, user IDs, form values or contact details as Analytics parameters.
5. Add external media as click-to-load placeholders with distinct consent unless an administrator-approved legal basis and mechanism is documented.
6. Escape any JSON/Scopus-derived content and allowlist URL schemes. Keep API keys in GitHub Actions secrets and out of published artifacts.
7. Check photos for EXIF/GPS before adding them to the gallery. Use a metadata-stripping process that preserves orientation and visual data, and verify permissions separately.
8. Run `npm ci && npm run test:privacy` and `python3 .github/scripts/test_build_gallery.py` before deployment; test the live domain with clean browser storage and inspect actual network requests.

## Official sources consulted

- GDPR, Regulation (EU) 2016/679, EUR-Lex: <https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng> (Articles 5–7, 12–14, 15–22, 44–49, 77).
- Italian Data Protection Code, Legislative Decree 196/2003, as amended, especially Article 122: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-06-30;196>.
- Italian Garante, *Linee guida cookie e altri strumenti di tracciamento*, 10 June 2021, docweb 9677876: <https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9677876>.
- EDPB, Guidelines 05/2020 on consent under Regulation 2016/679: <https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_202005_consent_en.pdf>.
- Google, About consent mode (Basic vs Advanced behavior): <https://support.google.com/analytics/answer/10000067>.
- Google, Set up consent mode: <https://developers.google.com/tag-platform/security/guides/consent>.
- Google Analytics, configuration reference (`allow_google_signals`, `allow_ad_personalization_signals`): <https://developers.google.com/analytics/devguides/collection/ga4/reference/config>.
- Google Analytics, cookie usage and cookie expiry configuration: <https://support.google.com/analytics/answer/11397207>.
- Google Analytics, data retention controls: <https://support.google.com/analytics/answer/7667196>.
- Google Analytics, privacy controls including Google Signals and data retention: <https://support.google.com/analytics/answer/9019185>.
- Google Analytics, data controls and consent management: <https://support.google.com/analytics/answer/13126616>.
- Google Privacy Policy: <https://policies.google.com/privacy>.
- Google Maps Embed documentation: <https://developers.google.com/maps/documentation/embed/embedding-map>.
- GitHub Docs, What is GitHub Pages? (visitor IP logging for security): <https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages>.
- GitHub Docs, securing a Pages site with HTTPS: <https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https>.
- GitHub Docs, approving workflow runs from public forks: <https://docs.github.com/actions/managing-workflow-runs/approving-workflow-runs-from-public-forks>.

Provider documentation and account behavior can change. Recheck official documentation and live settings before final policy approval.
