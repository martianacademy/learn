/* Pure HTML builders shared by the static build (tools/build.mjs, Node) and the browser (js/app.js).
   No DOM access here, so Node can import this file. Every link is absolute from the site base
   (e.g. base = "/learn/"), so pages work at any depth and on the 404 page. */
import { esc } from '../core/format.js';

export const LETTERS = 'ABCDEFGH';
export const ACTIVITY_TYPES = new Set(['practice', 'quiz']);

/* JSON for a data-* attribute (double-quoted) */
export const attrJSON = v => esc(JSON.stringify(v));

/* ---------------- shared rows / cards ---------------- */

export function statRowHTML({ done = 0, mastered = 0, total = 0, streak = 0 } = {}) {
  return `<div class="stats" data-stats>
    <div class="stat"><div class="v">${done}</div><div class="k">lessons done</div></div>
    <div class="stat"><div class="v">${mastered}<span class="of">/${total}</span></div><div class="k">skills mastered</div></div>
    <div class="stat"><div class="v">${streak}</div><div class="k">day streak</div></div>
  </div>`;
}

/* one lesson row on the course / track pages. Planned lessons are plain text, never links. */
export function lessonRowHTML(l, base, done = false) {
  const ready = l.status === 'ready';
  const state = done ? '<span class="st ok">Done</span>' : ready ? '<span class="st">Start</span>' : '<span class="st dim">Coming soon</span>';
  return ready
    ? `<li><a class="lrow${done ? ' done' : ''}" href="${base}lessons/${l.slug}/" data-lesson="${l.id}"><span class="lnum">${esc(l.num)}</span><span class="lt">${esc(l.title)}</span><span class="lm">${l.minutes} min</span>${state}</a></li>`
    : `<li><div class="lrow planned"><span class="lnum">${esc(l.num)}</span><span class="lt">${esc(l.title)}</span><span class="lm">${l.minutes} min</span>${state}</div></li>`;
}

/* practice hub card; s = the progress record of the skill (or undefined before hydration) */
export function skillCardHTML(g, s, mastery = 3) {
  s = s || { attempts: 0, correct: 0, streak: 0, mastered: false };
  const acc = s.attempts ? Math.round((100 * s.correct) / s.attempts) : null;
  return `<a class="skill${s.mastered ? ' mastered' : ''}" href="#${g.id}" data-skill="${g.id}">
    <span class="sk-t">${esc(g.title)}</span>
    <span class="sk-m">${s.mastered ? '<span class="badge ok">Mastered</span>' : s.attempts ? `<span class="badge">${Math.min(s.streak, mastery)}/${mastery} in a row</span>` : '<span class="badge dim">New</span>'}</span>
    <span class="sk-s">${s.attempts ? `${s.attempts} tried · ${acc}% first-try correct` : 'Not tried yet'}</span>
  </a>`;
}

/* the progress page body. The build renders it with no progress (same layout, so hydration causes no layout shift);
   js/app.js re-renders it from the store.
   gens: [[id, title, skill], …]; p (optional) = { done, streak, best, isLessonDone(id), skill(key) → record } */
export function progressHTML({ base, tracks, gens, readyCount, lessonCount, mastery = 3, p = null }) {
  const blank = { attempts: 0, correct: 0, streak: 0, mastered: false };
  const skill = k => (p ? p.skill(k) : blank);
  const lessonDone = id => (p ? p.isLessonDone(id) : false);
  const mastered = gens.filter(([, , k]) => skill(k).mastered).length;
  return `${statRowHTML({ done: p ? p.done : 0, mastered, total: gens.length, streak: p ? p.streak : 0 })}
      <p class="muted small">Best day streak: ${p ? p.best : 0} · Lessons ready so far: ${readyCount} of ${lessonCount} · Mastered = ${mastery} first-try correct in a row</p>
      <h2 class="sec">Lessons</h2>
      <div class="tracks-prog">${tracks.map(t => {
        const done = t.lessons.filter(l => lessonDone(l.id)).length;
        return `<div class="tp"><a class="tp-t" href="${base}tracks/${t.slug}/">${t.num}. ${esc(t.title)}</a><span class="meter" role="img" aria-label="${done} of ${t.lessons.length} lessons done"><span style="width:${(100 * done) / t.lessons.length}%"></span></span><span class="tp-n">${done}/${t.lessons.length}</span></div>`;
      }).join('')}</div>
      <h2 class="sec">Skills</h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Skill</th><th scope="col">Tried</th><th scope="col">First-try correct</th><th scope="col">Streak</th><th scope="col">Status</th></tr></thead>
      <tbody>${gens.map(([id, title, k]) => {
        const s = skill(k);
        return `<tr><td><a href="${base}practice/#${id}">${esc(title)}</a></td><td>${s.attempts}</td><td>${s.attempts ? `${s.correct} (${Math.round((100 * s.correct) / s.attempts)}%)` : '—'}</td>
          <td>${s.streak}</td><td>${s.mastered ? '<span class="ok">Mastered</span>' : s.attempts ? 'Learning' : '<span class="dim">New</span>'}</td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="danger"><button type="button" class="btn ghost" data-act="reset">Reset all progress</button></div>`;
}

/* ---------------- lesson blocks ---------------- */

/* short text that stands in for a widget until JavaScript mounts it (and for search engines) */
function widgetFallback(name, cfg = {}) {
  switch (name) {
    case 'graph': return `Interactive graph of ${(cfg.items || []).map(esc).join(', ') || 'lines'}. Type equations, drag and hover to read points.`;
    case 'vectors': return `Interactive vector diagram with ${(cfg.defs || []).map(esc).join(' and ') || 'vectors'}. Drag the arrow tips to change them.`;
    case 'matrix': return `Interactive matrix transformation${cfg.m ? ` for the matrix [${cfg.m.map(esc).join(', ')}]` : ''}. Watch the grid move.`;
    case 'elimination': return 'Step-by-step Gaussian elimination calculator.';
    default: return esc(cfg.alt || 'Interactive tool.'); // new widgets: give config.alt a one-sentence description
  }
}

/* widgets that follow the site theme (light canvas in the light theme). Their host gets data-themed, which exempts it
   from the dark "island" tokens in css/app.css; the widget picks canvas colours with js/widgets/lib/theme.js. */
export const THEMED_WIDGETS = new Set(['numberline', 'numberline-ops', 'graph', 'elimination', 'plane-steps', 'numline-steps']);
/* approximate rendered height of a widget at ≥ 900 px wide (reserved before mounting, to avoid layout shift;
   css/app.css adds the stacked controls on narrower screens) */
export const widgetReserve = (name, cfg = {}) => (Number(cfg.height) > 0 ? Number(cfg.height) : name === 'playground' ? 640 : 420) + 2;

/* approximate rendered height of one practice problem (≥ 640 px wide) by answer type; measured in Chrome */
export const practiceReserve = type => ({ number: 172, text: 172, pair: 200, vector: 198, matrix: 240, choice: 228 }[type] || 200);

/* approximate rendered height of a code cell: header + code lines + status line */
export const codeReserve = code => 41 + Math.round(String(code).split('\n').length * 20.8) + 26 + 31;

/* optional: lesson code tasks get an "Optional" tag in the header (they never count toward finishing a lesson) */
export function codeCellStaticHTML({ code, title = 'Python', check = '', height = 0, autorun = false, optional = false }) {
  const reserve = Math.max(codeReserve(code), height ? height + 41 + 26 + 31 : 0);
  return `<div class="code-host" data-code-cell data-title="${esc(title)}"${check ? ` data-check="${esc(check)}"` : ''}${height ? ` data-height="${height}"` : ''}${autorun ? ' data-autorun' : ''}${optional ? ' data-optional' : ''} style="--ch:${reserve}px">
    <div class="mal-cc cc-static"><div class="mal-cc-head"><span class="mal-cc-title">${esc(title)}</span><span class="mal-cc-tag">Python</span>${optional ? OPTIONAL_TAG : ''}</div>
    <pre class="mal-cc-code"><code>${esc(code)}</code></pre></div></div>`;
}

export const OPTIONAL_TAG = '<span class="mal-cc-tag mal-cc-opt" title="A bonus: the lesson is complete without it">Optional</span>';

/* plain text of an HTML fallback (for aria-label) */
const plainText = html => String(html).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const RESERVED_IDS = new Set(['main', 'menu-btn', 'side-stats', 'site-nav', 'theme-btn', 'page-toc', 'course-tree', 'top-nav']);
const slugify = html => plainText(html).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'part';

/* the lesson's idea headings, in order: [{ id, html }] — <h2> without attributes inside text blocks (CONTENT_GUIDE:
   one <h2> per idea). Ids are unique and stable (from the heading text). */
export function lessonOutline(lesson) {
  const seen = new Map(), out = [];
  for (const b of lesson.blocks) {
    if (b.type !== 'text') continue;
    for (const m of b.html.matchAll(/<h2>([\s\S]*?)<\/h2>/g)) {
      let id = slugify(m[1]);
      const n = (seen.get(id) || 0) + 1;
      seen.set(id, n);
      if (n > 1 || RESERVED_IDS.has(id)) id += `-${n}`;
      out.push({ id, html: m[1] });
    }
  }
  return out;
}

/* "On this page" entries for a lesson, in block order: the idea headings (level 1), each practice set (level 2, under the
   heading before it), each deep dive (level 2, by its title), the quiz and the closing Summary note (level 1). → { toc: [{ id, html, level }], blockIds: { blockIndex: id } }.
   practiceTitle(block) names a practice set (the build passes the generator title). blockIds go on the practice / quiz / summary sections (lessonBlocksHTML opts.blockIds) so the links have targets. */
export function lessonAnchors(lesson, outline = lessonOutline(lesson), practiceTitle = b => b.title || '') {
  const used = new Set([...outline.map(o => o.id), ...RESERVED_IDS]);
  const uniq = base => { let id = base, n = 1; while (used.has(id)) id = `${base}-${++n}`; used.add(id); return id; };
  const toc = [], blockIds = {};
  let h2 = 0;
  lesson.blocks.forEach((b, i) => {
    if (b.type === 'text') {
      for (const _ of b.html.matchAll(/<h2>/g)) { const o = outline[h2++]; if (o) toc.push({ id: o.id, html: o.html, level: 1 }); }
    } else if (b.type === 'practice') {
      blockIds[i] = uniq(`practice-${slugify(b.generator)}`);
      const t = practiceTitle(b);
      toc.push({ id: blockIds[i], html: `Practice${t ? `: ${esc(t)}` : ''}`, level: 2 });
    } else if (b.type === 'quiz') {
      blockIds[i] = uniq('quiz');
      toc.push({ id: blockIds[i], html: esc(b.title || 'Quiz'), level: 1 });
    } else if (b.type === 'deepdive') {
      blockIds[i] = uniq(`deep-${slugify(b.title || 'deep dive')}`);
      toc.push({ id: blockIds[i], html: esc(b.title || 'Deep dive'), level: 2 });
    } else if (b.type === 'note' && /^(summary|recap)$/i.test(b.title || '')) {
      blockIds[i] = uniq(slugify(b.title));
      toc.push({ id: blockIds[i], html: esc(b.title), level: 1 });
    }
  });
  return { toc, blockIds };
}

/* lesson body.
   opts.blockIds: { blockIndex: id } from lessonAnchors → id attributes on practice / quiz / summary sections.
   opts.practice(block) → { title, sample, type, file } gives the generator title, one sample prompt (HTML), its answer
     type and (optional) the generator's module file name in js/practice/generators/ so the page can import only it.
   opts.widgetSrc(name) → [file, exportName] | null: the module in js/widgets/ that defines the widget (same purpose).
   opts.outline: lessonOutline(lesson) → the idea headings (<h2> in text blocks) get these ids, for the outline links.
   opts.primer: { href, minutes } → every code task gets a "New to Python?" line linking to the Python & NumPy primer. */
/* block types allowed inside a deep dive (activities stay at the top level: lesson completion counts them by index) */
const DEEP_OK = new Set(['text', 'math', 'widget', 'ai', 'note', 'code']);

export function lessonBlocksHTML(lesson, opts = {}) {
  let h2 = 0;
  const withIds = html => (opts.outline ? html.replace(/<h2>/g, () => { const o = opts.outline[h2++]; return o ? `<h2 id="${o.id}">` : '<h2>'; }) : html);
  const idAttr = i => (opts.blockIds?.[i] ? ` id="${opts.blockIds[i]}"` : '');
  /* one block → HTML. inDeep: the block sits inside a deep dive (no ids, no outline headings) */
  const one = (b, i, inDeep = false) => {
    if (inDeep && !DEEP_OK.has(b.type)) throw new Error(`lesson ${lesson.id}: a "${b.type}" block can't go inside a deepdive (allowed: ${[...DEEP_OK].join(', ')})`);
    if (inDeep && b.type === 'text' && /<h2[\s>]/.test(b.html)) throw new Error(`lesson ${lesson.id}: use <h3>, not <h2>, inside a deepdive`);
    switch (b.type) {
      case 'text':
        return `<div class="blk blk-text col">${inDeep ? b.html : withIds(b.html)}</div>`;
      case 'deepdive': {
        /* a click-to-open panel ("Why does … work?"): native <details>, so it opens without JavaScript; js/lesson/deepdive.js
           adds the slide animation and makes widgets inside size themselves on open */
        if (inDeep) throw new Error(`lesson ${lesson.id}: deepdive blocks can't be nested`);
        if (!b.blocks?.length) throw new Error(`lesson ${lesson.id}: deepdive "${b.title}" has no blocks`);
        return `<details class="blk blk-deep wide"${idAttr(i)}${b.open ? ' open' : ''}>
          <summary class="deep-sum"><span class="deep-lbl">${esc(b.label || 'Deep dive')}</span><span class="deep-title">${esc(b.title || 'Deep dive')}</span>${b.teaser ? `<span class="deep-teaser">${b.teaser}</span>` : ''}<span class="deep-hint" aria-hidden="true"><span class="deep-open">Open</span><span class="deep-close">Close</span><svg viewBox="0 0 16 16" width="16" height="16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></summary>
          <div class="deep-body">${b.blocks.map((c, k) => one(c, `${i}-${k}`, true)).join('\n')}</div></details>`;
      }
      case 'math':
        return `<div class="blk blk-math col">
          <div class="formula">${b.formula}</div>
          ${b.caption ? `<div class="formula-cap">${b.caption}</div>` : ''}
          ${b.explain?.length ? `<table class="explain"><tbody>${b.explain.map(([s, m]) => `<tr><td class="sym">${s}</td><td>${m}</td></tr>`).join('')}</tbody></table>` : ''}
        </div>`;
      case 'widget': {
        const cfg = b.config || {};
        const src = opts.widgetSrc ? opts.widgetSrc(b.name) : null;
        const alt = cfg.alt ? '' : ` data-alt="${esc(plainText(widgetFallback(b.name, cfg)))}"`;
        return `<figure class="blk blk-widget wide">
          <div class="widget-host" data-widget="${esc(b.name)}"${THEMED_WIDGETS.has(b.name) ? ' data-themed' : ''} data-config="${attrJSON(cfg)}"${src ? ` data-src="${esc(src[0])}" data-export="${esc(src[1])}"` : ''}${alt} style="--wh:${widgetReserve(b.name, cfg)}px">
            <p class="w-fallback">${widgetFallback(b.name, cfg)}</p></div>
          ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}</figure>`;
      }
      case 'ai':
        return `<aside class="blk blk-callout ai col"><div class="lbl">${esc(b.title || 'Why this matters in AI')}</div><div>${b.html}</div></aside>`;
      case 'note':
        return `<aside class="blk blk-callout note col"${idAttr(i)}><div class="lbl">${esc(b.title || 'Note')}</div><div>${b.html}</div></aside>`;
      case 'code':
        return `<section class="blk blk-code wide">${b.intro ? `<div class="code-intro">${b.intro}</div>` : ''}${opts.primer ? `
          <p class="code-primer">Optional bonus: the lesson is complete without it. New to Python? <a href="${opts.primer.href}">Start with the ${opts.primer.minutes}-minute primer →</a></p>` : ''}
          ${codeCellStaticHTML({ code: b.code, title: b.title || 'Python', check: b.check || '', height: b.height || 0, autorun: !!b.autorun, optional: true })}</section>`;
      case 'practice': {
        const p = opts.practice ? opts.practice(b) : { title: b.generator, sample: '' };
        const cfg = { generator: b.generator, count: b.count || 5, ...(b.level ? { level: b.level } : {}) };
        return `<section class="blk blk-activity col"${idAttr(i)} data-block="${i}">
          <div class="act-head"><span class="lbl">Practice</span><h3 class="act-title">${esc(b.title || p.title)}</h3><span class="act-done">Done</span></div>
          ${b.intro ? `<p class="act-intro">${b.intro}</p>` : ''}
          <div class="ex-host" data-practice="${attrJSON(cfg)}"${p.file ? ` data-gen-file="${esc(p.file)}"` : ''} style="--ph:${practiceReserve(p.type)}px">
            <div class="ex-fallback"><div class="lbl">Example problem</div><div class="ex-prompt">${p.sample}</div>
            <p class="muted small">${cfg.count} auto-checked problems with hints and step-by-step solutions load here.</p></div></div></section>`;
      }
      case 'quiz':
        return `<section class="blk blk-activity col"${idAttr(i)} data-block="${i}" data-quiz>
          <div class="act-head"><span class="lbl">Quiz</span><h3 class="act-title">${esc(b.title || 'Check your understanding')}</h3><span class="act-done">Done</span></div>
          <div class="quiz">${b.questions.map((q, qi) => `<div class="quiz-q" data-answer="${q.answer}">
            <div class="quiz-n">Question ${qi + 1} of ${b.questions.length}</div>
            <div class="quiz-text" id="quiz-${i}-${qi}">${q.q}</div>
            <div class="quiz-opts" role="radiogroup" aria-labelledby="quiz-${i}-${qi}">${q.options.map((o, k) =>
              `<button type="button" class="quiz-opt" role="radio" aria-checked="false" data-i="${k}"><span class="quiz-letter">${LETTERS[k]}</span><span>${o}</span></button>`).join('')}</div>
            <div class="quiz-why" hidden>${q.why || ''}</div>
          </div>`).join('')}</div></section>`;
      default:
        throw new Error(`lesson ${lesson.id}: unknown block type "${b.type}"`);
    }
  };
  return lesson.blocks.map((b, i) => one(b, i)).join('\n');
}

/* every block of a lesson, including the ones inside deep dives (for "does this lesson use widgets / code?") */
export const allBlocks = lesson => lesson.blocks.flatMap(b => (b.type === 'deepdive' ? [b, ...(b.blocks || [])] : [b]));
