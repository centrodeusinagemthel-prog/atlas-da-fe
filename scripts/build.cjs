const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'posts');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://blog-essencial.salatielbraga.chatgpt.site').replace(/\/$/, '');
const SITE_NAME = 'Atlas da Fé';
const SITE_DESCRIPTION = 'Maps, history and places that help explain Christian life in the United States.';
const AUTHOR = 'Atlas da Fé editorial team';

marked.setOptions({ gfm: true, breaks: false });

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseValue(value) {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function parseMarkdownFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) throw new Error(`Missing front matter in ${filePath}`);
  const data = {};
  match[1].split(/\r?\n/).forEach((line) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const separator = line.indexOf(':');
    if (separator === -1) return;
    data[line.slice(0, separator).trim()] = parseValue(line.slice(separator + 1));
  });
  const slug = data.slug || path.basename(filePath, '.md');
  return { ...data, slug, body: match[2].trim(), filePath };
}

function loadPosts() {
  ensureDir(CONTENT_DIR);
  return fs.readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => parseMarkdownFile(path.join(CONTENT_DIR, file)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function writePage(relativePath, html) {
  const destination = path.join(DIST_DIR, relativePath);
  ensureDir(path.dirname(destination));
  fs.writeFileSync(destination, html);
}

function copyPublic() {
  if (!fs.existsSync(PUBLIC_DIR)) return;
  fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });
}

function canonical(pathname = '/') {
  return `${SITE_URL}${pathname === '/' ? '' : pathname}`;
}

function jsonLd(value) {
  return `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;
}

function nav(active = '') {
  const items = [
    ['/artigos/', 'Articles', 'articles'],
    ['/mapas/', 'Maps', 'maps'],
    ['/historia-da-fe/', 'Faith history', 'history'],
    ['/viagens/', 'Places & travel', 'travel'],
    ['/recursos/', 'Resources', 'resources'],
  ];
  return items.map(([href, label, key]) => `<a class="nav-link ${active === key ? 'is-active' : ''}" href="${href}">${label}</a>`).join('');
}

function shell({ title, description, pathname = '/', body, active = '', noindex = false, extraHead = '' }) {
  const pageTitle = title === SITE_NAME ? `${SITE_NAME} — Christian maps and history of the United States` : `${title} | ${SITE_NAME}`;
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
  };
  return `<!doctype html>
<html lang="en-US">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <link rel="canonical" href="${canonical(pathname)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${SITE_NAME}">
    <meta property="og:title" content="${escapeHtml(pageTitle)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${canonical(pathname)}">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/styles.css">
    ${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
    ${jsonLd(organization)}
    ${jsonLd(website)}
    ${extraHead}
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="/" aria-label="Atlas da Fé home">
          <span class="brand-mark" aria-hidden="true">✦</span>
          <span>Atlas <em>da</em> Fé</span>
        </a>
        <button class="menu-button" type="button" data-menu-button aria-expanded="false" aria-controls="site-nav">Menu</button>
        <nav id="site-nav" class="site-nav" data-nav aria-label="Primary navigation">
          ${nav(active)}
          <a class="nav-cta" href="/newsletter/">Get map notes <span aria-hidden="true">↗</span></a>
        </nav>
      </div>
    </header>
    <main id="main-content">${body}</main>
    <footer class="site-footer">
      <div class="container footer-grid">
        <div>
          <a class="brand brand-footer" href="/">Atlas <em>da</em> Fé</a>
          <p class="footer-note">Maps, history and places for curious Christian readers.</p>
        </div>
        <div class="footer-links">
          <a href="/sobre/">About & editorial policy</a>
          <a href="/contato/">Contact</a>
          <a href="/politica-de-privacidade/">Privacy</a>
          <a href="/termos/">Terms</a>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>© 2026 Atlas da Fé</span>
        <span>Independent editorial project</span>
      </div>
    </footer>
    <script src="/app.js" defer></script>
  </body>
</html>`;
}

function mapThumb(post, large = false) {
  const label = post.mapLabel || 'FIELD NOTES / USA';
  return `<div class="map-thumb ${large ? 'map-thumb-large' : ''}" aria-hidden="true">
    <div class="map-thumb-grid"></div>
    <span class="map-thumb-label">${escapeHtml(label)}</span>
    <span class="map-thumb-coords">37°N · 96°W</span>
    <span class="map-thumb-stamp">AF / ${escapeHtml(String(post.date).slice(0, 4))}</span>
  </div>`;
}

function postCard(post) {
  return `<article class="post-card" data-post-card data-category="${escapeHtml(post.category)}">
    ${mapThumb(post)}
    <div class="post-card-body">
      <div class="eyebrow">${escapeHtml(post.category)}</div>
      <h3><a href="/artigos/${escapeHtml(post.slug)}/">${escapeHtml(post.title)}</a></h3>
      <p>${escapeHtml(post.description)}</p>
      <div class="post-card-meta"><span>${escapeHtml(String(post.readTime || 6))} min read</span><a href="/artigos/${escapeHtml(post.slug)}/">Read article <span aria-hidden="true">→</span></a></div>
    </div>
  </article>`;
}

function renderHome(posts) {
  const featured = posts.find((post) => post.featured) || posts[0];
  const remaining = posts.filter((post) => post.slug !== featured?.slug);
  const categories = ['All', ...new Set(posts.map((post) => post.category))];
  const body = `
    <section class="hero-section">
      <div class="container hero-grid">
        <div class="hero-copy">
          <div class="eyebrow eyebrow-gold">A Christian map journal</div>
          <h1>Maps that tell the story of faith in America.</h1>
          <p class="hero-lede">Explore the places, movements and histories that shaped Christian life across the United States — one carefully researched map at a time.</p>
          <div class="hero-actions"><a class="button button-primary" href="/mapas/">Explore the atlas <span aria-hidden="true">↗</span></a><a class="text-link" href="/sobre/">Our editorial approach <span aria-hidden="true">→</span></a></div>
          <div class="hero-proof"><span class="proof-dot"></span><span>Original research · clear sources · no hype</span></div>
        </div>
        <div class="hero-visual" role="img" aria-label="Editorial map index showing regions of the United States and coordinates">
          <div class="hero-visual-top"><span>ATLAS / 001</span><span>USA</span></div>
          <div class="hero-map-field">
            <div class="contour contour-one"></div><div class="contour contour-two"></div><div class="contour contour-three"></div>
            <div class="map-index-list"><span>NE</span><span>MW</span><span>W</span><span>SO</span></div>
            <div class="compass-mark">N</div>
          </div>
          <div class="hero-visual-bottom"><span>MAPS / HISTORY / PLACES</span><span>37°N · 96°W</span></div>
        </div>
      </div>
    </section>
    <section class="intro-strip"><div class="container intro-grid"><div class="eyebrow">Start here</div><p>Not every map needs a bold answer. The best ones help us ask better questions about people, place and memory.</p><a class="text-link" href="/artigos/">Browse all articles <span aria-hidden="true">→</span></a></div></section>
    <section class="section section-posts" id="articles">
      <div class="container">
        <div class="section-heading"><div><div class="eyebrow">From the archive</div><h2>Recent field notes</h2></div><div class="filter-row" role="group" aria-label="Filter articles by category">${categories.map((category, index) => `<button type="button" class="filter-button ${index === 0 ? 'is-active' : ''}" data-filter="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join('')}</div></div>
        <div class="post-grid">${featured ? postCard(featured) : ''}${remaining.map(postCard).join('')}</div>
      </div>
    </section>
    <section class="section atlas-callout"><div class="container atlas-callout-inner"><div><div class="eyebrow eyebrow-gold">The atlas project</div><h2>One country. Many stories of faith.</h2><p>We connect geography with context so readers can see how churches, communities, schools and movements took root in real places.</p><a class="button button-light" href="/historia-da-fe/">See faith history <span aria-hidden="true">↗</span></a></div><div class="atlas-stats"><div><strong>04</strong><span>editorial sections</span></div><div><strong>50</strong><span>states to explore</span></div><div><strong>01</strong><span>careful map at a time</span></div></div></div></section>
    <section class="section newsletter-panel" id="newsletter"><div class="container newsletter-grid"><div><div class="eyebrow">A quiet note, once a week</div><h2>New maps, sources and places worth remembering.</h2></div><div><p>Join the list when the newsletter is connected. Until then, explore the archive and save your favorite maps.</p><a class="button button-primary" href="/newsletter/">See the newsletter plan <span aria-hidden="true">→</span></a></div></div></section>
  `;
  return shell({ title: SITE_NAME, description: SITE_DESCRIPTION, body });
}

function renderListing(posts, title, description, active = '', intro = '') {
  const body = `<section class="page-hero"><div class="container narrow"><div class="eyebrow eyebrow-gold">Atlas index</div><h1>${escapeHtml(title)}</h1><p class="hero-lede">${escapeHtml(description)}</p></div></section><section class="section section-posts"><div class="container">${intro ? `<div class="section-intro">${intro}</div>` : ''}<div class="post-grid">${posts.map(postCard).join('')}</div></div></section>`;
  return shell({ title, description, pathname: active ? `/${active}/` : '/artigos/', body, active });
}

function renderPost(post, related) {
  const articleUrl = `/artigos/${post.slug}/`;
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Organization', name: AUTHOR },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    mainEntityOfPage: canonical(articleUrl),
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: canonical('/') },
      { '@type': 'ListItem', position: 2, name: 'Articles', item: canonical('/artigos/') },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonical(articleUrl) },
    ],
  };
  const body = `<article class="article-page"><div class="container article-container"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/artigos/">Articles</a><span aria-hidden="true">/</span><span>${escapeHtml(post.category)}</span></nav><div class="article-header"><div class="eyebrow eyebrow-gold">${escapeHtml(post.category)}</div><h1>${escapeHtml(post.title)}</h1><p class="article-dek">${escapeHtml(post.description)}</p><div class="article-meta"><span>By ${escapeHtml(AUTHOR)}</span><span>${escapeHtml(post.date)}</span><span>${escapeHtml(String(post.readTime || 6))} min read</span></div></div>${mapThumb(post, true)}<div class="article-layout"><div class="article-body">${marked.parse(post.body)}</div><aside class="article-aside"><div class="aside-card"><div class="eyebrow">Map note</div><p>This article is part of an ongoing atlas. We separate documented history from interpretation and link to the sources used.</p></div><div class="aside-card"><div class="eyebrow">Keep exploring</div>${related.slice(0, 3).map((item) => `<a class="aside-link" href="/artigos/${escapeHtml(item.slug)}/">${escapeHtml(item.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div></aside></div></div></article>`;
  return shell({ title: post.title, description: post.description, pathname: articleUrl, body, active: 'articles', extraHead: `${jsonLd(articleLd)}${jsonLd(breadcrumbLd)}` });
}

function renderAbout() {
  const body = `<section class="page-hero"><div class="container narrow"><div class="eyebrow eyebrow-gold">About the atlas</div><h1>Maps are invitations to look closer.</h1><p class="hero-lede">Atlas da Fé is an independent editorial project about Christian history, geography and place in the United States.</p></div></section><section class="section prose-section"><div class="container prose-grid"><div class="prose"><h2>What we publish</h2><p>We make map-led guides that connect locations with context: how communities formed, how movements traveled, and how memory lives in buildings, roads and neighborhoods.</p><p>Our aim is not to turn a complex country into a single picture. It is to make the picture more legible, with clear language and enough context for readers to keep learning.</p><h2>Our editorial standard</h2><ul><li>We prefer primary or institutional sources whenever possible.</li><li>We distinguish documented facts from interpretation.</li><li>We identify the author and the date of publication.</li><li>We use original or licensed visual material.</li><li>We disclose future affiliate relationships and sponsored work.</li></ul></div><div class="aside-stack"><div class="aside-card dark-card"><div class="eyebrow eyebrow-gold">A simple promise</div><p>Every map should help a reader see a place — and its people — with more care.</p></div><div class="aside-card"><div class="eyebrow">Topics</div><a class="aside-link" href="/mapas/">Maps <span>↗</span></a><a class="aside-link" href="/historia-da-fe/">Faith history <span>↗</span></a><a class="aside-link" href="/viagens/">Places & travel <span>↗</span></a></div></div></div></section>`;
  return shell({ title: 'About & editorial policy', description: 'Learn how Atlas da Fé researches and publishes Christian maps and history.', pathname: '/sobre/', body });
}

function renderSimplePage(title, description, eyebrow, content, pathname) {
  const body = `<section class="page-hero"><div class="container narrow"><div class="eyebrow eyebrow-gold">${escapeHtml(eyebrow)}</div><h1>${escapeHtml(title)}</h1><p class="hero-lede">${escapeHtml(description)}</p></div></section><section class="section prose-section"><div class="container prose narrow-prose">${content}</div></section>`;
  return shell({ title, description, pathname, body });
}

function renderSearch() {
  const body = `<section class="page-hero"><div class="container narrow"><div class="eyebrow eyebrow-gold">Find your next map</div><h1>Search the atlas.</h1><p class="hero-lede">Search by place, movement, state or idea.</p><label class="search-label" for="site-search">Search articles</label><input class="search-input" id="site-search" data-search type="search" placeholder="Try “Bible Belt” or “missions”"></div></section><section class="section section-posts"><div class="container"><div class="post-grid">__SEARCH_CARDS__</div></div></section>`;
  return body;
}

function renderRss(posts) {
  const items = posts.map((post) => `<item><title>${escapeHtml(post.title)}</title><link>${canonical(`/artigos/${post.slug}/`)}</link><guid>${canonical(`/artigos/${post.slug}/`)}</guid><description>${escapeHtml(post.description)}</description><pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate></item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>${SITE_DESCRIPTION}</description>${items}</channel></rss>`;
}

function build() {
  const posts = loadPosts();
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(DIST_DIR);
  copyPublic();

  writePage('index.html', renderHome(posts));
  writePage('artigos/index.html', renderListing(posts, 'All articles', 'Research notes, historical maps and place-based guides for curious Christian readers.', 'articles'));
  writePage('mapas/index.html', renderListing(posts.filter((p) => ['Maps', 'Research notes'].includes(p.category)), 'Maps', 'A growing collection of maps that make Christian history and geography easier to see.', 'maps'));
  writePage('historia-da-fe/index.html', renderListing(posts.filter((p) => p.category === 'Faith history'), 'Faith history', 'Stories of movements, communities and places that shaped Christian life in the United States.', 'history'));
  writePage('viagens/index.html', renderListing(posts.filter((p) => p.category === 'Places & travel'), 'Places & travel', 'Map-led guides to historic churches, missions, trails and places worth visiting with context.', 'travel'));
  writePage('recursos/index.html', renderListing(posts.filter((p) => p.category === 'Resources'), 'Resources', 'Printable ideas, study prompts and practical map resources for homes, classrooms and churches.', 'resources'));
  writePage('sobre/index.html', renderAbout());
  writePage('contato/index.html', renderSimplePage('Contact', 'Tell us about a place, source or map you think belongs in the atlas.', 'Get in touch', '<h2>Coming soon</h2><p>The public contact channel will be connected before launch. Until then, keep a list of the places and questions you would like to see mapped.</p><p class="callout">A real email form should be connected here before collecting visitor data.</p>', '/contato/'));
  writePage('newsletter/index.html', renderSimplePage('Newsletter', 'A weekly note with one map, one source and one place worth remembering.', 'Map notes', '<h2>Designed for a slower inbox</h2><p>The newsletter is intentionally short: a new article, a useful source and a map to keep exploring.</p><p class="callout">Connect your chosen email provider here before launch. Do not collect emails in an unconnected form.</p>', '/newsletter/'));
  writePage('politica-de-privacidade/index.html', renderSimplePage('Privacy policy', 'How Atlas da Fé plans to handle visitor information.', 'Good to know', '<h2>Draft for launch</h2><p>This page is a launch placeholder. Before collecting newsletter subscribers, replace it with a complete policy that names the provider, cookies, analytics, retention and visitor rights for the countries you serve.</p>', '/politica-de-privacidade/'));
  writePage('termos/index.html', renderSimplePage('Terms', 'The terms for using Atlas da Fé content and maps.', 'Good to know', '<h2>Draft for launch</h2><p>This page is a launch placeholder. Before publishing paid products or affiliate links, add terms covering copyright, downloads, disclosures and external links.</p>', '/termos/'));

  posts.forEach((post) => writePage(`artigos/${post.slug}/index.html`, renderPost(post, posts.filter((item) => item.slug !== post.slug))));

  const searchCards = posts.map((post) => `<article class="post-card" data-search-card>${mapThumb(post)}<div class="post-card-body"><div class="eyebrow">${escapeHtml(post.category)}</div><h3><a href="/artigos/${escapeHtml(post.slug)}/">${escapeHtml(post.title)}</a></h3><p>${escapeHtml(post.description)}</p></div></article>`).join('');
  writePage('buscar/index.html', renderSearch().replace('__SEARCH_CARDS__', searchCards));

  const urls = ['/', '/artigos/', '/mapas/', '/historia-da-fe/', '/viagens/', '/recursos/', '/sobre/', '/contato/', '/newsletter/'];
  const sitemapUrls = urls.concat(posts.map((post) => `/artigos/${post.slug}/`)).map((url) => `<url><loc>${canonical(url)}</loc></url>`).join('');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls}</urlset>`);
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /buscar/\nSitemap: ${canonical('/sitemap.xml')}\n`);
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), renderRss(posts));
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), renderSimplePage('Page not found', 'The map you are looking for is not in this edition.', 'Off the trail', '<h2>Try the atlas index</h2><p><a class="text-link" href="/artigos/">Browse all articles →</a></p>', '/404.html'));

  console.log(`Built ${posts.length} articles into ${DIST_DIR}`);
}

build();
