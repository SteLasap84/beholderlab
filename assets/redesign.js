(function () {
  'use strict';

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
  const safeUrl = value => {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url.href : '';
    } catch (_) { return ''; }
  };
  const doiUrl = value => {
    const doi = String(value || '').replace(/^https?:\/\/doi\.org\//i, '').trim();
    return /^10\.\d{4,9}\/\S+$/i.test(doi) ? 'https://doi.org/' + doi.split('/').map(encodeURIComponent).join('/') : '';
  };
  async function json(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Unable to load ' + url);
    return response.json();
  }

  const nav = document.getElementById('nav');
  if (nav && !nav.querySelector('a[href="/news.html"]')) {
    const link = document.createElement('li');
    link.innerHTML = '<a href="/news.html">News</a>';
    nav.insertBefore(link, nav.querySelector('a[href="/media.html"]')?.closest('li') || null);
  }

  async function renderResearchAreas(root, compact) {
    try {
      const areas = await json('/assets/research-areas.json');
      root.innerHTML = areas.map(area => `
        <article id="${esc(area.id)}" class="${compact ? 'research-card research-card-compact' : 'research-card'}">
          <img src="${esc(area.image)}" alt="${esc(area.alt)}" width="1536" height="1024" ${compact ? 'loading="lazy"' : ''}>
          <div class="research-card-content">
            <h${compact ? '3' : '2'}>${esc(area.title)}</h${compact ? '3' : '2'}>
            <p>${esc(compact ? area.description.split('. ').slice(0, 2).join('. ') + '.' : area.description)}</p>
            ${compact ? '' : '<ul class="research-tags" aria-label="Research keywords">' +
              area.keywords.map(keyword => '<li>' + esc(keyword) + '</li>').join('') + '</ul>'}
            <a class="card-link" href="/research.html#${esc(area.id)}">${compact ? 'Explore this area' : 'View publications'} →</a>
          </div>
        </article>
      `).join('');
    } catch (_) {
      root.innerHTML = '<p class="loading-state">Research areas could not be loaded.</p>';
    }
  }

  async function renderProjects(root, preview) {
    try {
      const projects = await json('/assets/funded-projects.json');
      const visible = preview ? projects.filter(project => project.status === 'ongoing') : projects;
      if (!visible.length) {
        if (preview) {
          const section = document.getElementById('funded-projects-preview');
          if (section) section.hidden = true;
        } else {
          root.innerHTML = '<p class="projects-empty">No funded project details are currently published in the repository. Grant titles, identifiers and dates will be added only when independently verified.</p>';
        }
        return;
      }
      root.innerHTML = visible.map(project => {
        const officialUrl = safeUrl(project.url);
        const areas = Array.isArray(project.researchAreas) ? project.researchAreas : [];
        return '<article class="project-card">' +
          '<p class="project-status">' + esc(project.status) + '</p>' +
          '<h3>' + esc(project.title) + '</h3>' +
          (project.funder ? '<p><strong>Funding:</strong> ' + esc(project.funder) + '</p>' : '') +
          (project.identifier ? '<p><strong>Grant:</strong> ' + esc(project.identifier) + '</p>' : '') +
          (project.dates ? '<p><strong>Duration:</strong> ' + esc(project.dates) + '</p>' : '') +
          (project.role ? '<p><strong>Lab role:</strong> ' + esc(project.role) + '</p>' : '') +
          (project.collaborators ? '<p><strong>Collaborators:</strong> ' + esc(project.collaborators) + '</p>' : '') +
          (project.description ? '<p>' + esc(project.description) + '</p>' : '') +
          (areas.length ? '<ul class="research-tags">' + areas.map(area => '<li>' + esc(area) + '</li>').join('') + '</ul>' : '') +
          (officialUrl ? '<a class="card-link" href="' + esc(officialUrl) + '" target="_blank" rel="noopener noreferrer">Official project page →</a>' : '') +
          '</article>';
      }).join('');
    } catch (_) {
      if (preview) document.getElementById('funded-projects-preview')?.setAttribute('hidden', '');
      else root.innerHTML = '<p class="projects-empty">Funded project information is currently unavailable.</p>';
    }
  }

  async function renderFeatured(root) {
    try {
      const [config, publications] = await Promise.all([
        json('/assets/featured-publication.json'),
        json('/assets/publications.json')
      ]);
      const publication = publications.find(item =>
        String(item.doi || '').replace(/^https?:\/\/doi\.org\//i, '').toLowerCase() === String(config.doi).toLowerCase()
      );
      if (!publication) {
        root.innerHTML = '<p class="loading-state">Featured publication could not be matched to the publication record.</p>';
        return;
      }
      const doi = doiUrl(publication.doi);
      const pdf = safeUrl(publication.pdf || config.pdf);
      root.innerHTML = `
        <p class="eyebrow">Featured publication</p>
        <div class="featured-publication-grid">
          <img src="${esc(config.image)}" alt="${esc(config.imageAlt)}" width="325" height="336" loading="lazy">
          <div>
            <p class="publication-label">Proceedings of the National Academy of Sciences • ${esc(publication.year)}</p>
            <h2 id="featured-heading">${esc(publication.title)}</h2>
            <p class="featured-authors">${esc(publication.authors)}</p>
            <p>We examined how subjective prior beliefs and confidence interact with reinforcement learning during judgments of true and false news. Pupillary responses provide a physiological index of how internal expectations shape learning from probabilistic feedback.</p>
            <div class="featured-actions">
              ${doi ? '<a class="btn" href="' + esc(doi) + '" target="_blank" rel="noopener noreferrer">Read the paper</a>' : ''}
              ${pdf ? '<a class="btn btn-secondary" href="' + esc(pdf) + '" target="_blank" rel="noopener noreferrer">PDF</a>' : ''}
              <a class="text-link" href="/publications.html">Browse publications</a>
            </div>
          </div>
        </div>`;
    } catch (_) {
      root.innerHTML = '<p class="loading-state">Featured publication could not be loaded.</p>';
    }
  }

  // Keep the original single-card layout, with manual navigation and accessible pause.
  function carousel(root, dots, pause, items, render, label) {
    if (!items.length) { root.textContent = 'No ' + label + ' items available.'; return; }
    let current = 0, timer = null, hovered = false, focused = false, stopped = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    stopped = reduced.matches;
    const section = root.closest('section');
    function show(i) {
      current = i;
      root.innerHTML = render(items[current]);
      dots.querySelectorAll('button').forEach((button, index) => {
        button.classList.toggle('lp-dot-active', index === current);
        button.setAttribute('aria-current', index === current ? 'true' : 'false');
      });
    }
    function sync() {
      if (timer !== null) { clearInterval(timer); timer = null; }
      pause.textContent = stopped ? 'Play' : 'Pause';
      pause.setAttribute('aria-label', (stopped ? 'Play' : 'Pause') + ' ' + label + ' rotation');
      if (items.length > 1 && !stopped && !hovered && !focused && !document.hidden) {
        timer = setInterval(() => show((current + 1) % items.length), 5000);
      }
    }
    dots.replaceChildren();
    items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lp-dot';
      button.setAttribute('aria-label', 'Show ' + label + ' ' + (index + 1));
      button.addEventListener('click', () => { show(index); sync(); });
      dots.appendChild(button);
    });
    dots.hidden = pause.hidden = items.length < 2;
    pause.addEventListener('click', () => { stopped = !stopped; sync(); });
    section.addEventListener('mouseenter', () => { hovered = true; sync(); });
    section.addEventListener('mouseleave', () => { hovered = false; sync(); });
    section.addEventListener('focusin', () => { focused = true; sync(); });
    section.addEventListener('focusout', event => { if (!section.contains(event.relatedTarget)) { focused = false; sync(); } });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', event => { stopped = event.matches; sync(); });
    show(0);
    sync();
  }

  async function renderLatestPublications(root) {
    try {
      const publications = await json('/assets/publications.json');
      const latest = publications.slice().sort((a, b) => (b.year || 0) - (a.year || 0)).slice(0, 3);
      carousel(root, document.getElementById('lp-dots'), document.getElementById('lp-pause'), latest, publication => {
        const link = safeUrl(publication.link) || doiUrl(publication.doi);
        return '<p class="lp-meta">' + esc(publication.year) + '</p>' +
          '<p class="lp-title">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' : '') +
          esc(publication.title) + (link ? '</a>' : '') + '</p>' +
          '<p class="lp-authors">' + esc(publication.authors) + '</p>' +
          '<p class="lp-venue">' + esc(publication.venue) + '</p>' +
          '<a href="/publications.html" class="lp-link">See all publications →</a>';
      }, 'publication');
    } catch (_) {
      root.innerHTML = '<p class="lp-loading">Latest publications could not be loaded.</p><a href="/publications.html" class="lp-link">See all publications →</a>';
    }
  }

  async function renderHomeNews(root) {
    try {
      const items = await json('/assets/news.json');
      // Keep old media coverage in the archive; show genuine lab updates here.
      // An undated update may be explicitly pinned by the owner without inventing a date.
      const current = items.filter(item => item.category !== 'Media Coverage' && (item.date || item.homepagePinned))
        .sort((a, b) => Number(Boolean(b.homepagePinned)) - Number(Boolean(a.homepagePinned)) || String(b.date || '').localeCompare(String(a.date || '')))
        .slice(0, 3);
      carousel(root, document.getElementById('ln-dots'), document.getElementById('ln-pause'), current, item => {
        const link = safeUrl(item.link);
        const date = item.date ? new Date(item.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
        const image = typeof item.image === 'string' && item.image.startsWith('/assets/') && !item.image.includes('..') ? item.image : '';
        const external = link && new URL(link).origin !== location.origin;
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return '<div class="home-news-item' + (image ? ' with-image' : '') + '">' +
          (image ? '<img class="home-news-image" src="' + esc(image) + '" alt="' + esc(item.imageAlt || '') + '">' : '') +
          '<div><p class="lp-meta">' + esc(item.category) + (date ? ' • ' + esc(date) : '') + '</p>' +
          '<p class="lp-title">' + (link ? '<a href="' + esc(link) + '"' + attrs + '>' : '') + esc(item.title) + (link ? '</a>' : '') + '</p>' +
          '<p class="lp-authors">' + esc(item.description) + '</p>' +
          (link ? '<a href="' + esc(link) + '" class="lp-link"' + attrs + '>' + esc(item.linkText || 'Read more') + ' →</a>' : '') +
          '</div></div>';
      }, 'news item');
    } catch (_) { root.textContent = 'Latest news could not be loaded.'; }
  }

  async function renderNews(root, limit, archive) {
    try {
      const items = await json('/assets/news.json');
      const dated = items.filter(item => item.date).sort((a, b) => b.date.localeCompare(a.date));
      const undated = items.filter(item => !item.date);
      const visible = archive ? dated.concat(undated) : dated.slice(0, limit);
      if (!visible.length) {
        root.innerHTML = '<p class="loading-state">No verified news items are available.</p>';
        return;
      }
      const card = item => {
        const link = safeUrl(item.link) || (item.link && item.link.startsWith('/') ? item.link : '');
        const date = item.date ? new Date(item.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Date not stated';
        return '<article class="news-card">' +
          (item.image ? '<img src="' + esc(item.image) + '" alt="" width="320" height="180" loading="lazy">' : '') +
          '<div><p class="news-meta">' + esc(item.category) + ' • ' + esc(date) + '</p>' +
          '<h3>' + (link ? '<a href="' + esc(link) + '"' + (/^https?:/.test(link) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' : '') +
          esc(item.title) + (link ? '</a>' : '') + '</h3><p>' + esc(item.description) + '</p>' +
          (link ? '<a class="card-link" href="' + esc(link) + '"' + (/^https?:/.test(link) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(item.linkText || 'Read more') + ' →</a>' : '') +
          '</div></article>';
      };
      if (archive) {
        const groups = new Map();
        visible.forEach(item => {
          const year = item.date ? item.date.slice(0, 4) : 'Earlier items';
          if (!groups.has(year)) groups.set(year, []);
          groups.get(year).push(item);
        });
        root.innerHTML = Array.from(groups.entries()).map(([year, items]) =>
          '<section class="news-year" aria-labelledby="news-' + esc(year) + '"><h2 id="news-' + esc(year) + '">' + esc(year) + '</h2><div class="news-year-grid">' +
          items.map(card).join('') + '</div></section>'
        ).join('');
      } else {
        root.innerHTML = visible.map(card).join('');
      }
    } catch (_) {
      root.innerHTML = '<p class="loading-state">News could not be loaded.</p>';
    }
  }

  const path = location.pathname;
  if (path === '/' || path.endsWith('/index.html')) {
    const featured = document.getElementById('featured-publication-root');
    if (featured) renderFeatured(featured);
    const latest = document.getElementById('latest-pub-card');
    if (latest) renderLatestPublications(latest);
    const news = document.getElementById('latest-news-card');
    if (news) renderHomeNews(news);
  }

  if (path.endsWith('/research.html')) {
    const heading = document.querySelector('main h1');
    if (heading) heading.textContent = 'How does the human mind construct reality?';
    const lede = document.querySelector('main .lede');
    if (lede) lede.textContent = 'At Beholder Lab, we investigate the cognitive and neural mechanisms through which humans perceive, interpret and construct their subjective experience of reality. Our research bridges perception, belief formation, learning, temporal cognition and individual differences through an interdisciplinary cognitive neuroscience approach.';
    const accordions = document.querySelector('.research-accordions');
    if (accordions) {
      accordions.className = 'research-grid research-full';
      accordions.innerHTML = '';
      renderResearchAreas(accordions, false);
    }
    const main = document.querySelector('main.container');
    if (main) {
      const projects = document.createElement('section');
      projects.id = 'funded-projects';
      projects.className = 'home-section funded-section';
      projects.innerHTML = '<div class="section-heading"><div><p class="eyebrow">Funded Research Projects</p><h2>Project-based research support</h2></div></div><div id="funded-projects-root" class="project-grid"></div>';
      main.appendChild(projects);
      renderProjects(projects.querySelector('#funded-projects-root'), false);

      const methods = document.createElement('section');
      methods.id = 'methods-technologies';
      methods.className = 'home-section methods-section';
      methods.innerHTML = `
        <div class="section-heading"><div><p class="eyebrow">Methods &amp; Technologies</p><h2>Our research methods</h2></div></div>
        <div class="methods-grid">
          <article><h3>EEG &amp; Event-Related Potentials</h3><p>Investigating the temporal dynamics of cognitive and neural processes through electroencephalography and event-related potential analysis.</p></article>
          <article><h3>Eye Tracking</h3><p>Measuring gaze behavior and visual exploration to investigate attentional allocation, perceptual dynamics and decision-making.</p></article>
          <article><h3>Virtual Reality</h3><p>Creating controlled immersive environments to investigate spatial cognition, temporal experience, memory and behavior.</p></article>
          <article><h3>Psychophysics</h3><p>Employing controlled sensory stimulation and quantitative models to investigate perceptual processes and subjective experience.</p></article>
          <article><h3>Behavioral Experiments</h3><p>Designing experimental paradigms to examine attention, learning, memory, beliefs, metacognition and decision-making.</p></article>
          <article><h3>Computational Modeling</h3><p>Applying computational and quantitative approaches to investigate cognitive mechanisms, learning processes and behavioral variability.</p></article>
        </div>`;
      main.appendChild(methods);
    }
  }

  if (path.endsWith('/news.html')) {
    const root = document.getElementById('news-archive');
    if (root) renderNews(root, 100, true);
  }
})();
