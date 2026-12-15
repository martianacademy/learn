/* Coordinate-plane step widget (Track 1, lessons 1.2–1.5): every idea is walked on the plane one numbered step at a
   time — plotting a point, distance, midpoint, a function machine, going backwards, slope, y = m·x + c, intercepts
   and substitution. The maths (exact fractions) lives in lib/planeops.js; this file only draws and plays the plans.
   config: { mode: 'point'|'swap'|'quadrants'|'distance'|'pythagoras'|'pyproof'|'midpoint'|'machine'|'undo'|'slope'|'line'
             |'intercepts'|'subst', tabs: false, height, alt, and the mode's fields as strings:
             point, swap, quadrants: p · distance, midpoint, slope: a, b · pythagoras, pyproof: a, b (side lengths) ·
             machine: rule, xs · undo: rule, y · line: m, c · intercepts: eq · subst: eq1, eq2 }
   Lessons 1.3–1.5 (maths in lib/planeops-lines.js): mapping: pairs · vline: eq · diffs: rule, xs · online: eq, p ·
     both: eq1, eq2, p · mc: m, c (sliders) · hv: h, v · convert: eq · similar: m, c · cases, elim, recip: eq1, eq2 ·
     twopts: a, b.
   quadrants, online, both: click or drag on the plane to move the point P (whole numbers).
   Theme-aware: canvas colours from lib/theme.js + lib/plane-palette.js, side-card colours are CSS tokens. */
import { MONO, clamp, esc } from './lib/format.js';
import { Base, reducedMotion } from './base.js';
import { planPoint, planSwap, planQuadrants, planPythagoras, planPyProof, planDistance, planMidpoint, planMachine, planUndo, planSlope, planLine, planIntercepts, planSubst, planPoints } from './lib/planeops.js';
import { show } from './lib/numops.js';
import { planMapping, planVLine, planDiffs, planOnLine, planMC, planHV, planConvert, planSimilar, planCases, planElim, planRecip, planTwoPoints } from './lib/planeops-lines.js';
import { planePaletteFor } from './lib/plane-palette.js';
import { watchTheme } from './lib/theme.js';

/* per mode: tab name, title, input fields [key, aria label, prefix], defaults, tip, plan builder */
const MODES = {
  point: { tab: '(x, y)', title: 'Walk to a point', fields: [['p', 'the point (x, y)', 'point']], def: { p: '(3, 2)' },
    tip: 'Type a point like (3, 2) or (−2, 4). Numbers from −20 to 20.', make: v => planPoint(v.p) },
  swap: { tab: '(y, x)', title: 'Does the order matter?', fields: [['p', 'the point (x, y)', 'point']], def: { p: '(3, 2)' },
    tip: 'Type a point like (3, 2) or (−1, 4). The second walk swaps the two numbers.', make: v => planSwap(v.p) },
  quadrants: { tab: 'quadrants', title: 'Which quadrant?', fields: [['p', 'the point P (x, y)', 'P']], def: { p: '(3, 2)' }, drag: 'p',
    tip: 'Click or drag on the plane to move P, or type a point like (−2, 4) or (0, −4).', make: v => planQuadrants(v.p) },
  pythagoras: { tab: 'a² + b²', title: 'Squares on the three sides', fields: [['a', 'side a (across)', 'a ='], ['b', 'side b (up)', 'b =']], def: { a: '3', b: '4' },
    tip: 'Side lengths from 0 to 12, like 3 and 4, 5 and 12, 1 and 1, or 1.5 and 2.', make: v => planPythagoras(v.a, v.b) },
  pyproof: { tab: 'why', title: 'Why c² = a² + b²', fields: [['a', 'side a', 'a ='], ['b', 'side b', 'b =']], def: { a: '3', b: '4' },
    tip: 'Side lengths from 0 to 12, like 3 and 4, 2 and 5, or 1 and 1.', make: v => planPyProof(v.a, v.b) },
  distance: { tab: 'distance', title: 'Distance from A to B', fields: [['a', 'point A', 'A'], ['b', 'point B', 'B']], def: { a: '(1, 1)', b: '(4, 5)' },
    tip: 'Type two points like (1, 1) and (4, 5).', make: v => planDistance(v.a, v.b) },
  midpoint: { tab: 'midpoint', title: 'Midpoint of A and B', fields: [['a', 'point A', 'A'], ['b', 'point B', 'B']], def: { a: '(1, 2)', b: '(5, 8)' },
    tip: 'Type two points like (1, 2) and (5, 8).', make: v => planMidpoint(v.a, v.b) },
  machine: { tab: 'f(x)', title: 'Function machine', fields: [['rule', 'the rule f(x)', 'f(x) ='], ['xs', 'inputs, separated by commas', 'x =']], def: { rule: '2x + 3', xs: '5, -4' },
    tip: 'Rule: like 2x + 3, x^2 + 1 or 5 − x. Inputs: up to 8 numbers, separated by commas.', make: v => planMachine(v.rule, v.xs) },
  undo: { tab: 'f⁻¹', title: 'Going backwards', fields: [['rule', 'the rule f(x)', 'f(x) ='], ['y', 'the output you want', 'output']], def: { rule: '3x - 2', y: '13' },
    tip: 'A straight-line rule like 3x − 2 and the output you want, like 13.', make: v => planUndo(v.rule, v.y) },
  slope: { tab: 'slope', title: 'Slope = rise / run', fields: [['a', 'first point', 'P₁'], ['b', 'second point', 'P₂']], def: { a: '(1, 3)', b: '(3, 7)' },
    tip: 'Type two points like (1, 3) and (3, 7).', make: v => planSlope(v.a, v.b) },
  line: { tab: 'y = mx + c', title: 'Draw y = m·x + c', fields: [['m', 'the slope m', 'm ='], ['c', 'the y-intercept c', 'c =']], def: { m: '2', c: '1' },
    tip: 'Slope m like 2, −3 or −2/3; c like 1 or −4.', make: v => planLine(v.m, v.c) },
  intercepts: { tab: 'intercepts', title: 'Where the line meets the axes', fields: [['eq', 'the equation of the line', 'line']], def: { eq: '2x + 3y = 12' },
    tip: 'Type a line like 2x + 3y = 12 or y = 2x − 4.', make: v => planIntercepts(v.eq) },
  subst: { tab: 'substitute', title: 'Substitution', fields: [['eq1', 'equation 1', 'eq 1'], ['eq2', 'equation 2', 'eq 2']], def: { eq1: 'y = 2x - 1', eq2: 'x + y = 8' },
    tip: 'Equation 1 tells what y is (like y = 2x − 1); equation 2 is any line (like x + y = 8).', make: v => planSubst(v.eq1, v.eq2) },
  /* lessons 1.3–1.5 */
  mapping: { tab: 'x → f(x)', title: 'One output for each input', fields: [['pairs', 'pairs (input, output)', 'pairs']], def: { pairs: '(-2, 4), (-1, 1), (0, 0), (1, 1), (2, 4)' },
    tip: 'Type pairs (input, output). Add (2, 5) and the input 2 gets a second arrow.', make: v => planMapping(v.pairs) },
  vline: { tab: '| test', title: 'The vertical line test', fields: [['eq', 'the curve', 'curve']], def: { eq: 'y = x^2' },
    tip: 'Try y = x^2, y = x^3, x = y^2, x = 3 or x^2 + y^2 = 25.', make: v => planVLine(v.eq) },
  diffs: { tab: 'Δy', title: 'Equal steps in x', fields: [['rule', 'the rule f(x)', 'f(x) ='], ['xs', 'inputs with equal steps', 'x =']], def: { rule: '2x + 1', xs: '0, 1, 2, 3' },
    tip: 'Inputs with equal steps, like 0, 1, 2, 3. Try x^2 with −2, −1, 0, 1, 2.', make: v => planDiffs(v.rule, v.xs) },
  online: { tab: 'on line?', title: 'Is the point on the line?', fields: [['eq', 'the equation of the line', 'line'], ['p', 'the point P', 'P']], def: { eq: '2x + 3y = 12', p: '(1, 3)' }, drag: 'p',
    tip: 'Drag P on the plane, or type a point. On the line, the left side equals the right side.', make: v => planOnLine([v.eq], v.p) },
  both: { tab: 'both?', title: 'On both lines?', fields: [['eq1', 'equation 1', 'eq 1'], ['eq2', 'equation 2', 'eq 2'], ['p', 'the point P', 'P']], def: { eq1: 'x + y = 5', eq2: 'x - y = 1', p: '(4, 1)' }, drag: 'p',
    tip: 'Drag P on the plane, or type a point. A solution makes both equations true.', make: v => planOnLine([v.eq1, v.eq2], v.p) },
  mc: { tab: 'm, c', title: 'What m and c do', fields: [['m', 'the slope m', 'm =', { range: [-3, 3, 0.25] }], ['c', 'the y-intercept c', 'c =', { range: [-4, 4, 0.5] }]], def: { m: '2', c: '1' },
    tip: 'Drag the sliders: m turns the line, c slides it up and down.', make: v => planMC(v.m, v.c) },
  hv: { tab: 'y = k, x = k', title: 'Flat and vertical lines', fields: [['h', 'the number in y = …', 'y ='], ['v', 'the number in x = …', 'x =']], def: { h: '4', v: '3' },
    tip: 'Numbers from −8 to 8, like y = 4 and x = 3, or y = −2 and x = 0.', make: v => planHV(v.h, v.v) },
  convert: { tab: 'forms', title: 'Switch the form', fields: [['eq', 'the equation of the line', 'line']], def: { eq: '2x + 3y = 12' },
    tip: 'Type 2x + 3y = 12 to solve for y, or y = 2x − 4 to go to standard form.', make: v => planConvert(v.eq) },
  similar: { tab: 'why same?', title: 'The same slope everywhere', fields: [['m', 'the slope m', 'm ='], ['c', 'the y-intercept c', 'c =']], def: { m: '2', c: '1' },
    tip: 'Slope like 2, 1/2 or −2/3, and c like 1 or −2.', make: v => planSimilar(v.m, v.c) },
  cases: { tab: '1 · 0 · ∞', title: 'One, none or infinitely many', fields: [['eq1', 'equation 1', 'eq 1'], ['eq2', 'equation 2', 'eq 2']], def: { eq1: 'x + y = 5', eq2: 'x - y = 1' },
    tip: 'Two lines that cross, like x + y = 5 and x − y = 1. The widget makes the parallel and the same line.', make: v => planCases(v.eq1, v.eq2) },
  elim: { tab: 'eliminate', title: 'Elimination', fields: [['eq1', 'equation 1', 'eq 1'], ['eq2', 'equation 2', 'eq 2']], def: { eq1: '3x + 2y = 16', eq2: 'x - 2y = 0' },
    tip: 'Two lines like 3x + 2y = 16 and x − 2y = 0, or 2x + y = 7 and 3x + 2y = 12.', make: v => planElim(v.eq1, v.eq2) },
  recip: { tab: 'u, v', title: 'Rename, solve, flip back', fields: [['eq1', 'equation 1', 'eq 1'], ['eq2', 'equation 2', 'eq 2']], def: { eq1: '10/(x+y) + 2/(x-y) = 4', eq2: '15/(x+y) - 5/(x-y) = -2' },
    tip: 'Each term is a number over (x + y) or (x − y), like 10/(x+y) + 2/(x−y) = 4.', make: v => planRecip(v.eq1, v.eq2) },
  twopts: { tab: 'two points', title: 'Two points, one line', fields: [['a', 'point A', 'A'], ['b', 'point B', 'B']], def: { a: '(1, 1)', b: '(4, 3)' },
    tip: 'Two points with different x, like (1, 1) and (4, 3).', make: v => planTwoPoints(v.a, v.b) },
};
const pretty = s => String(s).replace(/-/g, '−');
const TOP = 52; // status text area above the plane

export class PlaneStepsWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-plane-steps');
    this.mode = MODES[cfg.mode] ? cfg.mode : 'point';
    this.vals = {};
    for (const [m, spec] of Object.entries(MODES)) {
      this.vals[m] = { ...spec.def };
      if (m === this.mode) for (const k of Object.keys(spec.def)) if (cfg[k] !== undefined) this.vals[m][k] = String(cfg[k]);
    }
    this.plan = null; this.shown = 0; this.t = 0; this.playing = false; this.cardShown = -1;
    root.innerHTML = `
      <div class="mal-side">
        ${cfg.tabs ? `<div class="mal-row" data-role="tabs" style="flex-wrap:wrap;gap:6px">${Object.entries(MODES).map(([m, s]) =>
          `<button type="button" class="mal-btn" data-mode="${m}" title="${esc(s.title)}" aria-label="${esc(s.title)}">${esc(s.tab)}</button>`).join('')}</div>` : ''}
        <div class="mal-card">
          <h3 data-role="title"></h3>
          <div data-role="inputs" style="display:flex;flex-direction:column;gap:6px"></div>
          <div class="mal-err" data-role="err" aria-live="polite"></div>
          <div class="mal-row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
            <button type="button" class="mal-btn primary" data-act="play">▶ Play</button>
            <button type="button" class="mal-btn" data-act="step">Step</button>
            <button type="button" class="mal-btn" data-act="reset">Reset</button>
          </div>
          <div class="mal-tip" data-role="tip"></div>
        </div>
        <div class="mal-card"><h3>What happens</h3><div data-role="out" style="font:12.5px/1.6 var(--mono)"></div></div>
      </div>
      <div class="mal-stage"><canvas></canvas></div>`;
    this.canvas = this.$('canvas'); this.ctx = this.canvas.getContext('2d');
    this.out = this.$('[data-role="out"]'); this.err = this.$('[data-role="err"]');
    this.W = 0; this.H = 0; this.dpr = 1; this._raf = 0; this._anim = 0;
    this.pal = planePaletteFor(root);
    this.themeObs = watchTheme(() => { this.pal = planePaletteFor(this.root); this.draw(); });
    for (const b of this.$$('[data-act]')) b.addEventListener('click', () => this[b.dataset.act](), this.sig);
    for (const b of this.$$('[data-mode]')) b.addEventListener('click', () => this.setMode(b.dataset.mode), this.sig);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas.parentElement);
    this.wireDrag();
    this.renderInputs();
  }

  get spec() { return MODES[this.mode]; }
  state() { return { mode: this.mode, ...this.vals[this.mode], shown: this.shown }; }

  setMode(m) {
    if (!MODES[m] || m === this.mode) return;
    this.stop(); this.mode = m; this.renderInputs(); this.emit();
  }

  renderInputs() {
    const s = this.spec, v = this.vals[this.mode];
    this.$('[data-role="title"]').textContent = s.title;
    this.$('[data-role="tip"]').textContent = this.editable ? s.tip : '';
    for (const b of this.$$('[data-mode]')) b.classList.toggle('active', b.dataset.mode === this.mode);
    const ro = this.editable ? '' : ' readonly disabled';
    // a field with { range: [min, max, step] } is a slider (its value shown next to it), the others are text boxes
    this.$('[data-role="inputs"]').innerHTML = s.fields.map(([k, label, pre, opt]) =>
      `<label class="mal-row" style="gap:8px;margin:0"><span style="font:13px var(--mono);color:var(--muted);flex:none;min-width:3.2em">${esc(pre)}</span>`
      + (opt && opt.range
        ? `<input type="range" class="grow" data-k="${k}" min="${opt.range[0]}" max="${opt.range[1]}" step="${opt.range[2]}" value="${esc(v[k])}" aria-label="${esc(label)}"${ro}>`
          + `<output data-o="${k}" style="font:13px var(--mono);flex:none;min-width:3.4em;text-align:right">${esc(pretty(v[k]))}</output></label>`
        : `<input type="text" class="grow" data-k="${k}" value="${esc(pretty(v[k]))}" aria-label="${esc(label)}" autocomplete="off" spellcheck="false"${ro}></label>`)).join('');
    for (const el of this.$$('[data-k]')) el.addEventListener('input', () => {
      this.vals[this.mode][el.dataset.k] = el.value;
      const o = this.$(`[data-o="${el.dataset.k}"]`);
      if (o) o.textContent = pretty(el.value);
      this.compute(true);
    }, this.sig);
    this.compute(false);
  }

  /* modes with spec.drag: a click or drag on the plane sets that field to the nearest whole-number point
     (kept inside the current view, so the view never grows while dragging) */
  wireDrag() {
    let down = false;
    const at = e => {
      const key = this.spec.drag;
      if (!key || !this.plan || !this.v || !this.editable) return;
      const r = this.canvas.getBoundingClientRect(), v = this.v, lim = this.plan.view ? Math.floor(this.plan.view[1]) - 1 : 9;
      const x = clamp(Math.round(v.x0 + (e.clientX - r.left - v.L) / v.ux), -lim, lim), y = clamp(Math.round(v.y0 + (v.B - (e.clientY - r.top)) / v.uy), -lim, lim);
      const txt = `(${x}, ${y})`;
      if (this.vals[this.mode][key] === txt) return;
      this.vals[this.mode][key] = txt;
      const inp = this.$(`[data-k="${key}"]`);
      if (inp) inp.value = pretty(txt);
      this.compute(true);
    };
    this.canvas.addEventListener('pointerdown', e => {
      if (!this.spec.drag) return;
      down = true; this.canvas.setPointerCapture?.(e.pointerId); at(e);
    }, this.sig);
    this.canvas.addEventListener('pointermove', e => { if (down) at(e); }, this.sig);
    for (const t of ['pointerup', 'pointercancel']) this.canvas.addEventListener(t, () => { down = false; }, this.sig);
  }

  /* inputs → plan (or a friendly error, keeping the last good picture) */
  compute(emit) {
    const v = this.vals[this.mode];
    let plan;
    try {
      for (const [k, label] of this.spec.fields) if (!String(v[k] ?? '').trim()) throw new Error(`Type something in the ${label.replace(/^the /, '')} box.`);
      plan = this.spec.make(v);
      if (plan.steps.length > 80) throw new Error('That needs too many steps to show. Try smaller numbers.');
    } catch (e) {
      this.err.textContent = e.message;
      return;
    }
    this.err.textContent = '';
    this.stop();
    this.plan = plan; this.shown = plan.steps.length; this.t = 0;
    this.bounds = this.dataBounds();
    this.cardShown = -1; this.renderCard();
    this.request();
    if (emit) this.emit();
  }

  /* the side card: the answer first, then the reasoning lines revealed so far (+ the table for the machine) */
  renderCard() {
    const P = this.plan;
    if (!P || this.cardShown === this.shown) return;
    this.cardShown = this.shown;
    // the machine keeps the card short: the table, plus the working for the latest input only
    const g = P.rows ? (P.steps[Math.max(0, this.shown - 1)] || {}).grp : undefined;
    const lines = P.lines.filter(l => l.at < this.shown && (l.grp === undefined || l.grp === g)).map(l => esc(l.t));
    // answerAtEnd plans reveal their answer only after the last step (so Play is a discovery, not a spoiler)
    const ans = P.answerAtEnd ? this.shown >= this.n : !(P.rows && P.rows.length > 2);
    let html = ans ? `<b style="color:var(${P.bad ? '--bad' : '--ok'})">${esc(P.answer)}</b>` : '';
    if (P.rows) {
      const td = 'padding:2px 10px;border:1px solid var(--line);text-align:center', th = `${td};color:var(--muted);font-weight:600`;
      const hasD = P.rows.some(r => r.d !== undefined);
      const dTxt = d => (d.sign() > 0 ? `+${show(d)}` : show(d));
      html += `<table style="border-collapse:collapse;margin:8px 0;font:12.5px var(--mono)"><tr><th style="${th}">x</th><th style="${th}">f(x)</th>${hasD ? `<th style="${th}">change</th>` : ''}</tr>`
        + P.rows.map(r => `<tr><td style="${td}">${esc(show(r.x))}</td><td style="${td}">${r.at < this.shown ? esc(show(r.y)) : '…'}</td>`
          + (hasD ? `<td style="${td}">${r.d === undefined ? '' : r.dat < this.shown ? esc(dTxt(r.d)) : '…'}</td>` : '') + '</tr>').join('') + '</table>';
    }
    this.out.innerHTML = [html, ...lines].filter(Boolean).join('<br>').replace('</table><br>', '</table>');
  }

  /* ---------- playback ---------- */
  get n() { return this.plan ? this.plan.steps.length : 0; }
  dur(i) {
    const s = this.plan.steps[i];
    if (!s) return 400;
    if (s.dur === 'hop') return clamp(2400 / this.plan.steps.filter(x => x.dur === 'hop').length, 170, 460);
    if (s.dur === 'row') return 560;
    if (s.dur === 'slide') return 1300;
    return s.dur === 'move' ? 750 : 1150;
  }
  stop() { this.playing = false; cancelAnimationFrame(this._anim); this._anim = 0; this.t = 0; this.syncPlay(); }
  syncPlay() { const b = this.$('[data-act="play"]'); if (b) b.textContent = this.playing ? '❚❚ Pause' : '▶ Play'; }
  play() {
    if (!this.plan) return;
    if (this.playing) { this.stop(); this.request(); return; }
    if (reducedMotion() || !this.n) { this.stop(); this.shown = this.n; this.renderCard(); this.request(); return; }
    if (this.shown >= this.n) this.shown = 0;
    this.renderCard();
    this.playing = true; this.t = 0; this.syncPlay();
    let last = 0, wait = this.shown === 0 ? 300 : 0;
    const tick = ts => {
      if (!this.playing) return;
      const dt = last ? Math.min(64, ts - last) : 0; last = ts;
      if (wait > 0) wait -= dt;
      else {
        this.t += dt / this.dur(this.shown);
        if (this.t >= 1) { this.t = 0; this.shown++; this.renderCard(); wait = this.plan.steps[this.shown - 1].dur === 'hop' ? 60 : 160; }
      }
      this.draw();
      if (this.shown >= this.n) { this.stop(); this.draw(); this.emit(); return; }
      this._anim = requestAnimationFrame(tick);
    };
    this._anim = requestAnimationFrame(tick);
  }
  step() {
    if (!this.plan) return;
    this.stop();
    this.shown = this.shown >= this.n ? Math.min(1, this.n) : this.shown + 1;
    this.renderCard(); this.request(); this.emit();
  }
  reset() { this.stop(); this.shown = 0; this.renderCard(); this.request(); this.emit(); }

  /* ---------- view ---------- */
  dataBounds() {
    if (this.plan.view) return this.plan.view;
    const pts = planPoints(this.plan);
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]));
    let y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const grow = (a, b, min) => { const need = min - (b - a); return need > 0 ? [a - need / 2, b + need / 2] : [a, b]; };
    // tight plans (the Pythagoras pictures) fit their shapes closely; the others keep at least 5 units of plane in view
    const minSpan = this.plan.tight ? 0 : 5, padMin = this.plan.tight ? 0.5 : 1;
    [x0, x1] = grow(x0, x1, minSpan); [y0, y1] = grow(y0, y1, minSpan);
    const px = Math.max(padMin, (x1 - x0) * 0.08), py = Math.max(padMin, (y1 - y0) * 0.08);
    return [x0 - px, x1 + px, y0 - py, y1 + py];
  }
  /* screen transform for the current canvas size: equal units on both axes unless the plan says 'free' */
  view() {
    const [bx0, bx1, by0, by1] = this.bounds, L = 12, R = this.W - 12, T = TOP + 4, B = this.H - 10;
    let ux = (R - L) / (bx1 - bx0), uy = (B - T) / (by1 - by0), x0 = bx0, y0 = by0;
    if (this.plan.aspect === 'equal') {
      const u = Math.min(ux, uy);
      x0 = (bx0 + bx1) / 2 - (R - L) / u / 2; y0 = (by0 + by1) / 2 - (B - T) / u / 2; ux = uy = u;
    }
    return { L, R, T, B, ux, uy, x0, y0, x1: x0 + (R - L) / ux, y1: y0 + (B - T) / uy };
  }
  toS(x, y) { const v = this.v; return [v.L + (x - v.x0) * v.ux, v.B - (y - v.y0) * v.uy]; }

  resize() {
    const p = this.canvas.parentElement, W = p.clientWidth, H = p.clientHeight;
    if (!W || !H) return;
    this.dpr = window.devicePixelRatio || 1; this.W = W; this.H = H;
    this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.draw();
  }
  request() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }

  draw() {
    if (!this.W || !this.plan) return;
    const c = this.ctx, P = this.plan, K = this.pal;
    this.v = this.view();
    c.clearRect(0, 0, this.W, this.H);
    this._labels = []; this._boxes = [];
    this.grid();
    const moving = this.playing && this.t > 0 && this.shown < this.n;
    const cur = moving ? this.shown : this.shown - 1, curStep = P.steps[cur];
    // a step marked dim fades the moves before it (so its own drawing stands out); transient labels only on their step group
    const dimBefore = curStep ? (curStep.fadeBelow ?? (curStep.dim ? cur : -1)) : -1;
    let all = [];
    for (const pr of P.base) all.push([pr, 1, {}]);
    for (let i = 0; i < Math.min(this.shown, this.n); i++) for (const pr of P.steps[i].prims) all.push([pr, 1, { dim: i < dimBefore && /hop|arrow/.test(pr.k), old: curStep && P.steps[i].grp !== curStep.grp }]);
    if (moving) for (const pr of P.steps[this.shown].prims) all.push([pr, this.t, {}]);
    // a prim with an id replaces the earlier ones with that id; 'hide' only removes them
    const lastOf = new Map();
    all.forEach(([pr], j) => { if (pr.id) lastOf.set(pr.id, j); });
    all = all.filter(([pr], j) => pr.k !== 'hide' && (!pr.id || lastOf.get(pr.id) === j));
    // shapes in layers: filled shapes, lines and curves, then segments/arrows/hops, then dots on top; labels last
    const order = { poly: -1, line: 0, curve: 0, right: 1, seg: 2, arrow: 2, hop: 2, dot: 3, text: 4 };
    all.sort((a, b) => order[a[0].k] - order[b[0].k]);
    for (const [pr, t] of all) if (pr.k === 'dot' && t >= 0.6) { const [sx, sy] = this.toS(...pr.p); this._boxes.push({ x: sx - 6, y: sy - 6, w: 12, h: 12 }); }
    for (const [pr, t, info] of all) this.prim(pr, t, info);
    this.placeLabels();

    let msg, col = K.text;
    if (!this.n) msg = P.summary;
    else if (this.shown === 0 && !moving) msg = `${P.startMsg} Press Play or Step.`;
    else if (this.shown < this.n || moving) {
      const i = moving ? this.shown : this.shown - 1;
      msg = `${P.steps[i].say}   (${i + 1} of ${this.n})`;
    } else { msg = P.summary; col = P.bad ? K.mirror : K.land; } // bad: a ✗ verdict (P not on the line) is not shown in success green
    this.status(msg, col);
  }

  grid() {
    const c = this.ctx, v = this.v, K = this.pal;
    if (this.plan.grid === false) return; // diagrams (mapping, u–v renaming): no plane at all
    const pick = u => [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => s * u >= 26) || 1000;
    const sx = pick(v.ux), sy = pick(v.uy);
    c.save();
    c.beginPath(); c.rect(v.L, v.T, v.R - v.L, v.B - v.T); c.clip();
    const lines = (step, color, axis) => {
      c.strokeStyle = color; c.lineWidth = 1; c.beginPath();
      if (axis !== 'y') for (let k = Math.ceil(v.x0 / step); k * step <= v.x1; k++) { const x = Math.round(this.toS(k * step, 0)[0]) + 0.5; c.moveTo(x, v.T); c.lineTo(x, v.B); }
      if (axis !== 'x') for (let k = Math.ceil(v.y0 / step); k * step <= v.y1; k++) { const y = Math.round(this.toS(0, k * step)[1]) + 0.5; c.moveTo(v.L, y); c.lineTo(v.R, y); }
      c.stroke();
    };
    if (sx > 1 && v.ux >= 7) lines(1, K.gridMinor, 'x');
    if (sy > 1 && v.uy >= 7) lines(1, K.gridMinor, 'y');
    lines(sx, K.gridMajor, 'x'); lines(sy, K.gridMajor, 'y');
    if (this.plan.axes === false) { c.restore(); return; } // grid only (Pythagoras pictures)
    const [ox, oy] = this.toS(0, 0);
    c.strokeStyle = K.axis; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(v.L, Math.round(oy) + 0.5); c.lineTo(v.R, Math.round(oy) + 0.5);
    c.moveTo(Math.round(ox) + 0.5, v.T); c.lineTo(Math.round(ox) + 0.5, v.B);
    c.stroke();
    c.restore();
    // tick numbers
    c.save(); c.font = `11px ${MONO}`; c.fillStyle = K.tickLabel;
    const lab = k => String(k).replace('-', '−');
    c.textAlign = 'center'; c.textBaseline = 'top';
    const ly = clamp(oy + 4, v.T, v.B - 13);
    for (let k = Math.ceil(v.x0 / sx); k * sx <= v.x1; k++) {
      const x = this.toS(k * sx, 0)[0];
      if (k && x > v.L + 8 && x < v.R - 8) { c.fillText(lab(k * sx), x, ly); this._boxes.push({ x: x - 8, y: ly, w: 16, h: 12, soft: true }); }
    }
    c.textAlign = 'right'; c.textBaseline = 'middle';
    const lx = clamp(ox - 5, v.L + 22, v.R);
    for (let k = Math.ceil(v.y0 / sy); k * sy <= v.y1; k++) {
      const y = this.toS(0, k * sy)[1];
      if (k && y > v.T + 6 && y < v.B - 6) { c.fillText(lab(k * sy), lx, y); this._boxes.push({ x: lx - 22, y: y - 6, w: 22, h: 12, soft: true }); }
    }
    c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('0', ox - 4, oy + 4);
    c.font = `italic 13px ${MONO}`; c.fillStyle = K.axisName;
    c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('x', v.R - 4, oy - 3);
    c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('y', ox + 6, v.T + 2);
    c.restore();
  }

  /* draw one primitive at progress t (0..1) */
  /* obstacle boxes along a drawn path, so labels keep off lines and arrows */
  pathBoxes(pts) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 9));
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; this._boxes.push({ x: x - 3, y: y - 3, w: 6, h: 6, path: true }); }
    }
  }
  prim(pr, t, info = {}) {
    const c = this.ctx, K = this.pal, col = K[pr.c] || K.text, v = this.v;
    if (pr.k === 'line') {
      // from: [p, q] — the line turns/slides smoothly from that line into this one
      const e = pr.from ? t * t * (3 - 2 * t) : 1, mix = (a, b) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
      const seg = pr.from ? this.clipLine(mix(pr.from[0], pr.p), mix(pr.from[1], pr.q)) : this.clipLine(pr.p, pr.q);
      if (!seg) return;
      c.save(); c.globalAlpha = pr.from ? 1 : Math.min(1, t * 1.4); c.strokeStyle = col; c.lineWidth = pr.w || 2;
      if (pr.dash) c.setLineDash([7, 5]);
      c.beginPath(); c.moveTo(...seg[0]); c.lineTo(...seg[1]); c.stroke(); c.restore();
      this.pathBoxes(seg);
      if (t >= 1 && pr.label) {
        const at = f => [seg[0][0] + (seg[1][0] - seg[0][0]) * f, seg[0][1] + (seg[1][1] - seg[0][1]) * f];
        this._labels.push({ t: pr.label, anchors: [0.86, 0.14, 0.7, 0.3, 0.55, 0.45].map(at), prefs: ['ul', 'dr', 'ur', 'dl'], col, pri: 2, size: 12, gap: 6 });
      }
      return;
    }
    if (pr.k === 'curve') {
      c.save(); c.beginPath(); c.rect(v.L, v.T, v.R - v.L, v.B - v.T); c.clip();
      c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = 0.9;
      const N = pr.fn ? 160 : 240, xe = v.x0 + (v.x1 - v.x0) * t;
      let pen = false, lastIn = null;
      const trace = [];
      c.beginPath();
      for (let i = 0; i <= N; i++) {
        // fn: y = fn(x) · fy: x = fy(y) (sideways curves) · param: s → [x, y] (closed curves like a circle)
        const s = (i / N) * t, yy = v.y0 + (v.y1 - v.y0) * s;
        const [x, y] = pr.fn ? [v.x0 + (xe - v.x0) * (i / N), pr.fn(v.x0 + (xe - v.x0) * (i / N))] : pr.fy ? [pr.fy(yy), yy] : pr.param(s);
        if (!pr.fn && (!Number.isFinite(x) || x > v.x1 + (v.x1 - v.x0) || x < v.x0 - (v.x1 - v.x0))) { pen = false; continue; }
        if (!Number.isFinite(y) || y > v.y1 + (v.y1 - v.y0) || y < v.y0 - (v.y1 - v.y0)) { pen = false; continue; }
        const [sx, sy] = this.toS(x, y);
        if (pen) c.lineTo(sx, sy); else c.moveTo(sx, sy);
        pen = true;
        if (y <= v.y1 && y >= v.y0 && x >= v.x0 && x <= v.x1) { lastIn = [sx, sy]; trace.push([sx, sy]); }
      }
      c.stroke(); c.restore();
      this.pathBoxes(trace.filter((_, i) => i % 4 === 0));
      if (pr.param && pr.labelAt !== undefined && t >= 1) lastIn = this.toS(...pr.param(pr.labelAt)); // closed curves: label at a chosen point
      if (t >= 1 && pr.label && lastIn) this._labels.push({ t: pr.label, anchors: [lastIn], prefs: ['l', 'dl', 'ul'], col, pri: 2, size: 12 });
      return;
    }
    if (pr.k === 'right') {
      const [px, py] = this.toS(...pr.p), [ax] = this.toS(...pr.a), [, by] = this.toS(...pr.b);
      const m = pr.big ? 14 : 10, dx = Math.sign(ax - px) * m, dy = Math.sign(by - py) * m;
      c.save(); c.globalAlpha = t; c.strokeStyle = pr.big ? K.text : K.muted; c.lineWidth = pr.big ? 1.8 : 1.2;
      c.beginPath(); c.moveTo(px + dx, py); c.lineTo(px + dx, py + dy); c.lineTo(px, py + dy); c.stroke(); c.restore();
      return;
    }
    if (pr.k === 'dot') {
      if (t < 0.6) return;
      const [sx, sy] = this.toS(...pr.p), r = (pr.big ? 6 : pr.small ? 3.5 : 4.5) * Math.min(1, (t - 0.6) / 0.3 + 0.35);
      c.save(); c.lineWidth = 2;
      if (pr.ring) { c.fillStyle = K.startFill; c.strokeStyle = col; c.beginPath(); c.arc(sx, sy, r + 1, 0, Math.PI * 2); c.fill(); c.stroke(); }
      else { c.fillStyle = col; c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill(); }
      c.restore();
      if (t >= 1 && pr.label && !(pr.transient && info.old)) this._labels.push({ t: pr.label, anchors: [[sx, sy]], prefs: [pr.lp || 'ur', 'ul', 'dr', 'dl', 'r', 'l', 'u', 'd'], col: pr.c === 'start' ? K.text : col, pri: 0, size: 12, gap: pr.gap || 8 });
      return;
    }
    if (pr.k === 'text') {
      if (t < 1) return;
      const [sx, sy] = this.toS(...pr.p);
      this._labels.push({ t: pr.t, anchors: [[sx, sy]], prefs: pr.fixed ? ['c', 'u', 'd'] : [pr.at || 'u', 'u', 'd', 'r', 'l'], col, pri: pr.fixed ? 0.5 : 1, size: pr.size || 12, bold: pr.bold, bg: pr.bg ?? pr.fixed, gap: pr.at === 'c' ? 0 : 10 });
      return;
    }
    if (pr.k === 'poly') { this.poly(pr, t, col); return; }
    // hop (arc), arrow, seg
    const [x1, y1] = this.toS(...pr.a), [x2, y2] = this.toS(...pr.b), len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 0.5) return;
    const hop = pr.k === 'hop', horiz = Math.abs(y2 - y1) < 0.5;
    // the control point of a hop arc: horizontal hops bulge up, vertical hops bulge right
    const hgt = hop ? clamp(len * 0.38, 4, 13) : 0;
    const cx = (x1 + x2) / 2 + (hop && !horiz ? 2 * hgt : 0), cy = (y1 + y2) / 2 - (hop && horiz ? 2 * hgt : 0);
    const pt = s => [(1 - s) * (1 - s) * x1 + 2 * (1 - s) * s * cx + s * s * x2, (1 - s) * (1 - s) * y1 + 2 * (1 - s) * s * cy + s * s * y2];
    c.save();
    c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
    c.lineWidth = pr.w || (pr.thin ? 1.5 : 2);
    if (pr.dash) c.setLineDash([5, 4]);
    if (pr.thin) c.globalAlpha = 0.85;
    if (info.dim) c.globalAlpha = 0.22;
    c.beginPath();
    const NS = hop ? 16 : 1, drawn = [];
    for (let k = 0; k <= NS; k++) { const [x, y] = pt((k / NS) * t); drawn.push([x, y]); if (k) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke(); c.setLineDash([]);
    if (!info.dim) this.pathBoxes(drawn);
    if (pr.k !== 'seg') {
      const s = Math.max(0.001, t), [ex, ey] = pt(s);
      const tx = 2 * (1 - s) * (cx - x1) + 2 * s * (x2 - cx), ty = 2 * (1 - s) * (cy - y1) + 2 * s * (y2 - cy);
      const L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, ah = len < 14 ? 4 : hop ? 6 : 8;
      c.beginPath();
      c.moveTo(ex, ey); c.lineTo(ex - ux * ah - uy * ah * 0.6, ey - uy * ah + ux * ah * 0.6); c.lineTo(ex - ux * ah + uy * ah * 0.6, ey - uy * ah - ux * ah * 0.6);
      c.closePath(); c.fill();
    }
    c.restore();
    if (t < 1 || !pr.label || info.dim) return;
    if (hop) {
      const [ax, ay] = pt(0.5);
      this._labels.push({ t: pr.label, anchors: [horiz ? [ax, ay - 7] : [ax + 8, ay]], prefs: ['c'], col, pri: 3, size: 10.5, optional: true });
    } else {
      const mid = [(x1 + x2) / 2, (y1 + y2) / 2];
      const prefs = horiz ? ['u', 'd'] : Math.abs(x2 - x1) < 0.5 ? ['r', 'l'] : ((x2 - x1) * (y2 - y1) < 0 ? ['ul', 'dr'] : ['dr', 'ul']);
      this._labels.push({ t: pr.label, anchors: [mid], prefs: [...(pr.lp ? [pr.lp] : []), ...prefs, 'u', 'd', 'r', 'l'], col, pri: 1, size: 12, gap: pr.gap || 6, bg: pr.bg });
    }
  }

  /* a filled polygon: fades in, or slides in from pr.from (an offset in plot units); cells = unit grid inside;
     its label rides along at the centre */
  poly(pr, t, col) {
    const c = this.ctx, v = this.v;
    const e = pr.from ? t * t * (3 - 2 * t) : 1, alpha = pr.from ? 1 : Math.min(1, t * 1.4);
    const dx = pr.from ? pr.from[0] * (1 - e) : 0, dy = pr.from ? pr.from[1] * (1 - e) : 0;
    const pts = pr.pts.map(([x, y]) => this.toS(x + dx, y + dy));
    c.save();
    c.beginPath(); c.rect(v.L, v.T, v.R - v.L, v.B - v.T); c.clip();
    const path = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    if (pr.fill) { path(); c.globalAlpha = alpha * pr.fill; c.fillStyle = col; c.fill(); }
    if (pr.cells) {
      // unit grid: lines parallel to v at every whole unit along u, and parallel to u along v
      const { o, u, v: w } = pr.cells, Lu = Math.hypot(...u), Lw = Math.hypot(...w);
      c.globalAlpha = alpha * 0.55; c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      for (const [dir, len, other] of [[u, Lu, w], [w, Lw, u]]) {
        for (let k = 1; k < len - 1e-9; k++) {
          const [ax, ay] = this.toS(o[0] + dir[0] * k / len + dx, o[1] + dir[1] * k / len + dy);
          const [bx, by] = this.toS(o[0] + dir[0] * k / len + other[0] + dx, o[1] + dir[1] * k / len + other[1] + dy);
          c.moveTo(ax, ay); c.lineTo(bx, by);
        }
      }
      c.stroke();
    }
    if (pr.stroke) { path(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = pr.stroke === true ? 2 : pr.stroke; if (pr.dash) c.setLineDash([5, 4]); c.stroke(); }
    c.restore();
    if (pr.stroke && !pr.nob) this.pathBoxes([...pts, pts[0]]);
    if (pr.label && (t >= 1 || pr.from)) {
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      this._labels.push({ t: pr.label, anchors: [[cx, cy]], prefs: ['c'], col, pri: 0.5, size: pr.lsize || 13, bold: true, bg: true, gap: 0 });
    }
  }

  /* the part of the infinite line through p and q that lies inside the plot */
  clipLine(p, q) {
    const v = this.v, dx = q[0] - p[0], dy = q[1] - p[1];
    let t0 = -Infinity, t1 = Infinity;
    for (const [d, a, lo, hi] of [[dx, p[0], v.x0, v.x1], [dy, p[1], v.y0, v.y1]]) {
      if (Math.abs(d) < 1e-12) { if (a < lo || a > hi) return null; continue; }
      let ta = (lo - a) / d, tb = (hi - a) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    }
    if (!(t1 > t0)) return null;
    return [this.toS(p[0] + dx * t0, p[1] + dy * t0), this.toS(p[0] + dx * t1, p[1] + dy * t1)];
  }

  /* put every label where it fits: no overlap with other labels, dots or the status text, inside the canvas */
  placeLabels() {
    const c = this.ctx, W = this.W, H = this.H, boxes = this._boxes;
    const v = this.v, [ox, oy] = this.toS(0, 0);
    if (this.plan.axes !== false) boxes.push({ x: v.L, y: oy - 1.5, w: v.R - v.L, h: 3, path: true }, { x: ox - 1.5, y: v.T, w: 3, h: v.B - v.T, path: true });
    const over = (r, b) => Math.max(0, Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x)) * Math.max(0, Math.min(r.y + r.h, b.y + b.h) - Math.max(r.y, b.y));
    const cost = r => boxes.reduce((s, b) => s + (((b.soft || b.path) && r.pri >= 3) ? 0 : over(r, b) * (b.path ? 0.5 : 1)), 0);
    const inside = r => r.x >= 2 && r.x + r.w <= W - 2 && r.y >= TOP - 2 && r.y + r.h <= H - 2;
    for (const l of this._labels.sort((a, b) => a.pri - b.pri)) {
      c.font = `${l.bold ? '600 ' : ''}${l.size}px ${MONO}`;
      const w = c.measureText(l.t).width + 6, h = l.size + 5, g = l.gap || 0;
      const off = { c: [0, 0], u: [0, -(h / 2 + g)], d: [0, h / 2 + g], r: [w / 2 + g, 0], l: [-(w / 2 + g), 0],
        ur: [w / 2 + g * 0.75, -(h / 2 + g * 0.75)], ul: [-(w / 2 + g * 0.75), -(h / 2 + g * 0.75)], dr: [w / 2 + g * 0.75, h / 2 + g * 0.75], dl: [-(w / 2 + g * 0.75), h / 2 + g * 0.75] };
      let best = null, bestCost = Infinity;
      for (const a of l.anchors) {
        for (const p of l.prefs) {
          const o = off[p] || off.c, r = { x: a[0] + o[0] - w / 2, y: a[1] + o[1] - h / 2, w, h, pri: l.pri };
          if (!inside(r)) { r.x = clamp(r.x, 2, W - 2 - w); r.y = clamp(r.y, TOP - 2, H - 2 - h); }
          const k = cost(r) + (inside(r) ? 0 : 1);
          if (k < bestCost) { best = r; bestCost = k; }
          if (k === 0) break;
        }
        if (bestCost === 0) break;
      }
      if (!best || (l.optional && bestCost > 0)) continue;
      boxes.push(best);
      const x = best.x + w / 2, y = best.y + h / 2;
      c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (l.bg) { c.fillStyle = this.pal.halo; c.beginPath(); if (c.roundRect) c.roundRect(best.x - 2, best.y, w + 4, h, 5); else c.rect(best.x - 2, best.y, w + 4, h); c.fill(); } // a pill, so grid lines don't cross the text
      c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo;
      c.strokeText(l.t, x, y); c.fillStyle = l.col; c.fillText(l.t, x, y); c.restore();
    }
  }

  /* status text at the top: wrapped into up to two lines (smaller font if it is long) */
  status(t, color) {
    const c = this.ctx, max = this.W - 24;
    c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
    let size = 13, lines;
    for (; size >= 10.5; size -= 1.25) {
      c.font = `${size}px ${MONO}`;
      lines = this.wrap(t, max);
      if (lines.length <= 2) break;
    }
    const lh = size + 4, y0 = lines.length > 2 ? 10 : 16;
    lines.slice(0, 3).forEach((l, j) => c.fillText(l, 12, y0 + j * lh, max));
    c.restore();
  }
  wrap(t, max) {
    const c = this.ctx, words = t.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (c.measureText(next).width > max && cur) { lines.push(cur); cur = w; } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  destroy() {
    this.themeObs.disconnect();
    this.stop();
    this.ro.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    super.destroy();
  }
}
