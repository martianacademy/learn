/* Lesson hydration (browser). The lesson HTML is pre-rendered by tools/build.mjs (see js/lesson/markup.js);
   hydrateLesson(page) mounts the interactive parts into the placeholders:

   [data-widget]     → mountWidget(el, name, JSON config); with data-src/data-export (set by the build) only that widget
                       module is imported (plus widgets/mount.js), else the full registry widgets/index.js
   [data-practice]   → mountExercise(el, JSON config); with data-gen-file only that generator module is imported
                       (plus practice/exercise.js), else practice/engine.js + the full generator registry
   [data-code-cell]  → mountCodeCell(el, { code: <pre> text, title, check, optional })
   [data-quiz]       → answer buttons (answer index in .quiz-q[data-answer])
   details.blk-deep  → deep-dive panels (js/lesson/deepdive.js); widgets inside mount at page load like the others

   Practice and quiz blocks are "activities" (data-block = index of the block in the lesson file, the key the
   progress store uses). When every activity is finished the lesson is marked complete automatically; the learner
   can also mark it complete by hand. Widgets / practice / code modules load lazily, only if the page has them. */
import { $, $$, runAll } from '../core/dom.js';
import { esc } from '../core/format.js';
import { progress } from '../core/store.js';
import { wireDeepDives } from './deepdive.js';

function blockError(host, what, e) {
  console.error(`${what} failed:`, e);
  host.innerHTML = `<div class="blk-error">Could not load ${esc(what)}: ${esc(e.message || e)}</div>`;
}

function readJSON(el, key) {
  try { return JSON.parse(el.dataset[key] || '{}'); } catch (e) { console.error(`bad data-${key}`, e); return {}; }
}

/* import a module by a file name the build wrote into the page; only plain "name.js" files in the given folder */
const SAFE_FILE = /^[a-z0-9][a-z0-9-]*\.js$/;

/* → mount(host, name, config) using per-widget modules when the build named them, else the full registry */
async function widgetMounter(hosts) {
  const files = [...new Set(hosts.map(h => h.dataset.src).filter(f => f && SAFE_FILE.test(f)))];
  const mods = {};
  let M = null, full = null;
  try {
    [M] = await Promise.all([import('../widgets/mount.js'), ...files.map(async f => { mods[f] = await import(`../widgets/${f}`); })]);
  } catch (e) { console.warn('per-widget import failed, loading the full widget registry:', e); }
  const classOf = host => mods[host.dataset.src]?.[host.dataset.export];
  if (!M || hosts.some(h => !classOf(h))) full = await import('../widgets/index.js');
  return (host, name, cfg) => {
    const W = M && classOf(host);
    return W ? M.mountWidgetClass(host, name, W, cfg) : full.mountWidget(host, name, cfg);
  };
}

/* → mount(host, cfg) using per-generator modules when the build named them, else the engine + full registry */
async function practiceMounter(hosts) {
  const files = [...new Set(hosts.map(h => h.dataset.genFile).filter(f => f && SAFE_FILE.test(f)))];
  const gens = {};
  let X = null, full = null;
  try {
    [X] = await Promise.all([import('../practice/exercise.js'), ...files.map(async f => { const g = (await import(`../practice/generators/${f}`)).default; gens[g.id] = g; })]);
  } catch (e) { console.warn('per-generator import failed, loading the full generator registry:', e); }
  const genOf = cfg => (typeof cfg.generator === 'string' ? gens[cfg.generator] : null);
  if (!X || hosts.some(h => !genOf(readJSON(h, 'practice')))) full = await import('../practice/engine.js');
  return (host, opts) => {
    const g = X && genOf(opts);
    return g ? X.mountExercise(host, { ...opts, generator: g }) : full.mountExercise(host, opts);
  };
}

function wireQuiz(section, onDone) {
  const cards = $$('.quiz-q', section);
  const answered = new Set();
  // one polite live region per quiz: screen readers hear "Correct." / "Not quite …" and the explanation
  const live = document.createElement('p');
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  section.appendChild(live);
  cards.forEach((card, qi) => {
    const answer = Number(card.dataset.answer);
    const why = $('.quiz-why', card);
    const whyHTML = why.innerHTML;
    card.addEventListener('click', e => {
      const b = e.target.closest('.quiz-opt');
      if (!b || answered.has(qi)) return;
      answered.add(qi);
      const pick = Number(b.dataset.i), right = pick === answer;
      $$('.quiz-opt', card).forEach((o, i) => {
        o.disabled = true;
        o.setAttribute('aria-checked', String(i === pick));
        if (i === answer) o.classList.add('right');
        else if (i === pick) o.classList.add('wrong');
      });
      why.hidden = false;
      why.className = `quiz-why ${right ? 'ok' : 'bad'}`;
      why.innerHTML = `<b>${right ? 'Correct.' : 'Not quite.'}</b> ${whyHTML}`;
      const opt = $$('.quiz-opt', card)[answer];
      const optText = opt ? `${$('.quiz-letter', opt)?.textContent || ''}: ${opt.lastElementChild?.textContent.trim() || ''}` : '';
      live.textContent = `${right ? 'Correct.' : `Not quite. The answer is ${optText}.`} ${why.textContent.replace(/^(Correct\.|Not quite\.)\s*/, '')}`;
      if (answered.size === cards.length) onDone();
    });
  });
}

export async function hydrateLesson(page) {
  const lessonId = page.dataset.lessonId;
  const cleanups = [wireDeepDives(page)]; // deep-dive panels: slide animation, open from #links
  const activities = $$('[data-block]', page).map(n => Number(n.dataset.block));
  const done = progress.blocksDone(lessonId);
  progress.visitLesson(lessonId);

  function refresh() {
    const finished = activities.filter(i => done.has(i)).length;
    const isDone = progress.isLessonDone(lessonId);
    const frac = isDone ? 1 : activities.length ? finished / activities.length : 0;
    $('.lesson-progress .bar', page).style.width = `${Math.round(frac * 100)}%`;
    $('.act-count', page).textContent = activities.length ? `${finished} of ${activities.length} activities done` : '';
    const flag = $('.done-flag', page);
    flag.textContent = isDone ? 'Completed' : '';
    flag.className = `done-flag${isDone ? ' ok' : ''}`;
    const btn = $('[data-act="complete"]', page);
    btn.textContent = isDone ? 'Completed — mark as not done' : 'Mark lesson complete';
    btn.classList.toggle('primary', !isDone);
    $('.complete-note', page).textContent = isDone ? '' : activities.length
      ? 'It is marked complete automatically when you finish every practice set and quiz.' : '';
    activities.forEach(i => $(`[data-block="${i}"]`, page)?.classList.toggle('is-done', done.has(i)));
  }

  function activityDone(i) {
    if (!done.has(i)) { done.add(i); progress.markBlock(lessonId, i); }
    if (activities.every(k => done.has(k)) && !progress.isLessonDone(lessonId)) progress.completeLesson(lessonId);
    refresh();
  }

  const btn = $('[data-act="complete"]', page);
  btn.hidden = false;
  btn.addEventListener('click', () => {
    if (progress.isLessonDone(lessonId)) progress.uncompleteLesson(lessonId);
    else progress.completeLesson(lessonId);
    refresh();
  });
  refresh();

  $$('[data-quiz]', page).forEach(sec => wireQuiz(sec, () => activityDone(Number(sec.dataset.block))));

  const widgets = $$('[data-widget]', page), practice = $$('[data-practice]', page), cells = $$('[data-code-cell]', page);
  const settle = p => p.then(v => [v, null], e => [null, e]);
  const [[mountW, errW], [mountP, errP], [C, errC]] = await Promise.all([
    widgets.length ? settle(widgetMounter(widgets)) : [null, null],
    practice.length ? settle(practiceMounter(practice)) : [null, null],
    cells.length ? settle(import('../code/codecell.js')) : [null, null],
  ]);

  widgets.forEach(host => {
    const name = host.dataset.widget;
    try {
      if (errW) throw errW;
      const cfg = readJSON(host, 'config');
      if (!cfg.alt && host.dataset.alt) cfg.alt = host.dataset.alt; // canvas aria-label (widgets/mount.js)
      host.innerHTML = '';
      const w = mountW(host, name, cfg);
      cleanups.push(() => w?.destroy?.());
    } catch (e) { blockError(host, `widget "${name}"`, e); }
  });

  practice.forEach(host => {
    const cfg = readJSON(host, 'practice');
    const i = Number(host.closest('[data-block]').dataset.block);
    try {
      if (errP) throw errP;
      host.innerHTML = '';
      const ex = mountP(host, { ...cfg, showTitle: false, onComplete: () => activityDone(i) });
      cleanups.push(() => ex.destroy());
    } catch (e) { blockError(host, `practice "${cfg.generator}"`, e); }
  });

  if (errC) cells.forEach(host => blockError(host, 'code cell', errC));
  else cells.forEach(host => mountCell(C, host, cleanups));

  return { destroy() { runAll(cleanups); } };
}

/* replace a pre-rendered code cell (lesson or sandbox) with the live one */
export function mountCell(C, host, cleanups = []) {
  const code = $('pre code', host)?.textContent ?? '';
  try {
    host.innerHTML = '';
    const c = C.mountCodeCell(host, { code, title: host.dataset.title || 'Python', check: host.dataset.check || '', height: Number(host.dataset.height) || undefined, autorun: 'autorun' in host.dataset, optional: 'optional' in host.dataset });
    cleanups.push(() => c?.destroy?.());
  } catch (e) { blockError(host, 'code cell', e); }
}
