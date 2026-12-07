/* PCA widget — a 2-D point cloud with its mean, covariance matrix, principal axes and the 1-D projection onto PC1.
   Drag a point to move it, click an empty spot to add one, "New cloud" draws fresh random points.
   config: { points: [[x, y], …], n: 30, angle: 30 (degrees), ratio: 3 (long/short spread), seed: 1,
             show: { axes: true, proj: true, pc2: true }, editable: true, height, alt } */
import { clamp, num } from './lib/format.js';
import { matHTML } from './lib/frac.js';
import { Base, stageHTML, togglesHTML } from './base.js';

const C_PT = '#7aa2f7', C_PC1 = '#fbbf24', C_PC2 = '#22d3ee', C_MEAN = '#e7e9ee';
const r2 = x => Math.round(x * 100) / 100;

/* seeded random numbers, local to each widget instance */
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* mean, covariance (divide by n), and its eigen-decomposition (symmetric 2×2 → real, perpendicular eigenvectors) */
export function pcaStats(pts) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { const dx = x - mx, dy = y - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
  const a = sxx / n, b = sxy / n, c = syy / n;
  const tr = a + c, disc = Math.sqrt(Math.max(0, ((a - c) / 2) ** 2 + b * b));
  const l1 = tr / 2 + disc, l2 = Math.max(0, tr / 2 - disc);
  let u1;
  if (Math.abs(b) > 1e-12) u1 = [b, l1 - a];
  else u1 = a >= c ? [1, 0] : [0, 1];
  const L = Math.hypot(u1[0], u1[1]);
  u1 = [u1[0] / L, u1[1] / L];
  if (u1[0] < 0 || (Math.abs(u1[0]) < 1e-12 && u1[1] < 0)) u1 = [-u1[0], -u1[1]];
  const u2 = [-u1[1], u1[0]];
  return { n, mean: [mx, my], C: [[a, b], [b, c]], l1, l2, u1, u2, iso: disc < 1e-9 };
}

export class PcaCloudWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-pca');
    this.opts = { axes: true, proj: true, pc2: true, ...(cfg.show || {}) };
    this.angle = isFinite(cfg.angle) ? +cfg.angle : 30;
    this.ratio = isFinite(cfg.ratio) ? clamp(+cfg.ratio, 1, 8) : 3;
    this.nPts = isFinite(cfg.n) ? clamp(Math.round(+cfg.n), 3, 200) : 30;
    this.seed = isFinite(cfg.seed) ? +cfg.seed : 1;
    this.pts = Array.isArray(cfg.points) && cfg.points.length >= 2 ? cfg.points.map(p => [+p[0], +p[1]]) : this.generate();
    const ed = this.editable;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Point cloud</h3>${ed ? '<button type="button" class="mal-btn" data-act="new">New cloud</button>' : ''}</div>
          ${ed ? `<div class="mal-slider"><label>angle</label><input type="range" data-role="angle" min="-90" max="90" step="1" aria-label="direction of the cloud in degrees"><output data-role="anglev"></output></div>
          <div class="mal-slider"><label>shape</label><input type="range" data-role="ratio" min="1" max="6" step="0.1" aria-label="how stretched the cloud is"><output data-role="ratiov"></output></div>
          <div class="mal-muted">Drag a point to move it · click an empty spot to add one<br><button type="button" class="mal-link" data-act="pop">remove the last point</button></div>` : ''}
          ${togglesHTML([['axes', 'principal axes'], ['pc2', 'second axis (PC2)'], ['proj', 'projection onto PC1']], this.opts)}
        </div>
        <div class="mal-card"><h3>What PCA found</h3><div data-role="info"></div></div>
      </div>
      ${stageHTML()}`;
    this.el = { info: this.$('[data-role="info"]'), angle: this.$('[data-role="angle"]'), anglev: this.$('[data-role="anglev"]'), ratio: this.$('[data-role="ratio"]'), ratiov: this.$('[data-role="ratiov"]') };
    if (this.el.angle) {
      this.el.angle.value = this.angle; this.el.ratio.value = this.ratio;
      const upd = () => { this.el.anglev.textContent = `${this.angle}°`; this.el.ratiov.textContent = `${num(r2(this.ratio))}×`; };
      upd();
      this.el.angle.addEventListener('input', () => { this.angle = +this.el.angle.value; upd(); this.pts = this.generate(); this.refresh(); }, this.sig);
      this.el.ratio.addEventListener('input', () => { this.ratio = +this.el.ratio.value; upd(); this.pts = this.generate(); this.refresh(); }, this.sig);
    }
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.act === 'new') { this.seed = (this.seed * 7919 + 13) % 2147483647 || 1; this.pts = this.generate(); this.refresh(); this.fit(); }
      else if (b.dataset.act === 'pop' && this.pts.length > 2) { this.pts.pop(); this.refresh(); }
    }, this.sig);
    this.bindToggles(() => this.plot.request());
    this.plot = this.mountPlot(cfg.view ? { cx: 0, cy: 0, scale: 40, ...cfg.view } : { cx: 0, cy: 0, scale: 40 });
    if (cfg.view) this.fitted = true;
    this.renderInfo();
  }

  /* a Gaussian cloud: spread `ratio` along the angle, 1 across it (Box–Muller), rounded to 0.1 */
  generate() {
    const R = rng(this.seed), t = (this.angle * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const out = [];
    for (let i = 0; i < this.nPts; i++) {
      const u = Math.max(R(), 1e-12), v = R();
      const g1 = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v), g2 = Math.sqrt(-2 * Math.log(u)) * Math.sin(2 * Math.PI * v);
      const a = g1 * this.ratio * 0.9, b = g2 * 0.9;
      out.push([Math.round((a * c - b * s) * 10) / 10, Math.round((a * s + b * c) * 10) / 10]);
    }
    return out;
  }
  state() { return { points: this.pts.map(p => p.slice()), angle: this.angle, ratio: this.ratio, seed: this.seed, show: { ...this.opts }, stats: pcaStats(this.pts) }; }
  refresh() { this.renderInfo(); this.plot.request(); this.emit(); }

  renderInfo() {
    const S = pcaStats(this.pts);
    if (!S) { this.el.info.innerHTML = '<p class="mal-muted">Add at least 2 points.</p>'; return; }
    const share = S.l1 + S.l2 > 0 ? (100 * S.l1) / (S.l1 + S.l2) : 100;
    const f = x => num(r2(x));
    let h = `<div class="mal-math">n = ${S.n} points\nmean = (${f(S.mean[0])}, ${f(S.mean[1])})</div>`;
    h += `<div class="mal-math">covariance C (divide by n):</div><div class="mal-axb">C = ${matHTML(S.C.map(r => r.map(r2)))}</div>`;
    if (S.iso) h += '<p class="mal-muted">The spread is the same in every direction, so there is no single best axis.</p>';
    else {
      h += `<div class="mal-math"><b style="color:${C_PC1}">PC1</b> = (${f(S.u1[0])}, ${f(S.u1[1])})  variance λ₁ = <b>${f(S.l1)}</b>\n<b style="color:${C_PC2}">PC2</b> = (${f(S.u2[0])}, ${f(S.u2[1])})  variance λ₂ = <b>${f(S.l2)}</b></div>`;
      h += `<p>PC1 keeps <b>${num(Math.round(share))}%</b> of the total variance λ₁ + λ₂ = ${f(S.l1 + S.l2)}.</p>`;
      h += '<p class="mal-muted">PC1 and PC2 are the eigenvectors of C. Projecting every point onto PC1 turns the 2-D cloud into 1-D numbers.</p>';
    }
    this.el.info.innerHTML = h;
  }
  fit() { if (this.plot) this.plot.fit(this.pts, 120); }
  render(P) {
    P.grid();
    const S = pcaStats(this.pts), o = this.opts;
    if (S && !S.iso && o.axes) {
      const [mx, my] = S.mean, B = P.bounds(), far = 2 * Math.hypot(B.xmax - B.xmin, B.ymax - B.ymin);
      P.seg(mx - S.u1[0] * far, my - S.u1[1] * far, mx + S.u1[0] * far, my + S.u1[1] * far, C_PC1, 1.2, [7, 6], 0.55);
      if (o.pc2) P.seg(mx - S.u2[0] * far, my - S.u2[1] * far, mx + S.u2[0] * far, my + S.u2[1] * far, C_PC2, 1.2, [7, 6], 0.45);
      const s1 = 2 * Math.sqrt(S.l1), s2 = 2 * Math.sqrt(S.l2);
      P.arrow(mx, my, mx + S.u1[0] * s1, my + S.u1[1] * s1, C_PC1, 2.6);
      P.text('PC1', mx + S.u1[0] * s1, my + S.u1[1] * s1, C_PC1, 8, -10);
      if (o.pc2 && s2 > 1e-6) {
        P.arrow(mx, my, mx + S.u2[0] * s2, my + S.u2[1] * s2, C_PC2, 2.2);
        P.text('PC2', mx + S.u2[0] * s2, my + S.u2[1] * s2, C_PC2, 8, -10);
      }
    }
    if (S && !S.iso && o.proj) {
      const [mx, my] = S.mean;
      for (const [x, y] of this.pts) {
        const t = (x - mx) * S.u1[0] + (y - my) * S.u1[1], px = mx + t * S.u1[0], py = my + t * S.u1[1];
        P.seg(x, y, px, py, '#8a919c', 1, [3, 4], 0.6);
        P.dot(px, py, C_PC1, 3);
      }
    }
    for (const [x, y] of this.pts) P.dot(x, y, C_PT, 4.5);
    if (S) { P.dot(S.mean[0], S.mean[1], C_MEAN, 5, true); P.text('mean', S.mean[0], S.mean[1], '#8a919c', 8, 14, 'left', 11); }
    const h = P.hover;
    if (h && !P.drag && S) {
      const i = this.hitTest(h.sx, h.sy);
      if (i) {
        const [x, y] = this.pts[i.i], t = (x - S.mean[0]) * S.u1[0] + (y - S.mean[1]) * S.u1[1];
        P.tooltip(h.sx, h.sy, [`point (${num(r2(x))}, ${num(r2(y))})`, S.iso ? '' : `1-D value on PC1: ${num(r2(t))}`, { t: this.editable ? 'drag to move it' : '', c: '#6b717c' }]);
      }
    }
  }
  hitTest(sx, sy) {
    for (let i = this.pts.length - 1; i >= 0; i--) {
      const [a, b] = this.plot.toS(this.pts[i][0], this.pts[i][1]);
      if (Math.hypot(a - sx, b - sy) < 9) return { i };
    }
    return null;
  }
  onDrag(hd, wx, wy) {
    if (!this.editable) return;
    this.pts[hd.i] = [Math.round(wx * 10) / 10, Math.round(wy * 10) / 10];
    this.renderInfo(); this.plot.request();
  }
  onDragEnd() { this.emit(); }
  onClick(wx, wy) {
    if (!this.editable || this.pts.length >= 300) return;
    this.pts.push([Math.round(wx * 10) / 10, Math.round(wy * 10) / 10]);
    this.refresh();
  }
}
