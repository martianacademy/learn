/* /glossary/ — built from content/glossary.js. Imported by tools/build.mjs; zero dependencies.
   One anchor per term (/glossary/#<id>), an A–Z jump bar, a filter box (js/app.js → page "glossary") and a
   schema.org DefinedTermSet. Links to lessons follow course status: ready → the lesson page; planned → its track page
   marked "coming soon". The data is validated here, so a bad id or lesson reference fails the build. */

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED = new Set(['main', 'menu-btn', 'side-stats', 'site-nav', 'term-filter', 'term-filter-n', 'glossary-az']);
const MIN_TERMS = 70, MAX_TERMS = 90;

function validate(G, lessonInfo) {
  if (G.length < MIN_TERMS || G.length > MAX_TERMS) throw new Error(`content/glossary.js: ${G.length} terms (expected ${MIN_TERMS}–${MAX_TERMS})`);
  const ids = new Set();
  for (const t of G) {
    if (!ID_RE.test(t.id) || RESERVED.has(t.id) || t.id.startsWith('letter-')) throw new Error(`glossary: bad id "${t.id}"`);
    if (ids.has(t.id)) throw new Error(`glossary: duplicate id "${t.id}"`);
    ids.add(t.id);
    if (!t.term || !t.def) throw new Error(`glossary: "${t.id}" needs a term and a definition`);
    if (/[<>]/.test(t.def)) throw new Error(`glossary: "${t.id}" definition must be plain text`);
    for (const l of t.lessons) if (!lessonInfo(l)) throw new Error(`glossary: "${t.id}" links unknown lesson "${l}"`);
  }
  for (const t of G) for (const s of t.see) if (!ids.has(s) || s === t.id) throw new Error(`glossary: "${t.id}" sees unknown term "${s}"`);
}

const letterOf = term => { const c = term[0].toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };

/* → { page, urlPath, lastmod } */
export function buildGlossaryPage(ctx) {
  const { layout, href, abs, esc, crumbsHTML, crumbsLD, lessonInfo, lessonPath, trackPath, fileDate, GLOSSARY } = ctx;
  validate(GLOSSARY, lessonInfo);
  const terms = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }));
  const byId = Object.fromEntries(terms.map(t => [t.id, t]));
  const groups = new Map();
  for (const t of terms) { const L = letterOf(t.term); if (!groups.has(L)) groups.set(L, []); groups.get(L).push(t); }

  /* lesson links: ready lessons directly; planned lessons grouped under a link to their track page */
  const lessonLinks = ids => {
    const out = [], planned = new Map();
    for (const id of ids) {
      const l = lessonInfo(id);
      if (l.status === 'ready') out.push(`<a href="${href(lessonPath(l))}">${esc(l.num)} ${esc(l.title)}</a>`);
      else { if (!planned.has(l.track)) planned.set(l.track, []); planned.get(l.track).push(l.num); }
    }
    for (const [tr, nums] of planned) out.push(`<a href="${href(trackPath(tr))}">Track ${tr.num}: ${esc(tr.title)}</a> <span class="dim">(lesson${nums.length > 1 ? 's' : ''} ${nums.join(', ')}, coming soon)</span>`);
    return out.join('<span class="sep" aria-hidden="true"> · </span>');
  };

  const termHTML = t => `<div class="gl-term" id="${t.id}" data-q="${esc([t.term, ...t.aka].join(' ').toLowerCase())}">
  <dt><a class="gl-anchor" href="#${t.id}">${esc(t.term)}</a></dt>
  <dd><p class="gl-def">${esc(t.def)}</p>${t.lessons.length ? `\n  <p class="gl-links"><span class="lbl">Learn it in</span> ${lessonLinks(t.lessons)}</p>` : ''}${t.see.length ? `\n  <p class="gl-see">See also: ${t.see.map(s => `<a href="#${s}">${esc(byId[s].term)}</a>`).join(', ')}</p>` : ''}</dd>
</div>`;

  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  if (groups.has('#')) letters.push('#');
  const N = terms.length;
  const description = `Plain-English definitions of ${N} AI terms, from token, attention and KV cache to softmax, gradient descent and SVD, linked to the lessons that teach them.`;
  const body = `<div class="page col glossary">
${crumbsHTML([['Home', '']])}
<h1 class="title">AI and LLM glossary in plain English</h1>
<p class="lede">${N} words you meet when learning how large language models work, from tokens and attention to the linear algebra and calculus underneath. Each definition is short, and most link to the lesson that teaches the idea.</p>
<div class="filter" role="search">
  <label for="term-filter" class="lbl">Filter terms</label>
  <input id="term-filter" type="search" autocomplete="off" spellcheck="false" placeholder="e.g. attention, softmax, KV cache" aria-describedby="term-filter-n">
  <span id="term-filter-n" class="muted small" aria-live="polite">${N} terms</span>
</div>
<nav class="jump az" id="glossary-az" aria-label="Jump to a letter">${letters.map(L => groups.has(L)
    ? `<a class="chip" href="#letter-${L === '#' ? 'other' : L.toLowerCase()}" data-letter="${L}">${L}</a>`
    : `<span class="chip off" aria-hidden="true">${L}</span>`).join('')}</nav>
<p class="muted gl-empty" data-filter-empty hidden>No term matches that search. Try a shorter word, or clear the box.</p>
<p class="muted small gl-fallback" data-filter-fallback hidden></p>
${[...groups].map(([L, list]) => `<section class="gl-letter" id="letter-${L === '#' ? 'other' : L.toLowerCase()}" data-letter="${L}">
<h2 class="gl-h">${L}</h2>
<dl class="gl-list">
${list.map(termHTML).join('\n')}
</dl>
</section>`).join('\n')}
<p class="more">See these ideas in action in the <a href="${href('llm-xray/')}">LLM X-ray</a>, or follow the <a href="${href('learn-llms-in-60-minutes/')}">60-minute path to understanding LLMs</a>.</p>
</div>`;
  const setId = `${abs('glossary/')}#terms`;
  const jsonld = [
    {
      '@context': 'https://schema.org', '@type': 'DefinedTermSet', '@id': setId, name: 'AI and LLM glossary', description, url: abs('glossary/'), inLanguage: 'en',
      hasDefinedTerm: terms.map(t => ({ '@type': 'DefinedTerm', '@id': `${abs('glossary/')}#${t.id}`, name: t.term, description: t.def, url: `${abs('glossary/')}#${t.id}`, inDefinedTermSet: setId })),
    },
    crumbsLD([['Home', ''], ['Glossary', 'glossary/']]),
  ];
  const page = layout({
    file: 'glossary/index.html', urlPath: 'glossary/', page: 'glossary', nav: '', title: 'AI and LLM Glossary in Plain English | Martian Academy',
    description, body, jsonld, css: ['css/llm-pages.css'],
  });
  return { page, urlPath: 'glossary/', lastmod: [fileDate('content/glossary.js'), fileDate('content/course.js')].sort().pop() };
}
