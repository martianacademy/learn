/* Number-line operations widget (Track 1, lesson 1.1): shows + − × ÷, fractions and adding fractions as hops on a
   number line — how many hops, which direction, where it lands. The maths (exact) lives in lib/numops.js.
   config: { mode: 'addsub'|'mul'|'div'|'frac'|'fracadd'|'dist'|'pattern', tabs: false, min, max, height, alt,
             addsub: a, op ('+'|'-'), b · mul: a, n · div: a, b · frac: n, d · fracadd: x ('1/2'), op, y ('1/3') ·
             dist: a, b (|a − b|, steps counted from b to a; b = 0 shows |a|) · pattern: a (a·3, a·2, … a·(−3)) }
   min/max (addsub, mul, div, dist, pattern): every number on the hop path must stay inside; frac modes use the 1..12 / −24..24 limits.
   Theme-aware: canvas colours come from lib/theme.js, side-card colours are CSS tokens. */
import { MONO, clamp, esc } from './lib/format.js';
import { Base, reducedMotion } from './base.js';
import { parseSimple } from './numberline.js';
import { planAddSub, planMul, planDiv, planFrac, planFracAdd, planDist, planPattern, fracParts, show, planPoints } from './lib/numops.js';
import { paletteFor, watchTheme } from './lib/theme.js';
const MAX_HOPS = 60;
/* per mode: tab name, input fields [key, aria label, width] with the sign between them, defaults, range, tip */
const MODES = {
  addsub: { tab: '+ −', title: 'Add and subtract', fields: [['a', 'start number'], ['op'], ['b', 'how much to add or subtract']], def: { a: '-3', op: '+', b: '5' }, min: -20, max: 20,
    tip: 'Type numbers such as −3, 2.5 or 3/4, and pick + or −.' },
  mul: { tab: '×', title: 'Multiply', fields: [['a', 'jump size'], ['×'], ['n', 'how many times (a whole number)']], def: { a: '-3', n: '4' }, min: -40, max: 40,
    tip: 'Left box: the jump size. Right box: how many times (a whole number, can be negative).' },
  div: { tab: '÷', title: 'Divide', fields: [['a', 'number to reach'], ['÷'], ['b', 'jump size']], def: { a: '12', b: '-3' }, min: -40, max: 40,
    tip: 'Left box: the number to reach. Right box: the size of one jump.' },
  frac: { tab: 'n/d', title: 'A fraction', fields: [['n', 'top number (numerator)'], ['/'], ['d', 'bottom number (denominator)']], def: { n: '3', d: '4' },
    tip: 'Top: how many parts (−24 to 24). Bottom: how many equal parts in each 1 (1 to 12).' },
  fracadd: { tab: '½ + ⅓', title: 'Add fractions', fields: [['x', 'first fraction'], ['op'], ['y', 'second fraction']], def: { x: '1/2', op: '+', y: '1/3' },
    tip: 'Type fractions like 1/2 or −3/4 (bottoms from 1 to 12).' },
  dist: { tab: '|a − b|', title: 'Distance |a − b|', fields: [['a', 'number a'], ['−'], ['b', 'number b']], def: { a: '-3', b: '4' }, min: -20, max: 20,
    tip: 'Two numbers like −3 and 4. Put b = 0 to see the absolute value |a|.' },
  pattern: { tab: '·(−1)', title: 'Why minus times minus is plus', fields: [['a', 'number to multiply'], ['· 3 … −3']], def: { a: '-3' }, min: -40, max: 40,
    tip: 'A number like −3, 2 or −0.5 (not 0, from −12 to 12).' },
};
const minus = s => String(s).replace(/−/g, '-');

export class NumberLineOpsWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-numline-ops');
    this.mode = MODES[cfg.mode] ? cfg.mode : 'addsub';
    this.vals = {};
    for (const [m, spec] of Object.entries(MODES)) {
      this.vals[m] = { ...spec.def };
      if (m === this.mode) for (const k of Object.keys(spec.def)) if (cfg[k] !== undefined) this.vals[m][k] = minus(cfg[k]);
    }
    this.plan = null; this.shown = 0; this.t = 0; this.playing = false;
    root.innerHTML = `
      <div class="mal-side">
        ${cfg.tabs ? `<div class="mal-row" data-role="tabs" style="flex-wrap:wrap;gap:6px">${Object.entries(MODES).map(([m, s]) =>
          `<button type="button" class="mal-btn" data-mode="${m}" title="${esc(s.title)}" aria-label="${esc(s.title)}">${esc(s.tab)}</button>`).join('')}</div>` : ''}
        <div class="mal-card">
          <h3 data-role="title"></h3>
          <div class="mal-row" data-role="inputs"></div>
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
  get range() {
    const s = this.spec;
    const lo = Number.isFinite(this.cfg.min) ? this.cfg.min : s.min, hi = Number.isFinite(this.cfg.max) && this.cfg.max > lo ? this.cfg.max : s.max;
    return [lo, hi];
  }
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
    this.$('[data-role="inputs"]').innerHTML = s.fields.map(([k, label]) => {
      if (k === 'op') return `<select data-k="op" aria-label="plus or minus" style="width:62px;flex:none"${ro}><option value="+"${v.op === '+' ? ' selected' : ''}>+</option><option value="-"${v.op !== '+' ? ' selected' : ''}>−</option></select>`;
      if (!label) return `<span style="font:16px var(--mono);color:var(--muted);flex:none;padding:0 2px">${esc(k)}</span>`;
      return `<input type="text" class="grow" data-k="${k}" value="${esc(v[k])}" aria-label="${esc(label)}" inputmode="text" autocomplete="off" spellcheck="false"${ro}>`;
    }).join('');
    for (const el of this.$$('[data-k]')) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
      this.vals[this.mode][el.dataset.k] = el.value;
      this.compute(true);
    }, this.sig);
    this.compute(false);
  }

  /* inputs → plan (or a friendly error, keeping the last good picture) */
  compute(emit) {
    const v = this.vals[this.mode], [lo, hi] = this.range;
    let plan;
    try {
      for (const [k, label] of this.spec.fields) {
        if (!label) continue;
        const raw = String(v[k] ?? '').trim();
        if (!raw) throw new Error(`Type a number in the ${label} box.`);
        if (!Number.isFinite(parseSimple(raw))) throw new Error(`“${raw}” is not a number like −2, 1.5 or 3/4.`);
      }
      const x = k => minus(v[k]).trim();
      if (this.mode === 'addsub') plan = planAddSub(x('a'), v.op, x('b'));
      else if (this.mode === 'mul') {
        const n = parseSimple(x('n'));
        if (!Number.isInteger(n)) throw new Error('“How many times” must be a whole number, like 4 or −3.');
        if (Math.abs(n) > 12) throw new Error('Use a whole number from −12 to 12 for “how many times”.');
        plan = planMul(x('a'), x('n'));
      } else if (this.mode === 'div') plan = planDiv(x('a'), x('b'));
      else if (this.mode === 'dist') plan = planDist(x('a'), x('b'));
      else if (this.mode === 'pattern') {
        if (Math.abs(parseSimple(x('a'))) > 12) throw new Error('Use a number from −12 to 12.');
        plan = planPattern(x('a'));
      } else if (this.mode === 'frac') {
        for (const k of ['n', 'd']) if (!Number.isInteger(parseSimple(x(k)))) throw new Error(`The ${k === 'n' ? 'top' : 'bottom'} number must be a whole number.`);
        plan = planFrac(parseSimple(x('n')), parseSimple(x('d')));
      } else plan = planFracAdd(fracParts(x('x')), v.op, fracParts(x('y')));
      if (!['frac', 'fracadd'].includes(this.mode)) {
        const pts = planPoints(plan), bad = pts.find(p => p < lo || p > hi);
        if (bad !== undefined) throw new Error(`Keep every number on the path between ${show(lo)} and ${show(hi)} (this one reaches ${show(Math.round(bad * 1e6) / 1e6)}).`);
      }
      if (plan.hops.length > MAX_HOPS) throw new Error(`That needs ${plan.hops.length} hops; try smaller numbers (up to ${MAX_HOPS}).`);
    } catch (e) {
      this.err.textContent = e.message;
      return;
    }
    this.err.textContent = '';
    this.stop();
    this.plan = plan; this.shown = plan.hops.length; this.t = 0;
    // the answer first (always visible), then the reasoning line by line
    this.out.innerHTML = [`<b style="color:var(--ok)">${esc(plan.expr)}</b>`, ...plan.lines.filter(l => l !== plan.expr).map(esc)].join('<br>');
    this.fitView();
    this.request();
    if (emit) this.emit();
  }

  /* ---------- playback ---------- */
  get n() { return this.plan ? this.plan.hops.length : 0; }
  stop() { this.playing = false; cancelAnimationFrame(this._anim); this._anim = 0; this.t = 0; this.syncPlay(); }
  syncPlay() { const b = this.$('[data-act="play"]'); if (b) b.textContent = this.playing ? '❚❚ Pause' : '▶ Play'; }
  play() {
    if (!this.plan) return;
    if (this.playing) { this.stop(); this.request(); return; }
    if (reducedMotion() || !this.n) { this.stop(); this.shown = this.n; this.request(); return; }
    if (this.shown >= this.n) this.shown = 0;
    this.playing = true; this.t = 0; this.syncPlay();
    const dur = clamp(2600 / this.n, 160, 560);
    let last = 0, wait = this.shown === 0 ? 250 : 0;
    const tick = ts => {
      if (!this.playing) return;
      const dt = last ? Math.min(64, ts - last) : 0; last = ts;
      if (wait > 0) wait -= dt;
      else {
        this.t += dt / dur;
        if (this.t >= 1) { this.t = 0; this.shown++; wait = 90; }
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
    this.request(); this.emit();
  }
  reset() { this.stop(); this.shown = 0; this.request(); this.emit(); }

  /* ---------- view ---------- */
  fitView() {
    const pts = planPoints(this.plan).concat(0), frac = this.mode === 'frac' || this.mode === 'fracadd';
    let lo = Math.floor(Math.min(...pts)), hi = Math.ceil(Math.max(...pts));
    if (frac) {
      if (hi - lo < 1) hi = lo + 1;
      this.vlo = lo - 0.3; this.vhi = hi + 0.3;
    } else {
      lo -= 1; hi += 1;
      const need = 8 - (hi - lo);
      if (need > 0) { lo -= Math.floor(need / 2); hi += Math.ceil(need / 2); }
      this.vlo = lo - 0.4; this.vhi = hi + 0.4;
    }
  }
  get unit() { return (this.W - 56) / (this.vhi - this.vlo); }
  toS(x) { return 28 + (x - this.vlo) * this.unit; }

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
    const c = this.ctx, W = this.W, H = this.H, P = this.plan, y0 = Math.round(H * 0.64) + 0.5, u = this.unit, K = this.pal;
    const frac = P.mode === 'frac' || P.mode === 'fracadd';
    c.clearRect(0, 0, W, H);
    // axis + arrow heads
    c.strokeStyle = K.axis; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(14, y0); c.lineTo(W - 14, y0); c.stroke();
    c.fillStyle = K.axis;
    for (const [x, dir] of [[W - 8, 1], [8, -1]]) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x - 8 * dir, y0 - 5); c.lineTo(x - 8 * dir, y0 + 5); c.closePath(); c.fill(); }
    // small part ticks (fractions)
    if (frac && u / P.parts >= 4) {
      c.strokeStyle = K.partTick; c.lineWidth = 1;
      for (let k = Math.ceil(this.vlo * P.parts); k <= this.vhi * P.parts; k++) {
        if (k % P.parts === 0) continue;
        const sx = Math.round(this.toS(k / P.parts)) + 0.5;
        c.beginPath(); c.moveTo(sx, y0 - 4); c.lineTo(sx, y0 + 4); c.stroke();
      }
    }
    // shaded parts: each drawn hop's stretch of line (frac modes)
    if (frac) this.eachHop((h, i, tip) => {
      const a = this.toS(h.from.toNumber()), b = tip;
      c.fillStyle = P.mode === 'fracadd' && i === 1 ? K.shadeAmber : K.shadeHop;
      c.fillRect(Math.min(a, b), y0 - 5, Math.abs(b - a), 10);
    });
    // integer ticks and labels
    const every = [1, 2, 5, 10, 20, 50].find(e => e * u >= 26) || 100;
    c.font = `11px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'top';
    for (let k = Math.ceil(this.vlo); k <= this.vhi; k++) {
      const major = k % every === 0;
      if (!major && u < 5) continue;
      const sx = Math.round(this.toS(k)) + 0.5;
      c.strokeStyle = k === 0 ? K.tickZero : major ? K.tickMajor : K.tickMinor; c.lineWidth = k === 0 ? 1.5 : 1;
      const t = k === 0 ? 9 : major ? 7 : 3;
      c.beginPath(); c.moveTo(sx, y0 - t); c.lineTo(sx, y0 + t); c.stroke();
      if (major) { c.fillStyle = k === 0 ? K.zeroLabel : K.tickLabel; c.fillText(String(k).replace('-', '−'), sx, y0 + 11); }
    }
    c.fillStyle = K.hint; c.textBaseline = 'bottom'; c.font = `11px ${MONO}`;
    c.textAlign = 'left'; c.fillText('← smaller', 16, H - 6);
    c.textAlign = 'right'; c.fillText('bigger →', W - 16, H - 6);

    // hop arcs
    const stride = this.labelStride();
    this.eachHop((h, i, tip, t) => this.arc(h, i, tip, t, y0, stride));

    // dots: start (ring), mirror's "reach" point (ghost), landing / current tip (filled)
    const sStart = this.toS(P.start.toNumber()), done = this.shown >= this.n;
    const cur = this.tipOf(this.shown + (this.playing && this.t > 0 ? 1 : 0));
    c.lineWidth = 2; c.strokeStyle = K.start; c.fillStyle = K.startFill;
    c.beginPath(); c.arc(sStart, y0, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    if (P.mode === 'mul' && P.mirrored && this.shown >= this.n - 1) {
      const sr = this.toS(P.reach.toNumber());
      c.save(); c.globalAlpha = 0.55; c.fillStyle = K.hop; c.beginPath(); c.arc(sr, y0, 5, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (this.shown > 0 || this.t > 0) {
      c.fillStyle = done ? K.land : K.moving;
      c.beginPath(); c.arc(cur, y0, done ? 6.5 : 5, 0, Math.PI * 2); c.fill();
    }
    // dot labels under the line
    const startTxt = P.startLabel || `start ${frac ? '0' : show(P.start)}`;
    const endTxt = P.endLabel || (P.mode === 'div' ? `reached ${P.land}` : `lands on ${P.land}`);
    const close = Math.abs(cur - sStart) < 110;
    this.label(startTxt, sStart, y0 + 38, K.start);
    if (done && this.n) this.label(endTxt, cur, y0 + (close ? 58 : 38), K.land);

    // status text at the top
    let msg;
    if (!this.n) msg = P.summary;
    else if (this.shown === 0 && !this.t) msg = `${P.startMsg || `Start at ${frac ? '0' : show(P.start)}.`} Press Play or Step.`;
    else if (!done) msg = `${P.hops[Math.min(this.shown, this.n - 1) - (this.t > 0 ? 0 : 1)].say}   (${this.shown + (this.t > 0 ? 1 : 0)} of ${this.n})`;
    else msg = P.summary;
    this.status(msg, done ? K.land : K.text);
  }

  /* calls fn(hop, index, tipX, t) for every hop that is drawn (finished ones, then the one in motion) */
  eachHop(fn) {
    const hops = this.plan.hops;
    for (let i = 0; i < Math.min(this.shown, hops.length); i++) fn(hops[i], i, this.toS(hops[i].to.toNumber()), 1);
    if (this.playing && this.t > 0 && this.shown < hops.length) {
      const h = hops[this.shown], a = h.from.toNumber(), b = h.to.toNumber();
      if (h.kind === 'mirror') fn(h, this.shown, this.toS(b), this.t);
      else fn(h, this.shown, this.toS(a + (b - a) * this.t), this.t);
    }
  }
  tipOf(count) {
    const hops = this.plan.hops, k = Math.min(count, hops.length);
    if (k <= 0) return this.toS(this.plan.start.toNumber());
    const h = hops[k - 1];
    if (this.playing && this.t > 0 && k - 1 === this.shown) {
      const a = h.from.toNumber(), b = h.to.toNumber();
      return h.kind === 'mirror' ? this.toS(a) : this.toS(a + (b - a) * this.t);
    }
    return this.toS(h.to.toNumber());
  }
  /* label every hop when there is room, else every 2nd / 5th … (always the last) */
  labelStride() {
    const h = this.plan.hops.find(x => x.kind === 'step');
    if (!h) return 1;
    const w = Math.abs(this.toS(h.to.toNumber()) - this.toS(h.from.toNumber()));
    const need = this.plan.mode === 'fracadd' ? 1 : 16;
    return [1, 2, 5, 10].find(s => s * w >= need) || 20;
  }

  arc(h, i, tip, t, y0, stride) {
    const c = this.ctx, P = this.plan, K = this.pal;
    const x1 = this.toS(h.from.toNumber()), x2full = this.toS(h.to.toNumber());
    if (Math.abs(x2full - x1) < 0.5) return;
    const mirror = h.kind === 'mirror';
    let color = h.kind === 'part' ? K.amber : mirror ? K.mirror : K.hop;
    if (P.mode === 'fracadd' && i === 1) color = K.amber;
    const dx = Math.abs(x2full - x1);
    let hgt = mirror ? clamp(dx * 0.3, 54, y0 - 64) : clamp(dx * 0.42, 9, 46);
    // a hop that turns back over the previous one goes higher, so the two arcs do not sit on top of each other
    if (!mirror && i > 0) {
      const p = P.hops[i - 1];
      if (Math.sign(h.to.toNumber() - h.from.toNumber()) !== Math.sign(p.to.toNumber() - p.from.toNumber())) hgt += 26;
    }
    const cx = (x1 + x2full) / 2, cy = y0 - 2 * hgt;
    // quadratic arc from x1 to x2full; while moving, draw the part from 0 to t (by x for steps, by time for the mirror)
    const tEnd = mirror ? t : (Math.abs(x2full - x1) < 1e-9 ? 1 : (tip - x1) / (x2full - x1));
    const pt = s => [(1 - s) * (1 - s) * x1 + 2 * (1 - s) * s * cx + s * s * x2full, (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * cy + s * s * y0];
    c.save();
    c.strokeStyle = color; c.lineWidth = mirror ? 1.8 : 2; c.lineCap = 'round';
    if (mirror) c.setLineDash([6, 5]);
    c.beginPath();
    const N = 28;
    for (let k = 0; k <= N; k++) { const [x, y] = pt((k / N) * tEnd); if (k) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke(); c.setLineDash([]);
    // arrow head along the tangent at the end of what is drawn
    const s = Math.max(0.001, tEnd), [ex, ey] = pt(s);
    const tx = 2 * (1 - s) * (cx - x1) + 2 * s * (x2full - cx), ty = 2 * (1 - s) * (cy - y0) + 2 * s * (y0 - cy);
    const L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, ah = dx < 14 ? 4 : 7;
    c.fillStyle = color; c.beginPath();
    c.moveTo(ex, ey); c.lineTo(ex - ux * ah - uy * ah * 0.6, ey - uy * ah + ux * ah * 0.6); c.lineTo(ex - ux * ah + uy * ah * 0.6, ey - uy * ah - ux * ah * 0.6);
    c.closePath(); c.fill();
    c.restore();
    // number above the arc
    if (t < 1 && !mirror) return;
    if (mirror) this.label('mirror: flip to the other side of 0', cx, y0 - hgt - 12, K.mirror);
    else if (this.numbered(i, stride)) this.label(h.label, cx, y0 - hgt - 10, color, 11);
  }
  /* which hop numbers to write when there is no room for all: every stride-th, the first and the last whole one */
  numbered(i, s) {
    const hops = this.plan.hops, h = hops[i];
    if (h.kind !== 'step' || s === 1 || this.plan.mode === 'fracadd') return true;
    const whole = hops.filter(x => x.kind === 'step').length, k = i + 1;
    return k === whole || (k === 1 && s >= 3) || (k % s === 0 && whole - k >= Math.ceil(s / 2));
  }

  status(t, color) {
    const c = this.ctx, max = this.W - 24;
    c.save(); c.font = `13px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
    let lines = [t];
    if (c.measureText(t).width > max && t.includes(' → ')) { const k = t.lastIndexOf(' → '); lines = [t.slice(0, k), t.slice(k + 1)]; }
    lines.forEach((l, j) => c.fillText(l, 12, 18 + j * 18, max));
    c.restore();
  }
  label(t, sx, sy, color, size = 12) {
    const c = this.ctx;
    c.save(); c.font = `${size}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo;
    const w = c.measureText(t).width, x = clamp(sx, w / 2 + 6, this.W - w / 2 - 6);
    c.strokeText(t, x, sy); c.fillStyle = color; c.fillText(t, x, sy); c.restore();
  }

  destroy() {
    this.themeObs.disconnect();
    this.stop();
    this.ro.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    super.destroy();
  }
}
