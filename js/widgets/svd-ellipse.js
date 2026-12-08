/* SVD widget — any 2×2 matrix A = U·Σ·Vᵀ moves the unit circle in three steps: turn (Vᵀ), stretch along the axes (Σ),
   turn again (U). The result is the ellipse A·circle with half-axes σ₁·u₁ and σ₂·u₂.
   config: { m: ['3', '0', '4', '5'], s: 3 (step 0…3), show: { rank1: false }, editable: true, height, alt } */
import { clamp, esc, num } from './lib/format.js';
import { constEval } from './lib/parse.js';
import { matHTML } from './lib/frac.js';
import { Base, stageHTML, togglesHTML, reducedMotion } from './base.js';

const C1 = '#fbbf24', C2 = '#22d3ee', CC = '#7aa2f7';
const r3 = x => Math.round(x * 1000) / 1000;
const STAGES = ['start: the unit circle and v₁, v₂', 'after Vᵀ: turned so v₁, v₂ lie on the axes', 'after Σ: stretched σ₁ along x and σ₂ along y', 'after U: turned again — this is A·circle'];

/* SVD of a 2×2 matrix [a, b, c, d] with V a rotation (det +1); U may include a flip when det A < 0 */
export function svd2([a, b, c, d]) {
  const p = a * a + c * c, q = a * b + c * d, r = b * b + d * d; // AᵀA = [[p, q], [q, r]]
  const disc = Math.sqrt(Math.max(0, ((p - r) / 2) ** 2 + q * q));
  const l1 = (p + r) / 2 + disc, l2 = Math.max(0, (p + r) / 2 - disc);
  let v1 = Math.abs(q) > 1e-12 ? [q, l1 - p] : p >= r ? [1, 0] : [0, 1];
  const L = Math.hypot(...v1);
  v1 = [v1[0] / L, v1[1] / L];
  const v2 = [-v1[1], v1[0]];
  const s1 = Math.sqrt(l1), s2 = Math.sqrt(l2);
  const Av = v => [a * v[0] + b * v[1], c * v[0] + d * v[1]];
  let u1 = s1 > 1e-12 ? Av(v1).map(x => x / s1) : [1, 0];
  let u2 = s2 > 1e-9 * Math.max(1, s1) ? Av(v2).map(x => x / s2) : [-u1[1], u1[0]];
  return { s1, s2, v1, v2, u1, u2, detU: u1[0] * u2[1] - u1[1] * u2[0] };
}

export class SvdEllipseWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-svd');
    this.m = Array.isArray(cfg.m) && cfg.m.length === 4 ? cfg.m.map(String) : ['3', '0', '4', '5'];
    this.A = [3, 0, 4, 5]; this.err = null;
    this.s = isFinite(cfg.s) ? clamp(+cfg.s, 0, 3) : 3;
    this.opts = { rank1: false, ...(cfg.show || {}) };
    this.anim = 0;
    const ro = this.editable ? '' : ' readonly';
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <div class="mal-row" style="gap:14px">
            <div class="mal-mgrid">${[0, 1, 2, 3].map(i => `<input type="text" data-m="${i}" aria-label="row ${(i >> 1) + 1}, column ${(i % 2) + 1}" spellcheck="false"${ro}>`).join('')}</div>
            <div class="mal-muted">Matrix A (2 × 2)${this.editable ? '<br>type any numbers' : ''}</div>
          </div>
          <div class="mal-err" data-role="err"></div>
        </div>
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Step: Vᵀ, then Σ, then U</h3><button type="button" class="mal-btn" data-act="play">▶ Play</button></div>
          <div class="mal-slider"><label>step</label><input type="range" data-role="s" min="0" max="3" step="0.01" aria-label="SVD step from 0 to 3"><output data-role="sv"></output></div>
          <div class="mal-muted" data-role="stage"></div>
          ${togglesHTML([['rank1', 'rank-1 approximation σ₁·u₁·v₁ᵀ']], this.opts)}
        </div>
        <div class="mal-card"><h3>A = U·Σ·Vᵀ</h3><div data-role="info"></div></div>
      </div>
      ${stageHTML()}`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = { m: [0, 1, 2, 3].map(i => this.$(`[data-m="${i}"]`)), err: r('err'), s: r('s'), sv: r('sv'), stage: r('stage'), info: r('info') };
    this.el.m.forEach((inp, i) => {
      inp.value = this.m[i];
      inp.addEventListener('input', () => { this.m[i] = inp.value; this.parse(); this.refresh(); }, this.sig);
    });
    this.el.s.addEventListener('input', () => { this.stop(); this.setS(+this.el.s.value); this.plot.request(); this.emit(); }, this.sig);
    this.root.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.act === 'play') this.play(); }, this.sig);
    this.bindToggles(() => this.plot.request());
    this.setS(this.s);
    this.parse();
    this.plot = this.mountPlot(cfg.view ? { cx: 0, cy: 0, scale: 40, ...cfg.view } : { cx: 0, cy: 0, scale: 40 });
    this.renderInfo();
  }
  state() { return { m: this.m.slice(), s: this.s, show: { ...this.opts }, svd: this.err ? null : svd2(this.A) }; }
  destroy() { this.stop(); super.destroy(); }
  parse() { try { this.A = this.m.map(x => constEval(x)); this.err = null; } catch (e) { this.err = e.message; } }
  refresh() { this.el.err.textContent = this.err || ''; this.renderInfo(); this.plot.request(); this.emit(); }
  setS(s) { this.s = s; this.el.s.value = s; this.el.sv.textContent = s.toFixed(2); this.el.stage.textContent = STAGES[Math.round(s)]; }
  stop() { cancelAnimationFrame(this.anim); this.anim = 0; }
  play() {
    this.stop();
    if (reducedMotion()) { this.setS(this.s >= 2.99 ? 0 : 3); this.plot.request(); this.emit(); return; }
    const t0 = performance.now(), dur = 3600;
    const tick = now => {
      const u = clamp((now - t0) / dur, 0, 1);
      this.setS(3 * u);
      this.plot.request();
      if (u < 1) this.anim = requestAnimationFrame(tick); else { this.anim = 0; this.emit(); }
    };
    this.anim = requestAnimationFrame(tick);
  }
  /* the matrix applied so far at step s ∈ [0, 3] */
  Ms(S) {
    const s = this.s, rot = t => [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)];
    const mul = (X, Y) => [X[0] * Y[0] + X[1] * Y[2], X[0] * Y[1] + X[1] * Y[3], X[2] * Y[0] + X[3] * Y[2], X[2] * Y[1] + X[3] * Y[3]];
    const tv = Math.atan2(S.v1[1], S.v1[0]);
    if (s <= 1) return rot(-tv * s);
    const Vt = rot(-tv);
    const f = Math.min(1, s - 1), Sig = [1 + (S.s1 - 1) * f, 0, 0, 1 + (S.s2 - 1) * f];
    if (s <= 2) return mul(Sig, Vt);
    const g = s - 2, U = [S.u1[0], S.u2[0], S.u1[1], S.u2[1]];
    let Ug;
    if (S.detU > 0) { const tu = Math.atan2(S.u1[1], S.u1[0]); let d = tu; if (d > Math.PI) d -= 2 * Math.PI; Ug = rot(d * g); }
    else Ug = [1 + (U[0] - 1) * g, U[1] * g, U[2] * g, 1 + (U[3] - 1) * g];
    return mul(Ug, mul(Sig, Vt));
  }
  renderInfo() {
    if (this.err) { this.el.info.innerHTML = `<span class="mal-errtxt">${esc(this.err)}</span>`; return; }
    const S = svd2(this.A), [a, b, c, d] = this.A, f = x => num(r3(x));
    let h = `<div class="mal-math"><b style="color:${C1}">σ₁ = ${f(S.s1)}</b>   <b style="color:${C2}">σ₂ = ${f(S.s2)}</b>\nσ₁·σ₂ = ${f(S.s1 * S.s2)} = |det A| = ${f(Math.abs(a * d - b * c))}</div>`;
    h += `<div class="mal-math">v₁ = (${f(S.v1[0])}, ${f(S.v1[1])})  v₂ = (${f(S.v2[0])}, ${f(S.v2[1])})\nu₁ = (${f(S.u1[0])}, ${f(S.u1[1])})  u₂ = (${f(S.u2[0])}, ${f(S.u2[1])})</div>`;
    h += `<div class="mal-axb">Σ = ${matHTML([[r3(S.s1), 0], [0, r3(S.s2)]])}</div>`;
    h += `<p class="mal-muted">A·v₁ = σ₁·u₁ and A·v₂ = σ₂·u₂: the circle's perpendicular directions v₁, v₂ land on the ellipse's axes.${S.detU < 0 ? ' Here det A &lt; 0, so U also flips the plane.' : ''}${S.s2 < 1e-9 * Math.max(1, S.s1) ? ' σ₂ = 0: A squashes the plane onto a line (rank 1).' : ''}</p>`;
    this.el.info.innerHTML = h;
  }
  fit() { if (!this.plot || this.err) return; const S = svd2(this.A), R = Math.max(1.2, S.s1); this.plot.fit([[R, R], [-R, -R]], 140); }
  render(P) {
    P.grid();
    if (this.err) return;
    const S = svd2(this.A), M = this.Ms(S), ap = ([x, y]) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
    const circle = Array.from({ length: 120 }, (_, i) => [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)]);
    P.poly(circle, null, 'rgba(138,145,156,0.55)', [4, 4]);
    P.poly(circle.map(ap), 'rgba(122,162,247,0.10)', CC);
    const e1 = ap(S.v1), e2 = ap(S.v2);
    P.arrow(0, 0, e1[0], e1[1], C1, 2.6);
    P.arrow(0, 0, e2[0], e2[1], C2, 2.4);
    const lab = this.s < 0.5 ? ['v₁', 'v₂'] : this.s > 2.5 ? ['σ₁u₁', 'σ₂u₂'] : ['', ''];
    if (lab[0]) { P.text(lab[0], e1[0], e1[1], C1, 8, -10); P.text(lab[1], e2[0], e2[1], C2, 8, -10); }
    if (this.opts.rank1 && this.s > 2.99) {
      const t = [S.u1[0] * S.s1, S.u1[1] * S.s1];
      P.seg(-t[0], -t[1], t[0], t[1], '#f472b6', 3, null, 0.8);
      P.text('rank 1', -t[0], -t[1], '#f472b6', 8, 14, 'left', 11);
    }
  }
}
