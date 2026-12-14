/* Client entry for every pre-rendered page (built by tools/build.mjs). There is no client router: pages are real
   files linked with normal <a href>. This script only adds what needs the browser:
   - progress (localStorage) shown on home / course / track / practice / progress pages and in the sidebar;
   - interactive parts of a page (lesson widgets, practice, quiz, code cells, playground, sandbox, LLM tool widgets,
     the glossary filter);
   - redirects from the old hash URLs (#/lesson/<id>, #/course, …) to the new paths.
   <body data-page="home|course|track|lesson|practice|playground|sandbox|tool|glossary|path|progress|404">, <html data-base="/learn/">. */
import { $, $$, runAll } from './core/dom.js';
import { esc } from './core/format.js';
import { progress, MASTERY_STREAK } from './core/store.js';
import { COURSE, LESSONS, lessonInfo, lessonPath, trackPath } from '../content/course.js';
import { statRowHTML, skillCardHTML, progressHTML } from './lesson/markup.js';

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

/* [[id, title, skill], …] embedded by the build on home / practice / progress, so those pages do not need to import
   every generator module just to show titles and mastery */
function genData() {
  const el = $('#gen-data');
  try { return el ? JSON.parse(el.textContent).map(([id, title, skill, file]) => ({ id, title, skill, file: !!file })) : []; } catch (e) { console.error('bad #gen-data', e); return []; }
}

function fillStats(gens) {
  const boxes = $$('[data-stats]');
  if (!boxes.length) return;
  const mastered = gens.filter(g => progress.skill(g.skill).mastered).length;
  const html = statRowHTML({ done: progress.doneCount(), mastered, total: gens.length, streak: progress.dayStreak() });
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
    fillStats(genData());
    markLessonRows();
  },
  course: markLessonRows,
  track: markLessonRows,

  async lesson() {
    const { hydrateLesson } = await import('./lesson/render.js');
    await hydrateLesson($('article.lesson'));
  },

  practice() {
    const gens = genData(), byId = Object.fromEntries(gens.map(g => [g.id, g]));
    const stage = $('.ex-stage');
    let ex = null;
    const cleanups = [];
    const seen = () => progress.seenSkills().filter(id => byId[id]);
    /* the generator modules for a set: each on its own when the build marked its file importable, else the registry */
    async function loadGenerators(ids) {
      if (ids.every(id => byId[id].file)) {
        const [X, ...mods] = await Promise.all([import('./practice/exercise.js'), ...ids.map(id => import(`./practice/generators/${id}.js`))]);
        return { mount: X.mountExercise, list: mods.map(m => m.default) };
      }
      const E = await import('./practice/engine.js');
      return { mount: E.mountExercise, list: ids };
    }
    const cards = () => $$('a.skill[data-skill]').forEach(a => {
      const g = byId[a.dataset.skill];
      if (g) a.outerHTML = skillCardHTML(g, progress.skill(g.skill), MASTERY_STREAK);
    });
    const mixedNote = () => {
      const n = seen().length;
      $('[data-mixed-note]').textContent = n
        ? `10 problems across your ${n} skill${n === 1 ? '' : 's'}, weighted toward ones not mastered yet.`
        : '10 problems across all skills until you visit a lesson, weighted toward ones not mastered yet.';
    };
    async function open() {
      runAll(cleanups);
      const sub = decodeURIComponent(location.hash.slice(1));
      const isSet = sub === 'mixed' || !!byId[sub];
      if (!sub || sub.startsWith('skills-')) { stage.innerHTML = ''; stage.classList.remove('active', 'pending'); return; } // empty or a track jump link
      stage.classList.add('active');
      if (!isSet) { stage.classList.remove('pending'); stage.innerHTML = `<p class="bad">Unknown skill “${esc(sub)}”.</p>`; return; }
      const s = seen(), ids = sub === 'mixed' ? (s.length ? s : gens.map(g => g.id)) : [sub];
      let generator;
      try { generator = await loadGenerators(ids); } catch (e) {
        stage.classList.remove('pending'); stage.innerHTML = `<div class="blk-error">Could not load practice: ${esc(e.message)}</div>`; return;
      }
      if (decodeURIComponent(location.hash.slice(1)) !== sub) return; // the hash changed while loading
      stage.innerHTML = '';
      stage.classList.remove('pending');
      ex = generator.mount(stage, { generator: generator.list, count: sub === 'mixed' ? 10 : 5 });
      cleanups.push(() => ex.destroy());
      const foot = document.createElement('div');
      foot.className = 'stage-foot';
      foot.innerHTML = '<button type="button" class="link btn-link" data-act="close">Close practice</button>';
      stage.appendChild(foot);
      stage.scrollIntoView({ block: 'nearest' });
      $('input, .choice', stage)?.focus({ preventScroll: true });
    }
    stage.addEventListener('click', e => {
      if (!e.target.closest('[data-act="close"]')) return;
      history.pushState(null, '', location.pathname);
      open();
    });
    const applyFilter = wireFilter();
    cards(); applyFilter(); mixedNote();
    progress.subscribe(() => { cards(); applyFilter(); mixedNote(); });
    window.addEventListener('hashchange', open);
    open();
  },

  async playground() {
    const host = $('.playground-host');
    const cfg = { height: 640, alt: 'Interactive linear algebra playground: graph, vectors, matrix transformation and elimination tools.' };
    try {
      // the build names the playground module (data-src / data-export) so the page skips the other widgets
      const src = host.dataset.src, exp = host.dataset.export;
      if (src && /^[a-z0-9][a-z0-9-]*\.js$/.test(src)) {
        const [{ mountWidgetClass }, mod] = await Promise.all([import('./widgets/mount.js'), import(`./widgets/${src}`)]);
        if (mod[exp]) { host.innerHTML = ''; mountWidgetClass(host, 'playground', mod[exp], cfg); return; }
      }
      const { mountWidget } = await import('./widgets/index.js');
      host.innerHTML = '';
      mountWidget(host, 'playground', cfg);
    } catch (e) {
      console.error(e);
      host.innerHTML = `<div class="blk-error">Could not load the playground: ${esc(e.message)}</div>`;
    }
  },

  /* LLM tool pages: mount the widget named in [data-tool-widget]. A widget that does not exist yet (being written
     separately) is not an error: the static fallback stays and a short note is shown. */
  async tool() {
    const host = $('[data-tool-widget]');
    if (!host) return;
    const name = host.dataset.toolWidget;
    let cfg = {};
    try { cfg = JSON.parse(host.dataset.config || '{}'); } catch (e) { console.error('bad data-config', e); }
    const pending = () => { host.classList.add('is-pending'); const n = $('[data-tool-pending]', host); if (n) n.hidden = false; };
    try {
      const M = await import('./widgets/mount.js');
      let W = null;
      const src = host.dataset.src;
      if (src && /^[a-z0-9][a-z0-9-]*\.js$/.test(src)) {
        try { W = (await import(`./widgets/${src}`))[host.dataset.export] || null; } catch (e) { console.warn(`widget module ${src} failed, trying the registry:`, e); }
      }
      if (!W) W = (await import('./widgets/index.js')).WIDGETS[name] || null;
      if (!W) { pending(); return; }
      host.innerHTML = '';
      M.mountWidgetClass(host, name, W, cfg);
    } catch (e) {
      console.error(e);
      pending();
      host.insertAdjacentHTML('beforeend', `<div class="col blk-error">Could not load the ${esc(name)} tool: ${esc(e.message)}</div>`);
    }
  },

  glossary: wireGlossaryFilter,

  path() {
    $$('[data-path-lesson]').forEach(li => { $('.ps-done', li).hidden = !progress.isLessonDone(li.dataset.pathLesson); });
  },

  async sandbox() {
    const [C, { mountCell }] = await Promise.all([import('./code/codecell.js'), import('./lesson/render.js')]);
    $$('[data-code-cell]').forEach(host => mountCell(C, host));
  },

  progress() {
    const gens = genData().map(g => [g.id, g.title, g.skill]);
    const box = $('[data-progress]');
    const render = () => {
      box.innerHTML = progressHTML({
        base: BASE, tracks: COURSE.tracks, gens, readyCount: readyLessons().length, lessonCount: LESSONS.length, mastery: MASTERY_STREAK,
        p: { done: progress.doneCount(), streak: progress.dayStreak(), best: progress.bestDayStreak(), isLessonDone: id => progress.isLessonDone(id), skill: k => progress.skill(k) },
      });
      $('[data-act="reset"]', box).addEventListener('click', () => {
        if (confirm('Reset all progress? Lessons, skills and streaks will be cleared.')) progress.reset();
      });
    };
    render();
    progress.subscribe(render);
  },
};

/* practice hub search box: hides skill cards whose title does not contain every typed word */
function wireFilter() {
  const input = $('#skill-filter');
  if (!input) return () => {};
  const count = $('#skill-filter-n'), empty = $('[data-filter-empty]');
  const apply = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    $$('.pgroup').forEach(gr => {
      let n = 0;
      $$('a.skill', gr).forEach(a => {
        const ok = words.every(w => a.textContent.toLowerCase().includes(w) || a.dataset.skill.includes(w));
        a.hidden = !ok; n += ok;
      });
      gr.hidden = !n; shown += n;
    });
    $$('.ptrack').forEach(t => { t.hidden = !$$('.pgroup', t).some(g => !g.hidden); });
    const total = $$('a.skill').length;
    count.textContent = words.length ? `${shown} of ${total} skills` : `${total} skills`;
    empty.hidden = shown > 0;
  };
  input.addEventListener('input', apply);
  if (input.value) apply(); // the browser may restore a typed value on back/forward
  return apply;
}

/* glossary filter: shows terms whose name (or other names) contain every typed word; when none do, falls back to
   terms whose definition mentions the words. Letters with no visible term are hidden and greyed in the A–Z bar. */
function wireGlossaryFilter() {
  const input = $('#term-filter');
  if (!input) return;
  const count = $('#term-filter-n'), empty = $('[data-filter-empty]'), note = $('[data-filter-fallback]');
  const terms = $$('.gl-term'), total = terms.length;
  const apply = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (t, text) => words.every(w => text.includes(w));
    let shown = terms.filter(t => hit(t, t.dataset.q));
    const byDef = words.length > 0 && shown.length === 0;
    if (byDef) shown = terms.filter(t => hit(t, $('.gl-def', t).textContent.toLowerCase()));
    const on = new Set(shown);
    terms.forEach(t => { t.hidden = !on.has(t); });
    $$('.gl-letter').forEach(sec => {
      const any = $$('.gl-term', sec).some(t => !t.hidden);
      sec.hidden = !any;
      const chip = $(`.az a[data-letter="${sec.dataset.letter}"]`);
      if (chip) chip.classList.toggle('off', !any);
    });
    count.textContent = words.length ? `${shown.length} of ${total} terms` : `${total} terms`;
    empty.hidden = shown.length > 0;
    note.hidden = !(byDef && shown.length);
    if (byDef && shown.length) note.textContent = `No term name matches, so these are the terms whose definition mentions “${input.value.trim()}”.`;
  };
  input.addEventListener('input', apply);
  /* following an A–Z or anchor link while a filter hides the target: clear the filter so the target is visible */
  window.addEventListener('hashchange', () => {
    const t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && t.closest('[hidden]') && input.value) { input.value = ''; apply(); t.scrollIntoView(); }
  });
  if (input.value) apply(); // the browser may restore a typed value on back/forward
}

/* phone menu: toggle, close with Escape or a tap outside, and keep keyboard focus out of it while closed (CSS hides it) */
const menuBtn = $('#menu-btn');
function setMenu(open) {
  document.body.classList.toggle('nav-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) $('.side .nav a')?.focus();
}
if (menuBtn) {
  menuBtn.setAttribute('aria-controls', 'site-nav');
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', e => {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.side, #menu-btn')) setMenu(false);
  });
}
progress.subscribe(updateSide);
updateSide();
Promise.resolve(pages[PAGE]?.()).catch(e => console.error(`page "${PAGE}" failed:`, e));
