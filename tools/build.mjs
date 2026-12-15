#!/usr/bin/env node
/* Static site build — zero dependencies (Node ≥ 18).

   node tools/build.mjs --base /learn/ --site https://martianacademy.github.io/learn/ --out dist [--gsc <token>]

   --base  path the site is served under (default "/"); every link and asset URL starts with it
   --site  absolute URL of the site root with a trailing slash (canonical, Open Graph, sitemap, JSON-LD)
   --out   output folder (default "dist"); it is wiped first (only if empty or made by this script)
   --gsc   optional Google Search Console verification token → <meta name="google-site-verification">

   Renders every page to real HTML from content/course.js and the ready lesson modules (content/lessons/*.js):
   /  /course/  /tracks/<slug>/  /lessons/<slug>/ (status 'ready' only)  /practice/  /playground/  /python-sandbox/
   /progress/ (noindex)  /404.html (noindex)  /preface/ and /python-primer/ (tools/pages/preface.mjs, primer.mjs)  + sitemap.xml, robots.txt, .nojekyll.
   LLM tool pages, the glossary and guided paths are built by tools/pages/*.mjs (from content/glossary.js and
   content/paths.js): /llm-xray/ /tokenizer-playground/ /llm-sampling-playground/ /logit-lens/ /glossary/ /<path slug>/.
   Interactive parts are placeholders with data-* config and a static fallback; js/app.js mounts them.
   Output is deterministic: the same sources give byte-identical files (sitemap lastmod comes from git, else mtime). */
import { INDEXNOW_KEY } from './indexnow-key.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---------------- args ---------------- */
function parseArgs(argv) {
  const o = { base: '/', site: '', out: 'dist', gsc: '' };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    if (!(k in o)) throw new Error(`unknown flag ${argv[i]}`);
    o[k] = argv[++i];
    if (o[k] === undefined) throw new Error(`flag ${argv[i - 1]} needs a value`);
  }
  if (!o.base.startsWith('/')) o.base = '/' + o.base;
  if (!o.base.endsWith('/')) o.base += '/';
  if (!o.site) o.site = `http://127.0.0.1:8795${o.base}`;
  if (!/^https?:\/\//.test(o.site)) throw new Error('--site must be an absolute http(s) URL');
  if (!o.site.endsWith('/')) o.site += '/';
  return o;
}
const opt = parseArgs(process.argv.slice(2));
const BASE = opt.base, SITE = opt.site;
const OUT = path.resolve(process.cwd(), opt.out);

/* ---------------- sources ---------------- */
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { COURSE, LESSONS, neighbours, lessonPath, trackPath, lessonInfo } = await imp('content/course.js');
const { GLOSSARY } = await imp('content/glossary.js');
const { PATHS } = await imp('content/paths.js');
const TP = await imp('tools/pages/tool-pages.mjs');
const { buildGlossaryPage } = await imp('tools/pages/glossary.mjs');
const { buildPathPages } = await imp('tools/pages/path-pages.mjs');
const PF = await imp('tools/pages/preface.mjs');
const PP = await imp('tools/pages/primer.mjs');
const { GENERATORS, SKILL_GROUPS, byId } = await imp('js/practice/generators/index.js');
const { makeRng } = await imp('js/core/rng.js');
const { esc } = await imp('js/core/format.js');
const M = await imp('js/lesson/markup.js');

/* which module in js/widgets/ defines each widget (name → [file, exportName]), so a lesson page imports only the widget
   modules it uses instead of the whole registry. Found by importing the modules in Node and matching the classes in
   WIDGETS; if anything fails here, pages fall back to the full registry (js/widgets/index.js) at runtime. */
async function widgetSources() {
  try {
    const { WIDGETS } = await imp('js/widgets/index.js');
    const where = new Map();
    const files = fs.readdirSync(path.join(ROOT, 'js/widgets')).filter(f => f.endsWith('.js') && f !== 'index.js' && f !== 'mount.js').sort();
    for (const f of files) {
      for (const [k, v] of Object.entries(await imp(`js/widgets/${f}`))) if (typeof v === 'function' && !where.has(v)) where.set(v, [f, k]);
    }
    return Object.fromEntries(Object.entries(WIDGETS).filter(([, W]) => where.has(W)).map(([n, W]) => [n, where.get(W)]));
  } catch (e) {
    console.warn(`warning: widget module map failed (${e.message}); lesson pages will load the full widget registry`);
    return {};
  }
}
const WIDGET_SRC = await widgetSources();

/* a generator can be imported on its own when js/practice/generators/<id>.js exists and default-exports that id */
const genFileOK = new Map();
async function generatorFile(id) {
  if (!genFileOK.has(id)) {
    const rel = `js/practice/generators/${id}.js`;
    let ok = false;
    try { ok = fs.existsSync(path.join(ROOT, rel)) && (await imp(rel)).default?.id === id; } catch { ok = false; }
    genFileOK.set(id, ok);
  }
  return genFileOK.get(id) ? `${id}.js` : '';
}
for (const g of GENERATORS) await generatorFile(g.id);

/* practice hub sections: one per course track, in course order (generator registries live in generators/tracks/tN.js;
   t3b.js is the second half of Track 3) */
const PRACTICE_TRACKS = [];
for (const f of fs.readdirSync(path.join(ROOT, 'js/practice/generators/tracks')).filter(f => /^t\d+[a-z]?\.js$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)) || a.localeCompare(b))) {
  const reg = (await imp(`js/practice/generators/tracks/${f}`)).default;
  const track = COURSE.tracks[parseInt(f.slice(1)) - 1];
  if (!track || !reg.groups?.length) continue;
  let entry = PRACTICE_TRACKS.find(x => x.track === track);
  if (!entry) PRACTICE_TRACKS.push(entry = { track, groups: [] });
  entry.groups.push(...reg.groups.filter(g => g.ids.every(id => byId[id])));
}
{ // every hub group must appear; groups whose registry file does not map to a course track go to a last section
  const shown = new Set(PRACTICE_TRACKS.flatMap(x => x.groups.flatMap(g => g.ids)));
  const rest = SKILL_GROUPS.filter(g => g.ids.some(id => !shown.has(id)));
  if (rest.length) PRACTICE_TRACKS.push({ track: { num: '+', title: 'More practice', slug: 'more' }, groups: rest });
}
/* generator data the browser needs on home / practice / progress without importing all generator modules:
   [id, title, skill, 1 if js/practice/generators/<id>.js can be imported on its own else 0] */
const GEN_DATA = GENERATORS.map(g => [g.id, g.title, g.skill, genFileOK.get(g.id) ? 1 : 0]);
const genDataScript = () => `<script type="application/json" id="gen-data">${JSON.stringify(GEN_DATA).replace(/</g, '\\u003c')}</script>`;

const READY = LESSONS.filter(l => l.status === 'ready');
const lessonMods = {};
for (const l of READY) {
  const mod = (await imp(`content/lessons/${l.id}.js`)).default;
  if (mod.id !== l.id) throw new Error(`content/lessons/${l.id}.js has id "${mod.id}"`);
  lessonMods[l.id] = mod;
}

/* ---------------- helpers ---------------- */
const ORG_NAME = 'Martian Academy';
const SITE_NAME = 'Martian Academy Learn';
const abs = p => SITE + p;        // absolute URL of a site path ("" = home)
const href = p => BASE + p;       // link / asset path
const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const isoMinutes = m => `PT${m}M`;

function hashSeed(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) || 1; }

const dateCache = new Map();
function fileDate(rel) {
  if (dateCache.has(rel)) return dateCache.get(rel);
  let d = '';
  try { d = execFileSync('git', ['log', '-1', '--format=%cs', '--', rel], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* not a git repo */ }
  if (!d) d = fs.statSync(path.join(ROOT, rel)).mtime.toISOString().slice(0, 10);
  dateCache.set(rel, d);
  return d;
}
const maxDate = rels => rels.map(fileDate).sort().pop();
const existing = rels => rels.filter(r => r && fs.existsSync(path.join(ROOT, r)));

const trackSuffix = t => (t.num <= 4 ? 'Linear Algebra for AI' : t.title);
function lessonTitle(l, mod) {
  if (mod.seo?.title) return mod.seo.title;
  for (const t of [`${l.title} — ${trackSuffix(l.track)} | ${ORG_NAME}`, `${l.title} — ${trackSuffix(l.track)}`, `${l.title} | ${ORG_NAME}`]) if (t.length <= 60) return t;
  return l.title;
}

const ORG = { '@type': 'Organization', '@id': `${SITE}#organization`, name: ORG_NAME, url: SITE, logo: abs('assets/logo-512.png') };
const crumbsLD = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })),
});
const itemListLD = (name, items) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name,
  itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: abs(p) })),
});

/* ---------------- layout ---------------- */
/* Docs-style shell: top navbar on every page; left course tree (lesson + track pages; a drawer under 900 px that also
   holds the main links on every page); right "On this page" list on lesson pages (≥ 1200 px). */
const NAV = [['course/', 'course', 'Course'], ['practice/', 'practice', 'Practice'], ['playground/', 'playground', 'Playground']];
const TOOL_KEYS = new Set(['xray', 'sandbox', 'tool']);
const GITHUB = 'https://github.com/martianacademy/learn';
const BRAND = () => `<img class="mark" src="${href('assets/logo-64.png')}" width="28" height="28" alt=""><span>Martian Academy <b>Learn</b></span>`;
const ICON_GH = '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
const ICON_THEME = '<svg class="i-moon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="i-sun" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg>';
/* runs before the first paint (in <head>, before the CSS): applies the saved theme, so a light-theme visitor never sees a dark flash */
/* sidebar: localStorage "mal-sidebar" = hidden | shown (≥ 900 px only; the phone drawer is separate). A page can default
   to hidden (layout opt sidebar: 'hidden') until the visitor chooses. Both run before the CSS, so there is no flash. */
const BOOT = defSide => `<script>try{var d=document.documentElement,s=localStorage;if(s.getItem('mal-theme')==='light')d.dataset.theme='light';var b=s.getItem('mal-sidebar')||'${defSide}';if(b==='hidden')d.dataset.sidebar='hidden'}catch(e){}</script>`;
const ICON_SIDEBAR = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9.5 4.5v15"/></g></svg>';

function crumbsHTML(items) { // [[name, path]] — all links; the current page is the H1
  return `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([n, p]) => `<a href="${href(p)}">${esc(n)}</a>`).join('<span aria-hidden="true">/</span>')}</nav>`;
}

function topNavHTML(nav) {
  const link = ([p, key, label]) => `<a href="${href(p)}"${key === nav ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  return `<header class="topnav" id="top-nav">
  <button type="button" class="menu-btn" id="menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav"><span></span><span></span><span></span></button>
  <button type="button" class="icon-btn side-btn" id="side-btn" aria-controls="site-nav" aria-label="Hide sidebar" title="Hide sidebar">${ICON_SIDEBAR}</button>
  <a class="brand" href="${href('')}">${BRAND()}</a>
  <nav class="topnav-links" aria-label="Main">
    ${NAV.map(link).join('\n    ')}
    <details class="menu${TOOL_KEYS.has(nav) ? ' active' : ''}"><summary>Tools</summary>
      <div class="menu-pop">${TP.TOOL_LINKS.filter(t => t.path !== 'glossary/').map(t => `<a href="${href(t.path)}">${esc(t.label)}</a>`).join('')}</div>
    </details>
    <a href="${href('glossary/')}"${nav === 'glossary' ? ' class="active" aria-current="page"' : ''}>Glossary</a>
  </nav>
  <div class="topnav-end">
    <a class="prog-link" href="${href('progress/')}" data-prog${nav === 'progress' ? ' aria-current="page"' : ''}>Your progress</a>
    <button type="button" class="icon-btn" id="theme-btn" aria-label="Switch to light theme" title="Light / dark theme">${ICON_THEME}</button>
    <a class="icon-btn" href="${GITHUB}" aria-label="Source code on GitHub" title="GitHub" rel="noopener">${ICON_GH}</a>
  </div>
</header>`;
}

/* course tree: every track, its lessons numbered; ready lessons are links, planned ones plain muted text (never links).
   cur = { lesson, track } ids; the current track starts open, the others closed. Ticks come from js/app.js. */
function courseTreeHTML(cur) {
  return `<nav class="ctree" id="course-tree" aria-label="Course">
  <div class="ctree-head"><span>Contents</span><span class="ctree-prog" data-prog-count></span></div>
  <ul class="ctree-pre">
    <li><a class="cl${cur.preface ? ' current' : ''}" href="${href(PF.PREFACE_PATH)}"${cur.preface ? ' aria-current="page"' : ''}><span class="ct">${PF.PREFACE_LABEL}</span></a></li>
    <li><a class="cl${cur.primer ? ' current' : ''}" href="${href(PP.PRIMER_PATH)}"${cur.primer ? ' aria-current="page"' : ''}><span class="ct">${esc(PP.PRIMER_LABEL)}</span></a></li>
    <li><a class="cl${cur.course ? ' current' : ''}" href="${href('course/')}"${cur.course ? ' aria-current="page"' : ''}><span class="ct">Course map</span></a></li>
  </ul>
  ${COURSE.tracks.map(t => {
    const open = t.id === cur.track;
    const items = t.lessons.map(l => {
      const inner = `<span class="cn">${esc(l.num)}</span><span class="ct">${esc(l.title)}</span>`;
      if (l.status !== 'ready') return `<li><span class="cl planned" title="Coming soon">${inner}<span class="soon">soon</span></span></li>`;
      const here = l.id === cur.lesson;
      return `<li><a class="cl${here ? ' current' : ''}" href="${href(lessonPath(l))}" data-tree-lesson="${l.id}"${here ? ' aria-current="page"' : ''}>${inner}<span class="tick" aria-hidden="true"></span></a></li>`;
    }).join('');
    const trackHere = open && cur.trackPage;
    return `<details class="ctrack"${open ? ' open' : ''}><summary><a href="${href(trackPath(t))}"${trackHere ? ' aria-current="page" class="current"' : ''}>${t.num}. ${esc(t.title)}</a></summary><ol>${items}</ol></details>`;
  }).join('\n  ')}
</nav>`;
}

/* main links inside the phone drawer (the top navbar hides them under 900 px) */
/* the app links in the phone drawer, BELOW the course contents (learning comes first): Home, Practice, the tools,
   glossary, the 60-minute path, progress. No "Course" here: "Course map" is in the contents above. */
const drawerLinksHTML = urlPath => {
  const links = [['', 'Home'], ['practice/', 'Practice'], ...TP.TOOL_LINKS.map(t => [t.path, t.label]), ['progress/', 'Your progress']];
  return `<nav class="drawer-links" aria-label="More">
  <div class="drawer-h">More</div>
  ${links.map(([p, label]) => `<a href="${href(p)}"${p === urlPath ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('\n  ')}
</nav>`;
};

/* "On this page" (lesson pages): entries from M.lessonAnchors */
const pageTocHTML = toc => `<aside class="pagetoc" id="page-toc" aria-label="On this page"><nav>
  <div class="pagetoc-h">On this page</div>
  <ol>${toc.map(o => `<li class="lv${o.level}"><a href="#${o.id}" data-toc="${o.id}">${o.html}</a></li>`).join('')}</ol>
  <a class="pagetoc-top" href="#main">Back to top</a>
</nav></aside>`;

function layout(pg) {
  const { file, urlPath, page, title, description, body, nav = page, noindex = false, jsonld = [], ogType = 'website', css = [], tree = {}, toc = null, sidebar = 'shown' } = pg;
  const canonical = abs(urlPath);
  const ld = jsonld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  const bodyCls = [tree && 'has-tree', toc?.length && 'has-toc'].filter(Boolean).join(' ');
  const html = `<!doctype html>
<html lang="en" data-base="${BASE}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
${opt.gsc ? `<meta name="google-site-verification" content="${esc(opt.gsc)}">\n` : ''}<meta name="theme-color" content="#0a0b0d">
<meta name="color-scheme" content="dark light">
${BOOT(sidebar)}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${abs('assets/og.png')}?v=2">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Martian Academy — Linear algebra for AI, from zero">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${href('assets/favicon-96.png')}" sizes="96x96" type="image/png">
<link rel="icon" href="${href('assets/favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${href('assets/apple-touch-icon.png')}">
<link rel="stylesheet" href="${href('css/app.css')}">
${css.map(c => `<link rel="stylesheet" href="${href(c)}">`).join('\n')}${css.length ? '\n' : ''}<script type="module" src="${href('js/app.js')}"></script>
${ld}${ld ? '\n' : ''}</head>
<body data-page="${page}"${bodyCls ? ` class="${bodyCls}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
${topNavHTML(nav || page)}
<div class="shell">
<aside class="side" id="site-nav" aria-label="Site menu">
${tree ? courseTreeHTML(tree) : ''}
${drawerLinksHTML(urlPath)}
${tree ? '<button type="button" class="side-hide" data-side-hide>Hide sidebar</button>' : ''}
</aside>
<main id="main" tabindex="-1">
${body}
</main>
${toc?.length ? pageTocHTML(toc) : ''}
</div>
<footer class="site-foot">
  <div class="foot-cols">
    <div><div class="lbl">Tracks</div><ol>${COURSE.tracks.map(t => `<li><a href="${href(trackPath(t))}">${esc(t.title)}</a></li>`).join('')}</ol></div>
    <div><div class="lbl">Learn</div><ul><li><a href="${href('course/')}">Course map</a></li><li><a href="${href('practice/')}">Practice problems</a></li><li><a href="${href('progress/')}">Your progress</a></li></ul></div>
    ${TP.footerToolsHTML({ href, esc })}
  </div>
  <p class="foot-note">© ${ORG_NAME} · Free, interactive lessons: linear algebra for AI and machine learning, from zero.</p>
</footer>
</body>
</html>
`;
  return { file, html, urlPath, noindex };
}

/* ---------------- pages ---------------- */
const pages = [];
const lastmod = {}; // urlPath → YYYY-MM-DD

const firstReady = READY[0];
const PREFACE_MIN = PF.prefaceMinutes({ href, esc, COURSE, lessonPath });
const PRIMER_CTX = { href, esc, M, COURSE, lessonPath, lessonInfo, PREFACE_PATH: PF.PREFACE_PATH, PREFACE_LABEL: PF.PREFACE_LABEL };
const PRIMER_LINK = { href: href(PP.PRIMER_PATH), minutes: PP.primerMinutes(PRIMER_CTX) }; // the "New to Python?" line under every lesson code task
const prefaceLink = cls => `<p class="pre-start${cls ? ` ${cls}` : ''}">New here? <a href="${href(PF.PREFACE_PATH)}">Start with the introduction</a>: what an LLM is, and why understanding one needs this math (${PREFACE_MIN} min read).</p>`;

/* home */
{
  const desc = 'Learn linear algebra for AI and machine learning from zero: short lessons, interactive graphs, auto-checked practice and live Python in your browser. Free.';
  const body = `<div class="page home">
<section class="hero col">
  <div class="eyebrow">Free course · interactive · no install</div>
  <h1>Learn linear algebra for AI and machine learning — from zero</h1>
  <p class="lede">Short lessons in plain English. Move things on a graph, solve auto-checked problems, and run real Python (NumPy) right in your browser — no install, no account. Start at the number line and finish by building a tiny language model.</p>
  <div class="cta">
    <a class="btn primary lg" data-continue href="${href(lessonPath(firstReady))}">Start learning</a>
    <a class="btn lg" href="${href('course/')}">See the full course</a>
  </div>
  ${prefaceLink('')}
</section>
<section class="col" aria-label="Your progress">${M.statRowHTML({ total: GENERATORS.length })}</section>
${genDataScript()}
<section class="col how">
  <div class="how-item"><h2 class="lbl">See it</h2><p>Interactive graphs, vectors and matrices. Drag, type an equation, watch what changes. <a href="${href('playground/')}">Open the linear algebra playground</a>.</p></div>
  <div class="how-item"><h2 class="lbl">Practice it</h2><p>Fresh problems every time, checked instantly, with hints and step-by-step solutions. <a href="${href('practice/')}">Try the practice problems</a>.</p></div>
  <div class="how-item"><h2 class="lbl">Code it</h2><p>Live Python cells with NumPy. Python loads once, on your first run, then stays cached. <a href="${href('python-sandbox/')}">Open the Python sandbox</a>.</p></div>
</section>
${TP.homeLlmSectionHTML({ href, esc, trackPath, track: COURSE.tracks.find(t => t.id === 't9') })}
<section class="col">
  <h2 class="sec">The course: ${COURSE.tracks.length} tracks from zero to modern AI</h2>
  <ol class="path">${COURSE.tracks.map(t => {
    const ready = t.lessons.filter(l => l.status === 'ready').length;
    return `<li><a href="${href(trackPath(t))}"><span class="tn">${t.num}</span><span class="tt">${esc(t.title)}<small>${esc(t.blurb)}</small></span>
      <span class="tc" data-track-count="${t.id}">0/${t.lessons.length} done${ready ? '' : ' · coming soon'}</span></a></li>`;
  }).join('\n  ')}</ol>
  <p class="more"><a href="${href('course/')}">See every lesson on the course map</a></p>
</section>
<section class="col">
  <h2 class="sec">Lessons you can start now</h2>
  <ol class="lrows">${READY.map(l => M.lessonRowHTML(l, BASE)).join('')}</ol>
</section>
</div>`;
  pages.push(layout({
    file: 'index.html', urlPath: '', page: 'home', title: `Linear Algebra for AI & ML — Free Course | ${ORG_NAME}`, description: desc, body, css: ['css/llm-pages.css'],
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}#website`, name: SITE_NAME, alternateName: ORG_NAME, url: SITE, inLanguage: 'en', publisher: { '@id': ORG['@id'] } },
      { '@context': 'https://schema.org', ...ORG },
    ],
  }));
  lastmod[''] = maxDate(['content/course.js', ...READY.map(l => `content/lessons/${l.id}.js`)]);
}

/* course map */
const COURSE_NAME = 'Linear Algebra for AI — from Zero';
const COURSE_DESC = `A free, interactive course that teaches linear algebra from zero and then uses it for machine learning and AI: ${LESSONS.length} short lessons in ${COURSE.tracks.length} tracks, with practice and live Python.`;
{
  const desc = `The full course map: ${COURSE.tracks.length} tracks from the number line through vectors, matrices, calculus and probability to neural networks and transformers.`;
  const body = `<div class="page col">
<h1 class="title">Course map: linear algebra for AI, from zero</h1>
<p class="lede">${LESSONS.length} lessons in ${COURSE.tracks.length} tracks, from the number line to a tiny language model. ${READY.length === LESSONS.length ? `All ${LESSONS.length} are ready, about ${Math.round(LESSONS.reduce((a, l) => a + l.minutes, 0) / 60)} hours in total.` : `${READY.length} are ready now; the rest are on the way.`}</p>
${prefaceLink('')}
<nav class="jump" aria-label="Jump to a track">${COURSE.tracks.map(t => `<a class="chip" href="#track-${t.slug}">${t.num}. ${esc(t.title)}</a>`).join('')}</nav>
${COURSE.tracks.map(t => {
  const nReady = t.lessons.filter(l => l.status === 'ready').length;
  const rows = `<ol class="lrows">${t.lessons.map(l => M.lessonRowHTML(l, BASE)).join('')}</ol>`;
  return `<section class="track" id="track-${t.slug}">
  <div class="track-head"><span class="tn">Track ${t.num}</span><h2><a href="${href(trackPath(t))}">${esc(t.title)}</a></h2><span class="tc" data-track-count="${t.id}">0/${t.lessons.length} done${nReady ? '' : ' · coming soon'}</span></div>
  <p class="muted">${esc(t.blurb)}</p>
  ${nReady ? rows : `<details class="later"><summary>${t.lessons.length} lessons coming soon</summary>${rows}</details>`}
</section>`;
}).join('\n')}
</div>`;
  const readyMin = READY.reduce((a, l) => a + l.minutes, 0);
  pages.push(layout({
    file: 'course/index.html', urlPath: 'course/', page: 'course', tree: { course: true }, title: `Linear Algebra for AI Course — All Lessons | ${ORG_NAME}`, description: desc, body,
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'Course', '@id': `${abs('course/')}#course`, name: COURSE_NAME, description: COURSE_DESC, url: abs('course/'),
        provider: ORG, isAccessibleForFree: true, inLanguage: 'en', educationalLevel: 'Beginner',
        teaches: COURSE.tracks.map(t => t.title),
        offers: [{ '@type': 'Offer', category: 'Free' }],
        hasCourseInstance: [{ '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: isoMinutes(readyMin) }],
      },
      itemListLD('Course tracks', COURSE.tracks.map(t => [t.title, trackPath(t)])),
      crumbsLD([['Home', ''], ['Course', 'course/']]),
    ],
  }));
  lastmod['course/'] = fileDate('content/course.js');
}

/* tracks */
COURSE.tracks.forEach((t, ti) => {
  const ready = t.lessons.filter(l => l.status === 'ready');
  const prevT = COURSE.tracks[ti - 1], nextT = COURSE.tracks[ti + 1];
  const body = `<div class="page col">
${crumbsHTML([['Home', ''], ['Course', 'course/']])}
<h1 class="title"><span class="lnum">Track ${t.num}</span>${esc(t.title)}</h1>
<p class="lede">${esc(t.blurb)}</p>
<p class="muted">${esc(t.seoDescription)} ${ready.length ? `${ready.length} of ${t.lessons.length} lessons ${ready.length === 1 ? 'is' : 'are'} ready now; the rest are coming soon.` : `All ${t.lessons.length} lessons are coming soon. Meanwhile, start with a ready lesson from the <a href="${href('course/')}">course map</a>.`}</p>
<h2 class="sec">Lessons in this track</h2>
<ol class="lrows">${t.lessons.map(l => M.lessonRowHTML(l, BASE)).join('')}</ol>
<p class="more">Keep your skills fresh: <a href="${href('practice/')}">linear algebra practice problems</a>.</p>
<nav class="pager" aria-label="Tracks">
  ${prevT ? `<a class="pager-link prev" href="${href(trackPath(prevT))}"><span class="lbl">Previous track</span><span>${prevT.num}. ${esc(prevT.title)}</span></a>` : '<span></span>'}
  ${nextT ? `<a class="pager-link next" href="${href(trackPath(nextT))}"><span class="lbl">Next track</span><span>${nextT.num}. ${esc(nextT.title)}</span></a>` : '<span></span>'}
</nav>
</div>`;
  const jsonld = [crumbsLD([['Home', ''], ['Course', 'course/'], [t.title, trackPath(t)]])];
  if (ready.length) jsonld.push(itemListLD(`${t.title} lessons`, ready.map(l => [l.title, lessonPath(l)])));
  pages.push(layout({ file: `${trackPath(t)}index.html`, urlPath: trackPath(t), page: 'track', nav: 'course', tree: { track: t.id, trackPage: true }, title: t.seoTitle, description: t.seoDescription, body, jsonld, noindex: ready.length === 0 })); // empty track = thin page → keep out of Google until its first lesson is ready
  lastmod[trackPath(t)] = maxDate(['content/course.js', ...ready.map(l => `content/lessons/${l.id}.js`)]);
});

/* lessons (ready only) */
for (const l of READY) {
  const mod = lessonMods[l.id];
  const desc = mod.seo?.description || plain(mod.summary);
  const { prev, next } = neighbours(l.id);
  const idx = LESSONS.indexOf(LESSONS.find(x => x.id === l.id));
  const prevReady = [...LESSONS.slice(0, idx)].reverse().find(x => x.status === 'ready');
  const nextReady = LESSONS.slice(idx + 1).find(x => x.status === 'ready');
  const pagerLink = (x, cls, label) => `<a class="pager-link ${cls}" href="${href(lessonPath(x))}"><span class="lbl">${label}</span><span>${esc(x.num)} ${esc(x.title)}</span></a>`;
  const pagerSide = (adj, readyOne, cls, word) => {
    if (cls === 'prev' && l === LESSONS[0]) return `<a class="pager-link prev" href="${href(PP.PRIMER_PATH)}"><span class="lbl">${word}</span><span>${esc(PP.PRIMER_LABEL)}</span></a>`; // 1.1 ← the primer ← the preface
    if (adj?.status === 'ready') return pagerLink(adj, cls, word);
    if (readyOne) return pagerLink(readyOne, cls, `${word} ready lesson`);
    if (adj) return `<div class="pager-link ${cls} planned"><span class="lbl">${word}</span><span>${esc(adj.num)} ${esc(adj.title)} <em>coming soon</em></span></div>`;
    return '<span></span>';
  };
  const practice = b => {
    const g = byId[b.generator];
    if (!g) throw new Error(`lesson ${l.id}: unknown generator "${b.generator}"`);
    const p = g.make(makeRng(hashSeed(`${l.id}:${b.generator}`)), b.level || 1);
    return { title: g.title, sample: p.prompt, type: p.answerType, file: genFileOK.get(g.id) ? `${g.id}.js` : '' };
  };
  const outline = M.lessonOutline(mod);
  const anchors = M.lessonAnchors(mod, outline, b => b.title || byId[b.generator]?.title || '');
  const lessonCSS = [M.allBlocks(mod).some(b => b.type === 'code') && 'js/code/codecell.css', M.allBlocks(mod).some(b => b.type === 'widget') && 'js/widgets/widgets.css'].filter(Boolean);
  const body = `<article class="lesson" data-lesson-id="${l.id}">
<div class="lesson-progress" aria-hidden="true"><div class="bar"></div></div>
<header class="lesson-head col">
  ${crumbsHTML([['Home', ''], ['Course', 'course/'], [`Track ${l.track.num} · ${l.track.title}`, trackPath(l.track)]])}
  <h1><span class="lnum">${esc(l.num)}</span>${esc(mod.title)}</h1>
  <div class="lesson-meta"><span>${mod.minutes} min</span><span class="act-count"></span><span class="done-flag"></span></div>
  ${mod.summary ? `<p class="lede">${mod.summary}</p>` : ''}
  ${mod.objectives?.length ? `<div class="objectives"><div class="lbl">You will learn to</div><ul>${mod.objectives.map(o => `<li>${o}</li>`).join('')}</ul></div>` : ''}
  ${outline.length >= 3 ? `<details class="toc"><summary>In this lesson: ${outline.length} parts</summary><ol>${outline.map(o => `<li><a href="#${o.id}">${o.html}</a></li>`).join('')}</ol></details>` : ''}
</header>
<div class="lesson-body">
${M.lessonBlocksHTML(mod, { practice, outline, blockIds: anchors.blockIds, widgetSrc: name => WIDGET_SRC[name] || null, primer: PRIMER_LINK })}
</div>
<footer class="lesson-foot col">
  <div class="complete-row">
    <button type="button" class="btn primary" data-act="complete" hidden>Mark lesson complete</button>
    <span class="complete-note muted"></span>
  </div>
  <nav class="pager" aria-label="Lessons">
    ${pagerSide(prev, prevReady, 'prev', 'Previous')}
    ${pagerSide(next, nextReady, 'next', 'Next')}
  </nav>
  <p class="more">More in <a href="${href(trackPath(l.track))}">Track ${l.track.num}: ${esc(l.track.title)}</a> · <a href="${href('course/')}">Course map</a> · <a href="${href('practice/')}">Practice problems</a></p>
</footer>
</article>`;
  pages.push(layout({
    file: `${lessonPath(l)}index.html`, urlPath: lessonPath(l), page: 'lesson', nav: 'course', ogType: 'article',
    title: lessonTitle(l, mod), description: desc, body, css: lessonCSS,
    tree: { track: l.track.id, lesson: l.id }, toc: anchors.toc,
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: mod.title, description: desc, url: abs(lessonPath(l)),
        learningResourceType: 'lesson', educationalLevel: 'Beginner', timeRequired: isoMinutes(mod.minutes), inLanguage: 'en',
        isAccessibleForFree: true, teaches: mod.seo?.teaches || mod.objectives.map(plain), provider: ORG,
        isPartOf: { '@type': 'Course', '@id': `${abs('course/')}#course`, name: COURSE_NAME, url: abs('course/') },
      },
      crumbsLD([['Home', ''], ['Course', 'course/'], [l.track.title, trackPath(l.track)], [mod.title, lessonPath(l)]]),
    ],
  }));
  lastmod[lessonPath(l)] = fileDate(`content/lessons/${l.id}.js`);
}

/* practice hub */
{
  const body = `<div class="page col practice">
<h1 class="title">Linear algebra practice problems</h1>
<p class="lede">Fresh problems every time, checked instantly, with hints and step-by-step solutions. Get 3 right in a row on the first try to master a skill. Difficulty goes up as your streak grows.</p>
<div class="ex-stage"></div>
<script>if (location.hash.length > 1 && !/^#skills-/.test(location.hash)) document.currentScript.previousElementSibling.classList.add('active', 'pending'); /* reserve room before the set loads: no layout shift */</script>
<section class="mixed">
  <div><h2 class="lbl">Mixed review</h2>
  <p class="muted" data-mixed-note>10 problems across the skills you have met so far, weighted toward ones not mastered yet.</p></div>
  <a class="btn primary" href="#mixed">Start mixed review</a>
</section>
<div class="filter" role="search">
  <label for="skill-filter" class="lbl">Find a skill</label>
  <input id="skill-filter" type="search" autocomplete="off" spellcheck="false" placeholder="e.g. dot product, eigen, softmax" aria-describedby="skill-filter-n">
  <span id="skill-filter-n" class="muted small" aria-live="polite">${GENERATORS.length} skills</span>
</div>
<nav class="jump" aria-label="Jump to a track">${PRACTICE_TRACKS.map(({ track: t }) => `<a class="chip" href="#skills-${t.slug}">${t.num}. ${esc(t.title)}</a>`).join('')}</nav>
${PRACTICE_TRACKS.map(({ track: t, groups }) => `<section class="ptrack" id="skills-${t.slug}">
<h2 class="ptrack-h"><span class="tn">Track ${t.num}</span> ${esc(t.title)}</h2>
${groups.map(gr => `<div class="pgroup"><h3 class="sec">${esc(gr.title)}</h3>\n<div class="skills">${gr.ids.map(id => M.skillCardHTML(byId[id])).join('')}</div></div>`).join('\n')}
</section>`).join('\n')}
<p class="muted" data-filter-empty hidden>No skill matches that search. Try a shorter word, or clear the box.</p>
${genDataScript()}
<p class="more">Each skill is taught in a lesson first — see the <a href="${href('course/')}">course map</a>.</p>
</div>`;
  pages.push(layout({
    file: 'practice/index.html', urlPath: 'practice/', page: 'practice', title: `Linear Algebra Practice Problems | ${ORG_NAME}`,
    description: 'Free linear algebra practice problems with instant checking, hints and step-by-step solutions: slopes, lines, systems, vectors, dot products and more.',
    body, jsonld: [crumbsLD([['Home', ''], ['Practice', 'practice/']])],
  }));
  lastmod['practice/'] = maxDate(['js/practice/generators/index.js', ...GENERATORS.map(g => `js/practice/generators/${g.id}.js`)]);
}

/* playground */
{
  const body = `<div class="page wide-page">
<div class="col"><h1 class="title">Linear algebra playground</h1>
<p class="lede">The four lab tools: lines and equations, vectors, matrix transformations, and an elimination calculator.</p></div>
<h2 class="sr-only">Interactive lab tools</h2>
<div class="playground-host"${WIDGET_SRC.playground ? ` data-src="${esc(WIDGET_SRC.playground[0])}" data-export="${esc(WIDGET_SRC.playground[1])}"` : ''}>
  <div class="col w-fallback"><ul>
    <li><b>Lines and equations</b> — type equations like <span class="m">2x + 3y = 12</span>, see them as lines and find where they meet.</li>
    <li><b>Vectors</b> — drag arrows, add and scale them, read the dot product, angle and projection.</li>
    <li><b>Matrix transformation</b> — watch a 2×2 matrix stretch, rotate and shear the grid; see eigenvectors.</li>
    <li><b>Elimination calculator</b> — solve systems, find the inverse and determinant step by step.</li>
  </ul></div>
</div>
</div>`;
  pages.push(layout({
    file: 'playground/index.html', urlPath: 'playground/', page: 'playground', title: `Interactive Linear Algebra Playground | ${ORG_NAME}`,
    description: 'An interactive linear algebra playground in your browser: graph lines and equations, drag vectors, watch matrix transformations and solve systems step by step.',
    body, css: ['js/widgets/widgets.css'], jsonld: [crumbsLD([['Home', ''], ['Playground', 'playground/']])],
  }));
  lastmod['playground/'] = maxDate(['js/widgets/playground.js', 'js/widgets/index.js']);
}

/* python sandbox */
const SANDBOX_CODE = `import numpy as np

# A free Python sandbox. NumPy is ready to use.
# Press Run (or Ctrl/Cmd + Enter).

u = np.array([3, 1])
v = np.array([1, 2])

print("u + v =", u + v)
print("u · v =", np.dot(u, v))
print("|u|   =", np.linalg.norm(u))

A = np.array([[2, 1],
              [1, 3]])
print("A @ u =", A @ u)

xs = np.linspace(-3, 3, 61)
plot(xs, xs**2, label="y = x²")
`;
{
  const body = `<div class="page wide-page">
<div class="col"><h1 class="title">Python sandbox with NumPy</h1>
<p class="lede">Write and run any Python with NumPy. Nothing is sent to a server; it all runs in your browser. Python downloads once (about 9 MB) on your first run, then stays cached.</p></div>
<div class="sandbox-host">${M.codeCellStaticHTML({ code: SANDBOX_CODE, title: 'Sandbox', height: 420 })}</div>
</div>`;
  pages.push(layout({
    file: 'python-sandbox/index.html', urlPath: 'python-sandbox/', page: 'sandbox', title: `Python Sandbox with NumPy in Your Browser | ${ORG_NAME}`,
    description: 'Run Python and NumPy in your browser for free: no install, no account. Try vectors, matrices and plots in a live sandbox that runs entirely on your device.',
    body, css: ['js/code/codecell.css'], jsonld: [crumbsLD([['Home', ''], ['Python Sandbox', 'python-sandbox/']])],
  }));
  lastmod['python-sandbox/'] = maxDate(['js/code/codecell.js', 'js/code/runner.js']);
}

/* LLM tool pages, glossary, guided paths (tools/pages/*.mjs) */
{
  const ctx = { layout, href, abs, esc, attrJSON: M.attrJSON, crumbsHTML, crumbsLD, ORG, M, BASE, lessonInfo, lessonPath, trackPath, isoMinutes,
    WIDGET_SRC, COURSE, fileDate, maxDate, existing, GLOSSARY, PATHS, PREFACE_PATH: PF.PREFACE_PATH, PREFACE_LABEL: PF.PREFACE_LABEL,
    PRIMER_PATH: PP.PRIMER_PATH, PRIMER_LABEL: PP.PRIMER_LABEL, PRIMER_MIN: PRIMER_LINK.minutes };
  for (const r of [...TP.buildToolPages(ctx), buildGlossaryPage(ctx), ...buildPathPages(ctx), PF.buildPrefacePage(ctx), PP.buildPrimerPage(ctx)]) { pages.push(r.page); lastmod[r.urlPath] = r.lastmod; }
}

/* progress (noindex) */
pages.push(layout({
  file: 'progress/index.html', urlPath: 'progress/', page: 'progress', noindex: true, title: `Your Progress | ${ORG_NAME}`,
  description: 'Your lessons, skills and daily streak on Martian Academy Learn. Progress is saved only in this browser; no account is needed.',
  body: `<div class="page col">
<h1 class="title">Your progress</h1>
<p class="lede">Saved in this browser only. Clearing site data or using another device starts fresh.</p>
<div data-progress>${M.progressHTML({ base: BASE, tracks: COURSE.tracks, gens: GEN_DATA, readyCount: READY.length, lessonCount: LESSONS.length })}</div>
${genDataScript()}
<noscript><p class="muted">Progress needs JavaScript (it is stored in this browser).</p></noscript>
</div>`,
}));

/* 404 (noindex) */
pages.push(layout({
  file: '404.html', urlPath: '404.html', page: '404', nav: '', noindex: true, title: `Page Not Found | ${ORG_NAME}`,
  description: 'This page does not exist. Go to the course map to find a lesson on linear algebra, vectors, matrices or machine learning.',
  body: `<div class="page col">
<h1 class="title">Page not found</h1>
<p class="lede">This page does not exist. It may have moved.</p>
<div class="cta"><a class="btn primary" href="${href('')}">Go home</a><a class="btn" href="${href('course/')}">Course map</a></div>
<h2 class="sec">Tracks</h2>
<ol class="path">${COURSE.tracks.map(t => `<li><a href="${href(trackPath(t))}"><span class="tn">${t.num}</span><span class="tt">${esc(t.title)}</span></a></li>`).join('')}</ol>
</div>`,
}));

/* ---------------- write ---------------- */
const MARKER = '.mal-build';
function prepareOut() {
  if (OUT === ROOT || ROOT.startsWith(OUT + path.sep) || OUT === path.parse(OUT).root) throw new Error(`refusing to use ${OUT} as --out`);
  if (fs.existsSync(OUT)) {
    const items = fs.readdirSync(OUT);
    if (items.length && !items.includes(MARKER)) throw new Error(`${OUT} is not empty and was not made by this build — refusing to wipe it`);
    fs.rmSync(OUT, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, MARKER), 'Generated by tools/build.mjs — this folder is wiped on every build.\n');
}

function copyDir(rel, filter = () => true) {
  const src = path.join(ROOT, rel);
  for (const name of fs.readdirSync(src).sort()) {
    const r = path.join(rel, name);
    const st = fs.statSync(path.join(ROOT, r));
    if (st.isDirectory()) copyDir(r, filter);
    else if (filter(r)) {
      fs.mkdirSync(path.join(OUT, rel), { recursive: true });
      fs.copyFileSync(path.join(ROOT, r), path.join(OUT, r));
    }
  }
}

prepareOut();
for (const p of pages) {
  const f = path.join(OUT, p.file);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, p.html);
}
copyDir('css');
copyDir('js');
copyDir('assets', r => /\.(png|svg|ico)$/.test(r) || /^assets[\\/]llm-data[\\/][^\\/]+\.json$/.test(r)); // + Track 9 playground data
fs.mkdirSync(path.join(OUT, 'content'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'content/course.js'), path.join(OUT, 'content/course.js'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

const indexable = pages.filter(p => !p.noindex);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(p => `  <url><loc>${abs(p.urlPath)}</loc><lastmod>${lastmod[p.urlPath]}</lastmod></url>`).join('\n')}
</urlset>
`);
/* IndexNow key file (tools/indexnow.mjs pings Bing & co. after each deploy) */
fs.writeFileSync(path.join(OUT, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n`);

console.log(`built ${pages.length} pages (${indexable.length} indexable) → ${path.relative(process.cwd(), OUT) || OUT}  base=${BASE}  site=${SITE}`);
