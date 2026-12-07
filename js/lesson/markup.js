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

/* approximate rendered height of a widget at ≥ 900 px wide (reserved before mounting, to avoid layout shift;
   css/app.css adds the stacked controls on narrower screens) */
export const widgetReserve = (name, cfg = {}) => (Number(cfg.height) > 0 ? Number(cfg.height) : name === 'playground' ? 640 : 420) + 2;

/* approximate rendered height of one practice problem (≥ 640 px wide) by answer type; measured in Chrome */
export const practiceReserve = type => ({ number: 172, text: 172, pair: 200, vector: 198, matrix: 240, choice: 228 }[type] || 200);

/* approximate rendered height of a code cell: header + code lines + status line */
export const codeReserve = code => 41 + Math.round(String(code).split('\n').length * 20.8) + 26 + 31;

export function codeCellStaticHTML({ code, title = 'Python', check = '', height = 0, autorun = false }) {
  const reserve = Math.max(codeReserve(code), height ? height + 41 + 26 + 31 : 0);
  return `<div class="code-host" data-code-cell data-title="${esc(title)}"${check ? ` data-check="${esc(check)}"` : ''}${height ? ` data-height="${height}"` : ''}${autorun ? ' data-autorun' : ''} style="--ch:${reserve}px">
    <div class="mal-cc cc-static"><div class="mal-cc-head"><span class="mal-cc-title">${esc(title)}</span><span class="mal-cc-tag">Python</span></div>
    <pre class="mal-cc-code"><code>${esc(code)}</code></pre></div></div>`;
}

/* lesson body. opts.practice(block) → { title, sample, type } gives the generator title, one sample prompt (HTML) and its answer type. */
export function lessonBlocksHTML(lesson, opts = {}) {
  return lesson.blocks.map((b, i) => {
    switch (b.type) {
      case 'text':
        return `<div class="blk blk-text col">${b.html}</div>`;
      case 'math':
        return `<div class="blk blk-math col">
          <div class="formula">${b.formula}</div>
          ${b.caption ? `<div class="formula-cap">${b.caption}</div>` : ''}
          ${b.explain?.length ? `<table class="explain"><tbody>${b.explain.map(([s, m]) => `<tr><td class="sym">${s}</td><td>${m}</td></tr>`).join('')}</tbody></table>` : ''}
        </div>`;
      case 'widget': {
        const cfg = b.config || {};
        return `<figure class="blk blk-widget wide">
          <div class="widget-host" data-widget="${esc(b.name)}" data-config="${attrJSON(cfg)}" style="--wh:${widgetReserve(b.name, cfg)}px">
            <p class="w-fallback">${widgetFallback(b.name, cfg)}</p></div>
          ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}</figure>`;
      }
      case 'ai':
        return `<aside class="blk blk-callout ai col"><div class="lbl">${esc(b.title || 'Why this matters in AI')}</div><div>${b.html}</div></aside>`;
      case 'note':
        return `<aside class="blk blk-callout note col"><div class="lbl">${esc(b.title || 'Note')}</div><div>${b.html}</div></aside>`;
      case 'code':
        return `<section class="blk blk-code wide">${b.intro ? `<div class="code-intro">${b.intro}</div>` : ''}
          ${codeCellStaticHTML({ code: b.code, title: b.title || 'Python', check: b.check || '', height: b.height || 0, autorun: !!b.autorun })}</section>`;
      case 'practice': {
        const p = opts.practice ? opts.practice(b) : { title: b.generator, sample: '' };
        const cfg = { generator: b.generator, count: b.count || 5, ...(b.level ? { level: b.level } : {}) };
        return `<section class="blk blk-activity col" data-block="${i}">
          <div class="act-head"><span class="lbl">Practice</span><h3 class="act-title">${esc(b.title || p.title)}</h3><span class="act-done">Done</span></div>
          ${b.intro ? `<p class="act-intro">${b.intro}</p>` : ''}
          <div class="ex-host" data-practice="${attrJSON(cfg)}" style="--ph:${practiceReserve(p.type)}px">
            <div class="ex-fallback"><div class="lbl">Example problem</div><div class="ex-prompt">${p.sample}</div>
            <p class="muted small">${cfg.count} auto-checked problems with hints and step-by-step solutions load here.</p></div></div></section>`;
      }
      case 'quiz':
        return `<section class="blk blk-activity col" data-block="${i}" data-quiz>
          <div class="act-head"><span class="lbl">Quiz</span><h3 class="act-title">${esc(b.title || 'Check your understanding')}</h3><span class="act-done">Done</span></div>
          <div class="quiz">${b.questions.map((q, qi) => `<div class="quiz-q" data-answer="${q.answer}">
            <div class="quiz-n">Question ${qi + 1} of ${b.questions.length}</div>
            <div class="quiz-text">${q.q}</div>
            <div class="quiz-opts" role="radiogroup">${q.options.map((o, k) =>
              `<button type="button" class="quiz-opt" role="radio" aria-checked="false" data-i="${k}"><span class="quiz-letter">${LETTERS[k]}</span><span>${o}</span></button>`).join('')}</div>
            <div class="quiz-why" hidden>${q.why || ''}</div>
          </div>`).join('')}</div></section>`;
      default:
        throw new Error(`lesson ${lesson.id}: unknown block type "${b.type}"`);
    }
  }).join('\n');
}
