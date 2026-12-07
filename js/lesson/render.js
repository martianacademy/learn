/* Lesson hydration (browser). The lesson HTML is pre-rendered by tools/build.mjs (see js/lesson/markup.js);
   hydrateLesson(page) mounts the interactive parts into the placeholders:

   [data-widget]     → mountWidget(el, name, JSON config)
   [data-practice]   → mountExercise(el, JSON config)
   [data-code-cell]  → mountCodeCell(el, { code: <pre> text, title, check })
   [data-quiz]       → answer buttons (answer index in .quiz-q[data-answer])

   Practice and quiz blocks are "activities" (data-block = index of the block in the lesson file, the key the
   progress store uses). When every activity is finished the lesson is marked complete automatically; the learner
   can also mark it complete by hand. Widgets / practice / code modules load lazily, only if the page has them. */
import { $, $$, runAll } from '../core/dom.js';
import { esc } from '../core/format.js';
import { progress } from '../core/store.js';

function blockError(host, what, e) {
  console.error(`${what} failed:`, e);
  host.innerHTML = `<div class="blk-error">Could not load ${esc(what)}: ${esc(e.message || e)}</div>`;
}

function readJSON(el, key) {
  try { return JSON.parse(el.dataset[key] || '{}'); } catch (e) { console.error(`bad data-${key}`, e); return {}; }
}

function wireQuiz(section, onDone) {
  const cards = $$('.quiz-q', section);
  const answered = new Set();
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
      if (answered.size === cards.length) onDone();
    });
  });
}

export async function hydrateLesson(page) {
  const lessonId = page.dataset.lessonId;
  const cleanups = [];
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
  const [W, P, C] = await Promise.all([
    widgets.length ? import('../widgets/index.js') : null,
    practice.length ? import('../practice/engine.js') : null,
    cells.length ? import('../code/codecell.js') : null,
  ]);

  widgets.forEach(host => {
    const name = host.dataset.widget;
    try {
      host.innerHTML = '';
      const w = W.mountWidget(host, name, readJSON(host, 'config'));
      cleanups.push(() => w?.destroy?.());
    } catch (e) { blockError(host, `widget "${name}"`, e); }
  });

  practice.forEach(host => {
    const cfg = readJSON(host, 'practice');
    const i = Number(host.closest('[data-block]').dataset.block);
    try {
      host.innerHTML = '';
      const ex = P.mountExercise(host, { ...cfg, showTitle: false, onComplete: () => activityDone(i) });
      cleanups.push(() => ex.destroy());
    } catch (e) { blockError(host, `practice "${cfg.generator}"`, e); }
  });

  cells.forEach(host => mountCell(C, host, cleanups));

  return { destroy() { runAll(cleanups); } };
}

/* replace a pre-rendered code cell (lesson or sandbox) with the live one */
export function mountCell(C, host, cleanups = []) {
  const code = $('pre code', host)?.textContent ?? '';
  try {
    host.innerHTML = '';
    const c = C.mountCodeCell(host, { code, title: host.dataset.title || 'Python', check: host.dataset.check || '', height: Number(host.dataset.height) || undefined, autorun: 'autorun' in host.dataset });
    cleanups.push(() => c?.destroy?.());
  } catch (e) { blockError(host, 'code cell', e); }
}
