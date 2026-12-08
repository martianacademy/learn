/* Practice engine core: one problem at a time, auto-checked. This module does not import the generator registry, so a
   lesson page can load only the generator modules it uses (js/lesson/render.js). js/practice/engine.js wraps it and
   also accepts generator ids.

   mountExercise(el, {
     generator,          // generator object, or an array of generator objects (mixed review)
     count = 5,          // problems in this set
     seed,               // optional: fixed seed (same seed → same problems)
     level,              // optional: fixed level 1..3 (default: adapts to the learner's streak)
     title,              // optional heading (default: the generator title, or "Mixed review")
     showTitle = true,   // false → header shows only "Problem i of n" (lessons already show a title)
     onComplete(summary) // called once when the set is finished: { count, firstTry }
   }) → { destroy() }

   Attempts: the first checked answer of each problem is recorded in the progress store
   (correct / not correct). Showing the solution before answering counts as not correct.
   Retrying after a wrong answer is allowed but does not change the record. */
import { h, $, $$ } from '../core/dom.js';
import { esc, num } from '../core/format.js';
import { makeRng, randomSeed } from '../core/rng.js';
import { progress, MASTERY_STREAK } from '../core/store.js';
import { checkAnswer } from './answer.js';

let uid = 0;

function levelFor(gen) {
  const s = progress.skill(gen.skill);
  return Math.min(gen.levels || 3, 1 + Math.floor(s.streak / 2));
}

function pickMixed(gens, rng, lastId) {
  // weight skills that are not mastered yet more heavily; avoid the same skill twice in a row
  const pool = gens.length > 1 ? gens.filter(g => g.id !== lastId) : gens;
  const w = pool.map(g => (progress.skill(g.skill).mastered ? 1 : 3));
  let r = rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

function inputHTML(p, id) {
  switch (p.answerType) {
    case 'number':
    case 'text':
      return `<input class="ans-input" id="${id}" type="text" autocomplete="off" spellcheck="false" aria-label="Your answer"
               placeholder="${p.answerType === 'number' ? 'e.g. 3, −2, 3/4 or 0.25' : 'Your answer'}">`;
    case 'pair':
      return `<input class="ans-input" id="${id}" type="text" autocomplete="off" spellcheck="false" aria-label="Your answer as (x, y)" placeholder="(x, y)">` +
        (p.allowSpecial ? `<div class="ans-special"><button type="button" class="chip" data-fill="none">No solution</button><button type="button" class="chip" data-fill="infinite">Infinitely many</button></div>` : '');
    case 'vector': {
      const n = p.answer.length;
      const boxes = Array.from({ length: n }, (_, i) => {
        const lab = p.labels?.[i];
        return `<label class="vbox">${lab ? `<span>${esc(lab)}</span>` : ''}<input class="ans-cell" type="text" autocomplete="off" spellcheck="false" aria-label="${esc(lab || `component ${i + 1}`)}"></label>`;
      }).join(p.labels ? '' : '<span class="vsep">,</span>');
      return p.labels ? `<div class="vlabeled" id="${id}">${boxes}</div>` : `<div class="vinput" id="${id}"><span class="vparen">(</span>${boxes}<span class="vparen">)</span></div>`;
    }
    case 'matrix': {
      const rows = p.answer.length, cols = p.answer[0].length;
      return `<div class="minput" id="${id}" style="grid-template-columns:repeat(${cols}, 64px)">` +
        Array.from({ length: rows * cols }, (_, k) => `<input class="ans-cell" type="text" autocomplete="off" aria-label="row ${Math.floor(k / cols) + 1}, column ${(k % cols) + 1}">`).join('') + '</div>';
    }
    case 'choice':
      return `<div class="choices" id="${id}" role="radiogroup">` +
        p.choices.map((c, i) => `<button type="button" class="choice" role="radio" aria-checked="false" data-i="${i}">${esc(c)}</button>`).join('') + '</div>';
  }
  return '';
}

function readInput(p, box) {
  switch (p.answerType) {
    case 'vector': return $$('.ans-cell', box).map(i => i.value);
    case 'matrix': {
      const cells = $$('.ans-cell', box).map(i => i.value), cols = p.answer[0].length;
      return p.answer.map((_, r) => cells.slice(r * cols, r * cols + cols));
    }
    case 'choice': { const b = $('.choice[aria-checked="true"]', box); return b ? p.choices[Number(b.dataset.i)] : ''; }
    default: return $('.ans-input', box).value;
  }
}

/* readable correct answer (for the feedback line) */
function answerText(p) {
  const a = p.answer;
  switch (p.answerType) {
    case 'number': return num(a);
    case 'pair': return Array.isArray(a) ? `(${a.map(num).join(', ')})` : a === 'none' ? 'no solution' : 'infinitely many solutions';
    case 'vector': return p.labels ? a.map((x, i) => `${p.labels[i]} ${num(x)}`).join(', ') : `(${a.map(num).join(', ')})`;
    case 'matrix': return a.map(r => `[${r.map(num).join(', ')}]`).join(' ');
    default: return String(a);
  }
}

export function mountExercise(el, opts = {}) {
  const gens = Array.isArray(opts.generator) ? opts.generator : [opts.generator];
  if (!gens.length || gens.some(g => !g || typeof g.make !== 'function')) throw new Error('mountExercise: generator objects expected');
  const mixed = gens.length > 1;
  const count = opts.count || 5;
  const rng = makeRng(opts.seed ?? randomSeed());
  const title = opts.title || (mixed ? 'Mixed review' : gens[0].title);

  let index = 0, firstTry = 0, finished = false, cur = null, lastId = null;
  const results = [];

  const root = h(`<div class="ex"></div>`);
  el.appendChild(root);

  function header(gen) {
    const s = progress.skill(gen.skill);
    const mastery = s.mastered ? '<span class="badge ok">Mastered</span>'
      : `<span class="badge" title="${MASTERY_STREAK} correct in a row = mastered">${Math.min(s.streak, MASTERY_STREAK)}/${MASTERY_STREAK} in a row</span>`;
    const dots = Array.from({ length: count }, (_, i) =>
      `<span class="dot${i < results.length ? (results[i] ? ' ok' : ' bad') : i === index ? ' cur' : ''}"></span>`).join('');
    const doneN = results.length, okN = results.filter(Boolean).length;
    return `<div class="ex-head">
      <div class="ex-title">${opts.showTitle === false ? `<span class="ex-sub">Problem ${Math.min(index + 1, count)} of ${count}</span>` : `${esc(title)}${mixed ? ` <span class="ex-sub">· ${esc(gen.title)}</span>` : ''}`}</div>
      <div class="ex-meta">${mastery}<span class="ex-dots" role="img" aria-label="${doneN} of ${count} answered, ${okN} right on the first try">${dots}</span></div>
    </div>`;
  }

  function show() {
    const gen = mixed ? pickMixed(gens, rng, lastId) : gens[0];
    lastId = gen.id;
    progress.seeSkill(gen.id);
    const level = opts.level || levelFor(gen);
    const p = gen.make(rng, level);
    const inId = `ex-in-${++uid}`, promptId = `ex-q-${uid}`;
    cur = { gen, p, recorded: false, done: false, hint: false };

    root.innerHTML = `${header(gen)}
      <div class="ex-prompt" id="${promptId}">${p.prompt}</div>
      <div class="ex-answer">${inputHTML(p, inId)}</div>
      <div class="ex-actions">
        <button type="button" class="btn primary" data-act="check">Check</button>
        <button type="button" class="btn ghost" data-act="hint">Hint</button>
        <button type="button" class="btn ghost" data-act="solution">Show solution</button>
        <button type="button" class="btn primary" data-act="next" hidden>${index + 1 < count ? 'Next problem' : 'Finish'}</button>
        <span class="ex-level" title="Difficulty adapts to your streak">Level ${level}</span>
      </div>
      <div class="ex-feedback" role="status"></div>
      <div class="ex-hint" hidden tabindex="-1"><span class="lbl">Hint</span>${p.hint}</div>
      <div class="ex-solution" hidden tabindex="-1"><span class="lbl">Solution</span>${p.solution}</div>`;
    // screen readers: the answer boxes are described by the question; choices are labelled by it
    $$('.ex-answer input', root).forEach(x => x.setAttribute('aria-describedby', promptId));
    $('.choices', root)?.setAttribute('aria-labelledby', promptId);
    const first = $('input, .choice', root);
    if (first && opts.autofocus !== false && index > 0) first.focus({ preventScroll: true });
  }

  function feedback(cls, html) {
    const f = $('.ex-feedback', root);
    f.className = `ex-feedback ${cls}`;
    f.innerHTML = html;
  }

  function finishProblem(correctFirst) {
    cur.done = true;
    results.push(correctFirst);
    if (correctFirst) firstTry++;
    $$('input, .choice, [data-fill]', root).forEach(x => { x.disabled = true; });
    $('[data-act="check"]', root).hidden = true;
    $('[data-act="next"]', root).hidden = false;
    $('[data-act="next"]', root).focus({ preventScroll: true });
    // refresh the header (mastery badge + dots)
    $('.ex-head', root).outerHTML = header(cur.gen);
  }

  function record(correct) {
    if (cur.recorded) return;
    cur.recorded = true;
    cur.firstCorrect = correct;
    progress.recordAttempt(cur.gen.skill, correct);
    $('.ex-head', root).outerHTML = header(cur.gen);
  }

  function check() {
    if (!cur || cur.done) return;
    const r = checkAnswer(cur.p, readInput(cur.p, $('.ex-answer', root)));
    if (r.error) { feedback('warn', esc(r.error)); return; }
    record(r.ok);
    if (r.ok) {
      feedback('ok', `<b>Correct.</b> ${cur.firstCorrect ? '' : 'Got it on a retry — this one counts as a miss for mastery.'}`);
      finishProblem(cur.firstCorrect);
    } else {
      feedback('bad', '<b>Not quite.</b> Check your work and try again, or open a hint.');
      $('.ex-answer input', root)?.select?.();
    }
  }

  function reveal() {
    if (!cur) return;
    $('.ex-solution', root).hidden = false;
    if (!cur.done) {
      record(false);
      feedback('muted', `The answer is <b>${esc(answerText(cur.p))}</b>. Read the steps, then try the next one.`);
      finishProblem(false);
    }
  }

  function next() {
    index++;
    if (index >= count) return summary();
    show();
  }

  function summary() {
    finished = true;
    const g = gens[0];
    root.innerHTML = `<div class="ex-done">
      <div class="ex-title">${esc(title)} — set complete</div>
      <p><b>${firstTry}</b> of ${count} correct on the first try.</p>
      ${!mixed ? `<p class="muted">${progress.skill(g.skill).mastered ? 'You have mastered this skill.' : `Get ${MASTERY_STREAK} right in a row to master it.`}</p>` : ''}
      <button type="button" class="btn" data-act="again">Practice more</button>
    </div>`;
    opts.onComplete?.({ count, firstTry });
  }

  function onClick(e) {
    const b = e.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.classList.contains('choice')) {
      $$('.choice', root).forEach(c => c.setAttribute('aria-checked', String(c === b)));
      return;
    }
    if (b.dataset.fill) { const inp = $('.ans-input', root); inp.value = b.dataset.fill; inp.focus(); return; }
    switch (b.dataset.act) {
      case 'check': check(); break;
      case 'hint': { const hint = $('.ex-hint', root); hint.hidden = false; cur.hint = true; hint.focus(); break; }
      case 'solution': reveal(); break;
      case 'next': next(); break;
      case 'again': index = 0; firstTry = 0; results.length = 0; finished = false; show(); break;
    }
  }

  function onKey(e) {
    if (e.key !== 'Enter' || finished) return;
    if (e.target.matches('input')) { e.preventDefault(); if (cur.done) next(); else check(); }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  show();

  return {
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKey);
      root.remove();
    },
  };
}

