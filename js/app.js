/* Client entry for every pre-rendered page (built by tools/build.mjs). There is no client router: pages are real
   files linked with normal <a href>. This script only adds what needs the browser:
   - progress (localStorage) shown on home / course / track / practice / progress pages and in the sidebar;
   - interactive parts of a page (lesson widgets, practice, quiz, code cells, playground, sandbox);
   - redirects from the old hash URLs (#/lesson/<id>, #/course, …) to the new paths.
   <body data-page="home|course|track|lesson|practice|playground|sandbox|progress|404">, <html data-base="/learn/">. */
import { $, $$, runAll } from './core/dom.js';
import { esc } from './core/format.js';
import { progress, MASTERY_STREAK } from './core/store.js';
import { COURSE, LESSONS, lessonInfo, lessonPath, trackPath } from '../content/course.js';
import { statRowHTML, skillCardHTML } from './lesson/markup.js';

const BASE = document.documentElement.dataset.base || '/';
const PAGE = document.body.dataset.page || '';
const readyLessons = () => LESSONS.filter(l => l.status === 'ready');

/* ---------------- old hash URLs → new paths ---------------- */
export function legacyTarget(hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [head = '', arg] = parts;
  switch (head) {
    case '': return '';
    case 'course': return 'course/';
    case 'lesson': {
      const l = lessonInfo(arg);
      if (!l) return 'course/';
      return l.status === 'ready' ? lessonPath(l) : trackPath(l.track);
    }
    case 'practice': return arg ? `practice/#${encodeURIComponent(arg)}` : 'practice/';
    case 'playground': return 'playground/';
    case 'sandbox': return 'python-sandbox/';
    case 'progress': return 'progress/';
    default: return null;
  }
}
function redirectLegacy() {
  if (!location.hash.startsWith('#/')) return;
  const t = legacyTarget(location.hash);
  if (t !== null) location.replace(BASE + t);
}
redirectLegacy();
window.addEventListener('hashchange', redirectLegacy);

/* ---------------- shared ---------------- */

async function skillStats() {
  const { GENERATORS } = await import('./practice/generators/index.js');
  return { GENERATORS, mastered: GENERATORS.filter(g => progress.skill(g.skill).mastered).length };
}

async function fillStats(root = document) {
  const boxes = $$('[data-stats]', root);
  if (!boxes.length) return;
  const { GENERATORS, mastered } = await skillStats();
  const html = statRowHTML({ done: progress.doneCount(), mastered, total: GENERATORS.length, streak: progress.dayStreak() });
  boxes.forEach(b => { b.outerHTML = html; });
}

function markLessonRows() {
  $$('a.lrow[data-lesson]').forEach(a => {
    const done = progress.isLessonDone(a.dataset.lesson);
    a.classList.toggle('done', done);
    const st = $('.st', a);
    st.textContent = done ? 'Done' : 'Start';
    st.classList.toggle('ok', done);
  });
  $$('[data-track-count]').forEach(el => {
    const t = COURSE.tracks.find(x => x.id === el.dataset.trackCount);
    const ready = t.lessons.filter(l => l.status === 'ready').length;
    const done = t.lessons.filter(l => progress.isLessonDone(l.id)).length;
    el.textContent = `${done}/${t.lessons.length} done${ready ? '' : ' · coming soon'}`;
  });
}

function updateSide() {
  const el = $('#side-stats');
  if (!el) return;
  const n = progress.doneCount();
  el.innerHTML = `<a href="${BASE}progress/">${n} lesson${n === 1 ? '' : 's'} done</a><span>${progress.dayStreak()}-day streak</span>`;
}

/* ---------------- pages ---------------- */

const pages = {
  home() {
    const last = lessonInfo(progress.lastLesson());
    const a = $('[data-continue]');
    if (a && last && last.status === 'ready') {
      a.href = BASE + lessonPath(last);
      a.textContent = `Continue: ${last.num} ${last.title}`;
    }
    fillStats();
    markLessonRows();
  },
  course: markLessonRows,
  track: markLessonRows,

  async lesson() {
    const { hydrateLesson } = await import('./lesson/render.js');
    await hydrateLesson($('article.lesson'));
  },

  async practice() {
    const [{ GENERATORS, SKILL_GROUPS, byId }, { mountExercise }] = await Promise.all([
      import('./practice/generators/index.js'), import('./practice/engine.js')]);
    const stage = $('.ex-stage');
    let ex = null;
    const cleanups = [];
    const seen = () => progress.seenSkills().filter(id => byId[id]);
    const cards = () => $$('.skills').forEach((box, k) => {
      box.innerHTML = SKILL_GROUPS[k].ids.map(id => skillCardHTML(byId[id], progress.skill(byId[id].skill), MASTERY_STREAK)).join('');
    });
    const mixedNote = () => {
      const n = seen().length;
      $('[data-mixed-note]').textContent = n
        ? `10 problems across the ${n} skill${n === 1 ? '' : 's'} you have met so far, weighted toward skills you have not mastered yet.`
        : 'You have not met any skills yet, so this mixes all of them. Lessons add their skills here as you go.';
    };
    function open() {
      runAll(cleanups);
      stage.innerHTML = '';
      stage.classList.remove('active');
      const sub = decodeURIComponent(location.hash.slice(1));
      if (!sub) return;
      const s = seen();
      const gen = sub === 'mixed' ? (s.length ? s : GENERATORS.map(g => g.id)) : byId[sub] ? sub : null;
      stage.classList.add('active');
      if (!gen) { stage.innerHTML = `<p class="bad">Unknown skill “${esc(sub)}”.</p>`; return; }
      ex = mountExercise(stage, { generator: gen, count: sub === 'mixed' ? 10 : 5 });
      cleanups.push(() => ex.destroy());
      const foot = document.createElement('div');
      foot.className = 'stage-foot';
      foot.innerHTML = '<button type="button" class="link btn-link" data-act="close">Close</button>';
      stage.appendChild(foot);
      stage.scrollIntoView({ block: 'nearest' });
    }
    stage.addEventListener('click', e => {
      if (!e.target.closest('[data-act="close"]')) return;
      history.pushState(null, '', location.pathname);
      open();
    });
    cards(); mixedNote();
    progress.subscribe(() => { cards(); mixedNote(); });
    window.addEventListener('hashchange', open);
    open();
  },

  async playground() {
    const host = $('.playground-host');
    try {
      const { mountWidget } = await import('./widgets/index.js');
      host.innerHTML = '';
      mountWidget(host, 'playground', { height: 640 });
    } catch (e) {
      console.error(e);
      host.innerHTML = `<div class="blk-error">Could not load the playground: ${esc(e.message)}</div>`;
    }
  },

  async sandbox() {
    const [C, { mountCell }] = await Promise.all([import('./code/codecell.js'), import('./lesson/render.js')]);
    $$('[data-code-cell]').forEach(host => mountCell(C, host));
  },

  async progress() {
    const { GENERATORS } = await import('./practice/generators/index.js');
    const box = $('[data-progress]');
    const render = () => {
      const mastered = GENERATORS.filter(g => progress.skill(g.skill).mastered).length;
      box.innerHTML = `${statRowHTML({ done: progress.doneCount(), mastered, total: GENERATORS.length, streak: progress.dayStreak() })}
      <p class="muted small">Best day streak: ${progress.bestDayStreak()} · Lessons ready so far: ${readyLessons().length} of ${LESSONS.length}</p>
      <h2 class="sec">Lessons</h2>
      <div class="tracks-prog">${COURSE.tracks.map(t => {
        const done = t.lessons.filter(l => progress.isLessonDone(l.id)).length;
        return `<div class="tp"><a class="tp-t" href="${BASE}${trackPath(t)}">${t.num}. ${esc(t.title)}</a><span class="meter"><span style="width:${(100 * done) / t.lessons.length}%"></span></span><span class="tp-n">${done}/${t.lessons.length}</span></div>`;
      }).join('')}</div>
      <h2 class="sec">Skills</h2>
      <table class="tbl"><thead><tr><th>Skill</th><th>Tried</th><th>First-try correct</th><th>Streak</th><th>Status</th></tr></thead>
      <tbody>${GENERATORS.map(g => {
        const s = progress.skill(g.skill);
        return `<tr><td><a href="${BASE}practice/#${g.id}">${esc(g.title)}</a></td><td>${s.attempts}</td><td>${s.attempts ? `${s.correct} (${Math.round((100 * s.correct) / s.attempts)}%)` : '—'}</td>
          <td>${s.streak}</td><td>${s.mastered ? '<span class="ok">Mastered</span>' : s.attempts ? 'Learning' : '<span class="dim">New</span>'}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="danger"><button type="button" class="btn ghost" data-act="reset">Reset all progress</button></div>`;
      $('[data-act="reset"]', box).addEventListener('click', () => {
        if (confirm('Reset all progress? Lessons, skills and streaks will be cleared.')) progress.reset();
      });
    };
    render();
    progress.subscribe(render);
  },
};

$('#menu-btn')?.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  $('#menu-btn').setAttribute('aria-expanded', String(open));
});
progress.subscribe(updateSide);
updateSide();
Promise.resolve(pages[PAGE]?.()).catch(e => console.error(`page "${PAGE}" failed:`, e));
