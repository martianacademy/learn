/* Interactive regression trainer widget (Track 7: lessons 7.1, 7.2, 7.3).
   Trains a line or polynomial by gradient descent (or closed-form ridge) on draggable/clickable data points,
   with live w, b, MSE, residual bars, mini loss chart, and optional train/test split + L2 regularization.
   config: { preset: 'linear'|'noisy-line'|'curve', points, testPoints, degree: 1, allowDegree: false,
             allowTest: false, showTest: false, allowL2: false, allowExact: true, lr: 0.05, lambda: 0,
             showResiduals: true, w: 0, b: 0, editable: true, height: 460, alt, onChange } */
import { MONO, clamp, esc, fmt } from './lib/format.js';
import { Base, stageHTML } from './base.js';

const CSS_URL = new URL('./ml-widgets.css', import.meta.url).href;
function ensureMLCSS() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

const LR_STOPS = [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.8];
const L2_STOPS = [0, 0.0001, 0.001, 0.01, 0.05, 0.2, 1];

const PRESETS = {
  linear: {
    train: [[-2.4, -2.5], [-1.7, -1.2], [-1.0, -0.8], [-0.2, 0.9], [0.5, 1.4], [1.2, 3.1], [1.9, 3.6], [2.5, 4.9]],
    test: [[-2.0, -1.9], [-0.6, 0.2], [0.9, 2.2], [2.2, 4.2]],
  },
  'noisy-line': {
    train: [[-2.5, -5.6], [-2.0, -4.3], [-1.5, -4.4], [-1.0, -2.5], [-0.5, -2.3], [0.0, -0.4],
      [0.5, -0.3], [1.0, 1.5], [1.5, 1.6], [2.0, 3.3], [2.5, 3.5]],
    test: [[-2.2, -5.1], [-1.2, -3.5], [-0.2, -1.3], [0.8, 0.7], [1.8, 2.5]],
  },
  curve: {
    // 10 noisy points from sin(pi * x) on [-1, 1] + 14 held-out test points
    train: [[-0.92, -0.05], [-0.74, -0.86], [-0.55, -0.81], [-0.34, -1.04], [-0.15, -0.26],
      [0.08, 0.44], [0.28, 0.62], [0.50, 1.18], [0.71, 0.61], [0.91, 0.46]],
    test: [[-0.96, -0.14], [-0.83, -0.48], [-0.64, -0.95], [-0.45, -1.02], [-0.24, -0.65], [-0.04, -0.18],
      [0.18, 0.56], [0.38, 0.96], [0.59, 0.94], [0.64, 0.88], [0.78, 0.69], [0.85, 0.42], [0.96, 0.10], [-0.08, -0.22]],
  },
};

function nearestIdx(arr, val) {
  let best = 0, bd = Infinity;
  arr.forEach((v, i) => { const d = Math.abs(v - val); if (d < bd) { bd = d; best = i; } });
  return best;
}

/* Gaussian elimination with partial pivoting for small linear systems A·x = b */
function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-14) return new Array(n).fill(0);
    if (piv !== c) [M[c], M[piv]] = [M[piv], M[c]];
    const div = M[c][c];
    for (let j = c; j <= n; j++) M[c][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c];
      if (!f) continue;
      for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
    }
  }
  return M.map(r => r[n]);
}

export class RegressionTrainerWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureMLCSS();
    root.classList.add('mal-reg');
    const preset = PRESETS[cfg.preset] || PRESETS.linear;
    this.initTrain = (cfg.points || preset.train).map(p => [p[0], p[1]]);
    this.initTest = (cfg.testPoints || preset.test).map(p => [p[0], p[1]]);
    this.train = this.initTrain.map(p => [...p]);
    this.test = this.initTest.map(p => [...p]);
    this.initDeg = clamp(Math.round(cfg.degree || 1), 1, 9);
    this.degree = this.initDeg;
    this.allowDegree = !!cfg.allowDegree;
    this.allowTest = !!cfg.allowTest;
    this.allowL2 = !!cfg.allowL2;
    this.allowExact = cfg.allowExact !== false;
    this.initW = Number.isFinite(cfg.w) ? cfg.w : 0;
    this.initB = Number.isFinite(cfg.b) ? cfg.b : 0;
    this.lrIdx = nearestIdx(LR_STOPS, Number.isFinite(cfg.lr) ? cfg.lr : 0.05);
    this.l2Idx = nearestIdx(L2_STOPS, Number.isFinite(cfg.lambda) ? cfg.lambda : 0);
    this.opts = {
      residuals: cfg.showResiduals !== false,
      test: !!cfg.showTest,
    };
    this.running = false;
    this._loopRaf = 0;
    this._lastClickTime = 0;
    this._lastClickIdx = -1;
    this._dragMoved = false;
    this.resetWeights(false);

    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Training</h3>
          <div class="ml-btns">
            <button type="button" class="mal-btn" data-act="step">Step</button>
            <button type="button" class="mal-btn primary" data-act="run">Run</button>
            <button type="button" class="mal-btn" data-act="reset">Reset</button>
            ${this.allowExact ? '<button type="button" class="mal-btn" data-act="exact" title="Jump to closed-form solution">Exact fit</button>' : ''}
          </div>
          <div class="mal-slider" style="margin-top:8px">
            <label title="Learning rate">lr</label>
            <input type="range" data-k="lr" min="0" max="${LR_STOPS.length - 1}" step="1" value="${this.lrIdx}" aria-label="Learning rate">
            <output data-out="lr">${LR_STOPS[this.lrIdx]}</output>
          </div>
          ${this.allowDegree ? `<div class="mal-slider">
            <label title="Polynomial degree">deg</label>
            <input type="range" data-k="deg" min="1" max="9" step="1" value="${this.degree}" aria-label="Polynomial degree">
            <output data-out="deg">${this.degree}</output>
          </div>` : ''}
          ${this.allowL2 ? `<div class="mal-slider">
            <label title="L2 penalty (ridge)">λ</label>
            <input type="range" data-k="l2" min="0" max="${L2_STOPS.length - 1}" step="1" value="${this.l2Idx}" aria-label="L2 regularization">
            <output data-out="l2">${L2_STOPS[this.l2Idx]}</output>
          </div>` : ''}
          <div class="mal-toggles">
            <label><input type="checkbox" data-opt="residuals"${this.opts.residuals ? ' checked' : ''}> Error bars</label>
            ${this.allowTest ? `<label><input type="checkbox" data-opt="test"${this.opts.test ? ' checked' : ''}> Test points</label>` : ''}
          </div>
          <div class="mal-err" data-role="err"></div>
        </div>
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Model &amp; loss</h3><span class="mal-h3note" data-role="step">step 0</span></div>
          <div class="ml-stats" data-role="stats"></div>
          <div class="ml-eq" data-role="eq"></div>
          <div class="ml-spark-wrap"><canvas data-role="spark" aria-label="Loss curve"></canvas></div>
          <div class="ml-legend">
            <span><span class="ml-dot" style="background:#7aa2f7"></span>train MSE</span>
            ${this.allowTest ? '<span data-role="test-leg"><span class="ml-dot" style="background:#fbbf24"></span>test MSE</span>' : ''}
          </div>
          <div class="mal-tip">${this.editable ? 'Drag points to move them. Click empty space to add; double-click a point to remove.' : ''}</div>
        </div>
      </div>
      ${stageHTML()}`;

    this.runBtn = this.$('[data-act="run"]');
    this.errEl = this.$('[data-role="err"]');
    this.stepEl = this.$('[data-role="step"]');
    this.statsEl = this.$('[data-role="stats"]');
    this.eqEl = this.$('[data-role="eq"]');
    this.spark = this.$('[data-role="spark"]');
    this.sparkCtx = this.spark.getContext('2d');
    this.plot = this.mountPlot(cfg.view);
    this.bindControls();
    this.refreshReadout();
    this.plot.request();
  }

  get lr() { return LR_STOPS[this.lrIdx]; }
  get lambda() { return L2_STOPS[this.l2Idx]; }

  xScale() {
    if (this.degree === 1) return 1;
    let mx = 1;
    for (const [x] of this.train) if (Math.abs(x) > mx) mx = Math.abs(x);
    return mx;
  }

  predict(x) {
    const u = x / this.xScale();
    let y = 0, p = 1;
    for (let k = 0; k <= this.degree; k++) { y += this.weights[k] * p; p *= u; }
    return y;
  }

  mseOf(pts) {
    if (!pts.length) return 0;
    let s = 0;
    for (const [x, y] of pts) { const e = this.predict(x) - y; s += e * e; }
    return s / pts.length;
  }

  resetWeights(redraw = true) {
    this.pause();
    this.weights = new Array(this.degree + 1).fill(0);
    if (this.degree === 1) { this.weights[0] = this.initB; this.weights[1] = this.initW; }
    this.stepCount = 0;
    this.history = [{ step: 0, tr: this.mseOf(this.train), te: this.mseOf(this.test) }];
    if (this.errEl) this.errEl.textContent = '';
    if (redraw) { this.refreshReadout(); this.plot?.request(); }
  }

  gdStep() {
    const n = this.train.length;
    if (!n) return false;
    const sc = this.xScale(), d = this.degree, lam = this.lambda, lr = this.lr;
    const g = new Array(d + 1).fill(0);
    for (const [x, y] of this.train) {
      const u = x / sc;
      const err = this.predict(x) - y;
      let p = 1;
      for (let k = 0; k <= d; k++) { g[k] += err * p; p *= u; }
    }
    const factor = 2 / n;
    for (let k = 0; k <= d; k++) {
      let gk = factor * g[k] + (k > 0 ? 2 * lam * this.weights[k] : 0);
      this.weights[k] -= lr * gk;
    }
    this.stepCount++;
    const tr = this.mseOf(this.train), te = this.mseOf(this.test);
    if (!Number.isFinite(tr) || tr > 1e8) {
      this.pause();
      this.errEl.textContent = 'Loss exploded — the learning rate is too high. Lower lr and press Reset.';
      return false;
    }
    this.history.push({ step: this.stepCount, tr, te });
    if (this.history.length > 300) this.history = this.history.filter((_, i) => i % 2 === 0 || i === this.history.length - 1);
    return true;
  }

  fitExact() {
    this.pause();
    this.errEl.textContent = '';
    const n = this.train.length;
    if (!n) return;
    const d = this.degree, m = d + 1, sc = this.xScale(), lam = this.lambda;
    const A = Array.from({ length: m }, () => new Array(m).fill(0));
    const b = new Array(m).fill(0);
    for (const [x, y] of this.train) {
      const u = x / sc;
      const phi = new Array(m);
      phi[0] = 1;
      for (let k = 1; k < m; k++) phi[k] = phi[k - 1] * u;
      for (let i = 0; i < m; i++) {
        b[i] += phi[i] * y;
        for (let j = 0; j < m; j++) A[i][j] += phi[i] * phi[j];
      }
    }
    for (let k = 0; k < m; k++) A[k][k] += (k > 0 ? n * lam : 0) + 1e-10;
    this.weights = solveLinear(A, b);
    this.stepCount++;
    this.history.push({ step: this.stepCount, tr: this.mseOf(this.train), te: this.mseOf(this.test) });
    this.refreshReadout();
    this.plot.request();
    this.emit();
  }

  play() {
    if (this.running) return;
    this.running = true;
    if (this.runBtn) this.runBtn.textContent = 'Pause';
    this.errEl.textContent = '';
    const tick = () => {
      if (!this.running) return;
      const perFrame = this.degree > 1 ? 8 : 3;
      for (let i = 0; i < perFrame; i++) { if (!this.gdStep()) break; }
      this.refreshReadout();
      this.plot.request();
      if (this.running) this._loopRaf = requestAnimationFrame(tick);
    };
    this._loopRaf = requestAnimationFrame(tick);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this._loopRaf); this._loopRaf = 0;
    if (this.runBtn) this.runBtn.textContent = 'Run';
  }

  bindControls() {
    this.$('[data-act="step"]').addEventListener('click', () => {
      this.pause();
      this.gdStep();
      this.refreshReadout();
      this.plot.request();
      this.emit();
    }, this.sig);
    this.runBtn.addEventListener('click', () => { this.running ? this.pause() : this.play(); }, this.sig);
    this.$('[data-act="reset"]').addEventListener('click', () => {
      this.train = this.initTrain.map(p => [...p]);
      this.resetWeights(true);
      this.emit();
    }, this.sig);
    const exactBtn = this.$('[data-act="exact"]');
    if (exactBtn) exactBtn.addEventListener('click', () => this.fitExact(), this.sig);

    const lrIn = this.$('input[data-k="lr"]');
    lrIn.addEventListener('input', () => {
      this.lrIdx = Number(lrIn.value);
      this.$('[data-out="lr"]').textContent = String(this.lr);
      this.emit();
    }, this.sig);
    const degIn = this.$('input[data-k="deg"]');
    if (degIn) degIn.addEventListener('input', () => {
      this.degree = Number(degIn.value);
      this.$('[data-out="deg"]').textContent = String(this.degree);
      this.resetWeights(true);
      this.emit();
    }, this.sig);
    const l2In = this.$('input[data-k="l2"]');
    if (l2In) l2In.addEventListener('input', () => {
      this.l2Idx = Number(l2In.value);
      this.$('[data-out="l2"]').textContent = String(this.lambda);
      if (this.stepCount > 0 && !this.running) { this.refreshReadout(); this.plot.request(); }
      this.emit();
    }, this.sig);
    this.bindToggles(() => { this.refreshReadout(); this.plot.request(); });
  }

  refreshReadout() {
    if (!this.statsEl) return;
    const tr = this.mseOf(this.train), te = this.mseOf(this.test);
    this.stepEl.textContent = `step ${this.stepCount}`;
    const rows = [];
    if (this.degree === 1) {
      rows.push(['w (slope)', fmt(this.weights[1], 3), '']);
      rows.push(['b (intercept)', fmt(this.weights[0], 3), '']);
    } else {
      const maxW = Math.max(...this.weights.slice(1).map(Math.abs));
      rows.push(['degree', String(this.degree), '']);
      rows.push(['max |w|', fmt(maxW, 2), maxW > 20 ? 'warn' : '']);
    }
    rows.push(['Train MSE', fmt(tr, 4), tr < 0.25 ? 'ok' : '']);
    if (this.allowTest && this.opts.test) {
      const cls = te > tr * 3 && te > 0.4 ? 'bad' : te < 0.25 ? 'ok' : 'warn';
      rows.push(['Test MSE', fmt(te, 4), cls]);
    }
    this.statsEl.innerHTML = rows.map(([k, v, c]) => `<span class="ml-k">${esc(k)}</span><span class="ml-v ${c}">${esc(v)}</span>`).join('');
    if (this.degree === 1) {
      const b = this.weights[0], w = this.weights[1];
      const sign = b < 0 ? ' − ' : ' + ';
      this.eqEl.textContent = `ŷ = ${fmt(w, 3)}·x${sign}${fmt(Math.abs(b), 3)}`;
    } else {
      this.eqEl.textContent = `degree-${this.degree} polynomial (${this.degree + 1} params${this.lambda > 0 ? `, λ=${this.lambda}` : ''})`;
    }
    const leg = this.$('[data-role="test-leg"]');
    if (leg) leg.hidden = !this.opts.test;
    this.drawSpark();
  }

  drawSpark() {
    const cv = this.spark;
    if (!cv) return;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = this.sparkCtx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const hist = this.history;
    if (!hist.length) return;
    const showTe = this.allowTest && this.opts.test;
    let ymax = 0.05;
    for (const h of hist) {
      if (Number.isFinite(h.tr)) ymax = Math.max(ymax, h.tr);
      if (showTe && Number.isFinite(h.te)) ymax = Math.max(ymax, Math.min(h.te, ymax * 6 + 5));
    }
    const padL = 6, padR = 6, padT = 8, padB = 8;
    const pw = W - padL - padR, ph = H - padT - padB;
    const sx = i => padL + (hist.length === 1 ? pw * 0.5 : (i / (hist.length - 1)) * pw);
    const sy = v => padT + (1 - clamp(v / ymax, 0, 1)) * ph;
    const drawLine = (key, color) => {
      c.strokeStyle = color; c.lineWidth = 1.8; c.beginPath();
      hist.forEach((h, i) => { const x = sx(i), y = sy(h[key]); i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.stroke();
    };
    if (showTe) drawLine('te', '#fbbf24');
    drawLine('tr', '#7aa2f7');
    c.fillStyle = '#6b717c'; c.font = `10px ${MONO}`; c.textAlign = 'right'; c.textBaseline = 'top';
    c.fillText(`max ${fmt(ymax, 2)}`, W - 6, 3);
  }

  /* ---- Plot callbacks ---- */
  fit() {
    if (!this.plot || !this.plot.W) return;
    const pts = this.opts.test ? this.train.concat(this.test) : this.train;
    if (!pts.length) { this.plot.fit([[-3, -3], [3, 3]]); return; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const w = Math.max(x1 - x0, 1.6), h = Math.max(y1 - y0, 1.6);
    this.plot.view.cx = (x0 + x1) / 2;
    this.plot.view.cy = (y0 + y1) / 2;
    this.plot.view.scale = clamp(Math.min(this.plot.W / (w * 1.35), this.plot.H / (h * 1.35)), 0.5, 240);
    this.plot.request();
  }

  hitTest(sx, sy) {
    if (!this.editable) return null;
    let best = -1, bd = 13;
    this.train.forEach(([x, y], i) => {
      const [px, py] = this.plot.toS(x, y);
      const d = Math.hypot(px - sx, py - sy);
      if (d < bd) { bd = d; best = i; }
    });
    return best >= 0 ? { idx: best } : null;
  }

  onDrag(h, wx, wy) {
    this._dragMoved = true;
    this.train[h.idx] = [Number(wx.toFixed(2)), Number(wy.toFixed(2))];
    this.refreshReadout();
    this.plot.request();
  }

  onDragEnd(h) {
    // double-click on a dot removes it (if > 2 remain)
    const now = performance.now();
    if (!this._dragMoved && h.idx === this._lastClickIdx && now - this._lastClickTime < 350 && this.train.length > 2) {
      this.train.splice(h.idx, 1);
      this._lastClickIdx = -1;
      this.refreshReadout();
      this.plot.request();
    } else if (!this._dragMoved) {
      this._lastClickIdx = h.idx;
      this._lastClickTime = now;
    } else {
      this._lastClickIdx = -1;
    }
    this._dragMoved = false;
    this.emit();
  }

  onClick(wx, wy) {
    if (!this.editable) return;
    this.train.push([Number(wx.toFixed(2)), Number(wy.toFixed(2))]);
    this.refreshReadout();
    this.plot.request();
    this.emit();
  }

  render(P) {
    P.grid();
    const B = P.bounds();
    // residual error bars
    if (this.opts.residuals) {
      for (const [x, y] of this.train) {
        const yh = this.predict(x);
        if (Number.isFinite(yh)) P.seg(x, y, x, yh, '#f87171', 1.4, [3, 3], 0.75);
      }
    }
    // fitted curve
    const c = P.ctx, steps = 200;
    c.save(); c.strokeStyle = '#7aa2f7'; c.lineWidth = 2.4; c.beginPath();
    let pen = false;
    for (let i = 0; i <= steps; i++) {
      const x = B.xmin + (i / steps) * (B.xmax - B.xmin);
      const y = this.predict(x);
      if (!Number.isFinite(y) || y < B.ymin - (B.ymax - B.ymin) * 4 || y > B.ymax + (B.ymax - B.ymin) * 4) { pen = false; continue; }
      const [sx, sy] = P.toS(x, y);
      pen ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
      pen = true;
    }
    c.stroke(); c.restore();

    // test points (hollow amber circles)
    if (this.allowTest && this.opts.test) {
      for (const [x, y] of this.test) P.dot(x, y, '#fbbf24', 4.5, true);
    }
    // train points (solid light blue dots)
    const hoverIdx = P.hover ? this.hitTest(P.hover.sx, P.hover.sy)?.idx : -1;
    this.train.forEach(([x, y], i) => {
      const [sx, sy] = P.toS(x, y);
      if (i === hoverIdx) P.ring(sx, sy, '#ffffff', 9);
      P.dot(x, y, '#34d399', 5, false);
    });
  }

  state() {
    return {
      step: this.stepCount, degree: this.degree, lr: this.lr, lambda: this.lambda,
      weights: [...this.weights], trainMSE: this.mseOf(this.train), testMSE: this.mseOf(this.test),
      points: this.train.map(p => [...p]),
    };
  }

  destroy() {
    this.pause();
    super.destroy();
  }
}
