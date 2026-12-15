// Python code cell. Contract: docs/ARCHITECTURE.md → "Python code cells".
// Each Run starts from a FRESH namespace (variables do not carry over between runs); `np` (NumPy) and the helpers
// plot / scatter / log_metric / show_matrix are always available.
import { getRunner, DOWNLOAD_MB } from './runner.js';
export { getRunner } from './runner.js';

const MAX_OUT = 100_000; // characters kept in the output pane

export function mountCodeCell(el, { code = '', title = 'Python', check = '', autorun = false, optional = false, height, onResult } = {}) {
  const runner = getRunner();
  const owner = {};
  const original = code;
  let running = false, queued = false, destroyed = false, t0 = 0, lastMsg = '';

  const root = h('div', 'mal-cc');
  root.innerHTML = `
    <div class="mal-cc-head">
      <span class="mal-cc-title"></span>
      <span class="mal-cc-tag">Python</span>${optional ? '\n      <span class="mal-cc-tag mal-cc-opt" title="A bonus: the lesson is complete without it">Optional</span>' : ''}
      <span class="mal-cc-spacer"></span>
      <button type="button" class="mal-cc-btn mal-cc-run" title="Run (Ctrl/Cmd + Enter)">▶ Run</button>
      <button type="button" class="mal-cc-btn mal-cc-stop" title="Stop the running code" disabled>■ Stop</button>
      <button type="button" class="mal-cc-btn mal-cc-reset" title="Restore the original code">↺ Reset</button>
    </div>
    <textarea class="mal-cc-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code"></textarea>
    <div class="mal-cc-status" aria-live="polite"></div>
    <div class="mal-cc-banner" hidden></div>
    <pre class="mal-cc-out" hidden></pre>
    <div class="mal-cc-visual" hidden></div>`;
  const $ = (s) => root.querySelector(s);
  const ta = $('.mal-cc-code'), out = $('.mal-cc-out'), statusEl = $('.mal-cc-status'), banner = $('.mal-cc-banner');
  const visual = $('.mal-cc-visual'), runBtn = $('.mal-cc-run'), stopBtn = $('.mal-cc-stop'), resetBtn = $('.mal-cc-reset');
  $('.mal-cc-title').textContent = title;
  ta.value = code;
  const minH = height || 0;
  el.appendChild(root);
  autosize();

  // ---------- editor ----------
  function autosize() {
    ta.style.height = 'auto';
    ta.style.height = Math.max(minH, ta.scrollHeight + 2) + 'px';
  }
  function insert(text) {
    ta.focus();
    if (!document.execCommand?.('insertText', false, text)) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    autosize();
  }
  function onKey(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); start(); return; }
    if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
      if (e.shiftKey || v.slice(s, en).includes('\n')) { reindent(e.shiftKey); return; }
      insert('    ');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      const v = ta.value, s = ta.selectionStart;
      const line = v.slice(v.lastIndexOf('\n', s - 1) + 1, s);
      let ind = line.match(/^ */)[0];
      if (/:\s*(#.*)?$/.test(line)) ind += '    ';
      e.preventDefault();
      insert('\n' + ind);
    }
  }
  function reindent(dedent) { // indent / dedent the selected lines
    const v = ta.value;
    const a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    let b = v.indexOf('\n', ta.selectionEnd - (ta.selectionEnd > ta.selectionStart && v[ta.selectionEnd - 1] === '\n' ? 1 : 0));
    if (b < 0) b = v.length;
    const lines = v.slice(a, b).split('\n').map((l) => (dedent ? l.replace(/^ {1,4}/, '') : '    ' + l)).join('\n');
    ta.setSelectionRange(a, b);
    insert(lines);
    ta.setSelectionRange(a, a + lines.length);
  }
  ta.addEventListener('keydown', onKey);
  ta.addEventListener('input', autosize);

  // ---------- status ----------
  function renderStatus() {
    if (destroyed) return;
    let text = '', cls = '';
    if (running) text = `Running… ${secs(performance.now() - t0)}`;
    else if (queued) text = runner.status === 'loading' ? `Loading Python — ${runner.progress}` : 'Waiting for another cell to finish…';
    else if (lastMsg) text = lastMsg;
    else if (runner.status === 'loading') text = `Loading Python — ${runner.progress}`;
    else if (runner.status === 'error') { text = runner.lastError; cls = 'bad'; }
    else if (runner.status === 'idle') text = runner.stats.loads
      ? 'Python was stopped. Press Run to restart it (from cache, a few seconds).'
      : `Python loads once on the first Run (about ${DOWNLOAD_MB} MB download), then it is cached.`;
    else text = 'Ready. Ctrl/Cmd + Enter runs the code.';
    statusEl.textContent = text;
    statusEl.className = 'mal-cc-status' + (cls ? ' ' + cls : '');
    runBtn.disabled = running || queued;
    stopBtn.disabled = !(running || queued);
  }
  const unsub = runner.subscribe(renderStatus);
  let ticker = null;

  // ---------- output ----------
  let outBuf = [], outRaf = 0, outLen = 0;
  function write(text, kind) {
    outBuf.push([text, kind]);
    if (!outRaf) outRaf = requestAnimationFrame(flushOut);
  }
  function flushOut() {
    outRaf = 0;
    if (!outBuf.length) return;
    const stick = out.scrollHeight - out.scrollTop - out.clientHeight < 30;
    out.hidden = false;
    for (const [text, kind] of outBuf) {
      const last = out.lastChild;
      if (last && last.dataset.kind === kind) last.textContent += text;
      else { const s = h('span', 'mal-cc-' + kind); s.dataset.kind = kind; s.textContent = text; out.appendChild(s); }
      outLen += text.length;
    }
    outBuf = [];
    while (outLen > MAX_OUT && out.firstChild) {
      const f = out.firstChild, over = outLen - MAX_OUT;
      if (f.textContent.length <= over) { outLen -= f.textContent.length; f.remove(); }
      else { f.textContent = '…' + f.textContent.slice(over + 1); outLen = MAX_OUT; }
    }
    if (stick) out.scrollTop = out.scrollHeight;
  }

  // ---------- charts & matrices ----------
  let figure = null; const metricCharts = new Map();
  function onEvent(ev) {
    visual.hidden = false;
    if (ev.type === 'plot') {
      if (!figure) figure = new Chart(visual, 'Plot');
      figure.add({ kind: ev.kind, xs: ev.xs, ys: ev.ys, label: ev.label });
    } else if (ev.type === 'metrics') {
      for (const [name, step, value] of ev.points) {
        let c = metricCharts.get(name);
        if (!c) { c = new Chart(visual, name, true); c.add({ kind: 'line', xs: [], ys: [], label: name }); metricCharts.set(name, c); }
        c.push(0, step, value);
      }
    } else if (ev.type === 'matrix') {
      visual.appendChild(matrixEl(ev));
    }
  }
  function clearVisual() {
    figure?.destroy(); figure = null;
    for (const c of metricCharts.values()) c.destroy();
    metricCharts.clear();
    visual.textContent = ''; visual.hidden = true;
  }

  // ---------- run / stop / reset ----------
  async function start() {
    if (running || queued || destroyed) return;
    out.textContent = ''; out.hidden = true; outLen = 0; outBuf = [];
    banner.hidden = true; lastMsg = '';
    clearVisual();
    queued = true; renderStatus();
    const res = await runner.run(ta.value, {
      check, owner,
      onStart: () => { queued = false; running = true; t0 = performance.now(); renderStatus(); ticker = setInterval(renderStatus, 250); },
      onStdout: (t) => write(t, 'stdout'),
      onStderr: (t) => write(t, 'stderr'),
      onEvent,
    });
    if (destroyed) return;
    clearInterval(ticker); ticker = null;
    const ms = performance.now() - t0;
    const wasRunning = running;
    running = false; queued = false;
    flushOut();
    if (res.stopped) lastMsg = wasRunning ? `Stopped after ${secs(ms)}.` : 'Cancelled.';
    else if (!res.ok) { if (res.error && !wasRunning) lastMsg = res.error; else { write((out.textContent && !out.textContent.endsWith('\n') ? '\n' : '') + res.error + '\n', 'error'); lastMsg = `Error after ${secs(ms)}.`; } }
    else lastMsg = `Done in ${secs(ms)}.`;
    flushOut();
    if (res.ok && res.passed !== null && res.passed !== undefined) {
      banner.hidden = false;
      banner.className = 'mal-cc-banner ' + (res.passed ? 'pass' : 'fail');
      banner.textContent = res.passed ? '✓ Correct — well done!' : '✗ ' + (res.message || 'Not quite yet.');
    }
    renderStatus();
    try { onResult?.({ ok: !!res.ok, passed: res.ok ? (res.passed ?? null) : (check ? false : null), error: res.ok ? undefined : res.error }); }
    catch (e) { console.error(e); }
  }
  function stop() { runner.stop(owner); }
  function reset() {
    if (running || queued) stop();
    ta.value = original; autosize();
    out.textContent = ''; out.hidden = true; outLen = 0;
    banner.hidden = true; lastMsg = '';
    clearVisual(); renderStatus();
  }
  runBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  resetBtn.addEventListener('click', reset);

  renderStatus();
  let unsubAuto = null;
  if (autorun) {
    if (runner.status === 'ready' || runner.status === 'running') start();
    else unsubAuto = runner.subscribe((r) => { if (r.status === 'ready') { unsubAuto(); unsubAuto = null; start(); } });
  }

  return {
    run: start,
    stop,
    destroy() {
      if (destroyed) return;
      runner.stop(owner);
      destroyed = true;
      unsub(); unsubAuto?.();
      clearInterval(ticker); cancelAnimationFrame(outRaf);
      clearVisual();
      root.remove();
    },
  };
}

// ---------------------------------------------------------------- helpers
function h(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
function secs(ms) { return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s`; }
function fmt(v) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e');
  return String(+v.toPrecision(4));
}

function matrixEl(ev) {
  const wrap = h('div', 'mal-cc-matrix');
  const cap = h('div', 'mal-cc-cap');
  cap.textContent = `${ev.label ? ev.label + '  ' : ''}shape (${ev.shape.join(', ')}${ev.shape.length === 1 ? ',' : ''})`;
  const tbl = h('table', 'mal-cc-mtable');
  for (const row of ev.data) {
    const tr = h('tr');
    for (const cell of row) { const td = h('td'); td.textContent = cell; tr.appendChild(td); }
    tbl.appendChild(tr);
  }
  const br = h('div', 'mal-cc-brackets'); br.appendChild(tbl);
  wrap.append(cap, br);
  return wrap;
}

/** Small canvas chart: lines + scatter series, auto-scaled axes, legend. Redraw throttled to animation frames. */
class Chart {
  constructor(parent, title, live = false) {
    this.box = h('div', 'mal-cc-chart');
    this.cap = h('div', 'mal-cc-cap');
    this.cap.textContent = title;
    this.canvas = h('canvas');
    this.box.append(this.cap, this.canvas);
    parent.appendChild(this.box);
    this.title = title; this.live = live; this.series = []; this.raf = 0;
    this.ro = new ResizeObserver(() => this.schedule());
    this.ro.observe(this.box);
  }
  add(s) { this.series.push(s); this.schedule(); }
  push(i, x, y) { const s = this.series[i]; s.xs.push(x); s.ys.push(y); this.schedule(); }
  schedule() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); }); }
  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.box.remove(); }
  draw() {
    const cv = this.canvas, dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const css = getComputedStyle(this.box);
    const v = (n, d) => css.getPropertyValue(n).trim() || d;
    const C = { line: v('--line2', '#2a2f38'), grid: v('--line', '#1f232a'), muted: v('--muted', '#8a919c'), text: v('--text', '#e7e9ee'), mono: v('--mono', 'monospace') };
    const pal = [v('--accent', '#7aa2f7'), v('--warn', '#fbbf24'), v('--ok', '#4ade80'), v('--bad', '#f87171'), C.muted];

    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of this.series) for (let i = 0; i < s.xs.length; i++) {
      const x = s.xs[i], y = s.ys[i];
      if (x == null || y == null) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!isFinite(x0)) return;
    if (x0 === x1) { x0 -= 1; x1 += 1; }
    if (y0 === y1) { const d = Math.abs(y0) * 0.1 || 1; y0 -= d; y1 += d; }
    const yp = (y1 - y0) * 0.06; y0 -= yp; y1 += yp;
    if (!this.live) { const xp = (x1 - x0) * 0.03; x0 -= xp; x1 += xp; }

    g.font = `11px ${C.mono}`;
    const yt = ticks(y0, y1, Math.max(3, Math.floor(H / 45)));
    const L = Math.max(...yt.map((t) => g.measureText(fmt(t)).width)) + 14, R = 12, T = 10, B = 24;
    const pw = W - L - R, ph = H - T - B;
    const sx = (x) => L + ((x - x0) / (x1 - x0)) * pw, sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * ph;

    g.lineWidth = 1; g.strokeStyle = C.grid; g.fillStyle = C.muted; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const t of yt) { const y = Math.round(sy(t)) + 0.5; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.fillText(fmt(t), L - 6, y); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (const t of ticks(x0, x1, Math.max(3, Math.floor(W / 90)))) { const x = Math.round(sx(t)) + 0.5; g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + ph); g.stroke(); g.fillText(fmt(t), x, T + ph + 6); }
    g.strokeStyle = C.line; g.strokeRect(L + 0.5, T + 0.5, pw, ph);

    g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip();
    this.series.forEach((s, k) => {
      const col = pal[k % pal.length];
      g.strokeStyle = col; g.fillStyle = col;
      const n = s.xs.length, step = Math.max(1, Math.floor(n / (pw * 2)));
      if (s.kind === 'scatter') {
        for (let i = 0; i < n; i += step) { if (s.xs[i] == null || s.ys[i] == null) continue; g.beginPath(); g.arc(sx(s.xs[i]), sy(s.ys[i]), 2.6, 0, 7); g.fill(); }
      } else {
        g.lineWidth = 1.8; g.lineJoin = 'round'; g.beginPath(); let pen = false;
        for (let i = 0; i < n; i += step) {
          const x = s.xs[i], y = s.ys[i];
          if (x == null || y == null) { pen = false; continue; }
          pen ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)); pen = true;
        }
        if (n && (n - 1) % step && s.xs[n - 1] != null && s.ys[n - 1] != null) g.lineTo(sx(s.xs[n - 1]), sy(s.ys[n - 1]));
        g.stroke();
      }
    });
    g.restore();

    // caption: title + latest value for live metrics; legend for labelled series
    if (this.live) {
      const s = this.series[0], n = s.xs.length;
      this.cap.textContent = n ? `${this.title}   step ${fmt(s.xs[n - 1])}   ${s.ys[n - 1] == null ? 'nan' : fmt(s.ys[n - 1])}` : this.title;
    } else {
      const named = this.series.map((s, k) => [s, k]).filter(([s]) => s.label);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      let y = T + 12;
      if (named.length) {
        const bw = Math.max(...named.map(([s]) => g.measureText(s.label).width)) + 40;
        g.fillStyle = v('--bg', '#0a0b0d'); g.globalAlpha = 0.85;
        g.fillRect(W - R - bw - 4, T + 2, bw, named.length * 16 + 4); g.globalAlpha = 1;
      }
      for (const [s, k] of named) {
        const tw = g.measureText(s.label).width, x = W - R - tw - 30;
        g.fillStyle = pal[k % pal.length]; g.strokeStyle = pal[k % pal.length];
        if (s.kind === 'scatter') { g.beginPath(); g.arc(x + 8, y, 3, 0, 7); g.fill(); }
        else { g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y); g.stroke(); }
        g.fillStyle = C.text; g.fillText(s.label, x + 22, y);
        y += 16;
      }
    }
  }
}

function ticks(a, b, n) {
  const span = b - a, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => span / s <= n) || 10 * mag;
  const out = [];
  for (let t = Math.ceil(a / step) * step; t <= b + step * 1e-9; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  return out;
}
