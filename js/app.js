/* Client entry for every pre-rendered page (built by tools/build.mjs). There is no client router: pages are real
   files linked with normal <a href>. This script only adds what needs the browser:
   - progress (localStorage) shown on home / course / track / practice / progress pages and in the sidebar;
   - interactive parts of a page (lesson widgets, practice, quiz, code cells, playground, sandbox, LLM tool widgets,
     the glossary filter);
   - redirects from the old hash URLs (#/lesson/<id>, #/course, …) to the new paths.
   <body data-page="home|course|track|lesson|practice|playground|sandbox|primer|tool|glossary|path|progress|404">, <html data-base="/learn/">. */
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

/* progress in the navbar ("N lessons done") and the course tree (ticks on finished lessons, "N/M done") */
function updateSide() {
  const n = progress.doneCount();
  $$('[data-prog]').forEach(a => { a.textContent = `${n} lesson${n === 1 ? '' : 's'} done`; a.title = `${progress.dayStreak()}-day streak · your progress`; });
  const links = $$('a[data-tree-lesson]');
  links.forEach(a => {
    const done = progress.isLessonDone(a.dataset.treeLesson);
    a.classList.toggle('done', done);
    a.title = done ? 'Completed' : '';
  });
  $$('[data-prog-count]').forEach(el => { el.textContent = `${n}/${LESSONS.length} done`; });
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
    addCopyButtons();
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
    addCopyButtons();
  },

  primer() { return pages.sandbox(); }, // /python-primer/: its runnable cells mount like the sandbox cell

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

/* ---------------- docs shell (every page) ---------------- */

/* theme: dark by default, light saved in localStorage "mal-theme" (applied before first paint by the inline <head> script) */
function wireTheme() {
  const btn = $('#theme-btn');
  if (!btn) return;
  const meta = $('meta[name="theme-color"]');
  const sync = () => {
    const light = document.documentElement.dataset.theme === 'light';
    btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    btn.setAttribute('aria-pressed', String(light));
    if (meta) meta.content = light ? '#ffffff' : '#0a0b0d';
  };
  btn.addEventListener('click', () => {
    const light = document.documentElement.dataset.theme !== 'light';
    if (light) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('mal-theme', light ? 'light' : 'dark'); } catch { /* private mode: theme lasts for this page only */ }
    sync();
  });
  sync();
}

/* desktop sidebar (≥ 900 px): hide / show the course tree; saved as localStorage "mal-sidebar" (applied before first paint) */
function wireSidebar() {
  const btn = $('#side-btn');
  if (!btn) return;
  const root = document.documentElement;
  const sync = () => {
    const hidden = root.dataset.sidebar === 'hidden';
    const label = hidden ? 'Show sidebar' : 'Hide sidebar';
    btn.setAttribute('aria-label', label); btn.title = label;
    btn.setAttribute('aria-expanded', String(!hidden));
  };
  const set = hidden => {
    if (hidden) root.dataset.sidebar = 'hidden'; else delete root.dataset.sidebar;
    try { localStorage.setItem('mal-sidebar', hidden ? 'hidden' : 'shown'); } catch { /* private mode: this page only */ }
    sync();
    if (!hidden) revealCurrent();
    dispatchEvent(new Event('resize')); // widgets that size their canvas on resize get the new width
  };
  btn.addEventListener('click', () => set(root.dataset.sidebar !== 'hidden'));
  $$('[data-side-hide]').forEach(b => b.addEventListener('click', () => { set(true); btn.focus(); }));
  sync();
}

/* "Tools" menu in the navbar (<details>): close on Escape, on a click outside, or when another menu opens */
function wireMenus() {
  const menus = $$('details.menu');
  document.addEventListener('click', e => menus.forEach(m => { if (m.open && !m.contains(e.target)) m.open = false; }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    menus.forEach(m => { if (m.open) { m.open = false; $('summary', m).focus(); } });
  });
}

/* phone drawer (< 900 px): the left column slides in. Toggle, close with Escape or a tap outside; CSS hides it while closed */
function wireDrawer() {
  const menuBtn = $('#menu-btn');
  if (!menuBtn) return;
  const setMenu = open => {
    document.body.classList.toggle('nav-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) ($('.side a[aria-current="page"]') || $('.side a'))?.focus({ preventScroll: true });
    if (open) revealCurrent();
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', e => {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.side, #menu-btn')) setMenu(false);
  });
  matchMedia('(min-width: 900px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
}

/* scroll the course tree (not the page) so the current lesson is in view */
function revealCurrent() {
  const side = $('.side'), cur = $('.ctree .current');
  if (!side || !cur) return;
  const s = side.getBoundingClientRect(), c = cur.getBoundingClientRect();
  if (c.top < s.top + 40 || c.bottom > s.bottom - 40) side.scrollTop += c.top - s.top - side.clientHeight / 3;
}

/* "On this page" scroll-spy: the active entry is the last section whose top has passed the line under the navbar */
function wireScrollSpy() {
  const links = $$('.pagetoc a[data-toc]');
  if (!links.length) return;
  const targets = links.map(a => document.getElementById(a.dataset.toc)).filter(Boolean);
  const byId = new Map(links.map(a => [a.dataset.toc, a]));
  const nav = $('.topnav');
  let current = null, queued = false;
  const update = () => {
    queued = false;
    const line = (nav ? nav.offsetHeight : 56) + 24;
    let hit = null;
    for (const t of targets) { if (t.getBoundingClientRect().top - line <= 0) hit = t; else break; }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) hit = targets[targets.length - 1]; // bottom of the page: last entry
    const a = hit ? byId.get(hit.id) : null;
    if (a === current) return;
    current?.classList.remove('active'); current?.removeAttribute('aria-current');
    current = a;
    if (a) {
      a.classList.add('active'); a.setAttribute('aria-current', 'location');
      const box = a.closest('.pagetoc'), r = a.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - box.clientHeight / 2;
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new ResizeObserver(queue).observe(document.body); // widgets / practice mounting change the page height
  update();
}

/* "#" permalink after each section heading in the content (h2/h3 with an id; h3s in lesson text get an id from their text) */
function addPermalinks() {
  const used = new Set($$('[id]').map(e => e.id));
  $$('main .blk-text h3:not([id])').forEach(h => {
    const base = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'section';
    let id = base, n = 1;
    while (used.has(id)) id = `${base}-${++n}`;
    used.add(id); h.id = id;
  });
  $$('main :is(h2, h3)[id]').forEach(h => {
    if ($('.hlink', h) || h.closest('.mal-w, .mal-cc')) return;
    const a = document.createElement('a');
    a.className = 'hlink'; a.href = `#${h.id}`; a.textContent = '#';
    a.setAttribute('aria-label', `Link to this section: ${h.textContent.trim()}`);
    h.appendChild(a);
  });
  // practice / quiz / summary sections have ids (On this page targets): the link goes on their heading
  $$('main section[id] > .act-head .act-title, main aside[id] > .lbl').forEach(t => {
    if ($('.hlink', t)) return;
    const id = t.closest('[id]').id;
    const a = document.createElement('a');
    a.className = 'hlink'; a.href = `#${id}`; a.textContent = '#';
    a.setAttribute('aria-label', `Link to this section: ${t.textContent.trim()}`);
    t.appendChild(a);
  });
}

/* Copy button on Python cells and plain <pre> code blocks that do not have one */
async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; btn.classList.add('ok'); }
  catch { btn.textContent = 'Press Ctrl+C'; }
  setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('ok'); }, 1600);
}
function copyButton(getText, label) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'copy-btn'; b.textContent = 'Copy'; b.setAttribute('aria-label', label);
  b.addEventListener('click', () => copyText(getText(), b));
  return b;
}
function addCopyButtons() {
  $$('.mal-cc').forEach(cell => {
    const head = $('.mal-cc-head', cell);
    if (!head || $$('button', head).some(b => /^copy/i.test(b.textContent.trim()))) return;
    const src = () => { const c = $('.mal-cc-code', cell); return c ? (c.value ?? c.textContent) : ''; };
    head.appendChild(copyButton(src, 'Copy the code'));
  });
  $$('main pre').forEach(pre => {
    if (pre.closest('.mal-cc, .mal-w, .pre-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'pre-wrap';
    pre.replaceWith(wrap); wrap.append(pre, copyButton(() => pre.textContent, 'Copy the code'));
  });
}

wireTheme();
wireSidebar();
wireMenus();
wireDrawer();
revealCurrent();
addPermalinks();
addCopyButtons();
wireScrollSpy();
progress.subscribe(updateSide);
updateSide();
Promise.resolve(pages[PAGE]?.()).catch(e => console.error(`page "${PAGE}" failed:`, e));
