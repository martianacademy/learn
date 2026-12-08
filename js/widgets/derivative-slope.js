/* derivative-slope widget (Track 5): a curve y = f(x), a point P you drag along it, a second point Q a gap h
   to the right, the secant line through P and Q with its rise/run, and the tangent line at P (the derivative).
   Config: { fn: 'x^2', fns: ['x^2', '2x+1', 'x^3-3x', 'sin'], a: 1, h: 1, tangent: true, editable, view, height, alt } */
import { esc } from './lib/format.js';
import { Base, stageHTML, reducedMotion } from './base.js';
import { fx, ensureStyle } from './calcprob-common.js';

export const SLOPE_FUNCS = {
  'x^2': { label: 'f(x) = x²', f: x => x * x, df: x => 2 * x, rule: "f′(x) = 2x" },
  '2x+1': { label: 'f(x) = 2x + 1', f: x => 2 * x + 1, df: () => 2, rule: "f′(x) = 2" },
  'x^3-3x': { label: 'f(x) = x³ − 3x', f: x => x ** 3 - 3 * x, df: x => 3 * x * x - 3, rule: "f′(x) = 3x² − 3" },
  '0.5x^2-2x': { label: 'f(x) = 0.5x² − 2x', f: x => 0.5 * x * x - 2 * x, df: x => x - 2, rule: "f′(x) = x − 2" },
  'sin': { label: 'f(x) = sin x', f: Math.sin, df: Math.cos, rule: "f′(x) = cos x" },
};

const C = { curve: '#60a5fa', secant: '#fbbf24', tangent: '#4ade80', point: '#e7e9ee', q: '#f472b6' };

export class DerivativeSlopeWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureStyle();
    root.classList.add('mal-dslope');
    const keys = (Array.isArray(cfg.fns) ? cfg.fns : Object.keys(SLOPE_FUNCS)).filter(k => SLOPE_FUNCS[k]);
    this.keys = keys.length ? keys : ['x^2'];
    this.fn = SLOPE_FUNCS[cfg.fn] ? cfg.fn : this.keys[0];
    this.a = isFinite(cfg.a) ? +cfg.a : 1;
    this.h = isFinite(cfg.h) && +cfg.h !== 0 ? +cfg.h : 1;
    this.opts = { tangent: cfg.tangent !== false };
    this.fitted = !!cfg.view;
    const sel = this.keys.length > 1 && this.editable
      ? `<select data-role="fn" aria-label="function">${this.keys.map(k => `<option value="${esc(k)}"${k === this.fn ? ' selected' : ''}>${esc(SLOPE_FUNCS[k].label)}</option>`).join('')}</select>`
      : `<div class="mal-math">${esc(SLOPE_FUNCS[this.fn].label)}</div>`;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Function</h3>${sel}
          <div class="mal-slider"><label>a</label><input type="range" data-role="a" min="-3" max="3" step="0.05" aria-label="point a"><output data-role="av"></output></div>
          <div class="mal-slider"><label>h</label><input type="range" data-role="h" min="0.01" max="3" step="0.01" aria-label="gap h"><output data-role="hv"></output></div>
          <div class="mcp-btns">
            <button type="button" class="mal-btn" data-act="halve">h ÷ 2</button>
            <button type="button" class="mal-btn" data-act="shrink">Shrink h to 0.01</button>
            <button type="button" class="mal-btn" data-act="reset">h = 1</button>
          </div>
          <div class="mal-toggles"><label><input type="checkbox" data-opt="tangent"> tangent line at P (the derivative)</label></div>
        </div>
        <div class="mal-card">
          <h3>Rise over run</h3>
          <div class="mal-math" data-role="calc"></div>
        </div>
        <div class="mal-muted">Drag P along the curve, or drag Q to change the gap h.</div>
      </div>
      ${stageHTML()}`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = { fn: r('fn'), a: r('a'), av: r('av'), h: r('h'), hv: r('hv'), calc: r('calc') };
    this._anim = 0;
    if (this.el.fn) this.el.fn.addEventListener('change', () => { this.fn = this.el.fn.value; this.fit(); this.refresh(); this.emit(); }, this.sig);
    this.el.a.addEventListener('input', () => { this.stopAnim(); this.a = +this.el.a.value; this.refresh(); this.emit(); }, this.sig);
    this.el.h.addEventListener('input', () => { this.stopAnim(); this.h = +this.el.h.value; this.refresh(); this.emit(); }, this.sig);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      this.stopAnim();
      if (b.dataset.act === 'halve') this.setH(this.h / 2);
      else if (b.dataset.act === 'reset') this.setH(1);
      else if (b.dataset.act === 'shrink') this.shrink();
    }, this.sig);
    this.bindToggles(() => this.refresh());
    this.plot = this.mountPlot(cfg.view ? { ...cfg.view } : undefined);
    this.refresh();
  }
  get F() { return SLOPE_FUNCS[this.fn]; }
  setH(h) {
    const s = h < 0 ? -1 : 1;
    this.h = s * Math.min(3, Math.max(0.001, Math.abs(h)));
    this.refresh(); this.emit();
  }
  shrink() {
    if (reducedMotion()) { this.setH(Math.sign(this.h || 1) * 0.01); return; }
    const tick = () => {
      if (Math.abs(this.h) <= 0.0101) { this._anim = 0; return; }
      this.setH(Math.abs(this.h) * 0.8 > 0.01 ? this.h * 0.8 : Math.sign(this.h) * 0.01);
      this._anim = setTimeout(tick, 90);
    };
    tick();
  }
  stopAnim() { clearTimeout(this._anim); this._anim = 0; }
  refresh() {
    const { a, h, F } = this;
    this.el.a.value = a; this.el.av.textContent = fx(a, 2);
    this.el.h.value = Math.abs(h); this.el.hv.textContent = fx(h, 3);
    const fa = F.f(a), fb = F.f(a + h), rise = fb - fa, slope = rise / h, d = F.df(a);
    this.el.calc.innerHTML =
      `P = (${fx(a, 2)}, ${fx(fa)})\nQ = (${fx(a + h, 3)}, ${fx(fb)})\n` +
      `run  = h = ${fx(h, 3)}\nrise = f(a+h) − f(a) = ${fx(rise)}\n` +
      `<b style="color:${C.secant}">secant slope = rise / run = ${fx(slope)}</b>\n` +
      `<b style="color:${C.tangent}">tangent slope f′(${fx(a, 2)}) = ${fx(d)}</b>\n` +
      `<span class="mal-muted">${esc(F.rule)}   gap between them: ${fx(Math.abs(slope - d), 4)}</span>`;
    if (this.plot) this.plot.request();
  }
  fit() {
    if (!this.plot) return;
    const pts = [];
    for (let x = -3; x <= 3.001; x += 0.5) { const y = this.F.f(x); if (Math.abs(y) < 8) pts.push([x, y]); }
    this.plot.fit(pts, 120);
  }
  hitTest(sx, sy) {
    if (!this.editable) return null;
    const P = this.plot, near = (x, y) => { const [px, py] = P.toS(x, y); return Math.hypot(px - sx, py - sy) < 14; };
    if (near(this.a + this.h, this.F.f(this.a + this.h))) return 'Q';
    if (near(this.a, this.F.f(this.a))) return 'P';
    return null;
  }
  onDrag(handle, wx) {
    this.stopAnim();
    if (handle === 'P') this.a = Math.max(-6, Math.min(6, Math.round(wx * 100) / 100));
    else { let h = wx - this.a; if (Math.abs(h) < 0.001) h = h < 0 ? -0.001 : 0.001; this.h = Math.max(-3, Math.min(3, h)); }
    this.refresh(); this.emit();
  }
  render(P) {
    P.grid();
    const B = P.bounds(), F = this.F, c = P.ctx;
    /* curve */
    c.save(); c.strokeStyle = C.curve; c.lineWidth = 2.2; c.beginPath();
    let pen = false;
    const n = Math.max(200, Math.round(P.W));
    for (let i = 0; i <= n; i++) {
      const x = B.xmin + (B.xmax - B.xmin) * i / n, y = F.f(x);
      const [sx, sy] = P.toS(x, y);
      if (!isFinite(sy) || Math.abs(sy) > 1e5) { pen = false; continue; }
      if (pen) c.lineTo(sx, sy); else { c.moveTo(sx, sy); pen = true; }
    }
    c.stroke(); c.restore();
    const a = this.a, h = this.h, fa = F.f(a), b = a + h, fb = F.f(b), m = (fb - fa) / h;
    const lineAt = (x0, y0, k, color, dash) => P.seg(B.xmin, y0 + k * (B.xmin - x0), B.xmax, y0 + k * (B.xmax - x0), color, 1.8, dash, 0.9);
    if (this.opts.tangent) lineAt(a, fa, F.df(a), C.tangent, [7, 5]);
    lineAt(a, fa, m, C.secant, null);
    /* rise / run triangle */
    P.seg(a, fa, b, fa, C.q, 1.5, [3, 4], 0.9);
    P.seg(b, fa, b, fb, C.q, 1.5, [3, 4], 0.9);
    const [ra] = P.toS((a + b) / 2, fa), [, rb] = P.toS(b, (fa + fb) / 2);
    if (Math.abs(P.toS(b, 0)[0] - P.toS(a, 0)[0]) > 34) {
      P.textS(`run ${fx(h, 2)}`, ra, P.toS(0, fa)[1] + (fb >= fa ? 13 : -13), C.q, 'center', 11);
      P.textS(`rise ${fx(fb - fa, 2)}`, P.toS(b, 0)[0] + (h > 0 ? 8 : -8), rb, C.q, h > 0 ? 'left' : 'right', 11);
    }
    P.dot(b, fb, C.q, 5.5);
    P.text('Q', b, fb, C.q, 9, -11, 'left', 13);
    P.dot(a, fa, C.point, 6);
    P.text('P', a, fa, C.point, -10, -12, 'right', 13);
  }
  state() { return { fn: this.fn, a: this.a, h: this.h, secantSlope: (this.F.f(this.a + this.h) - this.F.f(this.a)) / this.h, derivative: this.F.df(this.a) }; }
  destroy() { this.stopAnim(); super.destroy(); }
}
