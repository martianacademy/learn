/* Guided path pages (e.g. /learn-llms-in-60-minutes/) — built from content/paths.js. Imported by tools/build.mjs;
   zero dependencies. Each page lists the steps (planned lessons: "coming soon", no link) and draws a prerequisite
   map as inline SVG from the steps' `after` lists, with redundant arrows removed (if A → B → C, the arrow A → C is
   not drawn). The same information is in the SVG <desc> and in each step's "Builds on" line, for screen readers. */

/* drop an arrow u → v when v also builds on some w that already builds (directly or not) on u */
export function reduceEdges(steps) {
  const anc = new Map(); // lesson id → Set of all earlier steps it builds on
  for (const s of steps) {
    const a = new Set();
    for (const p of s.after) { a.add(p); for (const x of anc.get(p)) a.add(x); }
    anc.set(s.lesson, a);
  }
  return new Map(steps.map(s => [s.lesson, s.after.filter(u => !s.after.some(w => w !== u && anc.get(w).has(u)))]));
}

function validate(path, lessonInfo) {
  const seen = new Set();
  for (const s of path.steps) {
    if (!lessonInfo(s.lesson)) throw new Error(`path ${path.id}: unknown lesson "${s.lesson}"`);
    if (seen.has(s.lesson)) throw new Error(`path ${path.id}: lesson "${s.lesson}" appears twice`);
    for (const p of s.after) if (!seen.has(p)) throw new Error(`path ${path.id}: step "${s.lesson}" builds on "${p}", which is not an earlier step`);
    if (!(s.minutes > 0) || !s.why || !s.short || s.short.length > 22) throw new Error(`path ${path.id}: step "${s.lesson}" needs minutes, why and a short label (≤ 22 chars)`);
    seen.add(s.lesson);
  }
  const sum = path.steps.reduce((a, s) => a + s.minutes, 0);
  if (sum !== path.totalMinutes) throw new Error(`path ${path.id}: step minutes add up to ${sum}, not ${path.totalMinutes}`);
}

/* inline SVG: one row per depth (longest chain of prerequisites), nodes spread evenly in their row. Compact on purpose
   (two-line labels, 420 units wide) so the whole map fits a 390 px phone screen without sideways scrolling. */
function prereqSVG(path, edges, lessonInfo, esc) {
  const W = 420, NW = 128, NH = 46, ROW = 80, PAD = 10;
  const depth = new Map();
  for (const s of path.steps) depth.set(s.lesson, Math.max(-1, ...edges.get(s.lesson).map(p => depth.get(p))) + 1);
  const rows = [];
  for (const s of path.steps) (rows[depth.get(s.lesson)] ||= []).push(s);
  const pos = new Map();
  rows.forEach((row, r) => row.forEach((s, i) => pos.set(s.lesson, { x: (W * (i + 0.5)) / row.length, y: PAD + r * ROW })));
  const H = PAD * 2 + (rows.length - 1) * ROW + NH;
  const label = id => { const s = path.steps.find(x => x.lesson === id); return `${lessonInfo(id).num} ${s.short}`; };
  const arrows = path.steps.flatMap(s => edges.get(s.lesson).map(p => {
    const a = pos.get(p), b = pos.get(s.lesson), y1 = a.y + NH, y2 = b.y - 3, my = (y1 + y2) / 2;
    return `<path class="pm-edge" d="M${a.x.toFixed(1)} ${y1} C${a.x.toFixed(1)} ${my} ${b.x.toFixed(1)} ${my} ${b.x.toFixed(1)} ${y2}" marker-end="url(#pm-arrow)"/>`;
  }));
  const nodes = path.steps.map(s => {
    const l = lessonInfo(s.lesson), { x, y } = pos.get(s.lesson), ready = l.status === 'ready';
    return `<g class="pm-node${ready ? '' : ' planned'}"><rect x="${(x - NW / 2).toFixed(1)}" y="${y}" width="${NW}" height="${NH}" rx="9"/>`
      + `<text class="pm-num" x="${x.toFixed(1)}" y="${y + 18}" text-anchor="middle">${esc(l.num)}${ready ? '' : ' · coming soon'}</text>`
      + `<text x="${x.toFixed(1)}" y="${y + 35}" text-anchor="middle">${esc(s.short)}</text></g>`;
  });
  const desc = path.steps.map(s => {
    const e = edges.get(s.lesson);
    return e.length ? `${label(s.lesson)} builds on ${e.map(label).join(' and ')}.` : `${label(s.lesson)} needs nothing earlier.`;
  }).join(' ');
  return `<svg class="prereq" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="pm-title pm-desc">
<title id="pm-title">Prerequisite map of the ${path.steps.length} steps</title>
<desc id="pm-desc">${esc(desc)}</desc>
<defs><marker id="pm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>
${arrows.join('\n')}
${nodes.join('\n')}
</svg>`;
}

/* → [{ page, urlPath, lastmod }] */
export function buildPathPages(ctx) {
  const { layout, href, abs, esc, crumbsHTML, crumbsLD, ORG, lessonInfo, lessonPath, isoMinutes, maxDate, PATHS } = ctx;
  return PATHS.map(path => {
    validate(path, lessonInfo);
    const edges = reduceEdges(path.steps);
    const stepNo = new Map(path.steps.map((s, i) => [s.lesson, i + 1]));
    const fullMinutes = path.steps.reduce((a, s) => a + lessonInfo(s.lesson).minutes, 0);
    const nReady = path.steps.filter(s => lessonInfo(s.lesson).status === 'ready').length;
    const first = path.steps.map(s => lessonInfo(s.lesson)).find(l => l.status === 'ready');
    const stepHTML = (s, i) => {
      const l = lessonInfo(s.lesson), ready = l.status === 'ready', e = edges.get(s.lesson);
      const name = `${esc(l.num)} ${esc(l.title)}`;
      return `<li class="pstep${ready ? '' : ' planned'}" id="step-${i + 1}" data-path-lesson="${l.id}">
  <div class="ps-head"><span class="ps-n" aria-hidden="true">${i + 1}</span><h3 class="ps-t">${ready ? `<a href="${href(lessonPath(l))}">${name}</a>` : `${name} <span class="badge dim">Coming soon</span>`}</h3><span class="ps-min">${s.minutes} min</span></div>
  <p class="ps-why">${esc(s.why)}</p>
  <p class="ps-meta">${e.length ? `Builds on ${e.map(p => `<a href="#step-${stepNo.get(p)}">step ${stepNo.get(p)} (${esc(path.steps[stepNo.get(p) - 1].short)})</a>`).join(', ')}` : 'No earlier step needed'} · full lesson ${l.minutes} min<span class="ps-done" hidden> · <span class="ok">done</span></span></p>
</li>`;
    };
    const body = `<div class="page col path-page">
${crumbsHTML([['Home', ''], ['Course', 'course/']])}
<h1 class="title">${esc(path.h1)}</h1>
<p class="lede">${esc(path.intro)}</p>
<p class="muted">${path.steps.length} steps · ${path.totalMinutes} minutes for the core ideas · about ${Math.round(fullMinutes / 5) * 5} minutes if you also do every practice set and code cell${nReady < path.steps.length ? ` · ${path.steps.length - nReady} step${path.steps.length - nReady === 1 ? ' is' : 's are'} coming soon` : ''}.</p>
${first ? `<div class="cta"><a class="btn primary" href="${href(lessonPath(first))}">Start with ${esc(first.num)} ${esc(first.title)}</a><a class="btn" href="${href('llm-xray/')}">Open the LLM X-ray alongside</a></div>` : ''}
<h2 class="sec">Prerequisite map</h2>
<figure class="prereq-wrap">
<div class="prereq-scroll">${prereqSVG(path, edges, lessonInfo, esc)}</div>
<figcaption class="muted small">Each arrow points from a step to a step that builds on it. Dashed boxes are lessons still being written.</figcaption>
</figure>
<h2 class="sec">The steps</h2>
<ol class="path-steps">
${path.steps.map(stepHTML).join('\n')}
</ol>
<p class="more">Words you do not know yet are in the <a href="${href('glossary/')}">AI and LLM glossary</a>. For the full picture, see the <a href="${href('course/')}">course map</a>.</p>
</div>`;
    const jsonld = [
      {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: path.title, description: path.seoDescription, url: abs(`${path.slug}/`),
        learningResourceType: 'learning path', educationalLevel: 'Beginner', timeRequired: isoMinutes(path.totalMinutes), inLanguage: 'en',
        isAccessibleForFree: true, provider: ORG, teaches: path.steps.map(s => s.short),
      },
      {
        '@context': 'https://schema.org', '@type': 'ItemList', name: `${path.title}: steps`,
        itemListElement: path.steps.map((s, i) => {
          const l = lessonInfo(s.lesson);
          return { '@type': 'ListItem', position: i + 1, name: l.title, ...(l.status === 'ready' ? { url: abs(lessonPath(l)) } : {}) };
        }),
      },
      crumbsLD([['Home', ''], ['Course', 'course/'], [path.title, `${path.slug}/`]]),
    ];
    const page = layout({
      file: `${path.slug}/index.html`, urlPath: `${path.slug}/`, page: 'path', nav: '', title: path.seoTitle, description: path.seoDescription, body, jsonld, css: ['css/llm-pages.css'],
    });
    return { page, urlPath: `${path.slug}/`, lastmod: maxDate(['content/paths.js', 'content/course.js']) };
  });
}
