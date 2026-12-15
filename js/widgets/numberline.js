/* Number-line widget (Track 1, lesson 1.1): two draggable points a and b on a horizontal number line.
   Shows which one is bigger, |a|, |b| and the distance |a − b| with a bracket.
   config: { a: -3, b: 4, min: -10, max: 10, snap: 0.5, editable: true, height: 300, alt, onChange }
   Theme-aware: canvas colours come from lib/theme.js; side-card colours are CSS tokens (--accent for a, --warn for b). */
import { MONO, clamp, esc, num } from './lib/format.js';
import { Base } from './base.js';
import { paletteFor, watchTheme } from './lib/theme.js';

const CSSCOL = { a: 'var(--accent)', b: 'var(--warn)' };

/* "−3", "-1.5", "3/4", "−7/2" → number (or NaN) */
export function parseSimple(raw) {
  const s = String(raw).trim().replace(/−/g, '-').replace(/\s+/g, '');
  let m = s.match(/^(-?)(\d+(?:\.\d+)?|\.\d+)$/);
  if (m) return Number(m[1] + m[2]);
  m = s.match(/^(-?)(\d+)\/(\d+)$/);
  if (m && Number(m[3]) !== 0) return (m[1] ? -1 : 1) * Number(m[2]) / Number(m[3]);
  return NaN;
}

export class NumberLineWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-numline');
    this.min = Number.isFinite(cfg.min) ? cfg.min : -10;
    this.max = Number.isFinite(cfg.max) && cfg.max > this.min ? cfg.max : this.min + 20;
    this.snap = cfg.snap > 0 ? cfg.snap : 0.5;
    this.v = { a: this.clampV(Number.isFinite(cfg.a) ? cfg.a : -3), b: this.clampV(Number.isFinite(cfg.b) ? cfg.b : 4) };
    this.dragging = null; this.hover = null;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Two numbers</h3>
          ${['a', 'b'].map(k => `<div class="mal-row" style="margin-bottom:6px"><label style="width:18px;color:${CSSCOL[k]};font:13px var(--mono)">${k}</label>
            <input type="text" data-k="${k}" value="${esc(num(this.v[k]).replace('−', '-'))}" aria-label="value of ${k}"${this.editable ? '' : ' readonly'}></div>`).join('')}
          <div class="mal-err" data-role="err"></div>
          <div class="mal-tip">${this.editable ? 'Drag the dots or type a number such as −2.5 or 3/4.' : ''}</div>
        </div>
        <div class="mal-card"><h3>What the line shows</h3><div data-role="out" style="font:13px/1.7 var(--mono)"></div></div>
      </div>
      <div class="mal-stage"><canvas></canvas></div>`;
    this.canvas = this.$('canvas'); this.ctx = this.canvas.getContext('2d');
    this.out = this.$('[data-role="out"]'); this.err = this.$('[data-role="err"]');
    this.W = 0; this.H = 0; this.dpr = 1; this._raf = 0;
    this.pal = paletteFor(root);
    this.themeObs = watchTheme(() => { this.pal = paletteFor(this.root); this.draw(); });
    this.bind();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas.parentElement);
    this.update(false);
  }

  clampV(x) { return clamp(x, this.min, this.max); }
  state() { return { a: this.v.a, b: this.v.b }; }

  bind() {
    for (const inp of this.$$('input[data-k]')) {
      inp.addEventListener('input', () => {
        if (!this.editable) return;
        const x = parseSimple(inp.value);
        if (!Number.isFinite(x)) { this.err.textContent = `“${inp.value}” is not a number like −2, 1.5 or 3/4.`; return; }
        if (x < this.min || x > this.max) { this.err.textContent = `Keep the numbers between ${num(this.min)} and ${num(this.max)}.`; return; }
        this.err.textContent = '';
        this.v[inp.dataset.k] = x;
        this.update(true, false);
      }, this.sig);
    }
    const c = this.canvas;
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', e => {
      if (!this.editable || e.button !== 0) return;
      const [sx] = pos(e);
      const k = this.hit(sx);
      if (!k) return;
      this.dragging = k;
      c.setPointerCapture(e.pointerId);
      c.style.cursor = 'grabbing';
    }, this.sig);
    c.addEventListener('pointermove', e => {
      const [sx] = pos(e);
      if (this.dragging) {
        const x = this.clampV(Math.round(this.toW(sx) / this.snap) * this.snap);
        if (x !== this.v[this.dragging]) { this.v[this.dragging] = x; this.update(true, true); }
      } else {
        this.hover = this.editable ? this.hit(sx) : null;
        c.style.cursor = this.hover ? 'grab' : 'default';
        this.request();
      }
    }, this.sig);
    const end = () => { if (this.dragging) { this.dragging = null; c.style.cursor = 'grab'; this.request(); } };
    c.addEventListener('pointerup', end, this.sig);
    c.addEventListener('pointercancel', end, this.sig);
    c.addEventListener('pointerleave', () => { if (!this.dragging) { this.hover = null; this.request(); } }, this.sig);
  }

  /* screen ↔ world (x only); 28px margin on both sides */
  get unit() { return (this.W - 56) / (this.max - this.min); }
  toS(x) { return 28 + (x - this.min) * this.unit; }
  toW(sx) { return this.min + (sx - 28) / this.unit; }
  hit(sx) {
    let best = null, bd = 14;
    for (const k of ['b', 'a']) { const d = Math.abs(this.toS(this.v[k]) - sx); if (d < bd) { bd = d; best = k; } }
    return best;
  }

  update(emit = true, syncInputs = true) {
    const { a, b } = this.v;
    if (syncInputs) for (const inp of this.$$('input[data-k]')) if (document.activeElement !== inp) inp.value = num(this.v[inp.dataset.k]).replace('−', '-');
    const rel = a < b ? 'a &lt; b  (a is left of b)' : a > b ? 'a &gt; b  (a is right of b)' : 'a = b  (same point)';
    const d = Math.abs(a - b);
    this.out.innerHTML = [
      `<span style="color:${CSSCOL.a}">a = ${esc(num(a))}</span>   <span style="color:${CSSCOL.b}">b = ${esc(num(b))}</span>`,
      rel,
      `|a| = ${esc(num(Math.abs(a)))}   |b| = ${esc(num(Math.abs(b)))}`,
      `distance = |a − b| = |${esc(num(a))} − ${esc(b < 0 ? `(${num(b)})` : num(b))}| = ${esc(num(d))}`,
    ].join('<br>');
    this.request();
    if (emit) this.emit();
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
    const c = this.ctx, W = this.W, H = this.H, y0 = Math.round(H * 0.58) + 0.5, P = this.pal;
    c.clearRect(0, 0, W, H);
    // tick spacing: every integer when there is room, else every 2 or 5
    const u = this.unit, every = u >= 24 ? 1 : u >= 12 ? 2 : 5;
    c.strokeStyle = P.axis; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(14, y0); c.lineTo(W - 14, y0); c.stroke();
    // arrow heads: the line goes on forever
    c.fillStyle = P.axis;
    for (const [x, dir] of [[W - 8, 1], [8, -1]]) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x - 8 * dir, y0 - 5); c.lineTo(x - 8 * dir, y0 + 5); c.closePath(); c.fill(); }
    c.font = `11px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'top';
    for (let k = Math.ceil(this.min); k <= this.max; k++) {
      const sx = Math.round(this.toS(k)) + 0.5, major = k % every === 0;
      c.strokeStyle = k === 0 ? P.tickZero : major ? P.axis : P.tickMinor; c.lineWidth = k === 0 ? 1.5 : 1;
      c.beginPath(); c.moveTo(sx, y0 - (k === 0 ? 9 : major ? 6 : 3)); c.lineTo(sx, y0 + (k === 0 ? 9 : major ? 6 : 3)); c.stroke();
      if (major) { c.fillStyle = k === 0 ? P.zeroLabel : P.tickLabel; c.fillText(num(k), sx, y0 + 11); }
    }
    c.fillStyle = P.hint; c.textBaseline = 'bottom';
    c.textAlign = 'left'; c.fillText('← smaller', 16, H - 6);
    c.textAlign = 'right'; c.fillText('bigger →', W - 16, H - 6);
    // distance bracket between a and b
    const sa = this.toS(this.v.a), sb = this.toS(this.v.b), yb = y0 - 34;
    if (Math.abs(sa - sb) > 2) {
      c.save(); c.strokeStyle = P.bracket; c.lineWidth = 1.5; c.globalAlpha = 0.85;
      c.beginPath(); c.moveTo(sa, yb + 6); c.lineTo(sa, yb); c.lineTo(sb, yb); c.lineTo(sb, yb + 6); c.stroke(); c.restore();
      this.label(`distance ${num(Math.abs(this.v.a - this.v.b))}`, (sa + sb) / 2, yb - 10, P.bracket);
    }
    // which one is bigger, written at the top: the bigger number is the one further right
    this.relation();
    // points (b first so a is on top when they coincide)
    for (const k of ['b', 'a']) {
      const sx = this.toS(this.v[k]);
      if (this.hover === k || this.dragging === k) { c.save(); c.globalAlpha = 0.6; c.strokeStyle = P.hoverRing; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, y0, 10, 0, Math.PI * 2); c.stroke(); c.restore(); }
      c.fillStyle = P[k]; c.beginPath(); c.arc(sx, y0, 6, 0, Math.PI * 2); c.fill();
    }
    const close = Math.abs(sa - sb) < 90;
    this.label(`a = ${num(this.v.a)}`, sa, y0 + 36, P.a);
    this.label(`b = ${num(this.v.b)}`, sb, y0 + (close ? 54 : 36), P.b);
  }
  /* "−7 < −2" (each number in its point's colour) and why, in words */
  relation() {
    const c = this.ctx, P = this.pal, { a, b } = this.v, rel = a < b ? '<' : a > b ? '>' : '=';
    const parts = [[num(a), P.a], [` ${rel} `, P.text], [num(b), P.b]];
    c.save(); c.font = `bold 15px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    let x = 12;
    for (const [t, col] of parts) { c.fillStyle = col; c.fillText(t, x, 18); x += c.measureText(t).width; }
    c.font = `12px ${MONO}`; c.fillStyle = P.moving;
    const why = rel === '=' ? 'the same point' : `${num(rel === '<' ? b : a)} is further right, so it is bigger`;
    c.fillText(why, 12, 40, this.W - 24);
    c.restore();
  }
  label(t, sx, sy, color) {
    const c = this.ctx;
    c.save(); c.font = `12px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo;
    const x = clamp(sx, 40, this.W - 40);
    c.strokeText(t, x, sy); c.fillStyle = color; c.fillText(t, x, sy); c.restore();
  }

  destroy() {
    this.themeObs.disconnect();
    this.ro.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    super.destroy();
  }
}
