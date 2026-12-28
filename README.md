# Beholder Lab — GitHub Pages Starter

This is a ready‑to‑deploy static website for Beholder Lab.

## Quick start (GitHub Pages)
1. Create a new public repository on GitHub, named `beholderlab` (or any name).
2. Upload these files to the repo root.
3. Add a file named `CNAME` (no extension) that contains your domain: `beholderlab.it`
   - If you prefer `.com`, put `beholderlab.com` instead.
4. In the repo: **Settings → Pages → Build and deployment** → Source: `GitHub Actions`.
5. Push to `main` or run the **Deploy website** workflow from the Actions tab.
6. Wait for the site to build. It will be available at `https://<username>.github.io/<repo>/` and on your domain once DNS is set.

## Custom domain (DNS)
In your domain provider's DNS panel, set either:
- **CNAME**: `www` → `<username>.github.io` (preferred, with a redirect from apex to www)
- For the apex (root) domain like `beholderlab.it`, add the GitHub A records:
    185.199.108.153
    185.199.109.153
    185.199.110.153
    185.199.111.153

Then in GitHub Pages custom domain, enter `www.beholderlab.it` (or your apex). Enable **Enforce HTTPS**.

## Netlify option for forms
The contact page includes a static form with `data-netlify="true"`. It will work if you deploy on Netlify; on GitHub Pages it stays static.

## Editing content
- Update text in the HTML files (Home, People, Research, Publications, Media, Contact).
- Replace `/assets/logo-placeholder.svg` with your real logo and update `<img>` if needed.
- Edit publication data and manual classifications in `assets/publications.json`.

## Photo gallery

Add photos to `photo-gallery/LabLife/` for the general album. To create an event
album, add a new folder directly inside `photo-gallery/`, such as
`photo-gallery/Conference-Rome-2026/`, and upload photos into it. The folder name
becomes the album title, with hyphens and underscores displayed as spaces.
Photos must be directly inside the album folder (not in nested folders).

Supported formats are JPG, JPEG, PNG, WebP, GIF and AVIF. Albums and photos are
ordered by filename; the first photo is the album cover. Rename files to change
their order. Empty albums are shown if their folder is tracked (Git does not
track empty folders, so `LabLife` contains a `.gitkeep` file). Deleting or
renaming a folder or photo updates the gallery on the next deployment.

Every push to `main` runs the **Deploy website** workflow, which generates the
gallery index and publishes the site. Uploading photos to another branch or
only to your computer does not publish them. GitHub Pages must use **GitHub
Actions** as its source as described above; the existing branch-based source
does not generate the index. To preview changes locally, run
`python3 .github/scripts/build_gallery.py` and serve the repository with
`python3 -m http.server`. The generated `assets/gallery.json` is rebuilt during
deployment and does not need to be committed when photos change. Only publish
photos you have permission to share.

## Scopus publications sync

An automated workflow keeps `assets/publications.json` up-to-date by querying the [Scopus](https://www.scopus.com/) API for the lab author profile.

### What it does
1. Fetches all publications for the configured Scopus Author ID (`36437362600`).
2. Checks each new DOI, title, ordered authors (including Stefano Lasaponara), venue
   and publication year against Crossref. Conflicting Scopus/Crossref years stop
   the run unless Scopus matches one of Crossref's publication dates.
   The Scopus API key is never sent to Crossref.
   Missing or conflicting metadata and API errors fail the run rather than publish
   a partial result; the next scheduled run retries. Crossref's author list is
   compared with the Scopus author information when available, but no API can
   independently guarantee that the publisher supplied a complete list.
3. Preserves existing entries, including manually curated `tech`, `project` and
   PDF links, and rejects duplicate DOIs or title/year combinations.
4. Runs the Python and privacy regression tests, then pushes only
   `assets/publications.json` to `main` if it changed.
5. Explicitly calls the Pages workflow for the resulting commit, even if there
   were no additions, so a failed deployment can be retried on the next run.

The workflow requires `GITHUB_TOKEN` to have contents write access to `main`.
Branch protection or rulesets that prohibit this push must permit the workflow
actor; this workflow does not bypass them. GitHub Pages must use Actions and the
`github-pages` environment must allow `main` without required reviewers or other
manual deployment gates. Repository Actions approval policies can still require
approval independently of workflow configuration. Check failed or pending runs
in the Actions tab; the workflow deliberately does not silently skip records
that cannot be verified.

### Required secret
Add the following secret under **Settings → Secrets and variables → Actions → New repository secret**:

| Secret name      | Description                         |
|------------------|-------------------------------------|
| `SCOPUS_API_KEY` | Your Elsevier/Scopus API key        |

### Schedule
The workflow runs **every Monday at 01:00 UTC** (cron: `0 1 * * 1`).

### Manual run
1. Go to **Actions** → **Scopus publications sync**.
2. Click **Run workflow** → **Run workflow**.

Select `main`; the workflow will test, update and deploy the site. A run on
another branch does not sync or deploy.

## Developer notes
- The site is static HTML/CSS/JS; the Pages workflow generates the gallery index.
- If you later want a CMS, consider moving to Netlify and wiring Netlify CMS.

## Research and news content maintenance

The four macro-level research areas are maintained in `assets/research-areas.json`.
Their `id` values are stable Research page anchors and must match links such as
`research.html#beliefs-metacognition`.

News items are maintained in `assets/news.json`. Add a verified `date` as
`YYYY-MM-DD`, a category, title, description and optional local image/link.
The homepage and News Archive use this file as their shared source. The homepage displays up to three lab updates (excluding historical media coverage, which remains in the archive). An undated update can be included after dated items with `"homepagePinned": true`; remove that flag when the announcement is no longer current. Never invent a date just to include an item in the carousel. For an undated announcement whose relative archive position is confirmed, set `archiveAfterDate` to the date of the dated item it follows in descending order, and use `dateLabel` for the confirmed year (not an invented event date).

Funded projects are maintained in `assets/funded-projects.json`. Publish entries
only when the title, funder, dates or role and project status have been verified.
Unknown optional fields should be omitted rather than represented by placeholders.

The featured PNAS publication is configured in
`assets/featured-publication.json` by DOI. This selection is independent of the
publication synchronization workflow, which updates `assets/publications.json`.
Keep the PNAS DOI stable and do not add a PDF unless a verified, lawfully
available local or publisher PDF exists.


Use dateLabel for multi-day conference dates and poster for a local full-size poster linked from the news thumbnail.
Replace the six temporary method-*.webp illustrations with authorized 3:2 photographs and update the illustration note in assets/redesign.js when appropriate.
