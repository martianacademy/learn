/* Vectors widget — arrows, + − ×, dot, angle, projection, det, linear combination, span, target.
   Port of reference/lab/vectors.js (VecTab). */
import { EPS, COLORS, clamp, esc, hexA, num, par, prod, polyStr, sq, vstr } from './lib/format.js';
import { tokenize, parseTokens, hasId, constEval, splitTop } from './lib/parse.js';
import { lineSegInView } from './lib/geom.js';
import { VNAMES, VFUNCS, isV, NAME_RE, vecEval } from './lib/vecmath.js';
import { Base, stageHTML, togglesHTML, chipsHTML } from './base.js';

const DEFAULT_DEFS = ['u = (3, 1)', 'v = (1, 2)', 'u + v'];
const CHIPS = [['u = (3, 1)'], ['v = (1, 2)'], ['u + v'], ['u - v', 'u − v'], ['2u'], ['-u', '−u'], ['proj(u, v)'], ['perp(u)'], ['rot(u, 90)'], ['dot(u, v)'], ['len(u)'], ['angle(u, v)']];
const LEARN = `
  <details class="mal-card mal-learn" open>
    <summary>Understand the idea</summary>
    <p><b>A vector is an arrow.</b> <code>(3, 1)</code> means: 3 steps along x, 1 step along y. It has a direction and a length.</p>
    <ul>
      <li><b>u + v</b> = tip-to-tail: walk along u, then from there along v.</li>
      <li><b>2u</b> = twice as long; <b>−u</b> = the opposite direction.</li>
      <li><b>dot(u, v)</b> = |u|·|v|·cos θ. If it is 0, the two are perpendicular (90°).</li>
      <li><b>proj(u, v)</b> = the shadow of u on the line of v.</li>
      <li><b>det(u, v)</b> = the area of the parallelogram they make (the sign tells which comes first).</li>
    </ul>
    <p><b>Linear combination</b> s·A + t·B: every point you can reach by changing s and t is the <b>span</b>. If A and B are not on one line (det ≠ 0) → the whole plane (independent). If they are on one line → only that line (dependent).</p>
    <p><b>Reaching a target</b> = solving 2 equations. The Lines tab shows equations as rows (the row picture); here you see the same equations as columns (the column picture). Same maths, two views.</p>
  </details>`;

export class VectorsWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-vectors');
    this.defs = []; this.seq = 0;
    this.opts = { proj: false, para: false, combo: true, span: false, ...(cfg.show || {}) };
    const pair = Array.isArray(cfg.pair) ? cfg.pair : [];
    this.pa = pair[0] || 'u'; this.pb = pair[1] || 'v';
    this.s = isFinite(cfg.s) ? +cfg.s : 1; this.t = isFinite(cfg.t) ? +cfg.t : 1;
    this.target = cfg.target ?? '(-1, 3)';
    this.P = null; this.sol = null;
    this.fitted = !!cfg.view;

    const ro = this.editable ? '' : ' readonly';
    root.innerHTML = `
      <div class="mal-side">
        ${this.editable ? `<div class="mal-card">
          ${this.full ? '<h3>Type a vector or an expression</h3>' : ''}
          <div class="mal-row"><input class="mal-in" type="text" placeholder="u = (3, 1)" autocomplete="off" spellcheck="false" aria-label="New vector or expression"><button type="button" class="mal-btn primary" data-act="add">Add</button></div>
          <div class="mal-err" data-role="err"></div>
          ${this.full ? chipsHTML(CHIPS) + '<div class="mal-tip">Functions: <code>dot</code> <code>len</code> <code>angle</code> <code>proj</code> <code>unit</code> <code>perp</code> <code>rot(u, deg)</code> <code>det</code>. Drag the tip of a vector on the graph.</div>' : ''}
        </div>` : ''}
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Vectors</h3>${this.editable ? '<button type="button" class="mal-link" data-act="clear">clear all</button>' : ''}</div>
          <div class="mal-list"></div>
        </div>
        <div class="mal-card">
          <h3>Two vectors compared</h3>
          <div class="mal-row"><span class="mal-muted">A</span><select data-role="pa" aria-label="vector A"></select><span class="mal-muted">B</span><select data-role="pb" aria-label="vector B"></select></div>
          <div class="mal-math" data-role="pair"></div>
          ${togglesHTML([['proj', 'projection (shadow of A on B)'], ['para', 'parallelogram (det = area)']], this.opts)}
        </div>
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Linear combination s·A + t·B</h3><label class="mal-inline"><input type="checkbox" data-opt="combo"${this.opts.combo ? ' checked' : ''}> show</label></div>
          <div class="mal-slider"><label>s</label><input type="range" data-role="s" min="-4" max="4" step="0.05" aria-label="s"><output data-role="sv"></output></div>
          <div class="mal-slider"><label>t</label><input type="range" data-role="t" min="-4" max="4" step="0.05" aria-label="t"><output data-role="tv"></output></div>
          <div class="mal-math" data-role="combo"></div>
          ${togglesHTML([['span', 'span grid (everywhere A and B can reach)']], this.opts)}
          <div class="mal-section">Reach a target point</div>
          <div class="mal-row"><span class="mal-muted">P&nbsp;=</span><input type="text" data-role="target" spellcheck="false" aria-label="target point"${ro}></div>
          <div class="mal-math" data-role="solve"></div>
        </div>
        ${this.full ? LEARN : ''}
      </div>
      ${stageHTML()}`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = {
      input: this.$('.mal-in'), err: r('err'), list: this.$('.mal-list'), pa: r('pa'), pb: r('pb'), pair: r('pair'),
      combo: r('combo'), s: r('s'), t: r('t'), sv: r('sv'), tv: r('tv'), target: r('target'), solve: r('solve'),
    };
    this.bind();
    const defs = Array.isArray(cfg.defs) ? cfg.defs : DEFAULT_DEFS;
    for (const d of defs) typeof d === 'string' ? this.push(d) : this.push(String(d.text ?? ''), d.visible !== false);
    this.el.target.value = this.target;
    this.setRange(this.s, this.t);
    this.plot = this.mountPlot(cfg.view ? { cx: 1.5, cy: 1.3, scale: 60, ...cfg.view } : { cx: 1.5, cy: 1.3, scale: 60 });
    this.refresh(false);
  }

  bind() {
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.act === 'add') this.addFromInput();
      else if (b.dataset.act === 'clear') { this.defs = []; this.refresh(); }
      else if (b.dataset.act === 'set' && this.sol) this.setST(...this.sol);
      else if (b.classList.contains('mal-chip')) this.add(b.dataset.eq);
    }, this.sig);
    if (this.el.input) this.el.input.addEventListener('keydown', e => { if (e.key === 'Enter') this.addFromInput(); });
    this.bindToggles(() => this.refresh(false));
    this.el.pa.addEventListener('change', () => { this.pa = this.el.pa.value; this.refresh(); });
    this.el.pb.addEventListener('change', () => { this.pb = this.el.pb.value; this.refresh(); });
    const slide = k => { this[k] = parseFloat(this.el[k].value); this.updateCombo(); this.plot.request(); this.emit(); };
    this.el.s.addEventListener('input', () => slide('s'));
    this.el.t.addEventListener('input', () => slide('t'));
    this.el.target.addEventListener('input', () => { this.target = this.el.target.value; this.updateCombo(); this.plot.request(); this.emit(); });
    const list = this.el.list;
    list.addEventListener('input', e => {
      if (!e.target.classList.contains('eq')) return;
      this.byId(e.target.closest('.mal-item').dataset.id).text = e.target.value;
      this.evaluate();
      for (const d of this.defs) this.updateCard(d);
      this.renderPair(); this.updateCombo(); this.plot.request(); this.emit();
    });
    list.addEventListener('change', e => { if (e.target.classList.contains('eq')) this.refresh(); });
    list.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const d = this.byId(btn.closest('.mal-item').dataset.id);
      if (btn.classList.contains('del')) this.defs = this.defs.filter(x => x !== d);
      else if (btn.classList.contains('sw')) d.visible = !d.visible;
      this.refresh();
    });
  }
  state() {
    const st = { defs: this.defs.map(d => ({ text: d.text, visible: d.visible })), pair: [this.pa, this.pb], show: { ...this.opts }, s: this.s, t: this.t, target: this.target };
    if (this.full && this.plot) st.view = { ...this.plot.view };
    return st;
  }

  byId(id) { return this.defs.find(d => d.id === +id); }
  push(text, visible = true) {
    const d = { id: ++this.seq, text, visible, color: COLORS[(this.seq - 1) % COLORS.length] };
    this.defs.push(d);
    return d;
  }
  nameOf(text) { const m = text.match(NAME_RE); return m ? m[1] : null; }
  add(text) {
    text = text.trim();
    let name = this.nameOf(text);
    if (!name && /^\(.*\)$/.test(text)) { // bare (3, 1) → give it a free name
      const used = new Set(this.defs.map(d => this.nameOf(d.text)));
      name = VNAMES.find(n => !used.has(n)) || `v${this.seq + 1}`;
      text = `${name} = ${text}`;
    }
    const old = name && this.defs.find(d => this.nameOf(d.text) === name);
    const prevText = old ? old.text : null;
    const d = old || this.push(text);
    d.text = text;
    this.evaluate();
    if (d.error) {
      const msg = d.error;
      if (old) old.text = prevText; else this.defs.pop();
      if (this.el.err) this.el.err.textContent = msg;
      this.evaluate();
      return null;
    }
    if (this.el.err) this.el.err.textContent = '';
    this.refresh();
    return d;
  }
  addFromInput() {
    const t = this.el.input.value.trim();
    if (t && this.add(t)) this.el.input.value = '';
  }
  evaluate() {
    const env = new Map();
    for (const d of this.defs) {
      d.error = null; d.value = null; d.name = null; d.lit = false;
      try {
        let txt = d.text, name = null;
        const m = txt.match(NAME_RE);
        if (m) {
          name = m[1]; txt = m[2];
          if (VFUNCS.has(name.toLowerCase()) || name === 'pi') throw new Error(`"${name}" is a reserved name — pick another one`);
        }
        const ast = parseTokens(tokenize(txt, VFUNCS));
        d.value = vecEval(ast, env);
        d.name = name;
        d.lit = ast.k === 'tuple' && !hasId(ast);
        if (name) env.set(name, d.value);
      } catch (e) { d.error = e.message; }
      d.label = d.name || d.text.trim();
    }
  }
  vecByName(n) {
    for (let i = this.defs.length - 1; i >= 0; i--) { const d = this.defs[i]; if (d.name === n && !d.error && isV(d.value)) return d; }
    return null;
  }
  refresh(emit = true) {
    this.evaluate(); this.renderList(); this.renderSelects(); this.renderPair(); this.updateCombo();
    if (this.plot) this.plot.request();
    if (emit) this.emit();
  }

  /* ---------- side panel ---------- */
  renderList() {
    if (!this.defs.length) { this.el.list.innerHTML = `<div class="mal-empty">Nothing here yet.${this.editable ? ' Type a vector above, like u = (3, 1).' : ''}</div>`; return; }
    const ro = this.editable ? '' : ' readonly';
    this.el.list.innerHTML = this.defs.map(d => `
      <div class="mal-item${d.visible ? '' : ' off'}" data-id="${d.id}">
        <button type="button" class="sw" title="show / hide" aria-label="show or hide" style="--c:${d.color}"></button>
        <div class="grow">
          <input type="text" class="eq" value="${esc(d.text)}" spellcheck="false" autocomplete="off" aria-label="vector"${ro}>
          <div class="meta">${this.metaHTML(d)}</div>
        </div>
        ${this.editable ? '<button type="button" class="iconbtn del" title="remove" aria-label="remove">×</button>' : ''}
      </div>`).join('');
  }
  updateCard(d) {
    const el = this.el.list.querySelector(`.mal-item[data-id="${d.id}"] .meta`);
    if (el) el.innerHTML = this.metaHTML(d);
  }
  metaHTML(d) {
    if (d.error) return `<span class="mal-errtxt">${esc(d.error)}</span>`;
    if (!isV(d.value)) return `<b>= ${num(d.value)}</b>  (a number, not an arrow)`;
    const [x, y] = d.value, L = Math.hypot(x, y), ang = Math.atan2(y, x) * 180 / Math.PI;
    return `<b>${vstr(d.value)}</b> · length ${num(L)} · ${num(ang)}° from the x-axis${d.lit ? ' · draggable' : ''}`;
  }
  renderSelects() {
    const names = [...new Set(this.defs.filter(d => d.name && !d.error && isV(d.value)).map(d => d.name))];
    if (!names.includes(this.pa)) this.pa = names[0] || null;
    if (!names.includes(this.pb) || this.pb === this.pa) this.pb = names.find(n => n !== this.pa) || null;
    const opts = sel => names.map(n => `<option value="${esc(n)}"${n === sel ? ' selected' : ''}>${esc(n)}</option>`).join('');
    this.el.pa.innerHTML = opts(this.pa);
    this.el.pb.innerHTML = opts(this.pb);
  }
  renderPair() {
    const A = this.vecByName(this.pa), B = this.vecByName(this.pb);
    if (!A || !B) { this.el.pair.innerHTML = '<span class="mal-muted">Needs two named vectors (like u = (3, 1) and v = (1, 2)).</span>'; return; }
    const [ax, ay] = A.value, [bx, by] = B.value, nA = esc(A.name), nB = esc(B.name);
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), dot = ax * bx + ay * by, det = ax * by - ay * bx;
    let h = `|${nA}| = √(${sq(ax)} + ${sq(ay)}) = <b>${num(la)}</b>\n|${nB}| = √(${sq(bx)} + ${sq(by)}) = <b>${num(lb)}</b>\n\n`;
    h += `${nA}·${nB} = ${prod(ax, bx)} + ${prod(ay, by)} = <b>${num(dot)}</b>\n`;
    if (la > EPS && lb > EPS) {
      const th = Math.acos(clamp(dot / (la * lb), -1, 1)) * 180 / Math.PI;
      h += `θ = acos(${num(dot)} / (${num(la)}·${num(lb)})) = <b>${num(th)}°</b>\n`;
      h += Math.abs(dot) < 1e-9 ? '<span class="mal-ok">dot = 0 → perpendicular (⟂, 90°)</span>\n' : dot > 0 ? 'dot > 0 → the angle is less than 90° (roughly the same way)\n' : 'dot < 0 → the angle is more than 90° (pointing apart)\n';
    }
    h += `\ndet[${nA} ${nB}] = ${prod(ax, by)} − ${prod(ay, bx)} = <b>${num(det)}</b>\n`;
    h += Math.abs(det) < 1e-9
      ? '<span class="mal-warn">det = 0 → both lie on one line (dependent) → the span is just a line</span>\n'
      : `<span class="mal-ok">det ≠ 0 → independent → the span is the whole plane</span>\nparallelogram area = |det| = ${num(Math.abs(det))}\n`;
    if (lb > EPS) {
      const k = dot / (lb * lb);
      h += `\nproj of ${nA} on ${nB} = (${nA}·${nB} / ${nB}·${nB})·${nB}\n  = (${num(dot)} / ${num(lb * lb)})·${vstr(B.value)} = <b>${vstr([k * bx, k * by])}</b>`;
    }
    this.el.pair.innerHTML = h;
  }
  setRange(s, t) {
    for (const [k, v] of [['s', s], ['t', t]]) {
      const el = this.el[k];
      el.min = Math.min(-4, Math.floor(v) - 1); el.max = Math.max(4, Math.ceil(v) + 1);
      el.value = v;
    }
  }
  setST(s, t) {
    this.s = s; this.t = t;
    this.setRange(s, t);
    this.setOpt('combo', true);
    this.updateCombo(); this.plot.request(); this.emit();
  }
  updateCombo() {
    this.el.s.value = this.s; this.el.t.value = this.t;
    this.el.sv.textContent = num(this.s); this.el.tv.textContent = num(this.t);
    const A = this.vecByName(this.pa), B = this.vecByName(this.pb);
    this.P = null; this.sol = null;
    let targetErr = '';
    try {
      const pm = String(this.target).match(/^\s*\((.*)\)\s*$/), parts = pm ? splitTop(pm[1]) : [];
      if (parts.length === 2) this.P = [constEval(parts[0]), constEval(parts[1])];
    } catch (e) { targetErr = e.message; } // shown in the panel below
    if (!A || !B) { this.el.combo.innerHTML = '<span class="mal-muted">Choose A and B above.</span>'; this.el.solve.innerHTML = ''; return; }
    const [ax, ay] = A.value, [bx, by] = B.value, nA = esc(A.name), nB = esc(B.name), s = this.s, t = this.t;
    const r = [s * ax + t * bx, s * ay + t * by];
    this.el.combo.innerHTML = `${par(num(s))}·${vstr(A.value)} + ${par(num(t))}·${vstr(B.value)}\n= <b>${vstr(r)}</b>`;
    if (!this.P) { this.el.solve.innerHTML = `<span class="mal-errtxt">${targetErr ? esc(targetErr) + ' — ' : ''}Write the target like (4, 3)</span>`; return; }
    const [p1, p2] = this.P, det = ax * by - ay * bx;
    let h = `s·${nA} + t·${nB} = P  means 2 equations:\n  ${polyStr([[ax, 's'], [bx, 't']])} = ${num(p1)}\n  ${polyStr([[ay, 's'], [by, 't']])} = ${num(p2)}\n`;
    if (Math.abs(det) > 1e-9) {
      const ss = (p1 * by - p2 * bx) / det, tt = (ax * p2 - ay * p1) / det;
      this.sol = [ss, tt];
      h += `det = ${num(det)} ≠ 0 → <b>s = ${num(ss)}, t = ${num(tt)}</b>\n<button type="button" class="mal-btn small" data-act="set">Set s and t</button>`;
    } else {
      const onLine = Math.abs(ax * p2 - ay * p1) < 1e-9 && Math.abs(bx * p2 - by * p1) < 1e-9;
      h += onLine ? '<span class="mal-warn">det = 0, but P is on that line → many (s, t) work.</span>' : "<span class=\"mal-bad\">det = 0 → A and B lie on one line, and P is not on it → it can't be reached.</span>";
    }
    this.el.solve.innerHTML = h;
  }

  /* ---------- canvas ---------- */
  fit() {
    if (!this.plot) return;
    const pts = this.defs.filter(d => !d.error && isV(d.value)).map(d => d.value);
    if (this.P && this.opts.combo) pts.push(this.P);
    this.plot.fit(pts, 75);
  }
  render(P) {
    P.grid();
    const A = this.vecByName(this.pa), B = this.vecByName(this.pb), a = A && A.value, b = B && B.value, o = this.opts;
    if (a && b && o.span) {
      const N = 14, M = 60, col = 'rgba(167,139,250,0.22)';
      for (let i = -N; i <= N; i++) {
        P.seg(i * a[0] - M * b[0], i * a[1] - M * b[1], i * a[0] + M * b[0], i * a[1] + M * b[1], col, 1);
        P.seg(i * b[0] - M * a[0], i * b[1] - M * a[1], i * b[0] + M * a[0], i * b[1] + M * a[1], col, 1);
      }
    }
    if (a && b && o.para) {
      const det = a[0] * b[1] - a[1] * b[0];
      P.poly([[0, 0], a, [a[0] + b[0], a[1] + b[1]], b], 'rgba(251,191,36,0.13)', 'rgba(251,191,36,0.6)', [4, 4]);
      P.text(`area = |det| = ${num(Math.abs(det))}`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, '#fbbf24', 0, 0, 'center');
    }
    if (a && b && o.proj) {
      const bb = b[0] * b[0] + b[1] * b[1];
      if (bb > EPS) {
        const k = (a[0] * b[0] + a[1] * b[1]) / bb, p = [k * b[0], k * b[1]];
        const s = lineSegInView(-b[1], b[0], 0, P.bounds());
        if (s) P.seg(s[0][0], s[0][1], s[1][0], s[1][1], hexA(B.color, 0.3), 1, [2, 5]);
        P.seg(a[0], a[1], p[0], p[1], '#8a919c', 1.2, [4, 4]);
        const ex = a[0] - p[0], ey = a[1] - p[1], el = Math.hypot(ex, ey), lb = Math.sqrt(bb);
        if (el > EPS) { // right-angle mark
          const m = 9 / P.view.scale, u = [b[0] / lb * m, b[1] / lb * m], w = [ex / el * m, ey / el * m];
          P.poly([[p[0], p[1]], [p[0] + u[0], p[1] + u[1]], [p[0] + u[0] + w[0], p[1] + u[1] + w[1]], [p[0] + w[0], p[1] + w[1]]], null, '#8a919c');
        }
        P.arrow(0, 0, p[0], p[1], A.color, 5, 0.35);
        P.text(`proj ${vstr(p)}`, p[0], p[1], '#a6adb8', 8, 14, 'left', 11);
      }
    }
    if (a && b && o.combo) {
      const sa = [this.s * a[0], this.s * a[1]], r = [sa[0] + this.t * b[0], sa[1] + this.t * b[1]];
      P.arrow(0, 0, sa[0], sa[1], A.color, 2, 0.5);
      P.arrow(sa[0], sa[1], r[0], r[1], B.color, 2, 0.5);
      P.arrow(0, 0, r[0], r[1], '#e7e9ee', 2.8);
      P.text(`${num(this.s)}·${A.name} + ${num(this.t)}·${B.name} = ${vstr(r)}`, r[0], r[1], '#e7e9ee', 10, 16);
      if (this.P) {
        P.dot(this.P[0], this.P[1], '#e7e9ee', 5, true);
        P.text(`P ${vstr(this.P)}`, this.P[0], this.P[1], '#c4c9d1', -9, 13, 'right', 11);
      }
    }
    const vis = this.defs.filter(d => d.visible && !d.error && isV(d.value));
    for (const d of vis) {
      const [x, y] = d.value, L = Math.hypot(x, y) || 1, ux = x / L, uy = y / L;
      P.arrow(0, 0, x, y, d.color, 2.6);
      P.text(`${d.label} ${vstr(d.value)}`, x, y, d.color, ux * 12, -uy * 12 - (Math.abs(uy) < 0.35 ? 10 : 0), ux >= -0.2 ? 'left' : 'right');
    }
    const h = P.hover;
    if (h && !P.drag) {
      const d = this.tipAt(h.sx, h.sy, vis);
      if (d) {
        const [x, y] = d.value, [sx, sy] = P.toS(x, y);
        P.guides(x, y, d.color);
        P.ring(sx, sy, d.color);
        P.tooltip(h.sx, h.sy, [
          { t: `${d.label} = ${vstr(d.value)}`, c: d.color },
          `length = √(${sq(x)} + ${sq(y)}) = ${num(Math.hypot(x, y))}`,
          `angle from the x-axis = ${num(Math.atan2(y, x) * 180 / Math.PI)}°`,
          { t: d.lit ? 'drag the tip to change it' : `= ${d.text.replace(NAME_RE, '$2').trim()} (calculated)`, c: '#6b717c' },
        ]);
      } else if (this.opts.combo && this.P) {
        const [tx, ty] = P.toS(...this.P);
        if (Math.hypot(tx - h.sx, ty - h.sy) < 10) P.tooltip(h.sx, h.sy, [`target P = ${vstr(this.P)}`, { t: 'drag to move the target', c: '#6b717c' }]);
      }
    }
  }
  tipAt(sx, sy, vis) {
    let best = null, bd = 11;
    for (const d of vis) {
      const [px, py] = this.plot.toS(d.value[0], d.value[1]), dd = Math.hypot(px - sx, py - sy);
      if (dd < bd) { bd = dd; best = d; }
    }
    return best;
  }
  hitTest(sx, sy) {
    if (this.opts.combo && this.P) { const [tx, ty] = this.plot.toS(...this.P); if (Math.hypot(tx - sx, ty - sy) < 10) return { kind: 'target' }; }
    const d = this.tipAt(sx, sy, this.defs.filter(x => x.visible && x.lit && !x.error));
    return d ? { kind: 'vec', id: d.id } : null;
  }
  onDrag(hd, wx, wy) {
    const inc = this.plot.step() / 2, x = Math.round(wx / inc) * inc, y = Math.round(wy / inc) * inc;
    if (hd.kind === 'target') {
      this.target = `(${num(x)}, ${num(y)})`;
      this.el.target.value = this.target;
      this.updateCombo(); this.plot.request();
      return;
    }
    const d = this.byId(hd.id);
    if (!d) return;
    d.text = `${d.name ? d.name + ' = ' : ''}(${num(x)}, ${num(y)})`;
    this.refresh(false);
  }
  onDragEnd() { this.emit(); }
}
