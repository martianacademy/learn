/* Canvas plotter — one instance per widget (own canvas, view, listeners, ResizeObserver, rAF).
   Ported from the reference Plot singleton (reference/lab/core.js). */
import { MONO, clamp, fmt, num } from './lib/format.js';
import { niceStep } from './lib/geom.js';
import { plotPaletteFor, watchTheme } from './lib/theme.js';

export class Plot {
  /* owner: { render(P), hitTest?(sx, sy), onDrag?(handle, wx, wy), onDragEnd?(handle), onClick?(wx, wy, sx, sy),
              fit?(), onFirstSize?(), onViewChange?() }
     opts.wheel: 'always' (wheel zooms) | 'modifier' (only Ctrl/⌘ + wheel or pinch zooms; plain wheel scrolls the page) */
  constructor(canvas, readout, owner, view, opts = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.readout = readout; this.owner = owner;
    this.view = view || { cx: 0, cy: 0, scale: 40 };
    this.W = 0; this.H = 0; this.dpr = 1; this.hover = null; this.drag = null; this._raf = 0; this._sized = false;
    this.wheelMode = opts.wheel || 'always';
    this.hintEl = opts.hintEl || null;
    this._hintT = 0;
    /* colours: dark on a dark page or inside a dark island, light in a data-themed host on a light page */
    this.pal = plotPaletteFor(canvas);
    this._themeObs = watchTheme(() => this.request());
    const ac = this._ac = new AbortController(), sig = { signal: ac.signal };
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas.parentElement);
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hit = (sx, sy) => (this.owner.hitTest && this.owner.hitTest(sx, sy)) || null;
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const [sx, sy] = pos(e);
      this.drag = { sx, sy, cx: this.view.cx, cy: this.view.cy, moved: false, handle: hit(sx, sy) };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }, sig);
    canvas.addEventListener('pointermove', e => {
      const [sx, sy] = pos(e), [wx, wy] = this.toW(sx, sy);
      this.hover = { sx, sy, wx, wy };
      const d = this.drag;
      if (d) {
        if (Math.hypot(sx - d.sx, sy - d.sy) > 3) d.moved = true;
        if (d.moved && d.handle) this.owner.onDrag(d.handle, wx, wy);
        else if (d.moved) {
          this.view.cx = d.cx - (sx - d.sx) / this.view.scale;
          this.view.cy = d.cy + (sy - d.sy) / this.view.scale;
        }
      } else {
        canvas.style.cursor = hit(sx, sy) ? 'grab' : 'crosshair';
      }
      this.request();
    }, sig);
    canvas.addEventListener('pointerup', e => {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      canvas.style.cursor = 'crosshair';
      if (!d.moved && !d.handle && this.owner.onClick) { const [sx, sy] = pos(e); this.owner.onClick(...this.toW(sx, sy), sx, sy); }
      if (d.handle && this.owner.onDragEnd) this.owner.onDragEnd(d.handle);
      if (d.moved && !d.handle) this._viewChanged();
      this.request();
    }, sig);
    canvas.addEventListener('pointercancel', () => { this.drag = null; }, sig);
    /* touch: the canvas has touch-action: pan-y (widgets.css) so a swipe scrolls the page; a touch that starts on a
       draggable handle (vector tip, î/ĵ, point …) must drag it instead, so block the browser's scroll for that touch */
    canvas.addEventListener('touchstart', e => {
      const t = e.touches[0], r = canvas.getBoundingClientRect();
      if (e.touches.length === 1 && hit(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    }, { passive: false, signal: ac.signal });
    canvas.addEventListener('pointerleave', () => { if (!this.drag) { this.hover = null; this.request(); } }, sig);
    canvas.addEventListener('wheel', e => {
      if (this.wheelMode === 'modifier' && !(e.ctrlKey || e.metaKey)) { this._flashHint(); return; } // let the page scroll
      e.preventDefault();
      const [sx, sy] = pos(e);
      this.zoomAt(sx, sy, Math.exp(clamp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015), -0.5, 0.5))); // at most ×1.65 per event (mouse wheel + Ctrl sends big deltas)
    }, { passive: false, signal: ac.signal });
  }
  destroy() {
    this._ac.abort();
    this._ro.disconnect();
    this._themeObs.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    clearTimeout(this._hintT);
    this.owner = { render() {} };
  }
  _flashHint() {
    if (!this.hintEl) return;
    this.hintEl.classList.add('show');
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => this.hintEl && this.hintEl.classList.remove('show'), 1200);
  }
  _viewChanged() { if (this.owner.onViewChange) this.owner.onViewChange(); }
  resize() {
    const p = this.canvas.parentElement, W = p.clientWidth, H = p.clientHeight;
    if (!W || !H) return;
    this.dpr = window.devicePixelRatio || 1; this.W = W; this.H = H;
    this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this._sized) { this._sized = true; if (this.owner.onFirstSize) this.owner.onFirstSize(); }
    this.draw();
  }
  toS(x, y) { return [this.W / 2 + (x - this.view.cx) * this.view.scale, this.H / 2 - (y - this.view.cy) * this.view.scale]; }
  toW(sx, sy) { return [this.view.cx + (sx - this.W / 2) / this.view.scale, this.view.cy - (sy - this.H / 2) / this.view.scale]; }
  bounds() { const [x0, y1] = this.toW(0, 0), [x1, y0] = this.toW(this.W, this.H); return { xmin: x0, xmax: x1, ymin: y0, ymax: y1 }; }
  step() { return niceStep(this.view.scale); }
  zoomAt(sx, sy, f) {
    const [wx, wy] = this.toW(sx, sy);
    this.view.scale = clamp(this.view.scale * f, 0.5, 50000);
    this.view.cx = wx - (sx - this.W / 2) / this.view.scale;
    this.view.cy = wy + (sy - this.H / 2) / this.view.scale;
    this.request();
    this._viewChanged();
  }
  zoomCenter(f) { this.zoomAt(this.W / 2, this.H / 2, f); }
  fit(pts, maxScale = 400) {
    if (!this.W) return;
    const P = pts.filter(p => isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) < 1e6 && Math.abs(p[1]) < 1e6).concat([[0, 0]]);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const w = Math.max(x1 - x0, 4), h = Math.max(y1 - y0, 4);
    this.view.cx = (x0 + x1) / 2; this.view.cy = (y0 + y1) / 2;
    this.view.scale = clamp(Math.min(this.W / (w * 1.4), this.H / (h * 1.4)), 0.5, maxScale);
    this.request();
    this._viewChanged();
  }
  request() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }
  draw() {
    if (!this.W) return;
    if ((window.devicePixelRatio || 1) !== this.dpr) { this.resize(); return; } // moved to another screen / browser zoom
    this.pal = plotPaletteFor(this.canvas);
    this.ctx.clearRect(0, 0, this.W, this.H);
    this.owner.render(this);
    if (this.readout) {
      const h = this.hover;
      const d = clamp(2 - Math.floor(Math.log10(this.step()) + 1e-9), 0, 6);
      this.readout.textContent = h ? `x = ${fmt(h.wx, d)}    y = ${fmt(h.wy, d)}` : '';
    }
  }

  /* --- background grid with numbered axes --- */
  grid(alpha = 1) {
    const c = this.ctx, B = this.bounds(), st = this.step(), pal = this.pal;
    const lead = Math.round(st / Math.pow(10, Math.floor(Math.log10(st) + 1e-9)));
    c.save(); c.globalAlpha = alpha; c.lineWidth = 1;
    this._lines(st / (lead === 2 ? 4 : 5), B, pal.gridMinor);
    this._lines(st, B, pal.gridMajor);
    const [ox, oy] = this.toS(0, 0);
    c.strokeStyle = pal.axis; c.lineWidth = 1.25; c.beginPath();
    if (oy >= 0 && oy <= this.H) { c.moveTo(0, Math.round(oy) + 0.5); c.lineTo(this.W, Math.round(oy) + 0.5); }
    if (ox >= 0 && ox <= this.W) { c.moveTo(Math.round(ox) + 0.5, 0); c.lineTo(Math.round(ox) + 0.5, this.H); }
    c.stroke();
    c.font = '11px ' + MONO; c.fillStyle = pal.tickLabel;
    const dec = Math.max(0, -Math.floor(Math.log10(st) + 1e-9));
    const tick = v => { let s = v.toFixed(dec); if (/^-0(\.0+)?$/.test(s)) s = s.slice(1); return s.replace('-', '−'); };
    const ly = clamp(oy + 5, 4, this.H - 16);
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let k = Math.ceil(B.xmin / st); k * st <= B.xmax; k++) if (k !== 0) c.fillText(tick(k * st), this.toS(k * st, 0)[0], ly);
    const lx = clamp(ox - 6, 34, this.W - 6);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let k = Math.ceil(B.ymin / st); k * st <= B.ymax; k++) if (k !== 0) c.fillText(tick(k * st), lx, this.toS(0, k * st)[1]);
    if (ox > 0 && ox < this.W && oy > 0 && oy < this.H) { c.textBaseline = 'top'; c.fillText('0', ox - 5, oy + 5); }
    c.font = 'italic 13px ' + MONO; c.fillStyle = pal.axisName;
    if (oy >= 0 && oy <= this.H) { c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('x', this.W - 52, oy - 4); }
    if (ox >= 0 && ox <= this.W) { c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('y', ox + 6, 8); }
    c.restore();
  }
  _lines(step, B, color) {
    if ((B.xmax - B.xmin) / step > 600 || (B.ymax - B.ymin) / step > 600) return;
    const c = this.ctx;
    c.strokeStyle = color; c.beginPath();
    for (let k = Math.ceil(B.xmin / step); k * step <= B.xmax; k++) { const x = Math.round(this.toS(k * step, 0)[0]) + 0.5; c.moveTo(x, 0); c.lineTo(x, this.H); }
    for (let k = Math.ceil(B.ymin / step); k * step <= B.ymax; k++) { const y = Math.round(this.toS(0, k * step)[1]) + 0.5; c.moveTo(0, y); c.lineTo(this.W, y); }
    c.stroke();
  }

  /* --- primitives (world coordinates unless named ...S) --- */
  seg(x1, y1, x2, y2, color, w = 2, dash = null, alpha = 1) {
    const c = this.ctx, [a, b] = this.toS(x1, y1), [p, q] = this.toS(x2, y2);
    c.save(); c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); c.moveTo(a, b); c.lineTo(p, q); c.stroke(); c.restore();
  }
  poly(pts, fill, stroke = null, dash = null) {
    if (!pts || pts.length < 3) return;
    const c = this.ctx;
    c.save(); c.beginPath();
    pts.forEach(([x, y], i) => { const [sx, sy] = this.toS(x, y); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2; if (dash) c.setLineDash(dash); c.stroke(); }
    c.restore();
  }
  dot(x, y, color, r = 4, hollow = false) {
    const c = this.ctx, [sx, sy] = this.toS(x, y);
    c.save(); c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2);
    if (hollow) { c.fillStyle = this.pal.hollowFill; c.fill(); c.strokeStyle = color; c.lineWidth = 1.8; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
    c.restore();
  }
  ring(sx, sy, color = this.pal.ring, r = 9) {
    const c = this.ctx;
    c.save(); c.globalAlpha = 0.7; c.strokeStyle = color; c.lineWidth = 1.5;
    c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  arrow(x1, y1, x2, y2, color, w = 2.4, alpha = 1) {
    const [a, b] = this.toS(x1, y1), [p, q] = this.toS(x2, y2), len = Math.hypot(p - a, q - b), c = this.ctx;
    c.save(); c.globalAlpha = alpha; c.strokeStyle = c.fillStyle = color; c.lineWidth = w; c.lineCap = 'round';
    if (len < 1) { c.beginPath(); c.arc(a, b, 3, 0, Math.PI * 2); c.fill(); c.restore(); return; }
    const ux = (p - a) / len, uy = (q - b) / len, hs = Math.min(8 + w * 1.4, len * 0.5);
    c.beginPath(); c.moveTo(a, b); c.lineTo(p - ux * hs * 0.7, q - uy * hs * 0.7); c.stroke();
    c.beginPath(); c.moveTo(p, q);
    c.lineTo(p - ux * hs - uy * hs * 0.5, q - uy * hs + ux * hs * 0.5);
    c.lineTo(p - ux * hs + uy * hs * 0.5, q - uy * hs - ux * hs * 0.5);
    c.closePath(); c.fill(); c.restore();
  }
  text(str, x, y, color, dx = 8, dy = -8, align = 'left', size = 12) {
    const [sx, sy] = this.toS(x, y);
    this.textS(str, sx + dx, sy + dy, color, align, size);
  }
  textS(str, sx, sy, color, align = 'left', size = 12) {
    const c = this.ctx;
    c.save(); c.font = `${size}px ${MONO}`; c.textAlign = align; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = this.pal.halo;
    c.strokeText(str, sx, sy); c.fillStyle = color; c.fillText(str, sx, sy); c.restore();
  }
  /* dashed drop-lines from a point to both axes, with the x and y values written on the axes */
  guides(x, y, color = this.pal.guide) {
    const c = this.ctx, [sx, sy] = this.toS(x, y), [ox, oy] = this.toS(0, 0);
    const axY = clamp(oy, 0, this.H), axX = clamp(ox, 0, this.W);
    c.save(); c.strokeStyle = color; c.globalAlpha = 0.6; c.setLineDash([3, 4]); c.lineWidth = 1;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, axY); c.moveTo(sx, sy); c.lineTo(axX, sy); c.stroke(); c.restore();
    this.textS(num(x), sx, axY + (axY > this.H - 24 ? -12 : 13), color, 'center', 11);
    const left = axX < 60;
    this.textS(num(y), axX + (left ? 7 : -7), sy, color, left ? 'left' : 'right', 11);
  }
  tooltip(sx, sy, lines) {
    const L = lines.filter(Boolean).map(l => (typeof l === 'string' ? { t: l, c: this.pal.tipText } : l));
    if (!L.length) return;
    const c = this.ctx;
    c.save(); c.font = '12px ' + MONO;
    const w = Math.max(...L.map(l => c.measureText(l.t).width)) + 20, h = L.length * 18 + 10;
    let x = sx + 18, y = sy + 18;
    if (x + w > this.W - 6) x = sx - 18 - w;
    if (y + h > this.H - 6) y = sy - 18 - h;
    x = Math.max(6, x); y = Math.max(6, y);
    c.fillStyle = this.pal.tipBg; c.strokeStyle = this.pal.tipBorder; c.lineWidth = 1;
    c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.stroke();
    c.textBaseline = 'top'; c.textAlign = 'left';
    L.forEach((l, i) => { c.fillStyle = l.c; c.fillText(l.t, x + 10, y + 7 + i * 18); });
    c.restore();
  }
}
