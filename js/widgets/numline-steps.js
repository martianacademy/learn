/* Multi-row number-line step widget (Track 1, lesson 1.1): ideas that need more than one line, walked one step at a
   time — comparing two numbers (with thirds/tenths ticks), equivalent fractions landing on one spot, decimals as
   zooming into tenths/hundredths/thousandths (1/3 never lands), and the mean absolute error as an average of distances.
   The maths (exact fractions) lives in lib/numsteps.js; this file only draws and plays the plans.
   config: { mode: 'compare'|'equiv'|'zoom'|'mae', tabs: false, height, alt, and the mode's fields as strings:
             compare: a, b · equiv: list ('1/2, 2/4, 3/6') · zoom: x · mae: pred, true (comma-separated lists) }
   Theme-aware: canvas colours come from lib/theme.js, side-card colours are CSS tokens. */
import { MONO, clamp, esc } from './lib/format.js';
import { Base, reducedMotion } from './base.js';
import { planCompare, planEquiv, planZoom, planMae } from './lib/numsteps.js';
import { paletteFor, watchTheme } from './lib/theme.js';

const MODES = {
  compare: { tab: '< >', title: 'Which is bigger?', fields: [['a', 'first number', 'a ='], ['b', 'second number', 'b =']], def: { a: '2/3', b: '0.6' },
    tip: 'Numbers like −7, 0.6 or 2/3, between −20 and 20 (bottoms up to 12, up to 2 decimals).', make: v => planCompare(v.a, v.b) },
  equiv: { tab: '1/2 = 2/4', title: 'Same point, different names?', fields: [['list', 'fractions, separated by commas', 'fractions']], def: { list: '1/2, 2/4, 3/6' },
    tip: '2 to 4 fractions separated by commas, like 1/2, 2/4, 3/6 or 2/3, 3/4 (bottoms 1 to 12).', make: v => planEquiv(v.list) },
  zoom: { tab: '0.1', title: 'Zoom in: the decimal digits', fields: [['x', 'a fraction or decimal from 0 to 10', 'x =']], def: { x: '3/4' },
    tip: 'A fraction like 3/4, 1/3 or 1/8 (bottom up to 12), or a decimal like 0.25, from 0 to 10.', make: v => planZoom(v.x) },
  mae: { tab: 'MAE', title: 'Average distance (MAE)', fields: [['pred', 'predictions, separated by commas', 'pred'], ['true', 'true values, separated by commas', 'true']],
    def: { pred: '3.5, -1, 2, 0.25, -4', true: '5, -3, 2, 1, -2.5' },
    tip: 'Up to 6 numbers in each box, separated by commas, between −20 and 20.', make: v => planMae(v.pred, v.true) },
};
const pretty = s => String(s).replace(/-/g, '−');
const TOP = 50; // status text above the rows
const fmt = x => { const r = Math.round(x * 1e6) / 1e6; return String(r).replace('-', '−'); };

export class NumLineStepsWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-numline-steps');
    this.mode = MODES[cfg.mode] ? cfg.mode : 'compare';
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
    this.pal = paletteFor(root);
    this.themeObs = watchTheme(() => { this.pal = paletteFor(this.root); this.draw(); });
    for (const b of this.$$('[data-act]')) b.addEventListener('click', () => this[b.dataset.act](), this.sig);
    for (const b of this.$$('[data-mode]')) b.addEventListener('click', () => this.setMode(b.dataset.mode), this.sig);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas.parentElement);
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
    this.$('[data-role="inputs"]').innerHTML = s.fields.map(([k, label, pre]) =>
      `<label class="mal-row" style="gap:8px;margin:0"><span style="font:13px var(--mono);color:var(--muted);flex:none;min-width:3.2em">${esc(pre)}</span>`
      + `<input type="text" class="grow" data-k="${k}" value="${esc(pretty(v[k]))}" aria-label="${esc(label)}" autocomplete="off" spellcheck="false"${ro}></label>`).join('');
    for (const el of this.$$('[data-k]')) el.addEventListener('input', () => {
      this.vals[this.mode][el.dataset.k] = el.value;
      this.compute(true);
    }, this.sig);
    this.compute(false);
  }

  /* inputs → plan (or a friendly error, keeping the last good picture) */
  compute(emit) {
    const v = this.vals[this.mode];
    let plan;
    try {
      for (const [k, , pre] of this.spec.fields) if (!String(v[k] ?? '').trim()) throw new Error(`Type something in the “${pre.replace(/\s*=$/, '')}” box.`);
      plan = this.spec.make(v);
    } catch (e) {
      this.err.textContent = e.message;
      return;
    }
    this.err.textContent = '';
    this.stop();
    this.plan = plan; this.shown = plan.steps.length; this.t = 0;
    this.cardShown = -1; this.renderCard();
    this.request();
    if (emit) this.emit();
  }

  /* the side card: the answer first, then the reasoning lines revealed so far */
  renderCard() {
    const P = this.plan;
    if (!P || this.cardShown === this.shown) return;
    this.cardShown = this.shown;
    const lines = P.lines.filter(l => l.at < this.shown).map(l => esc(l.t));
    this.out.innerHTML = [`<b style="color:var(--ok)">${esc(P.answer)}</b>`, ...lines].join('<br>');
  }

  /* ---------- playback ---------- */
  get n() { return this.plan ? this.plan.steps.length : 0; }
  stop() { this.playing = false; cancelAnimationFrame(this._anim); this._anim = 0; this.t = 0; this.syncPlay(); }
  syncPlay() { const b = this.$('[data-act="play"]'); if (b) b.textContent = this.playing ? '❚❚ Pause' : '▶ Play'; }
  play() {
    if (!this.plan) return;
    if (this.playing) { this.stop(); this.request(); return; }
    if (reducedMotion() || !this.n) { this.stop(); this.shown = this.n; this.renderCard(); this.request(); return; }
    if (this.shown >= this.n) this.shown = 0;
    this.renderCard();
    this.playing = true; this.t = 0; this.syncPlay();
    const dur = 900;
    let last = 0, wait = this.shown === 0 ? 300 : 0;
    const tick = ts => {
      if (!this.playing) return;
      const dt = last ? Math.min(64, ts - last) : 0; last = ts;
      if (wait > 0) wait -= dt;
      else {
        this.t += dt / dur;
        if (this.t >= 1) { this.t = 0; this.shown++; this.renderCard(); wait = 450; }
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
  resize() {
    const p = this.canvas.parentElement, W = p.clientWidth, H = p.clientHeight;
    if (!W || !H) return;
    this.dpr = window.devicePixelRatio || 1; this.W = W; this.H = H;
    this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.draw();
  }
  request() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }

  /* row r: its axis height on screen, and x → screen x (a small margin inside the drawn line) */
  rowY(r) {
    const n = this.plan.rows.length, top = TOP + 8, bottom = this.H - (this.plan.mode === 'compare' ? 26 : 8), h = (bottom - top) / n;
    return Math.round(top + h * r + h * (n === 1 ? 0.6 : 0.58)) + 0.5;
  }
  toS(r, x) {
    const row = this.plan.rows[r], L = 30, R = this.W - 30, pad = (row.hi - row.lo) * 0.04;
    return L + ((x - row.lo + pad) / (row.hi - row.lo + 2 * pad)) * (R - L);
  }
  get rowGap() { const n = this.plan.rows.length; return (this.H - TOP - 16) / n; }

  draw() {
    if (!this.W || !this.plan) return;
    const c = this.ctx, P = this.plan, K = this.pal;
    c.clearRect(0, 0, this.W, this.H);
    this._boxes = [];
    const moving = this.playing && this.t > 0 && this.shown < this.n;
    let all = (P.base || []).map(pr => [pr, 1]);
    for (let i = 0; i < Math.min(this.shown, this.n); i++) for (const pr of P.steps[i].prims) all.push([pr, 1]);
    if (moving) for (const pr of P.steps[this.shown].prims) all.push([pr, this.t]);
    const visible = new Set(all.filter(([pr]) => pr.k === 'row').map(([pr]) => pr.r));
    // layers: rows, shades and part ticks, zoom funnels and guide lines, braces and signs, dots; labels last
    const order = { row: 0, shade: 1, parts: 1, zoom: 2, vline: 2, brace: 3, sign: 3, note: 3, dot: 4 };
    all.sort((a, b) => order[a[0].k] - order[b[0].k]);
    this._labels = []; this._names = [];
    for (const [pr, t] of all) if (pr.k === 'row' || visible.has(pr.r) || pr.k === 'vline' || pr.k === 'zoom') this.prim(pr, t);
    this.drawNames();
    this.placeLabels();
    if (P.mode === 'compare') {
      c.fillStyle = K.hint; c.textBaseline = 'bottom'; c.font = `11px ${MONO}`;
      c.textAlign = 'left'; c.fillText('← smaller', 16, this.H - 6);
      c.textAlign = 'right'; c.fillText('bigger →', this.W - 16, this.H - 6);
    }
    let msg, col = K.text;
    if (!this.n) msg = P.summary;
    else if (this.shown === 0 && !moving) msg = `${P.startMsg} Press Play or Step.`;
    else if (this.shown < this.n || moving) {
      const i = moving ? this.shown : this.shown - 1;
      msg = `${P.steps[i].say}   (${i + 1}\u00a0of\u00a0${this.n})`; // the counter never breaks across lines
    } else { msg = P.summary; col = K.land; }
    this.status(msg, col);
  }

  color(c) { const K = this.pal; return K[c] || K.text; }

  prim(pr, t) {
    const c = this.ctx, K = this.pal, P = this.plan;
    c.save();
    c.globalAlpha = clamp(t * 1.6, 0, 1);
    if (pr.k === 'row') this.row(pr.r);
    else if (pr.k === 'parts') {
      const row = P.rows[pr.r], y = this.rowY(pr.r), w = this.toS(pr.r, 1 / pr.d) - this.toS(pr.r, 0);
      if (w >= 3) {
        c.strokeStyle = this.color(pr.c); c.lineWidth = 1.2;
        const up = pr.side !== 'down', down = pr.side !== 'up';
        for (let k = Math.ceil(row.lo * pr.d); k <= row.hi * pr.d + 1e-9; k++) {
          const sx = Math.round(this.toS(pr.r, k / pr.d)) + 0.5;
          c.beginPath(); c.moveTo(sx, up ? y - 8 : y); c.lineTo(sx, down ? y + 8 : y); c.stroke();
        }
      }
    } else if (pr.k === 'shade') {
      const y = this.rowY(pr.r), a = this.toS(pr.r, pr.x1), b0 = this.toS(pr.r, pr.x2), b = a + (b0 - a) * clamp(t * 1.2, 0, 1);
      c.globalAlpha = 1;
      c.fillStyle = pr.c === 'amber' ? K.shadeAmber : pr.c === 'hop' ? K.shadeHop : this.color(pr.c);
      if (pr.c !== 'amber' && pr.c !== 'hop') c.globalAlpha = 0.3;
      c.fillRect(Math.min(a, b), y - 5, Math.abs(b - a), 10);
    } else if (pr.k === 'dot') {
      const y = this.rowY(pr.r), sx = this.toS(pr.r, pr.x), col = this.color(pr.c);
      c.lineWidth = 2;
      if (pr.ring) { c.strokeStyle = col; c.fillStyle = K.startFill; c.beginPath(); c.arc(sx, y, 5.5, 0, Math.PI * 2); c.fill(); c.stroke(); }
      else { c.fillStyle = col; c.beginPath(); c.arc(sx, y, 6, 0, Math.PI * 2); c.fill(); }
      this._boxes.push({ x: sx - 7, y: y - 7, w: 14, h: 14 });
      if (pr.label && t >= 0.5) this._labels.push({ text: pr.label, x: sx, y: pr.lpos === 'down' ? y + 32 : y - 17, color: col, dir: pr.lpos === 'down' ? 1 : -1 });
    } else if (pr.k === 'brace') {
      const y = this.rowY(pr.r) - 13, a = this.toS(pr.r, pr.x1), b = this.toS(pr.r, pr.x2), col = this.color(pr.c);
      c.strokeStyle = col; c.lineWidth = 1.6;
      if (Math.abs(b - a) > 1.5) { c.beginPath(); c.moveTo(a, y + 6); c.lineTo(a, y); c.lineTo(b, y); c.lineTo(b, y + 6); c.stroke(); }
      if (pr.label && t >= 0.5) this._labels.push({ text: pr.label, x: (a + b) / 2, y: y - 9, color: col, dir: -1 });
    } else if (pr.k === 'zoom') {
      const y1 = this.rowY(pr.r1) + 18, y2 = this.rowY(pr.r2) - 22, r2 = P.rows[pr.r2];
      c.strokeStyle = K.hint; c.lineWidth = 1; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(this.toS(pr.r1, pr.x1), y1); c.lineTo(this.toS(pr.r2, r2.lo), y2);
      c.moveTo(this.toS(pr.r1, pr.x2), y1); c.lineTo(this.toS(pr.r2, r2.hi), y2); c.stroke(); c.setLineDash([]);
    } else if (pr.k === 'vline') {
      const sx = Math.round(this.toS(pr.r1, pr.x)) + 0.5, y1 = this.rowY(pr.r1) - 24, y2 = this.rowY(pr.r2) + 10;
      c.strokeStyle = this.color(pr.c); c.lineWidth = 1.5; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(sx, y1); c.lineTo(sx, y2 + (y1 - y2) * (1 - clamp(t * 1.2, 0, 1))); c.stroke(); c.setLineDash([]);
    } else if (pr.k === 'sign') {
      const y = this.rowY(pr.r) - 46, a = this.toS(pr.r, pr.x1), b = this.toS(pr.r, pr.x2), col = this.color(pr.c);
      const x = clamp((a + b) / 2, 30, this.W - 30);
      c.font = `bold 30px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = K.halo; c.strokeText(pr.text, x, y);
      c.fillStyle = col; c.fillText(pr.text, x, y);
      this._boxes.push({ x: x - 14, y: y - 18, w: 28, h: 36 });
    } else if (pr.k === 'note') {
      if (t >= 0.5) this._labels.push({ text: pr.text, x: this.W / 2, y: this.rowY(pr.r) + 34, color: this.color(pr.c), dir: 1 });
    }
    c.restore();
  }

  /* one number line: the axis (arrows when it goes on forever), its name, ticks and tick labels */
  row(r) {
    const c = this.ctx, K = this.pal, row = this.plan.rows[r], y = this.rowY(r);
    const L = this.toS(r, row.lo), R = this.toS(r, row.hi);
    c.strokeStyle = K.axis; c.lineWidth = 1.5;
    if (row.arrows) {
      c.beginPath(); c.moveTo(14, y); c.lineTo(this.W - 14, y); c.stroke();
      c.fillStyle = K.axis;
      for (const [x, dir] of [[this.W - 8, 1], [8, -1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8 * dir, y - 5); c.lineTo(x - 8 * dir, y + 5); c.closePath(); c.fill(); }
    } else { c.beginPath(); c.moveTo(L - 8, y); c.lineTo(R + 8, y); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'top';
    if (row.ticks) {
      // end labels (0.3, 0.4) first; a small digit label that would touch one of them is left out
      c.font = `12px ${MONO}`;
      const ends = row.ticks.filter(tk => !tk.small).map(tk => { const sx = this.toS(r, tk.x), w = c.measureText(tk.text || '').width; return [sx - w / 2 - 4, sx + w / 2 + 4]; });
      for (const tk of row.ticks) {
        const sx = Math.round(this.toS(r, tk.x)) + 0.5, end = !tk.small;
        c.strokeStyle = end ? K.tickZero : K.tickMajor; c.lineWidth = 1;
        c.beginPath(); c.moveTo(sx, y - (end ? 8 : 5)); c.lineTo(sx, y + (end ? 8 : 5)); c.stroke();
        if (!tk.text) continue;
        c.font = `${end ? 12 : 10}px ${MONO}`;
        const hw = c.measureText(tk.text).width / 2;
        if (!end && ends.some(([a, b]) => sx + hw > a && sx - hw < b)) continue;
        c.fillStyle = end ? K.zeroLabel : K.tickLabel; c.fillText(tk.text, sx, y + 10);
      }
    } else {
      const u = this.toS(r, 1) - this.toS(r, 0), every = [1, 2, 5, 10].find(e => e * u >= 26) || 20;
      c.font = `11px ${MONO}`;
      for (let k = Math.ceil(row.lo); k <= row.hi; k++) {
        const major = k % every === 0, sx = Math.round(this.toS(r, k)) + 0.5;
        c.strokeStyle = k === 0 ? K.tickZero : major ? K.tickMajor : K.tickMinor; c.lineWidth = k === 0 ? 1.5 : 1;
        const tl = k === 0 ? 9 : major ? 7 : 3;
        c.beginPath(); c.moveTo(sx, y - tl); c.lineTo(sx, y + tl); c.stroke();
        if (major) { c.fillStyle = k === 0 ? K.zeroLabel : K.tickLabel; c.fillText(fmt(k), sx, y + 11); }
      }
    }
    // the row's name, top left of its row: drawn after everything else in the rows (over dashed zoom lines, with a halo)
    if (row.name) {
      c.font = `11px ${MONO}`;
      const ny = y - Math.min(36, this.rowGap * 0.52), w = c.measureText(row.name).width, x = 12;
      this._names.push([row.name, x, ny]);
      this._boxes.push({ x: x - 2, y: ny - 6, w: w + 4, h: 12 });
    }
  }
  drawNames() {
    const c = this.ctx;
    c.save(); c.font = `11px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo; c.fillStyle = this.pal.moving;
    for (const [t, x, y] of this._names) { c.strokeText(t, x, y); c.fillText(t, x, y); }
    c.restore();
  }

  /* labels with a halo; a label that would cover a dot, a row name or an earlier label tries a little further out,
     then beside its place (so it never drifts into the next row) */
  placeLabels() {
    const c = this.ctx;
    c.save(); c.font = `12px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo;
    const hit = b => this._boxes.some(o => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
    for (const L of this._labels) {
      const w = c.measureText(L.text).width, side = w / 2 + 16;
      const box = (x, y) => ({ x: x - w / 2 - 2, y: y - 7, w: w + 4, h: 14 });
      const fit = x => clamp(x, w / 2 + 6, this.W - w / 2 - 6);
      const tries = [[0, 0], [0, 10 * L.dir], [side, 0], [-side, 0], [side, 10 * L.dir], [-side, 10 * L.dir]].map(([dx, dy]) => [fit(L.x + dx), L.y + dy]);
      const [x, y] = tries.find(([tx, ty]) => !hit(box(tx, ty))) || tries[0];
      this._boxes.push(box(x, y));
      c.strokeText(L.text, x, y); c.fillStyle = L.color; c.fillText(L.text, x, y);
    }
    c.restore();
  }

  status(t, color) {
    const c = this.ctx, max = this.W - 24;
    c.save(); c.font = `13px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
    // wrap at word boundaries into at most 2 lines
    const words = t.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (c.measureText(next).width > max && cur && lines.length < 1) { lines.push(cur); cur = w; } else cur = next;
    }
    lines.push(cur);
    lines.forEach((l, j) => c.fillText(l.trim(), 12, 16 + j * 18, max));
    c.restore();
  }

  destroy() {
    this.themeObs.disconnect();
    this.stop();
    this.ro.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    super.destroy();
  }
}
