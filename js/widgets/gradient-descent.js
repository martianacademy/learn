/* gradient-descent widget (Track 5, reused in Track 7): a 2-D loss L(w₁, w₂) = a·(w₁ − c₁)² + b·(w₂ − c₂)² drawn as
   contour lines, a start point the learner drags (or clicks to place), a learning-rate slider, Step / Run / Reset,
   the path of steps and the loss per step.
   Config: { surface: 'bowl' | 'stretched' | { a, b, c: [c₁, c₂], label }, surfaces: true (show the picker),
             lr: 0.1, start: [-4, 3], maxSteps: 40, arrow: true, editable, view, height, alt } */
import { esc } from './lib/format.js';
import { Base, stageHTML, reducedMotion } from './base.js';
import { fx, ensureStyle } from './calcprob-common.js';

export const GD_SURFACES = {
  bowl: { a: 1, b: 1, c: [0, 0], label: 'Round bowl: L = w₁² + w₂²' },
  stretched: { a: 1, b: 5, c: [0, 0], label: 'Stretched bowl: L = w₁² + 5w₂²' },
};
const LEVELS = [0.1, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

export class GradientDescentWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureStyle();
    root.classList.add('mal-gd');
    this.custom = cfg.surface && typeof cfg.surface === 'object' ? { a: 1, b: 1, c: [0, 0], label: 'L(w₁, w₂)', ...cfg.surface } : null;
    this.sname = this.custom ? 'custom' : (GD_SURFACES[cfg.surface] ? cfg.surface : 'bowl');
    this.lr = isFinite(cfg.lr) ? +cfg.lr : 0.1;
    this.start = Array.isArray(cfg.start) ? [+cfg.start[0], +cfg.start[1]] : [-4, 3];
    this.maxSteps = Number(cfg.maxSteps) > 0 ? Math.min(500, Number(cfg.maxSteps)) : 40;
    this.opts = { arrow: cfg.arrow !== false };
    this.fitted = !!cfg.view;
    this._timer = 0;
    const picker = !this.custom && cfg.surfaces !== false && this.editable
      ? `<select data-role="surf" aria-label="loss surface">${Object.entries(GD_SURFACES).map(([k, s]) => `<option value="${k}"${k === this.sname ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select>`
      : `<div class="mal-math" data-role="surflabel"></div>`;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Loss surface</h3>${picker}
          <div class="mal-slider"><label>η</label><input type="range" data-role="lr" min="0.01" max="1.2" step="0.01" aria-label="learning rate"><output data-role="lrv"></output></div>
          <div class="mcp-sub">η = learning rate (step size). Try: <button type="button" class="mal-link" data-lr="small">too small</button> · <button type="button" class="mal-link" data-lr="good">good</button> · <button type="button" class="mal-link" data-lr="big">too large</button></div>
          <div class="mcp-btns">
            <button type="button" class="mal-btn primary" data-act="step">Step</button>
            <button type="button" class="mal-btn" data-act="run">Run</button>
            <button type="button" class="mal-btn" data-act="reset">Reset</button>
          </div>
          <div class="mal-toggles"><label><input type="checkbox" data-opt="arrow"> arrow: −gradient at the current point (¼ of its length)</label></div>
        </div>
        <div class="mal-card">
          <h3>Where we are</h3>
          <div class="mal-math" data-role="now"></div>
          <div class="mcp-status" data-role="status"></div>
          <svg class="mcp-chart" data-role="chart" aria-label="loss per step" role="img"></svg>
          <div class="mal-muted">Loss per step (vertical axis on a log scale: each grid line is 10× smaller).</div>
        </div>
        ${this.editable ? '<div class="mal-muted">Drag the start point S, or click anywhere on the contour map to start there.</div>' : ''}
      </div>
      ${stageHTML()}`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = { surf: r('surf'), surflabel: r('surflabel'), lr: r('lr'), lrv: r('lrv'), now: r('now'), status: r('status'), chart: r('chart') };
    if (this.el.surf) this.el.surf.addEventListener('change', () => { this.sname = this.el.surf.value; this.reset(); this.emit(); }, this.sig);
    this.el.lr.addEventListener('input', () => { this.lr = +this.el.lr.value; this.reset(); this.emit(); }, this.sig);
    this.root.addEventListener('click', e => {
      const p = e.target.closest('[data-lr]');
      if (p) { this.lr = this.preset(p.dataset.lr); this.reset(); this.emit(); return; }
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      if (b.dataset.act === 'step') { this.stop(); this.step(); }
      else if (b.dataset.act === 'run') this.run();
      else this.reset();
      this.emit();
    }, this.sig);
    this.bindToggles(() => this.plot && this.plot.request());
    this.plot = this.mountPlot(cfg.view ? { ...cfg.view } : undefined);
    this.reset();
  }
  get S() { return this.custom || GD_SURFACES[this.sname]; }
  loss([x, y]) { const S = this.S; return S.a * (x - S.c[0]) ** 2 + S.b * (y - S.c[1]) ** 2; }
  grad([x, y]) { const S = this.S; return [2 * S.a * (x - S.c[0]), 2 * S.b * (y - S.c[1])]; }
  /* learning-rate presets from the steepest direction k = max(a, b): the steps blow up once η > 1/k */
  preset(kind) {
    const k = Math.max(this.S.a, this.S.b);
    const v = kind === 'small' ? 0.02 : kind === 'good' ? 0.3 / k : 1.05 / k;
    return Math.round(v * 100) / 100;
  }
  reset() {
    this.stop();
    this.path = [this.start.slice()];
    this.losses = [this.loss(this.start)];
    this.done = '';
    this.refresh();
  }
  step() {
    if (this.done) return false;
    const w = this.path[this.path.length - 1], g = this.grad(w);
    const nw = [w[0] - this.lr * g[0], w[1] - this.lr * g[1]], L = this.loss(nw);
    this.path.push(nw); this.losses.push(L);
    const k = this.path.length - 1;
    if (!isFinite(L) || L > 1e6 || L > 20 * this.losses[0] + 1) this.done = 'diverged';
    else if (L < 1e-6) this.done = 'converged';
    else if (k >= this.maxSteps) this.done = 'limit';
    this.refresh();
    return !this.done;
  }
  run() {
    this.stop();
    if (this.done) this.reset();
    if (reducedMotion()) { while (this.step()) {} return; }
    const tick = () => { this._timer = this.step() ? setTimeout(tick, 110) : 0; };
    tick();
  }
  stop() { clearTimeout(this._timer); this._timer = 0; }
  refresh() {
    const S = this.S, k = this.path.length - 1, w = this.path[k], L = this.losses[k], g = this.grad(w);
    if (this.el.surflabel) this.el.surflabel.textContent = S.label;
    this.el.lr.value = this.lr; this.el.lrv.textContent = fx(this.lr, 2);
    this.el.now.innerHTML = `step ${k}\nw = (${fx(w[0])}, ${fx(w[1])})\ngradient = (${fx(g[0])}, ${fx(g[1])})\n<b>loss L = ${fx(L, 4)}</b>`;
    const lim = 1 / Math.max(S.a, S.b);
    const msg = {
      diverged: `<span class="mal-bad">Diverged: the loss blew up. η = ${fx(this.lr, 2)} is too large (here every η above ${fx(lim, 2)} overshoots more each step).</span>`,
      converged: `<span class="mal-ok">Reached the minimum (loss below 0.000001) in ${k} steps.</span>`,
      limit: L < this.losses[0] ? `<span class="mal-warn">Stopped after ${k} steps; loss went from ${fx(this.losses[0], 2)} to ${fx(L, 4)}. ${L > 0.01 ? 'Still far: η may be too small.' : ''}</span>` : `<span class="mal-bad">After ${k} steps the loss is not lower. η is too large.</span>`,
    }[this.done] || (k === 0 ? 'Press Step or Run.' : '');
    this.el.status.innerHTML = msg;
    this.drawChart();
    if (this.plot) this.plot.request();
  }
  drawChart() {
    const svg = this.el.chart, W = svg.clientWidth || 300, H = svg.clientHeight || 110, pad = 6;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const ls = this.losses.map(v => Math.log10(Math.max(v, 1e-8)));
    const lo = Math.min(-2, Math.floor(Math.min(...ls))), hi = Math.max(1, Math.ceil(Math.max(...ls)));
    const n = Math.max(this.maxSteps, ls.length - 1, 1);
    const X = i => pad + (W - 2 * pad) * i / n, Y = v => H - pad - (H - 2 * pad) * (v - lo) / (hi - lo || 1);
    let g = '';
    for (let e = lo; e <= hi; e++) g += `<line x1="${pad}" x2="${W - pad}" y1="${Y(e)}" y2="${Y(e)}" stroke="#1f232b"/>`;
    const pts = ls.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    g += `<polyline points="${pts}" fill="none" stroke="#fbbf24" stroke-width="1.8"/>`;
    ls.forEach((v, i) => { g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2" fill="#fbbf24"/>`; });
    svg.innerHTML = g;
  }
  fit() {
    if (!this.plot) return;
    const c = this.S.c, s = this.start, R = Math.max(Math.abs(s[0] - c[0]), Math.abs(s[1] - c[1]), 2) * 1.15;
    this.plot.fit([[c[0] - R, c[1] - R], [c[0] + R, c[1] + R]], 400);
  }
  hitTest(sx, sy) {
    if (!this.editable) return null;
    const [px, py] = this.plot.toS(...this.start);
    return Math.hypot(px - sx, py - sy) < 14 ? 'S' : null;
  }
  onDrag(handle, wx, wy) { this.start = [Math.round(wx * 10) / 10, Math.round(wy * 10) / 10]; this.reset(); this.emit(); }
  onClick(wx, wy) { if (!this.editable) return; this.start = [Math.round(wx * 10) / 10, Math.round(wy * 10) / 10]; this.reset(); this.emit(); }
  render(P) {
    if (this.el.chart.clientWidth !== this._cw) { this._cw = this.el.chart.clientWidth; this.drawChart(); }
    P.grid(0.6);
    const S = this.S, c = P.ctx;
    /* contour lines: L = level is an ellipse with half-widths √(level/a), √(level/b) */
    LEVELS.forEach((lv, i) => {
      const rx = Math.sqrt(lv / S.a), ry = Math.sqrt(lv / S.b);
      c.save(); c.strokeStyle = `hsla(${210 - i * 14}, 70%, ${62 - i * 2}%, 0.75)`; c.lineWidth = 1.2; c.beginPath();
      for (let t = 0; t <= 96; t++) {
        const th = t / 96 * 2 * Math.PI, [sx, sy] = P.toS(S.c[0] + rx * Math.cos(th), S.c[1] + ry * Math.sin(th));
        if (t) c.lineTo(sx, sy); else c.moveTo(sx, sy);
      }
      c.stroke(); c.restore();
      const [lx, ly] = P.toS(S.c[0] + rx * Math.cos(0.6), S.c[1] + ry * Math.sin(0.6));
      if (lx > 20 && lx < P.W - 40 && ly > 12 && ly < P.H - 12 && rx * P.view.scale > 26) P.textS(String(lv), lx + 3, ly, '#5b616b', 'left', 10);
    });
    P.dot(S.c[0], S.c[1], '#4ade80', 4);
    P.text('min', S.c[0], S.c[1], '#4ade80', 7, 12, 'left', 11);
    /* path */
    const pts = this.path;
    for (let i = 1; i < pts.length; i++) P.seg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], '#fbbf24', 1.8, null, 0.95);
    for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i][0]) < 1e5 && Math.abs(pts[i][1]) < 1e5) P.dot(pts[i][0], pts[i][1], '#fbbf24', 3);
    const w = pts[pts.length - 1];
    if (this.opts.arrow && Math.abs(w[0]) < 1e4 && Math.abs(w[1]) < 1e4) {
      const g = this.grad(w), len = Math.hypot(...g);
      if (len > 1e-9) { const sc = Math.min(3, 0.25 * len) / len; /* arrow length ∝ steepness (capped) */ P.arrow(w[0], w[1], w[0] - g[0] * sc, w[1] - g[1] * sc, '#f472b6', 2); }
    }
    P.textS('horizontal: w₁   vertical: w₂', 10, P.H - 14, '#8a919c', 'left', 11);
    P.dot(this.start[0], this.start[1], '#e7e9ee', 6);
    P.text('S', this.start[0], this.start[1], '#e7e9ee', -9, -11, 'right', 13);
  }
  state() { const k = this.path.length - 1; return { surface: this.sname, lr: this.lr, start: this.start.slice(), steps: k, w: this.path[k].slice(), loss: this.losses[k], status: this.done }; }
  destroy() { this.stop(); super.destroy(); }
}
