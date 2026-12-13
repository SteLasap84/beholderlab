# Beholder Lab — final privacy and production verification record

**Status:** implementation and public notices updated for the information confirmed by the controller; not a legal certification.
**Review date:** 13 December 2026
**Reviewed baseline:** `main` at `2443e6a3864f1c84212cab279fdd72454ac9d885` (PRs #12 and #13 merged)

## Executive summary

Beholder Lab is a personally managed academic and informational website. The controller is Prof. Stefano Lasaponara, acting as a natural person; Sapienza University of Rome is his professional affiliation and is not the website controller. The privacy contact is `stefano.lasaponara@uniroma1.it`, at Department of Psychology, Via dei Marsi 78, 00185 Rome, Italy.

The existing strict opt-in architecture is retained: Analytics and Maps remain independent, optional services; neither is contacted before its respective affirmative choice. This change finalises the English and Italian public notices, records the controller-confirmed Google Analytics settings and approved retention criteria, aligns the Analytics tag's cookie lifetime with the confirmed six-month first-visit policy, and packages only public website files for GitHub Pages. Google Analytics, Google Maps, the site's design/content, Scopus synchronization, and automatic gallery generation are preserved.

Production verification against the public domain and real Google endpoints could not be performed from this execution environment because DNS resolution failed for `beholderlab.it`, GitHub Pages, and Google hosts. Local browser tests use mocked third parties and do not establish that Google received or displayed Analytics data.

## Confirmed processing and controller decisions

### Controller and scope

- Controller: Prof. Stefano Lasaponara, natural person.
- Website: personally managed academic/informational website at <https://beholderlab.it/>.
- Professional affiliation: Department of Psychology, Sapienza University of Rome. Sapienza is not the website controller.
- Correspondence/privacy address: Department of Psychology, Via dei Marsi 78, 00185 Rome, Italy.
- Privacy contact: `stefano.lasaponara@uniroma1.it`.
- No registrations, newsletter subscriptions, questionnaires, or research-participant data are collected by this website. Separate research activity needs its own participant information and ethics/privacy documentation.
- A dedicated DPO is not expected to be required under GDPR Article 37 for this personal, limited informational site: it is not processing as a public authority in this capacity; core activities do not involve large-scale regular/systematic monitoring or large-scale special-category processing. No DPO is appointed. This is a scope-based assessment, not an exemption if the processing later changes.
- The controller has approved the retention criteria recorded below.

### Legal bases and proportionality

| Processing | Basis and assessment |
|---|---|
| Website availability/security | The controller's legitimate interests under Article 6(1)(f) GDPR, where applicable, are delivering the public website and protecting it from misuse. The assessment weighs necessity of hosting/security against the limited technical data, the public-site context and safeguards. GitHub's security collection of visitor IP addresses is separately described by GitHub as its provider-side security processing; this notice does not mischaracterise it as a browser cookie. |
| Academic/professional correspondence | Article 6(1)(f) for ordinary inquiries and managing related academic/professional communications; Article 6(1)(b) or 6(1)(c) only where the actual request or a legal obligation makes that basis appropriate. The interest assessment considers the expected nature of writing to a published academic address and limits use to handling the message. |
| Google Analytics | Affirmative consent under Article 6(1)(a) GDPR and prior consent under Article 122 Italian Data Protection Code for non-essential storage/access. No tag or collection request is loaded before opt-in. |
| Google Maps | Separate affirmative consent under Article 6(1)(a) and, where applicable, Article 122. Maps is not implied by Analytics consent. |
| Professional profiles and scholarly publication metadata | Article 6(1)(f), subject to necessity, accuracy, minimisation and a recorded balancing assessment. The relevant interests are describing the laboratory's academic work; the balancing considers professional/public sources, reasonable expectations, relevance, limited informational use and a direct correction/removal route. |
| Academic event photos | Article 6(1)(f) only where a case-specific assessment finds the particular publication necessary and proportionate. Consider context, incidental versus focal subjects, reasonable expectations, impact, public/scientific/cultural setting, data minimisation and safeguards. GDPR basis is distinct from image rights under Articles 96–97 of Italian Law 633/1941 and the photographer's rights. Apply an image-right exception only where its actual conditions are met; otherwise obtain and retain the necessary image-use authorisation. |

The controller confirmed verbally authorised publication of People-section profiles and photographs. No written authorisations or consent records are asserted. The controller also confirmed that recognisable people in the photo gallery were informed of publication and that the gallery contains no minors. Notice of publication is not treated as consent. Keep a proportionate record of the legitimate-interest reasoning and any permission relied on; do not retroactively fabricate records. Individuals can request corrections/removal via the published privacy email.

### Retention approved by the controller

- Academic/professional correspondence: as long as reasonably necessary to manage the communication and related relationship and meet applicable legal obligations.
- Profiles: while relevant to the laboratory's academic activities; review when role or affiliation changes.
- Photographs: while relevant to documenting academic activities, with periodic review, applicable image rights and justified removal requests.
- Scientific publication metadata: while relevant to academic and bibliographic purposes.
- Consent preference record: six calendar months from the recorded choice.
- GA4 user-level and event-level data: two months; user-data retention does not reset on new activity. Google's data-retention setting does not necessarily reduce standard aggregated reports; it affects the applicable user/event-level reports, including Explorations and funnel reports.
- GA4 browser cookies: six months from first visit, with expiry not renewed on later visits. The tag is configured with `cookie_expires: 15552000` seconds (180 days, the tag's seconds-based representation of six months) and `cookie_update: false`.
- GitHub security logs and institutional Workspace mail-provider records: under applicable provider/institution arrangements. No provider-side retention duration is invented.

### Google Analytics configuration

The following is administrator-confirmed and screenshot-supported as of 13 December 2026; Copilot did not log into the Analytics administration interface or independently inspect the screenshots:

- Measurement ID `G-0D3V5E3Z25`; visitor statistics and website usage measurement only; no Google Ads or other advertising service.
- Google Signals, User-ID, user-provided data collection and tag-level user-provided-data functionality disabled.
- Granular location/device collection disabled.
- Advertising personalisation disabled in all 307 regions; advertising consent is not auto-marked; ad data and behavioural-modelling data without consent are blocked.
- Enhanced Measurement disabled; email address redaction enabled.
- Event and user-data retention two months; reset on new activity disabled.
- GA cookie expiry six months from first visit, no automatic expiry renewal on subsequent visits.
- Optional Google products/services sharing, business insights/modelling contributions, technical-support data sharing and business recommendations disabled.
- Google Ads account connections: none. Additional connected Google site tags: none.
- Google Data Processing Terms accepted 22 November 2026. The controller-to-controller terms associated with previous optional data-sharing settings were also accepted on that date; optional sharing is now disabled.
- DPA primary contact: Stefano Lasaponara at the confirmed professional email and postal address. The DPO role was removed.
- The separate “User data collection acknowledgement” was not confirmed. No acceptance is claimed. Do not accept it unless its statement is accurate for actual collection and consent.

The web tag also sets `send_page_view: false` and sends one explicit page-view event after opt-in; disables Google Signals and advertising personalisation; excludes query strings/fragments from page locations; limits referrer to the site origin; and sends no direct identifiers. The tag is inserted dynamically only after valid Analytics consent. No advanced-mode cookieless ping is sent before opt-in because the Google tag itself is not loaded.

## Provider roles and international transfers

- **GitHub Pages:** GitHub's official Pages documentation says visitor IP addresses are logged and stored for security, irrespective of GitHub sign-in. This is provider-side security logging, not browser storage. GitHub's General Privacy Statement describes its own-controller processing and states that GitHub uses EU SCCs for transfers to destinations without adequacy and participates in the EU–US DPF for transfers within its certification scope. GitHub publishes a separate Data Protection Agreement containing SCC terms for processing as processor; no separate acceptance of that agreement by this controller has been confirmed, so this record does not claim it was accepted. Confirm whether the public GitHub account/service terms already supply any Article 28 terms applicable to personal data in public site content; do not imply an additional agreement was executed.
- **Google Analytics:** Google is a processor for customer data under the applicable Google Analytics/Google Ads Data Processing Terms, confirmed accepted 22 November 2026. Google may also carry out distinct own-purpose/controller processing under its published terms. Google says EU–US DPF may apply to transfers covered by an active certification and SCCs may be used for certain transfers not covered by an adequacy mechanism. The Commission's adequacy decision (EU) 2023/1795 applies only to covered transfers to certified US organisations. Do not assert that every Analytics request follows one route or mechanism.
- **Google Maps:** The visitor's browser connects directly to the Google Maps embed only after Maps consent. Google Maps terms/privacy documentation describe provider receipt of service and end-user data; the embedded URL supplies the department address, not the visitor's device location. Google's general transfer information is linked in the public notice; exact receiving entity and route are provider-controlled.
- **Google Workspace:** The privacy mailbox is institutionally provided through Sapienza. The relevant Workspace account and contract are administered by the University. The controller has not separately negotiated or accepted the University's Workspace agreement. A one-time institutional confirmation is required to identify the applicable controller/processor arrangement, whether this personal website correspondence is permitted under the account terms, and which published transfer safeguards/retention terms apply. Do not claim that the website controller entered the Workspace DPA.
- Google's Data Processing Terms were accepted for Analytics only. This does not establish a separate Workspace or GitHub agreement.

## Consent, cookies and storage inventory

Consent remains strict opt-in and independent for Analytics and Maps. Missing, invalid, expired or inaccessible consent fails closed. Rejection, close-X, stored choices, six-month expiry, legacy migration and cross-tab revocation are tested. Revocation disables further Analytics collection, applies Google's measurement opt-out, attempts to delete accessible first-party Analytics cookies across relevant paths/domains, unloads Maps and reloads an Analytics-active page. Script cannot remove HttpOnly or third-party-domain cookies or retract data already sent.

| Name | Provider/type | Purpose and duration | Prior consent |
|---|---|---|---|
| `beholderlab_consent_v1` | First-party `localStorage` | Versioned categories/timestamp; six calendar months | No, to remember choice |
| `beholderlab_consent_revoked` | First-party `sessionStorage` | Fail-closed denial guard when persistent storage cannot record rejection; tab/session lifetime | No, used to retain denial |
| `beholderlab_cookie_consent` | Legacy first-party `localStorage` | One-time migration only; cannot grant current categories; removed where possible | No optional consent derived |
| `_ga` | Google Analytics first-party cookie | Visitor measurement; configured six months from first visit, not renewed on later visits; browser limits may shorten | Yes |
| `_ga_<container-id>` | Google Analytics first-party cookie | GA4 session state; configured six months from first visit, not renewed on later visits; browser limits may shorten | Yes |
| Google Maps iframe cookies/storage (provider-selected names) | Third-party frame | May be used only after explicit Maps opt-in; names and lifetime vary and are not set by the site's first-party code | Yes |

Google's GA4 documentation identifies `_ga` and `_ga_<container-id>` as standard cookie names. Exact cookie presence was not browser-observed in a real deployed session during this review because the execution environment could not resolve the public domain or Google endpoints. No exact Google Maps cookie name or duration is claimed. GitHub IP logs are not included as browser cookies.

## Production and deployment review

- PR #12 and PR #13 are merged. Current reviewed `main` baseline is commit `2443e6a3864f1c84212cab279fdd72454ac9d885`.
- Historical merge-triggered Actions runs `49111116334`, `49111116340`, `49112081177` and `49112081197` ended `action_required` without jobs or logs. Manual `workflow_dispatch` runs on the corresponding `main` revisions completed: deploy `49111155698`, tests `49111157957`, latest deploy `49112096437`, latest tests `49112095301`. This demonstrates executable workflows on those commits; GitHub's exact approval reason was not present in the run records. Do not change repository permission policies or treat this as an application failure.
- Latest known GitHub Pages API state after PR #13: status `built`, custom domain `https://beholderlab.it/`, certificate `approved` for `beholderlab.it` and `www.beholderlab.it`. This does not verify actual network access from every client or current page response.
- **Production packaging issue found:** the previous Pages workflow uploaded the repository root (`path: .`), which included `GDPR-AUDIT.md`, README and development/package files in the static artifact. This branch changes deployment to stage an explicit allowlist of public HTML, assets, gallery content, sitemap, robots and CNAME into `_site`; a packaging test asserts internal and development files are excluded. This correction takes effect only after this PR is merged and a Pages deployment succeeds. Previously deployed artifact files may remain accessible until then; after deployment verify `/GDPR-AUDIT.md`, `/README.md` and `/package.json` are not served.
- `CNAME` remains in the staged artifact. Gallery generation still runs before staging; Scopus synchronization and publication JSON generation are unchanged. The stage script copies `.github`-free public assets; test output, node modules, audit and README are not deployed.
- CSP remains a compatible HTML meta policy. It allows the dynamically consented Google tag, configured Analytics collection endpoints and Google Maps frames. This is not a response-header policy; GitHub Pages does not gain arbitrary HTTP headers from an HTML meta element.

### Analytics “no data in the last 48 hours” diagnostic

The controller reported this Google Analytics diagnostic. The code path is configured to queue the GA4 `config` and explicit `page_view` commands, load `gtag.js` after Analytics consent, and allow the documented tag and collection hosts in the site's CSP. The consent path does not send an advanced-mode cookieless ping before opt-in. The local browser tests prove only that the tag insertion/configuration occurs with mocks, not that Google received the request.

The diagnostic's cause and actual reporting receipt cannot be independently established here: the live domain and Google hosts failed DNS resolution in this environment, and Copilot did not access the Analytics interface. Strict opt-in itself can mean there are no requests when visitors do not affirmatively enable Analytics; browser blockers, network policies, consent coverage or reporting processing delays are also possible. Do not remove opt-in or enable Advanced Consent Mode to silence the warning. A real production check must use a clean browser, allow Analytics only, inspect successful `gtag.js` and `g/collect` requests under the measurement ID, verify the response and then separately check Realtime/reporting. A successful network response is not proof that data has appeared in reports; only the Analytics interface can establish that.

## Test evidence and limitations

### Executed locally

- Playwright privacy suite: 15 tests passed on Chromium. These use a local static server and route-intercepted/mocked Google endpoints.
- Gallery index tests: 2 passed.
- Public artifact packaging test: 1 passed; verifies public assets and pages are staged and audit/development files are not.
- JavaScript syntax, Python compilation and `git diff --check`: passed.
- CSP test under mocks confirms the site's current policy permits the dynamically inserted tag URL and consented map frame without a browser CSP violation. It does not exercise Google's scripts or subrequests.

The Playwright suite covers no third-party requests on first visit across nine pages; rejection and close-X; Analytics-only, Maps-only and Accept all; advertising settings; consented CSP destinations; revocation, accessible cookie removal and cross-tab updates; invalid/expired/legacy preferences; localStorage failure; mobile navigation; publications, gallery, animation, policy access and safe JSON rendering.

### Not executed / not verified

- Playwright navigation to `https://beholderlab.it/` failed with `ERR_NAME_NOT_RESOLVED`. Shell DNS lookups also returned no addresses for the custom domain, GitHub Pages host and Google tag/collection hosts. This is an environment resolution failure, not evidence that the site or domain is down.
- No local real-service browser run or real Analytics collection request was possible.
- No deployed cookie/storage inventory, deployed CSP violation report, live Maps rendering, mobile/desktop production check or live accessibility evaluation was possible.
- Google administration settings are administrator-confirmed and screenshot-supported, not independently accessed by Copilot.
- No claim is made that Google Analytics reports received the test page view.

## Remaining specific actions

1. After this PR is merged and the Pages workflow completes, verify the public artifact excludes `/GDPR-AUDIT.md`, `/README.md` and `/package.json`; make a clean-browser production network pass for first visit, rejection, Analytics-only, Maps-only, and revocation when DNS/network is available.
2. Verify with Sapienza's Workspace administrator/privacy contact that the institutionally provided mailbox may be used for this personally managed website correspondence, and obtain the applicable service role, retention and transfer-safeguard information. The controller has not accepted a Workspace agreement separately.
3. Determine whether GitHub's published account/service terms and DPA provide the processor terms applicable to public site content, and retain the relevant evidence; no separate DPA acceptance is asserted.
4. Maintain the brief legitimate-interest and image-rights assessments for profiles and identifiable photographs, document any permission relied on without fabricating records, and respond to correction/removal requests. Reassess focused portraits and each relevant context rather than treating gallery notification as blanket consent.
5. In Analytics Admin, only address the unconfirmed “User data collection acknowledgement” if its declaration accurately describes actual collection and consent. The current notice does not claim acceptance.

## Public website changes in this finalisation

- `privacy.html`: final English/Italian notice with confirmed controller/address, DPO rationale, categories, lawful bases, data sources, rights, services, international transfers and approved retention.
- `cookies.html`: final English/Italian storage inventory, independent choices, confirmed GA cookie expiry and account privacy controls.
- `assets/script.js`: explicit six-month GA cookie expiry (`15552000` seconds) with no renewal on later visits.
- `.github/workflows/pages.yml`, `.github/scripts/package_site.py`: stage only allowlisted public-site content for Pages.
- `.github/workflows/privacy-tests.yml`, `.github/scripts/test_package_site.py`, `.github/tests/privacy.spec.js`: test no internal files are deployed and assert GA cookie-expiry config.
- `.gitignore`: ignore the generated `_site` directory.
- `GDPR-AUDIT.md`: this internal record; the new Pages artifact explicitly excludes it.

## Official sources consulted

- GDPR Regulation (EU) 2016/679, Articles 5–7, 12–14, 15–22, 37, 44–49 and 77: <https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng>.
- Italian Data Protection Code, Legislative Decree 196/2003, Article 122: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-06-30;196>.
- Italian Copyright Law 633/1941, Articles 96–97 (portrait/image rights): <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1941-04-22;633>.
- Italian Garante, *Linee guida cookie e altri strumenti di tracciamento*, 10 June 2021, docweb 9677876: <https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876>.
- EDPB Guidelines 05/2020 on consent: <https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_202005_consent_en.pdf>.
- EDPB Guidelines 1/2024 on Article 6(1)(f) legitimate interests: <https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-12024-processing-personal-data-based-article-61f_en>.
- European Commission Implementing Decision (EU) 2023/1795 on the EU–US Data Privacy Framework: <https://eur-lex.europa.eu/eli/dec_impl/2023/1795/oj/eng>.
- GitHub Pages data collection and IP logging: <https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages>.
- GitHub General Privacy Statement (effective 27 April 2026): <https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement>.
- GitHub Data Protection Agreement: <https://github.com/customer-terms/github-data-protection-agreement>.
- Google Analytics Data Processing Terms information: <https://support.google.com/analytics/answer/3379636>.
- Google Analytics privacy controls: <https://support.google.com/analytics/answer/9019185>.
- Google Analytics data retention and report effects: <https://support.google.com/analytics/answer/7667196>.
- Google Analytics cookie usage and cookie update settings: <https://support.google.com/analytics/answer/11397207>.
- Google Analytics privacy safeguards: <https://support.google.com/analytics/answer/6004245>.
- Google transfer frameworks and DPF certification: <https://policies.google.com/privacy/frameworks>.
- Google advertising/analytics transfer information and SCCs: <https://business.safety.google/adsdatatransfers/>.
- Google Privacy Policy: <https://policies.google.com/privacy>.
- Google Workspace Data Processing Addendum (account terms depend on the institutional agreement): <https://cloud.google.com/terms/data-processing-addendum>.
- Google Maps Platform terms: <https://cloud.google.com/maps-platform/terms>.
- Google Maps Embed documentation: <https://developers.google.com/maps/documentation/embed/embedding-map>.

Provider documentation and terms can change; the linked current provider statements govern their own processing and should be rechecked when services or terms change.
