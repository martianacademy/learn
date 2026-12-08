/* Matrix widget — a 2×2 matrix as a transformation: grid, basis vectors, det area, eigenvectors,
   inverse, A·v, animation I → A, draggable î / ĵ / v. Port of reference/lab/matrix.js (MatTab). */
import { EPS, COLORS, clamp, esc, hexA, num, par, prod, polyStr } from './lib/format.js';
import { constEval } from './lib/parse.js';
import { lineSegInView } from './lib/geom.js';
import { matHTML } from './lib/frac.js';
import { parseGraphItem } from './lib/linsys.js';
import { eig2, niceDir } from './lib/vecmath.js';
import { Base, stageHTML, togglesHTML, reducedMotion } from './base.js';

const CI = '#4ade80', CJ = '#f472b6';
export const MPRESETS = [
  ['Identity', ['1', '0', '0', '1']],
  ['Scale ×2', ['2', '0', '0', '2']],
  ['Stretch x, squish y', ['2', '0', '0', '0.5']],
  ['Rotate 90°', ['0', '-1', '1', '0']],
  ['Rotate θ', null],
  ['Shear', ['1', '1', '0', '1']],
  ['Reflect (x-axis)', ['1', '0', '0', '-1']],
  ['Reflect (y = x)', ['0', '1', '1', '0']],
  ['Project on x-axis', ['1', '0', '0', '0']],
  ['Squish to line', ['1', '2', '0.5', '1']],
  ['Eigen demo', ['2', '1', '1', '2']],
];
const LEARN = `
  <details class="mal-card mal-learn" open>
    <summary>Understand the idea</summary>
    <p><b>A matrix is a machine:</b> a vector goes in, a new vector comes out. "Linear" means: grid lines stay straight, stay parallel, stay evenly spaced, and the origin does not move.</p>
    <ul>
      <li>The <b>columns</b> tell where <span style="color:${CI}">î = (1, 0)</span> and <span style="color:${CJ}">ĵ = (0, 1)</span> land. Everything else follows from them: <code>A·(x, y) = x·col1 + y·col2</code>.</li>
      <li><b>det</b> = how many times areas grow. Negative → the plane is flipped (mirrored). 0 → the plane is squashed into a line → no inverse.</li>
      <li>An <b>eigenvector</b> is a direction that stays the same after the transformation; it is only stretched λ times. Try "Eigen demo" and "Shear".</li>
      <li>Turn on <b>lines from the Lines tab</b>: after the transformation, a line is still a line.</li>
    </ul>
    <p>Try: drag the tip of î or ĵ (at t = 1) and watch det and the eigenvectors change.</p>
  </details>`;

export class MatrixWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-matrix');
    this.m = Array.isArray(cfg.m) && cfg.m.length === 4 ? cfg.m.map(String) : ['2', '1', '1', '2'];
    this.A = [2, 1, 1, 2]; this.err = null;
    this.t = isFinite(cfg.t) ? clamp(+cfg.t, 0, 1) : 1;
    this.theta = isFinite(cfg.theta) ? +cfg.theta : 30;
    this.v = Array.isArray(cfg.v) && cfg.v.length === 2 ? cfg.v.map(Number) : [2, -1];
    this.anim = 0;
    this.fitted = true; // like the reference: a fixed starting view that shows î, ĵ and the unit square (⤢ fits)
    this.opts = { grid: true, square: true, eig: true, vec: true, lines: false, ...(cfg.show || {}) };
    // lines to transform: playground → the graph tab's lines; embedded → config.lines (equation strings)
    this.ownLines = (Array.isArray(cfg.lines) ? cfg.lines : []).map((text, i) => {
      try { const it = parseGraphItem(String(text)); if (it.kind === 'line') return { ...it, label: `L${i + 1}`, color: COLORS[i % COLORS.length] }; console.warn(`matrix widget: config.lines "${text}" is not a straight line — skipped`); } catch (e) { console.warn(`matrix widget: config.lines "${text}": ${e.message} — skipped`); }
      return null;
    }).filter(Boolean);
    const hasLines = !!host.getLines || this.ownLines.length > 0;
    const showPresets = this.full || cfg.presets === true;
    const ro = this.editable ? '' : ' readonly';
    const toggles = [['grid', 'transformed grid'], ['square', 'unit square (det)'], ['eig', 'eigenvectors'], ['vec', 'vector v']];
    if (hasLines) toggles.push(['lines', host.getLines ? 'lines from the Lines tab' : 'lines']);

    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          ${this.full ? '<h3>Matrix A (2 × 2)</h3>' : ''}
          <div class="mal-row" style="gap:14px">
            <div class="mal-mgrid">${[0, 1, 2, 3].map(i => `<input type="text" data-m="${i}" style="color:${i % 2 ? CJ : CI}" aria-label="row ${(i >> 1) + 1}, column ${(i % 2) + 1}" spellcheck="false"${ro}>`).join('')}</div>
            <div class="mal-muted">Column 1 = where <span style="color:${CI}">î</span> lands<br>Column 2 = where <span style="color:${CJ}">ĵ</span> lands${this.editable ? '<br><code>1/2</code>, <code>cos(30)</code> work too' : ''}</div>
          </div>
          <div class="mal-err" data-role="err"></div>
          ${showPresets && this.editable ? `<div class="mal-chips">${MPRESETS.map((p, i) => `<button type="button" class="mal-chip" data-preset="${i}">${esc(p[0])}</button>`).join('')}</div>` : ''}
          ${this.full ? `<div class="mal-slider" style="margin-top:10px"><label>θ</label><input type="range" data-role="theta" min="-180" max="180" step="1" aria-label="rotation angle"><output data-role="thetav"></output></div>
          <div class="mal-muted">θ slider = rotation matrix [cos θ, −sin θ; sin θ, cos θ]</div>` : ''}
        </div>
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Animation: I → A</h3><button type="button" class="mal-btn" data-act="play">▶ Play</button></div>
          <div class="mal-slider"><label>t</label><input type="range" data-role="t" min="0" max="1" step="0.01" aria-label="animation time t"><output data-role="tv"></output></div>
          <div class="mal-muted">t = 0: nothing has changed (identity) · t = 1: the full A is applied.</div>
          ${togglesHTML(toggles, this.opts)}
        </div>
        <div class="mal-card"><h3>What happened?</h3><div data-role="info"></div></div>
        ${this.full ? LEARN : ''}
      </div>
      ${stageHTML()}`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = { m: [0, 1, 2, 3].map(i => this.$(`[data-m="${i}"]`)), err: r('err'), t: r('t'), tv: r('tv'), theta: r('theta'), thetav: r('thetav'), info: r('info') };
    this.bind();
    this.el.m.forEach((inp, i) => (inp.value = this.m[i]));
    this.setT(this.t);
    this.parseM();
    this.plot = this.mountPlot(cfg.view ? { cx: 0.8, cy: 0.8, scale: 60, ...cfg.view } : { cx: 0.8, cy: 0.8, scale: 60 });
    this.refresh(false);
  }

  bind() {
    this.el.m.forEach((inp, i) => inp.addEventListener('input', () => { this.m[i] = inp.value; this.parseM(); this.refresh(); }));
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.act === 'play') this.play();
      else if (b.dataset.preset !== undefined) {
        const p = MPRESETS[+b.dataset.preset];
        this.setMatrix(p[1] || this.rotStrs());
        this.play();
      }
    }, this.sig);
    if (this.el.theta) {
      this.el.theta.value = this.theta;
      this.el.thetav.textContent = this.theta + '°';
      this.el.theta.addEventListener('input', () => {
        this.theta = +this.el.theta.value;
        this.el.thetav.textContent = this.theta + '°';
        this.stop(); this.setT(1);
        this.setMatrix(this.rotStrs());
      });
    }
    this.el.t.addEventListener('input', () => { this.stop(); this.setT(+this.el.t.value); this.plot.request(); this.emit(); });
    this.bindToggles(() => this.plot.request());
  }
  state() {
    const st = { m: this.m.slice(), t: this.t, theta: this.theta, v: this.v.slice(), show: { ...this.opts } };
    if (this.full && this.plot) st.view = { ...this.plot.view };
    return st;
  }
  destroy() { this.stop(); super.destroy(); }

  rotStrs() { const t = this.theta; return [`cos(${t})`, `-sin(${t})`, `sin(${t})`, `cos(${t})`]; }
  setT(t) { this.t = t; this.el.t.value = t; this.el.tv.textContent = t.toFixed(2); }
  setMatrix(strs) {
    this.m = strs.map(String);
    this.el.m.forEach((inp, i) => (inp.value = this.m[i]));
    this.parseM(); this.refresh();
  }
  parseM() {
    try { this.A = this.m.map(s => constEval(s)); this.err = null; } catch (e) { this.err = e.message; }
  }
  refresh(emit = true) {
    this.el.err.textContent = this.err || '';
    this.renderInfo();
    if (this.plot) this.plot.request();
    if (emit) this.emit();
  }
  /* matrix at animation time t: (1 − t)·I + t·A */
  Mt() { const [a, b, c, d] = this.A, t = this.t; return [1 + t * (a - 1), t * b, t * c, 1 + t * (d - 1)]; }
  stop() { cancelAnimationFrame(this.anim); this.anim = 0; }
  play() {
    this.stop();
    if (reducedMotion()) { this.setT(this.t > 0.99 ? 0 : 1); this.plot.request(); this.emit(); return; }
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const u = clamp((now - t0) / dur, 0, 1);
      this.setT(u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      this.plot.request();
      if (u < 1) this.anim = requestAnimationFrame(step); else { this.anim = 0; this.emit(); }
    };
    this.anim = requestAnimationFrame(step);
  }

  renderInfo() {
    if (this.err) { this.el.info.innerHTML = `<span class="mal-errtxt">${esc(this.err)}</span>`; return; }
    const [a, b, c, d] = this.A, det = a * d - b * c, tr = a + d, E = eig2(this.A), [vx, vy] = this.v;
    const zero = Math.abs(det) < 1e-9;
    let h = `<div class="mal-axb">A = ${matHTML([[a, b], [c, d]])}</div>`;
    h += `<div class="mal-math">î = (1, 0) → <b style="color:${CI}">(${num(a)}, ${num(c)})</b>   ← column 1\nĵ = (0, 1) → <b style="color:${CJ}">(${num(b)}, ${num(d)})</b>   ← column 2</div>`;
    h += `<div class="mal-math">det(A) = ad − bc = ${prod(a, d)} − ${prod(b, c)} = <b>${num(det)}</b></div>`;
    h += zero
      ? '<p class="mal-bad">det = 0: the area became zero — the whole plane is squashed onto a line (or a point). Information is lost, so there is no inverse.</p>'
      : det < 0
        ? `<p class="mal-warn">Every area is scaled ${num(-det)}× and the plane is <b>flipped</b> (mirrored): î and ĵ swapped their order, so det is negative.</p>`
        : `<p>Every area is scaled <b>${num(det)}×</b> (the unit square becomes a parallelogram of area ${num(det)}).</p>`;
    const Av = [a * vx + b * vy, c * vx + d * vy];
    h += `<div class="mal-math">v = (${num(vx)}, ${num(vy)})   (drag it on the graph)\nA·v = ${par(num(vx))}·(${num(a)}, ${num(c)}) + ${par(num(vy))}·(${num(b)}, ${num(d)})\n    = <b>(${num(Av[0])}, ${num(Av[1])})</b></div>`;
    h += '<p class="mal-muted">A·v = x·(column 1) + y·(column 2): this is what matrix multiplication really means.</p>';
    h += `<div class="mal-math">trace = a + d = ${num(tr)}\nEigenvalues: det(A − λI) = 0\n  ${polyStr([[1, 'λ²'], [-tr, 'λ'], [det, '']])} = 0\n`;
    if (E.complex) {
      h += `  λ = ${num(E.re)} ± ${num(E.im)}i  (complex)</div><p>No real eigenvector: every direction gets turned (like a rotation).</p>`;
    } else {
      h += `  λ₁ = <b>${num(E.l1)}</b>,  λ₂ = <b>${num(E.l2)}</b>\n  (λ₁ + λ₂ = trace, λ₁·λ₂ = det)</div>`;
      if (E.scalar) h += `<p>A = ${num(E.l1)}·I → every vector is an eigenvector; all are scaled ${num(E.l1)}×.</p>`;
      else {
        const dirs = [[E.l1, E.v1], [E.l2, E.v2]].filter(x => x[1]).map(([l, v]) => { const n = niceDir(v); return `λ = ${num(l)} → direction (${num(n[0])}, ${num(n[1])})`; });
        h += `<div class="mal-math">Eigenvectors:\n  ${dirs.join('\n  ')}</div><p class="mal-muted">A vector on these lines (dashed on the graph) is only stretched λ times, not turned${E.v2 ? '' : '. Here there is only one such direction (like a shear)'}.</p>`;
      }
    }
    if (zero) {
      const rank = [a, b, c, d].some(x => Math.abs(x) > EPS) ? 1 : 0;
      h += `<p class="mal-bad">A⁻¹ does not exist (det = 0) · rank = ${rank}</p>`;
    } else {
      h += `<div class="mal-math">A⁻¹ = (1/det)·[d  −b; −c  a]</div><div class="mal-axb">A⁻¹ = ${matHTML([[d / det, -b / det], [-c / det, a / det]])}</div><p class="mal-muted">A⁻¹ undoes the transformation · rank = 2</p>`;
    }
    this.el.info.innerHTML = h;
  }

  fit() {
    if (!this.plot) return;
    const [a, b, c, d] = this.A;
    this.plot.fit([[a, c], [b, d], [a + b, c + d], this.v, [a * this.v[0] + b * this.v[1], c * this.v[0] + d * this.v[1]], [1, 1]], 75);
  }
  linesToShow() { return this.host.getLines ? this.host.getLines() : this.ownLines; }
  render(P) {
    P.grid(this.opts.grid ? 0.45 : 1);
    const M = this.Mt(), ap = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
    const B = P.bounds(), D = M[0] * M[3] - M[1] * M[2], o = this.opts;
    if (o.grid) {
      const g = Math.max(P.step(), 0.25);
      const R = Math.max(...[[B.xmin, B.ymin], [B.xmax, B.ymin], [B.xmin, B.ymax], [B.xmax, B.ymax]].map(([x, y]) => {
        if (Math.abs(D) > 1e-6) return Math.max(Math.abs((M[3] * x - M[1] * y) / D), Math.abs((-M[2] * x + M[0] * y) / D));
        return Math.hypot(x, y);
      }));
      const K = Math.min(Math.ceil(R / g) + 1, 60);
      for (let k = -K; k <= K; k++) {
        const col = k === 0 ? 'rgba(205,212,225,0.6)' : 'rgba(205,212,225,0.16)', w = k === 0 ? 1.5 : 1;
        P.seg(...ap(k * g, -K * g), ...ap(k * g, K * g), col, w);
        P.seg(...ap(-K * g, k * g), ...ap(K * g, k * g), col, w);
      }
    }
    if (o.square) {
      const q = [[0, 0], ap(1, 0), ap(1, 1), ap(0, 1)], neg = D < -1e-12;
      P.poly(q, neg ? 'rgba(248,113,113,0.2)' : 'rgba(251,191,36,0.18)', neg ? '#f87171' : '#fbbf24');
      const cen = ap(0.5, 0.5);
      P.text(`area ${num(Number(D.toFixed(2)))}`, cen[0], cen[1], neg ? '#f87171' : '#fbbf24', 0, 0, 'center', 11);
    }
    if (o.lines) for (const l of this.linesToShow()) {
      const s0 = lineSegInView(l.a, l.b, l.c, B);
      if (s0) P.seg(s0[0][0], s0[0][1], s0[1][0], s0[1][1], hexA(l.color, 0.35), 1.2, [4, 4]);
      if (Math.abs(D) < 1e-9) continue;
      const na = (M[3] * l.a - M[2] * l.b) / D, nb = (-M[1] * l.a + M[0] * l.b) / D; // normal → M^(−T)·n
      const s1 = lineSegInView(na, nb, l.c, B);
      if (s1) {
        P.seg(s1[0][0], s1[0][1], s1[1][0], s1[1][1], l.color, 2.2);
        P.text(`A·${l.label}`, s1[0][0] + (s1[1][0] - s1[0][0]) * 0.85, s1[0][1] + (s1[1][1] - s1[0][1]) * 0.85, l.color, 8, -10);
      }
    }
    if (o.eig && !this.err) {
      const E = eig2(this.A);
      if (!E.complex && !E.scalar) {
        [[E.l1, E.v1, '#a78bfa'], [E.l2, E.v2, '#22d3ee']].forEach(([lam, v, col]) => {
          if (!v) return;
          const s = lineSegInView(-v[1], v[0], 0, B);
          if (s) P.seg(s[0][0], s[0][1], s[1][0], s[1][1], hexA(col, 0.55), 1.3, [7, 6]);
          const e = [v[0] * 1.5, v[1] * 1.5], img = ap(e[0], e[1]);
          P.arrow(0, 0, e[0], e[1], col, 1.6, 0.35);
          P.arrow(0, 0, img[0], img[1], col, 2.2, 0.95);
          P.text(`λ = ${num(lam)}`, img[0], img[1], col, 8, 14, 'left', 11);
        });
      }
    }
    const I = ap(1, 0), J = ap(0, 1);
    P.arrow(0, 0, I[0], I[1], CI, 2.8);
    P.arrow(0, 0, J[0], J[1], CJ, 2.8);
    P.text(`î (${num(Number(I[0].toFixed(3)))}, ${num(Number(I[1].toFixed(3)))})`, I[0], I[1], CI, 8, 14);
    P.text(`ĵ (${num(Number(J[0].toFixed(3)))}, ${num(Number(J[1].toFixed(3)))})`, J[0], J[1], CJ, 8, -12);
    if (o.vec) {
      const [vx, vy] = this.v, Av = ap(vx, vy);
      P.arrow(0, 0, vx, vy, '#e7e9ee', 2, 0.35);
      P.text('v', vx, vy, '#8a919c', 8, -10);
      P.arrow(0, 0, Av[0], Av[1], '#e7e9ee', 2.6);
      P.text(`${this.t < 1 ? 'M(t)' : 'A'}·v (${num(Number(Av[0].toFixed(3)))}, ${num(Number(Av[1].toFixed(3)))})`, Av[0], Av[1], '#e7e9ee', 8, -12);
    }
    const h = P.hover;
    if (h && !P.drag) {
      const hit = this.hitTest(h.sx, h.sy);
      if (hit) {
        P.tooltip(h.sx, h.sy, [hit.k === 'v' ? 'drag v → A·v updates live' : hit.k === 'i' ? 'drag the tip of î → column 1 changes' : 'drag the tip of ĵ → column 2 changes']);
      } else if (!this.err) {
        const inc = P.step() / 10, x = Math.round(h.wx / inc) * inc, y = Math.round(h.wy / inc) * inc, [X, Y] = ap(x, y);
        P.seg(x, y, X, Y, '#8a919c', 1, [3, 4]);
        P.dot(x, y, '#8a919c', 3);
        P.dot(X, Y, '#e7e9ee', 4);
        P.tooltip(h.sx, h.sy, [`p = (${num(x)}, ${num(y)})`, `${this.t < 1 ? 'M(t)' : 'A'}·p = (${num(X)}, ${num(Y)})`, { t: 'this is where the point p lands', c: '#6b717c' }]);
      }
    }
  }
  hitTest(sx, sy) {
    const near = (x, y) => { const [a, b] = this.plot.toS(x, y); return Math.hypot(a - sx, b - sy) < 11; };
    if (this.t === 1 && !this.err && this.editable) {
      if (near(this.A[0], this.A[2])) return { k: 'i' };
      if (near(this.A[1], this.A[3])) return { k: 'j' };
    }
    if (this.opts.vec && near(this.v[0], this.v[1])) return { k: 'v' };
    return null;
  }
  onDrag(hd, wx, wy) {
    const inc = this.plot.step() / (hd.k === 'v' ? 2 : 4), x = Math.round(wx / inc) * inc, y = Math.round(wy / inc) * inc;
    if (hd.k === 'v') { this.v = [x, y]; this.renderInfo(); this.plot.request(); return; }
    const m = this.m.slice();
    if (hd.k === 'i') { m[0] = num(x); m[2] = num(y); } else { m[1] = num(x); m[3] = num(y); }
    this.m = m;
    this.el.m.forEach((inp, i) => (inp.value = m[i]));
    this.parseM(); this.renderInfo(); this.el.err.textContent = this.err || ''; this.plot.request();
  }
  onDragEnd() { this.emit(); }
}
