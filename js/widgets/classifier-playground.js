/* Interactive 2-D classifier playground (Track 7: lessons 7.4, 7.5, 7.7).
   Compare logistic regression (linear boundary) with a 1-hidden-layer MLP (ReLU / tanh) on four 2-D datasets
   (blobs, moons, circles, XOR) with live training, probability heatmap, decision boundary, loss and accuracy.
   config: { dataset: 'blobs'|'moons'|'circles'|'xor', model: 'logistic'|'mlp', hidden: 8, activation: 'tanh'|'relu',
             lr: 0.4, allowModel: true, allowDataset: true, height: 470, alt, onChange } */
import { MONO, clamp, esc, fmt } from './lib/format.js';
import { Base } from './base.js';
import { makeDataset, createModel, predictProb, evalMetrics, trainStep } from './classifier-math.js';

const CSS_URL = new URL('./ml-widgets.css', import.meta.url).href;
function ensureMLCSS() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

const LR_STOPS = [0.05, 0.1, 0.2, 0.4, 0.6, 1.0, 1.5];
const HIDDEN_OPTS = [2, 4, 8, 12];
const GRID = 68;
const RANGE = 2.5;

function nearestIdx(arr, val) {
  let best = 0, bd = Infinity;
  arr.forEach((v, i) => { const d = Math.abs(v - val); if (d < bd) { bd = d; best = i; } });
  return best;
}

export class ClassifierPlaygroundWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureMLCSS();
    root.classList.add('mal-clf');
    this.dataset = cfg.dataset || 'blobs';
    this.modelKind = cfg.model || 'logistic';
    this.hidden = HIDDEN_OPTS.includes(cfg.hidden) ? cfg.hidden : 8;
    this.activation = cfg.activation === 'relu' ? 'relu' : 'tanh';
    this.lrIdx = nearestIdx(LR_STOPS, Number.isFinite(cfg.lr) ? cfg.lr : 0.4);
    this.allowModel = cfg.allowModel !== false;
    this.allowDataset = cfg.allowDataset !== false;
    this.addClass = 1;
    this.running = false;
    this._loopRaf = 0;
    this._raf = 0;
    this.W = 0; this.H = 0; this.dpr = 1;

    this.off = document.createElement('canvas');
    this.off.width = GRID; this.off.height = GRID;
    this.offCtx = this.off.getContext('2d');
    this.gridProbs = new Float32Array(GRID * GRID);

    this.pts = makeDataset(this.dataset, 42);
    this.resetModel(false);

    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Setup &amp; training</h3>
          ${this.allowDataset ? `<div class="ml-ctrl-row">
            <label>Dataset</label>
            <select data-k="dataset" aria-label="Dataset">
              <option value="blobs"${this.dataset === 'blobs' ? ' selected' : ''}>Two blobs</option>
              <option value="moons"${this.dataset === 'moons' ? ' selected' : ''}>Moons</option>
              <option value="circles"${this.dataset === 'circles' ? ' selected' : ''}>Circles</option>
              <option value="xor"${this.dataset === 'xor' ? ' selected' : ''}>XOR</option>
            </select>
          </div>` : ''}
          ${this.allowModel ? `<div class="ml-ctrl-row">
            <label>Model</label>
            <div class="ml-seg" data-k="model">
              <button type="button" data-v="logistic" class="${this.modelKind === 'logistic' ? 'active' : ''}">Logistic</button>
              <button type="button" data-v="mlp" class="${this.modelKind === 'mlp' ? 'active' : ''}">MLP</button>
            </div>
          </div>` : ''}
          <div data-role="mlp-opts"${this.modelKind === 'mlp' ? '' : ' hidden'}>
            <div class="ml-ctrl-row">
              <label>Hidden</label>
              <div class="ml-seg" data-k="hidden">
                ${HIDDEN_OPTS.map(h => `<button type="button" data-v="${h}" class="${this.hidden === h ? 'active' : ''}">${h}</button>`).join('')}
              </div>
            </div>
            <div class="ml-ctrl-row">
              <label>Activation</label>
              <div class="ml-seg" data-k="act">
                <button type="button" data-v="tanh" class="${this.activation === 'tanh' ? 'active' : ''}">tanh</button>
                <button type="button" data-v="relu" class="${this.activation === 'relu' ? 'active' : ''}">ReLU</button>
              </div>
            </div>
          </div>
          <div class="mal-slider" style="margin-top:6px">
            <label>lr</label>
            <input type="range" data-k="lr" min="0" max="${LR_STOPS.length - 1}" step="1" value="${this.lrIdx}" aria-label="Learning rate">
            <output data-out="lr">${LR_STOPS[this.lrIdx]}</output>
          </div>
          <div class="ml-btns" style="margin-top:8px">
            <button type="button" class="mal-btn" data-act="step">Step</button>
            <button type="button" class="mal-btn primary" data-act="run">Run</button>
            <button type="button" class="mal-btn" data-act="reset">Reset</button>
          </div>
        </div>
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Metrics</h3><span class="mal-h3note" data-role="epoch">epoch 0</span></div>
          <div class="ml-stats" data-role="stats"></div>
          <div class="ml-eq" data-role="eq"></div>
          <div class="ml-spark-wrap"><canvas data-role="spark" aria-label="Loss curve"></canvas></div>
          <div class="ml-legend">
            <span><span class="ml-dot" style="background:#7aa2f7"></span>Class 1</span>
            <span><span class="ml-dot" style="background:#fb923c"></span>Class 0</span>
            <span><span class="ml-dot" style="background:#e7e9ee"></span>p = 0.5</span>
          </div>
          <div class="mal-tip">${this.editable ? 'Click plot to add Class 1 (Shift+click for Class 0).' : ''}</div>
        </div>
      </div>
      <div class="mal-stage"><canvas data-role="main"></canvas><div class="mal-readout" data-role="readout"></div></div>`;

    this.canvas = this.$('canvas[data-role="main"]');
    this.ctx = this.canvas.getContext('2d');
    this.readout = this.$('[data-role="readout"]');
    this.runBtn = this.$('[data-act="run"]');
    this.epochEl = this.$('[data-role="epoch"]');
    this.statsEl = this.$('[data-role="stats"]');
    this.eqEl = this.$('[data-role="eq"]');
    this.mlpBox = this.$('[data-role="mlp-opts"]');
    this.spark = this.$('canvas[data-role="spark"]');
    this.sparkCtx = this.spark.getContext('2d');

    this.bindControls();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas.parentElement);
    this.refreshReadout();
    this.request();
  }

  get lr() { return LR_STOPS[this.lrIdx]; }

  resetModel(redraw = true) {
    this.pause();
    this.model = createModel(this.modelKind, this.hidden, this.activation, 7);
    this.epoch = 0;
    const m = evalMetrics(this.model, this.pts);
    this.history = [m.loss];
    if (redraw) { this.refreshReadout(); this.request(); }
  }

  stepOnce(steps = 1) {
    for (let i = 0; i < steps; i++) {
      trainStep(this.model, this.pts, this.lr);
      this.epoch++;
    }
    const m = evalMetrics(this.model, this.pts);
    this.history.push(m.loss);
    if (this.history.length > 260) this.history = this.history.filter((_, i) => i % 2 === 0 || i === this.history.length - 1);
  }

  play() {
    if (this.running) return;
    this.running = true;
    if (this.runBtn) this.runBtn.textContent = 'Pause';
    const tick = () => {
      if (!this.running) return;
      this.stepOnce(this.modelKind === 'mlp' ? 8 : 4);
      this.refreshReadout();
      this.draw();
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
    const ds = this.$('select[data-k="dataset"]');
    if (ds) ds.addEventListener('change', () => {
      this.dataset = ds.value;
      this.pts = makeDataset(this.dataset, 42);
      this.resetModel(true);
      this.emit();
    }, this.sig);

    const bindSeg = (k, fn) => {
      const box = this.$(`[data-k="${k}"]`);
      if (!box) return;
      box.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        for (const x of box.querySelectorAll('button')) x.classList.toggle('active', x === b);
        fn(b.dataset.v);
        this.emit();
      }, this.sig);
    };
    bindSeg('model', v => {
      this.modelKind = v;
      this.mlpBox.hidden = v !== 'mlp';
      this.resetModel(true);
    });
    bindSeg('hidden', v => { this.hidden = Number(v); this.resetModel(true); });
    bindSeg('act', v => { this.activation = v; this.resetModel(true); });

    const lrIn = this.$('input[data-k="lr"]');
    lrIn.addEventListener('input', () => {
      this.lrIdx = Number(lrIn.value);
      this.$('[data-out="lr"]').textContent = String(this.lr);
      this.emit();
    }, this.sig);

    this.$('[data-act="step"]').addEventListener('click', () => {
      this.pause();
      this.stepOnce(this.modelKind === 'mlp' ? 5 : 1);
      this.refreshReadout();
      this.request();
      this.emit();
    }, this.sig);
    this.runBtn.addEventListener('click', () => { this.running ? this.pause() : this.play(); }, this.sig);
    this.$('[data-act="reset"]').addEventListener('click', () => {
      this.pts = makeDataset(this.dataset, 42);
      this.resetModel(true);
      this.emit();
    }, this.sig);

    const cv = this.canvas;
    const toWorld = e => {
      const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
      const side = Math.min(this.W, this.H), ox = (this.W - side) / 2, oy = (this.H - side) / 2;
      return [((sx - ox) / side * 2 - 1) * RANGE, (1 - (sy - oy) / side * 2) * RANGE];
    };
    cv.addEventListener('pointermove', e => {
      if (!this.W) return;
      const [wx, wy] = toWorld(e);
      if (Math.abs(wx) <= RANGE && Math.abs(wy) <= RANGE) {
        const p = predictProb(this.model, wx, wy);
        this.readout.textContent = `x = (${fmt(wx, 2)}, ${fmt(wy, 2)})   p(y=1) = ${fmt(p, 3)}`;
      } else this.readout.textContent = '';
    }, this.sig);
    cv.addEventListener('pointerleave', () => { this.readout.textContent = ''; }, this.sig);
    cv.addEventListener('click', e => {
      if (!this.editable || !this.W) return;
      const [wx, wy] = toWorld(e);
      if (Math.abs(wx) > RANGE || Math.abs(wy) > RANGE) return;
      this.pts.push([wx, wy, e.shiftKey ? 0 : 1]);
      this.refreshReadout();
      this.request();
      this.emit();
    }, this.sig);
  }

  refreshReadout() {
    const m = evalMetrics(this.model, this.pts);
    this.epochEl.textContent = `epoch ${this.epoch}`;
    const accCls = m.acc >= 0.9 ? 'ok' : m.acc >= 0.7 ? 'warn' : 'bad';
    const rows = [
      ['Log loss', fmt(m.loss, 4), m.loss < 0.2 ? 'ok' : ''],
      ['Accuracy', `${Math.round(m.acc * 100)}% (${m.ok}/${m.total})`, accCls],
    ];
    this.statsEl.innerHTML = rows.map(([k, v, c]) => `<span class="ml-k">${esc(k)}</span><span class="ml-v ${c}">${esc(v)}</span>`).join('');
    if (this.modelKind === 'logistic') {
      const { w, b } = this.model;
      this.eqEl.textContent = `z = ${fmt(w[0], 2)}·x₁ + ${fmt(w[1], 2)}·x₂ + ${fmt(b, 2)}`;
    } else {
      const params = 2 * this.hidden + this.hidden + this.hidden + 1;
      this.eqEl.textContent = `MLP 2 → ${this.hidden} (${this.activation}) → 1 · ${params} params`;
    }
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
    const ymax = Math.max(0.8, ...hist);
    const padL = 6, padR = 6, padT = 8, padB = 8;
    const pw = W - padL - padR, ph = H - padT - padB;
    c.strokeStyle = '#7aa2f7'; c.lineWidth = 1.8; c.beginPath();
    hist.forEach((v, i) => {
      const x = padL + (hist.length === 1 ? pw * 0.5 : (i / (hist.length - 1)) * pw);
      const y = padT + (1 - clamp(v / ymax, 0, 1)) * ph;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
    c.fillStyle = '#6b717c'; c.font = `10px ${MONO}`; c.textAlign = 'right'; c.textBaseline = 'top';
    c.fillText(`loss max ${fmt(ymax, 2)}`, W - 6, 3);
  }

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
    if (!this.W) return;
    const c = this.ctx, W = this.W, H = this.H;
    c.clearRect(0, 0, W, H);
    const side = Math.min(W, H), ox = (W - side) / 2, oy = (H - side) / 2;
    const toS = (x, y) => [ox + ((x / RANGE + 1) / 2) * side, oy + ((1 - y / RANGE) / 2) * side];

    // 1. probability heatmap on offscreen GRID×GRID canvas
    const img = this.offCtx.createImageData(GRID, GRID);
    const data = img.data, gp = this.gridProbs;
    for (let gy = 0; gy < GRID; gy++) {
      const wy = (1 - (gy + 0.5) / GRID * 2) * RANGE;
      for (let gx = 0; gx < GRID; gx++) {
        const wx = ((gx + 0.5) / GRID * 2 - 1) * RANGE;
        const p = predictProb(this.model, wx, wy);
        gp[gy * GRID + gx] = p;
        const idx = (gy * GRID + gx) * 4;
        const conf = Math.min(1, Math.abs(p - 0.5) * 2.1);
        const a = Math.round(conf * 92);
        if (p >= 0.5) { data[idx] = 122; data[idx + 1] = 162; data[idx + 2] = 247; data[idx + 3] = a; }
        else { data[idx] = 251; data[idx + 1] = 146; data[idx + 2] = 60; data[idx + 3] = a; }
      }
    }
    this.offCtx.putImageData(img, 0, 0);
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(this.off, ox, oy, side, side);
    c.restore();

    // 2. subtle axes + border
    const [cx0, cy0] = toS(0, 0);
    c.strokeStyle = 'rgba(138,145,156,0.28)'; c.lineWidth = 1;
    c.beginPath();
    c.moveTo(ox, Math.round(cy0) + 0.5); c.lineTo(ox + side, Math.round(cy0) + 0.5);
    c.moveTo(Math.round(cx0) + 0.5, oy); c.lineTo(Math.round(cx0) + 0.5, oy + side);
    c.stroke();
    c.strokeStyle = '#2a2f38'; c.strokeRect(ox + 0.5, oy + 0.5, side - 1, side - 1);

    // 3. p = 0.5 decision boundary contour
    c.save(); c.beginPath(); c.rect(ox, oy, side, side); c.clip();
    c.strokeStyle = 'rgba(231,233,238,0.92)'; c.lineWidth = 2;
    if (this.modelKind === 'logistic') {
      const [w1, w2] = this.model.w, b = this.model.b;
      if (Math.hypot(w1, w2) > 1e-6) {
        let p1, p2;
        if (Math.abs(w2) >= Math.abs(w1)) {
          p1 = toS(-RANGE, -(w1 * -RANGE + b) / w2);
          p2 = toS(RANGE, -(w1 * RANGE + b) / w2);
        } else {
          p1 = toS(-(w2 * -RANGE + b) / w1, -RANGE);
          p2 = toS(-(w2 * RANGE + b) / w1, RANGE);
        }
        c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke();
      }
    } else {
      // marching-squares contour at p = 0.5
      const step = side / GRID;
      c.beginPath();
      for (let gy = 0; gy < GRID - 1; gy++) {
        for (let gx = 0; gx < GRID - 1; gx++) {
          const v0 = gp[gy * GRID + gx] - 0.5;
          const v1 = gp[gy * GRID + gx + 1] - 0.5;
          const v2 = gp[(gy + 1) * GRID + gx + 1] - 0.5;
          const v3 = gp[(gy + 1) * GRID + gx] - 0.5;
          const pts = [];
          const xL = ox + (gx + 0.5) * step, yT = oy + (gy + 0.5) * step;
          if ((v0 > 0) !== (v1 > 0)) pts.push([xL + (v0 / (v0 - v1)) * step, yT]);
          if ((v1 > 0) !== (v2 > 0)) pts.push([xL + step, yT + (v1 / (v1 - v2)) * step]);
          if ((v2 > 0) !== (v3 > 0)) pts.push([xL + (v3 / (v3 - v2)) * step, yT + step]);
          if ((v3 > 0) !== (v0 > 0)) pts.push([xL, yT + (v0 / (v0 - v3)) * step]);
          if (pts.length >= 2) { c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); }
          if (pts.length === 4) { c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); }
        }
      }
      c.stroke();
    }
    c.restore();

    // 4. data points
    for (const [x, y, lbl] of this.pts) {
      const [sx, sy] = toS(x, y);
      c.beginPath(); c.arc(sx, sy, 4.4, 0, Math.PI * 2);
      c.fillStyle = lbl === 1 ? '#7aa2f7' : '#fb923c';
      c.fill();
      c.lineWidth = 1.4; c.strokeStyle = '#0a0b0d'; c.stroke();
    }
    // axis labels
    c.fillStyle = '#8a919c'; c.font = `11px ${MONO}`;
    c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('x₁', ox + side - 6, cy0 - 4);
    c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('x₂', cx0 + 6, oy + 6);
  }

  state() {
    const m = evalMetrics(this.model, this.pts);
    return { dataset: this.dataset, model: this.modelKind, hidden: this.hidden, activation: this.activation, epoch: this.epoch, loss: m.loss, acc: m.acc };
  }

  destroy() {
    this.pause();
    this.ro.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    super.destroy();
  }
}
