/* Graph widget — lines a x + b y = c, inequalities, points, intersections, intercepts, curves,
   reciprocal substitution, and the A·[x, y] = b system panel. Port of reference/lab/graph.js (GraphTab). */
import { EPS, clamp, esc, hexA, fmt, num, par, prod, polyStr, OPS, linStr, subStr, satOp } from './lib/format.js';
import { contour } from './lib/parse.js';
import { lineSegInView, clipHalf, intersect, halfLE, snapOnLine, sameLine } from './lib/geom.js';
import { matHTML } from './lib/frac.js';
import { parseGraphItem, denPoly, denStr, substPair, analyzeLines, RNAMES } from './lib/linsys.js';
import { Base, stageHTML, togglesHTML, chipsHTML } from './base.js';
import { plotPaletteFor } from './lib/theme.js';

const DEFAULT_ITEMS = ['x + y = 5', 'x - y = 10'];
const CHIPS = [
  ['x + y = 5'], ['x - y = 10', 'x − y = 10'], ['y = 2x + 1'], ['2x + 3y = 6'], ['x = 3'], ['y = -2', 'y = −2'],
  ['x + y = 8'], ['2x + 2y = 10'], ['x + 2y <= 8', 'x + 2y ≤ 8'], ['x >= 0', 'x ≥ 0'], ['(2, 3)'],
  ['10/(x+y) + 2/(x-y) = 4', '10/(x+y) + 2/(x−y) = 4'], ['15/(x+y) - 5/(x-y) = -2', '15/(x+y) − 5/(x−y) = −2'], ['x^2 + y^2 = 25', 'x² + y² = 25'],
];
const TOGGLES = [['inter', 'intersections'], ['icept', 'axis intercepts'], ['labels', '(x, y) labels'], ['normals', 'normal vectors']];
const LEARN = `
  <details class="mal-card mal-learn" open>
    <summary>Understand the idea</summary>
    <p><b>A line is one equation.</b> <code>x + y = 5</code> means: all the points (x, y) where x + y really equals 5 — (0, 5), (2, 3), (5, 0)… Together they make a straight line. Hover over a line to see the (x, y) of each point and a check.</p>
    <p><b>Where two lines cross</b> is the point that makes both equations true at once — the <b>solution</b> of the system.</p>
    <ul>
      <li>The lines cross → 1 solution (det ≠ 0)</li>
      <li>Parallel lines (same slope) → no solution (det = 0)</li>
      <li>The same line, like <code>2x + 2y = 10</code> and <code>x + y = 5</code> → infinitely many solutions</li>
    </ul>
    <p><b>Matrix form:</b> we write the equations as <code>A·[x, y] = b</code>. Each row of A holds one equation's coefficients. The other tabs look at the same thing as vectors and as a transformation.</p>
    <p><b>3 or more lines</b> that don't meet at one point → no exact solution; <b>least squares</b> gives the point with the smallest total error (this is what linear regression does in ML).</p>
    <p><b>Non-linear equations work too.</b> <code>x² + y² = 25</code> draws a curve, not a line. If x and y only appear in denominators, like <code>10/(x+y) + 2/(x−y) = 4</code>, use <b>substitution</b>: with u = 1/(x+y) and v = 1/(x−y) the equation becomes linear in u and v. Add two such equations and the panel finds u, v and then goes back to x, y.</p>
    <p>An <b>inequality</b> (<code>≤</code>, <code>≥</code>) shades a whole half-plane. The area shared by several inequalities is the feasible region; its corners matter in linear programming.</p>
  </details>`;

export class GraphWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-graph');
    this.items = []; this.seq = 0;
    this.dens = new Map(); this.atomName = new Map();
    this.opts = { inter: true, icept: true, labels: true, normals: false, ...(cfg.show || {}) };
    this.showSystem = cfg.showSystem !== false;
    this.snap = null; this.lsPoint = null; this.substSol = null; this.sysR = null; this.subR = null;
    this.fitted = !!cfg.view;
    this.pal = plotPaletteFor(root); // line colours (side cards + canvas); render() re-syncs it with the plot's palette

    root.innerHTML = `
      <div class="mal-side">
        ${this.editable ? `<div class="mal-card">
          ${this.full ? '<h3>Type an equation or a point</h3>' : ''}
          <div class="mal-row"><input class="mal-in" type="text" placeholder="x + y = 5" autocomplete="off" spellcheck="false" aria-label="New equation or point"><button type="button" class="mal-btn primary" data-act="add">Add</button></div>
          <div class="mal-err" data-role="err"></div>
          ${this.full ? chipsHTML(CHIPS) + '<div class="mal-tip">These work too: <code>3(x − 1) + y = 2</code> <code>y = x/2 + 1</code> <code>y &gt; 2x</code> <code>A = (1, 4)</code></div>' : ''}
        </div>` : ''}
        <div class="mal-card">
          <div class="mal-cardhead"><h3>On the graph</h3>${this.editable ? '<button type="button" class="mal-link" data-act="clear">clear all</button>' : ''}</div>
          <div class="mal-list"></div>
          ${togglesHTML(TOGGLES, this.opts)}
        </div>
        ${this.showSystem ? '<div class="mal-card"><h3>System: A · [x, y] = b</h3><div class="mal-sys"></div></div>' : ''}
        ${this.full ? LEARN : ''}
      </div>
      ${stageHTML()}`;
    this.el = { input: this.$('.mal-in'), err: this.$('[data-role="err"]'), list: this.$('.mal-list'), sys: this.$('.mal-sys') };
    this.bind();
    const items = Array.isArray(cfg.items) ? cfg.items : DEFAULT_ITEMS;
    for (const s of items) typeof s === 'string' ? this.push(s) : this.push(String(s.text ?? ''), s.visible !== false);
    this.plot = this.mountPlot(cfg.view ? { cx: 0, cy: 0, scale: 40, ...cfg.view } : { cx: 0, cy: 0, scale: 40 });
    this.refresh(false);
  }

  bind() {
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !this.root.contains(b)) return;
      if (b.dataset.act === 'add') this.addFromInput();
      else if (b.dataset.act === 'clear') { this.items = []; this.refresh(); }
      else if (b.dataset.act === 'elim' && this.host.openCalc) this.host.openCalc(this.lineRowsText());
      else if (b.classList.contains('mal-chip')) this.add(b.dataset.eq);
    }, this.sig);
    if (this.el.input) this.el.input.addEventListener('keydown', e => { if (e.key === 'Enter') this.addFromInput(); });
    this.bindToggles(() => this.plot.request());
    const list = this.el.list;
    list.addEventListener('input', e => {
      if (!e.target.classList.contains('eq')) return;
      const it = this.byId(e.target.closest('.mal-item').dataset.id);
      it.text = e.target.value;
      this.parse(it);
      this.relabel();
      this.compute();
      for (const other of this.items) this.updateCard(other); // point checks depend on the lines
      this.renderSystem(); this.plot.request(); this.emit();
    });
    list.addEventListener('change', e => { if (e.target.classList.contains('eq')) this.refresh(); });
    list.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const it = this.byId(btn.closest('.mal-item').dataset.id);
      if (btn.classList.contains('del')) this.items = this.items.filter(i => i !== it);
      else if (btn.classList.contains('sw')) it.visible = !it.visible;
      this.refresh();
    });
  }
  state() {
    const st = { items: this.items.map(i => ({ text: i.text, visible: i.visible })), show: { ...this.opts } };
    if (this.full && this.plot) st.view = { ...this.plot.view };
    return st;
  }

  byId(id) { return this.items.find(i => i.id === +id); }
  parse(it) {
    for (const k of ['kind', 'a', 'b', 'c', 'op', 'x', 'y', 'name', 'error', 'note', 'atoms', 'coef', 'dens', 'lhsF', 'rhsF', 'why', '_ck', '_segs']) delete it[k];
    try { Object.assign(it, parseGraphItem(it.text)); } catch (e) { it.error = e.message; }
  }
  push(text, visible = true) {
    const ci = this.seq++ % this.pal.series.length;
    const it = { id: this.seq, text, visible, ci, color: this.pal.series[ci] };
    this.parse(it);
    this.items.push(it);
    return it;
  }
  add(text) {
    const probe = { text };
    this.parse(probe);
    if (probe.error) { if (this.el.err) this.el.err.textContent = probe.error; return null; }
    if (this.el.err) this.el.err.textContent = '';
    const it = this.push(text);
    this.refresh();
    this.ensureVisible();
    return it;
  }
  addFromInput() {
    const t = this.el.input.value.trim();
    if (!t) return;
    if (this.add(t)) this.el.input.value = '';
  }
  relabel() {
    let li = 0, pi = 0;
    for (const it of this.items) it.label = it.kind === 'point' ? (it.name || `P${++pi}`) : it.kind ? `L${++li}` : '?';
    this.dens = new Map();
    for (const it of this.items) if (it.dens) for (const [k, v] of it.dens) if (!this.dens.has(k)) this.dens.set(k, v);
    this.atomName = new Map(); // the same 1/(…) gets the same letter in every equation
    for (const it of this.items) if (it.kind === 'subst') for (const key of it.atoms) if (!this.atomName.has(key)) this.atomName.set(key, RNAMES[this.atomName.size] || `t${this.atomName.size}`);
  }
  refresh(emit = true) {
    this.relabel(); this.compute(); this.renderList(); this.renderSystem();
    if (this.plot) this.plot.request();
    if (emit) this.emit();
  }
  /* the system / substitution results (needed by the canvas even when the panel is hidden) */
  compute() {
    const L = this.lineItems();
    this.sysR = analyzeLines(L);
    this.lsPoint = this.sysR.kind === 'lstsq' ? [this.sysR.x, this.sysR.y] : null;
    this.subR = substPair(this.items.filter(i => i.visible && !i.error && i.kind === 'subst'), this.dens);
    this.substSol = this.subR.status === 'ok' ? { x: this.subR.x, y: this.subR.y, p: this.subR.p, q: this.subR.q } : null;
  }
  lineItems() { return this.items.filter(i => i.visible && !i.error && i.kind === 'line'); }
  lineRowsText() { return this.lineItems().map(l => `${num(l.a)} ${num(l.b)} | ${num(l.c)}`).join('\n'); }
  /* used by the playground ("show these lines on the graph") — skips lines already drawn */
  addLines(rows) {
    for (const [a, b, c] of rows) {
      if (Math.abs(a) < EPS && Math.abs(b) < EPS) continue;
      const exists = this.items.some(i => i.kind === 'line' && i.visible && sameLine(i, { a, b, c }) && Math.abs(i.a * b - i.b * a) < 1e-9 * (Math.abs(a) + Math.abs(b)) * (Math.abs(i.a) + Math.abs(i.b)));
      if (!exists) this.push(linStr(a, b, c));
    }
    this.refresh();
  }

  /* ---------- side panel ---------- */
  renderList() {
    if (!this.items.length) { this.el.list.innerHTML = `<div class="mal-empty">Nothing here yet.${this.editable ? ' Type an equation above.' : ''}</div>`; return; }
    const ro = this.editable ? '' : ' readonly';
    this.el.list.innerHTML = this.items.map(it => `
      <div class="mal-item${it.visible ? '' : ' off'}" data-id="${it.id}">
        <button type="button" class="sw" title="show / hide" aria-label="show or hide ${esc(it.label)}" style="--c:${it.color}"></button>
        <div class="grow">
          <div class="mal-row"><span class="tag" style="color:${it.color}">${esc(it.label)}</span><input type="text" class="eq" value="${esc(it.text)}" spellcheck="false" autocomplete="off" aria-label="${esc(it.label)}"${ro}></div>
          <div class="meta">${this.metaHTML(it)}</div>
        </div>
        ${this.editable ? '<button type="button" class="iconbtn del" title="remove" aria-label="remove">×</button>' : ''}
      </div>`).join('');
  }
  updateCard(it) {
    const el = this.el.list.querySelector(`.mal-item[data-id="${it.id}"] .meta`);
    if (el) el.innerHTML = this.metaHTML(it);
  }
  metaHTML(it) {
    if (it.error) return `<span class="mal-errtxt">${esc(it.error)}</span>`;
    if (it.kind === 'point') {
      const rows = [`<b>(${num(it.x)}, ${num(it.y)})</b>  x = ${num(it.x)}, y = ${num(it.y)}`];
      for (const l of this.items) {
        if (!l.visible || l.error || (l.kind !== 'line' && l.kind !== 'ineq')) continue;
        const val = l.a * it.x + l.b * it.y;
        const tol = 1e-4 * (Math.abs(l.a) + Math.abs(l.b)) * Math.max(1, Math.abs(it.x), Math.abs(it.y)) + 1e-9;
        const ok = satOp(val, l.op, l.c, tol);
        const lhs = `${subStr(l.a, l.b, it.x, it.y)} = ${num(val)}`;
        const rel = l.kind === 'line' ? (ok ? '' : ` ≠ ${num(l.c)}`) : ` ${ok ? OPS[l.op] : 'not ' + OPS[l.op]} ${num(l.c)}`;
        rows.push(`<span style="color:${l.color}">${esc(l.label)}</span>: ${esc(lhs + rel)} <span class="${ok ? 'mal-ok' : 'mal-bad'}">${ok ? '✓' : '✗'}</span>`);
      }
      for (const q of this.items) {
        if (!q.visible || q.error || (q.kind !== 'subst' && q.kind !== 'curve')) continue;
        const L = q.lhsF(it.x, it.y), R = q.rhsF(it.x, it.y), ok = isFinite(L) && Math.abs(L - R) <= 1e-3 * (1 + Math.abs(R));
        rows.push(`<span style="color:${q.color}">${esc(q.label)}</span>: left side = ${esc(num(L))}${ok ? '' : ` ≠ ${esc(num(R))}`} <span class="${ok ? 'mal-ok' : 'mal-bad'}">${ok ? '✓' : '✗'}</span>`);
      }
      return rows.join('<br>');
    }
    if (it.kind === 'subst') {
      const names = it.atoms.map(k => this.atomName.get(k));
      return `<b>Not linear</b> — x and y are in a denominator, so the graph is a curve.<br>`
        + `Substitute: ${esc(it.atoms.map((k, i) => `${names[i]} = ${denStr(k, this.dens)}`).join(', '))}<br>`
        + `→ <b>${esc(polyStr(it.coef.map((c, i) => [c, names[i]])))} = ${esc(num(it.c))}</b> <span class="mal-ok">← linear in ${names.join(', ')} ✓</span>`;
    }
    if (it.kind === 'curve') return `<b>Not linear</b> — ${esc(it.why)}. The graph shows its curve (not a straight line).`;
    const { a, b, c } = it, parts = [];
    if (Math.abs(b) > EPS) {
      parts.push(`slope m = ${num(-a / b)}`, `y-intercept ${num(c / b)}`);
      if (Math.abs(a) > EPS) parts.push(`x-intercept ${num(c / a)}`);
    } else parts.push('vertical: slope undefined', `x-intercept ${num(c / a)}`);
    let h = `<b>${esc(linStr(a, b, c, it.op))}</b><br>${esc(parts.join(' · '))}`;
    if (it.kind === 'line') {
      h += `<br>${esc(Math.abs(b) > EPS ? `y = ${polyStr([[-a / b, 'x'], [c / b, '']])}` : `x = ${num(c / a)}`)} · normal n = (${num(a)}, ${num(b)})`;
      const pts = [0, 1, 2, 3].map(k => (Math.abs(b) > EPS ? [k, (c - a * k) / b] : [(c - b * k) / a, k]));
      h += `<br>some points: ${esc(pts.map(([x, y]) => `(${num(x)}, ${num(y)})`).join(' '))}`;
      if (it.note) h += `<br><span class="mal-warn">${esc(it.note)}</span>`;
    } else {
      const strict = it.op === '<' || it.op === '>';
      h += `<br>shaded = where this is true · boundary ${strict ? 'dashed (not included)' : 'solid (included)'}`;
    }
    return h;
  }
  renderSystem() {
    const el = this.el.sys;
    if (!el) return;
    const L = this.lineItems(), R = this.sysR;
    const sub = this.substHTML();
    if (!L.length) { el.innerHTML = sub || '<div class="mal-muted">Add equations with "=" — their matrix form and solution will appear here.</div>'; return; }
    let h = `<div class="mal-axb">${matHTML(L.map(l => [l.a, l.b]))}${matHTML([['x'], ['y']])}<span class="eqs">=</span>${matHTML(L.map(l => [l.c]))}</div>`;
    h += '<div class="mal-muted">A = coefficients (one row per equation) · b = right-hand side</div>';
    if (R.kind === 'inf1') {
      h += '<p>1 equation, 2 unknowns (x, y) → <b>infinitely many solutions</b>: every point on the line is a solution.</p>';
    } else if (R.n === 2) {
      const [p, q] = L;
      h += `<div class="mal-math">det(A) = ${prod(p.a, q.b)} − ${prod(q.a, p.b)} = <b>${num(R.det)}</b></div>`;
      if (R.kind === 'unique') {
        const D = par(num(R.det));
        h += `<div class="mal-math">Cramer's rule:\nx = (${prod(p.c, q.b)} − ${prod(q.c, p.b)}) / ${D} = ${num(R.dx)} / ${D} = <b>${num(R.x)}</b>\ny = (${prod(p.a, q.c)} − ${prod(q.a, p.c)}) / ${D} = ${num(R.dy)} / ${D} = <b>${num(R.y)}</b></div>`;
        h += `<p class="mal-ok">det ≠ 0 → <b>exactly one solution (${num(R.x)}, ${num(R.y)})</b>. Both lines cross at this point.</p>`;
      } else if (R.kind === 'same') {
        h += '<p class="mal-warn">det = 0 and both equations are the same line (one is a multiple of the other) → <b>infinitely many solutions</b>.</p>';
      } else {
        h += '<p class="mal-bad">det = 0 → the lines are parallel (same slope, different place) → they never meet → <b>no solution</b>.</p>';
      }
    } else {
      h += `<div class="mal-math">rank(A) = ${R.rA},  rank([A | b]) = ${R.rAb}</div>`;
      if (R.kind === 'unique') {
        h += `<p class="mal-ok">All ${L.length} lines pass through one point → <b>exactly one solution (${num(R.x)}, ${num(R.y)})</b>.</p>`;
      } else if (R.kind === 'same') {
        h += '<p class="mal-warn">All the equations are the same line → <b>infinitely many solutions</b>.</p>';
      } else if (R.kind === 'lstsq') {
        h += '<p class="mal-bad">rank(A) &lt; rank([A|b]) → no single point lies on every line → <b>no exact solution</b>.</p>';
        h += `<div class="mal-math">Best guess = least squares:\nAᵀA·x̂ = Aᵀb  →  x̂ = (AᵀA)⁻¹Aᵀb</div><div class="mal-axb">AᵀA = ${matHTML(R.ls.AtA)} <span class="eqs">Aᵀb =</span> ${matHTML(R.ls.Atb)}</div>`;
        h += `<div class="mal-math">x̂ = <b>(${num(R.x)}, ${num(R.y)})</b>   (◆ on the graph)\nerror ‖Ax̂ − b‖ = ${num(R.res)}</div><p class="mal-muted">This is exactly how linear regression finds the best-fit line in machine learning.</p>`;
      } else {
        h += '<p class="mal-bad">All the lines are parallel (rank(A) = 1) and not the same → <b>no solution</b>.</p>';
      }
    }
    if (this.host.openCalc) h += '<button type="button" class="mal-btn small" data-act="elim">See the Gaussian elimination steps →</button>';
    if (sub) h += `<div class="mal-section">Equations solved by substitution</div>${sub}`;
    el.innerHTML = h;
  }

  /* two equations in the same two reciprocal atoms → solve for u, v, then go back to x, y */
  substHTML() {
    const R = this.subR;
    if (!R || R.status === 'none') return '';
    if (R.status === 'one') return '<div class="mal-muted">Add one more equation with the same denominators — the two are then solved together by substitution.</div>';
    if (R.status === 'mismatch') return '<div class="mal-muted">These equations have different denominators, so one pair (u, v) can\'t make them all linear.</div>';
    const { p, q, keys, a1, b1, c1, a2, b2, c2, det } = R, nm = keys.map(k => this.atomName.get(k)), D = this.dens;
    let h = `<div class="mal-math"><b>Substitution method</b> (${esc(p.label)}, ${esc(q.label)})
Let ${nm[0]} = ${esc(denStr(keys[0], D))},  ${nm[1]} = ${esc(denStr(keys[1], D))}:
  ${esc(polyStr([[a1, nm[0]], [b1, nm[1]]]))} = ${num(c1)}
  ${esc(polyStr([[a2, nm[0]], [b2, nm[1]]]))} = ${num(c2)}
Now this is a <b>linear</b> system in ${nm[0]}, ${nm[1]}.
det = ${prod(a1, b2)} − ${prod(a2, b1)} = <b>${num(det)}</b>`;
    if (R.status === 'det0') return h + `</div><p class="mal-bad">det = 0 → no unique solution for ${nm[0]}, ${nm[1]}.</p>`;
    const { U, V } = R;
    h += `
${nm[0]} = <b>${num(U)}</b>,  ${nm[1]} = <b>${num(V)}</b>`;
    if (R.status === 'zero') return h + `</div><p class="mal-bad">${Math.abs(U) < 1e-12 ? nm[0] : nm[1]} came out 0, but 1/(…) is never 0 → <b>no solution</b>.</p>`;
    h += `
Back to x, y (undo the substitution):
  ${esc(denPoly(keys[0], D))} = 1/${par(num(U))} = ${num(1 / U)}
  ${esc(denPoly(keys[1], D))} = 1/${par(num(V))} = ${num(1 / V)}`;
    if (R.status === 'parallel') return h + '</div><p class="mal-bad">These two lines are parallel → no unique (x, y).</p>';
    const { x, y } = R;
    const chk = e => `${e.label}: left side = ${num(e.lhsF(x, y))}, right side = ${num(e.rhsF(x, y))}`;
    h += `
→ <b>x = ${num(x)},  y = ${num(y)}</b>
check ${esc(chk(p))}
check ${esc(chk(q))}</div>`;
    return h + `<p class="mal-ok">Both curves meet at (${num(x)}, ${num(y)}). Condition: the denominators must not be 0.</p>`;
  }

  /* ---------- geometry shared by render / fit ---------- */
  geom() {
    const vis = this.items.filter(i => i.visible && !i.error && i.kind);
    const lines = vis.filter(i => i.kind === 'line' || i.kind === 'ineq'), ineqs = lines.filter(i => i.kind === 'ineq'), pts = vis.filter(i => i.kind === 'point');
    const curves = vis.filter(i => i.kind === 'subst' || i.kind === 'curve');
    const inters = [];
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const p = intersect(lines[i], lines[j]);
      if (!p) continue;
      const corner = lines[i].kind === 'ineq' && lines[j].kind === 'ineq' &&
        ineqs.every(q => satOp(q.a * p[0] + q.b * p[1], q.op.length === 1 ? q.op + '=' : q.op, q.c, 1e-7));
      inters.push({ x: p[0], y: p[1], l1: lines[i], l2: lines[j], eq: lines[i].kind === 'line' && lines[j].kind === 'line', corner });
    }
    const icepts = [];
    for (const l of lines) {
      const xi = Math.abs(l.a) > EPS ? l.c / l.a : null, yi = Math.abs(l.b) > EPS ? l.c / l.b : null;
      if (xi !== null) icepts.push({ x: xi, y: 0, l, axis: 'x' });
      if (yi !== null && !(xi !== null && Math.abs(l.c) < EPS)) icepts.push({ x: 0, y: yi, l, axis: 'y' });
    }
    return { lines, ineqs, pts, inters, icepts, curves };
  }
  keyPoints() {
    const G = this.geom();
    return [...G.inters, ...G.icepts, ...G.pts].map(p => [p.x, p.y]).concat(this.lsPoint ? [this.lsPoint] : [], this.substSol ? [[this.substSol.x, this.substSol.y]] : []);
  }
  fit() { if (this.plot) this.plot.fit(this.keyPoints().filter(p => Math.abs(p[0]) < 1e4 && Math.abs(p[1]) < 1e4)); }
  ensureVisible() {
    const P = this.plot;
    if (!P || !P.W) return;
    const B = P.bounds();
    const out = this.keyPoints().some(([x, y]) => Math.abs(x) < 1e4 && Math.abs(y) < 1e4 && (x < B.xmin || x > B.xmax || y < B.ymin || y > B.ymax));
    if (out) this.fit();
  }

  /* ---------- canvas ---------- */
  /* theme toggled (the plot redraws itself and hands us its new palette) → recolour the items and the side cards */
  applyPalette(pal) {
    this.pal = pal;
    for (const it of this.items) it.color = pal.series[it.ci];
    this.renderList();
  }
  render(P) {
    if (P.pal !== this.pal) this.applyPalette(P.pal);
    const pal = this.pal;
    P.grid();
    const B = P.bounds(), G = this.geom(), o = this.opts;
    const hits = [];
    if (o.inter) for (const q of G.inters) hits.push({ ...q, type: 'inter' });
    if (o.icept) for (const q of G.icepts) hits.push({ ...q, type: 'icept' });
    for (const p of G.pts) hits.push({ x: p.x, y: p.y, p, type: 'point' });
    if (this.lsPoint) hits.push({ x: this.lsPoint[0], y: this.lsPoint[1], type: 'ls' });
    if (this.substSol) hits.push({ ...this.substSol, type: 'subst' });
    // curves: zero-contour of LHS − RHS, recomputed only when the view changes
    const vkey = `${P.view.cx}|${P.view.cy}|${P.view.scale}|${P.W}|${P.H}`;
    for (const q of G.curves) if (q._ck !== vkey) {
      q._segs = contour((x, y) => q.lhsF(x, y) - q.rhsF(x, y), B, P.W, P.H, P.drag ? 8 : 4);
      q._ck = vkey;
    }

    // what is under the mouse?
    const h = P.hover;
    let hov = null, hovLine = null;
    this.snap = null;
    if (h && !P.drag) {
      for (const t of hits) {
        const [sx, sy] = P.toS(t.x, t.y), d = Math.hypot(sx - h.sx, sy - h.sy);
        if (d < 10 && (!hov || d < hov.d)) hov = { ...t, d, sx, sy };
      }
      if (hov) this.snap = { x: hov.x, y: hov.y };
      else {
        let best = 9;
        for (const l of G.lines) {
          const dpx = Math.abs(l.a * h.wx + l.b * h.wy - l.c) / Math.hypot(l.a, l.b) * P.view.scale;
          if (dpx < best) { best = dpx; hovLine = l; }
        }
        let cbest = null;
        for (const q of G.curves) for (const g of q._segs) {
          const [ax, ay] = P.toS(g[0], g[1]), [bx, by] = P.toS(g[2], g[3]), L2 = (bx - ax) ** 2 + (by - ay) ** 2;
          const t = L2 ? clamp(((h.sx - ax) * (bx - ax) + (h.sy - ay) * (by - ay)) / L2, 0, 1) : 0;
          const d = Math.hypot(ax + t * (bx - ax) - h.sx, ay + t * (by - ay) - h.sy);
          if (d < best) { best = d; cbest = { q, x: g[0] + t * (g[2] - g[0]), y: g[1] + t * (g[3] - g[1]) }; }
        }
        if (cbest) { hovLine = cbest.q; this.snap = { x: cbest.x, y: cbest.y, curve: cbest.q }; }
        else if (hovLine) {
          const l = hovLine, r = (l.a * h.wx + l.b * h.wy - l.c) / (l.a * l.a + l.b * l.b);
          const [x, y] = snapOnLine(l, h.wx - r * l.a, h.wy - r * l.b, P.step() / 10);
          this.snap = { x, y, line: l };
        }
      }
    }

    // inequality regions
    const vp = [[B.xmin, B.ymin], [B.xmax, B.ymin], [B.xmax, B.ymax], [B.xmin, B.ymax]];
    for (const q of G.ineqs) P.poly(clipHalf(vp, ...halfLE(q)), hexA(q.color, 0.1));
    if (G.ineqs.length > 1) {
      let poly = vp;
      for (const q of G.ineqs) poly = clipHalf(poly, ...halfLE(q));
      P.poly(poly, pal.feasFill, pal.feasStroke, [4, 4]);
    }

    // lines; each label goes to a spot on its line away from points, other labels and the zoom buttons
    const busy = hits.map(t => P.toS(t.x, t.y));
    for (const l of G.lines) {
      const s = lineSegInView(l.a, l.b, l.c, B);
      if (!s) continue;
      P.seg(s[0][0], s[0][1], s[1][0], s[1][1], l.color, l === hovLine ? 3.4 : 2.2, l.op === '<' || l.op === '>' ? [8, 6] : null);
      const at = t => [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
      const free = t => {
        const [sx, sy] = P.toS(...at(t));
        if (sx > P.W - 70 && sy < 150) return false;
        if (sx < 20 || sx > P.W - 40 || sy < 20 || sy > P.H - 20) return false;
        return busy.every(([bx, by]) => Math.hypot(bx - sx, by - sy) > 46);
      };
      const t = [0.9, 0.78, 0.66, 0.54, 0.42, 0.3, 0.18, 0.1].find(free) ?? 0.9;
      const [lx, ly] = at(t);
      busy.push(P.toS(lx, ly));
      P.text(l.label, lx, ly, l.color, 8, -10, 'left', 12);
    }

    // curves (non-linear equations)
    for (const q of G.curves) {
      const c = P.ctx;
      c.save(); c.strokeStyle = q.color; c.lineWidth = q === hovLine ? 3.4 : 2.2; c.lineCap = 'round'; c.beginPath();
      for (const g of q._segs) { const [ax, ay] = P.toS(g[0], g[1]), [bx, by] = P.toS(g[2], g[3]); c.moveTo(ax, ay); c.lineTo(bx, by); }
      c.stroke(); c.restore();
      const n = q._segs.length;
      for (const f of [0.9, 0.7, 0.5, 0.3, 0.1]) {
        const g = q._segs[Math.floor(f * (n - 1))];
        if (!g) break;
        const [sx, sy] = P.toS(g[0], g[1]);
        if (busy.every(([bx, by]) => Math.hypot(bx - sx, by - sy) > 46) && !(sx > P.W - 70 && sy < 150) && sx > 20 && sx < P.W - 40 && sy > 20 && sy < P.H - 20) {
          busy.push([sx, sy]); P.textS(q.label, sx + 8, sy - 10, q.color); break;
        }
      }
    }
    if (this.substSol) {
      const { x, y } = this.substSol;
      P.dot(x, y, pal.solution, 5);
      if (o.labels) P.text(`(${num(x)}, ${num(y)})`, x, y, pal.solution, 9, -12, 'left', 12);
    }

    // normal vectors (a, b) drawn from the point of the line nearest to the origin
    if (o.normals) for (const l of G.lines) {
      const n2 = l.a * l.a + l.b * l.b, fx = l.c * l.a / n2, fy = l.c * l.b / n2;
      P.arrow(fx, fy, fx + l.a, fy + l.b, l.color, 1.8, 0.8);
      P.text(`n = (${num(l.a)}, ${num(l.b)})`, fx + l.a, fy + l.b, l.color, 8, -8, 'left', 11);
    }

    if (o.icept) for (const q of G.icepts) {
      P.dot(q.x, q.y, q.l.color, 3.5, true);
      if (o.labels) P.text(`(${num(q.x)}, ${num(q.y)})`, q.x, q.y, hexA(q.l.color, pal.iceptAlpha), 7, q.axis === 'x' ? 13 : -9, 'left', 11);
    }
    if (o.inter) for (const q of G.inters) {
      const strong = q.eq || q.corner;
      P.dot(q.x, q.y, strong ? pal.solution : pal.interWeak, strong ? 4.5 : 3);
      if (strong && o.labels) P.text(`(${num(q.x)}, ${num(q.y)})`, q.x, q.y, pal.solution, 9, -12, 'left', 12);
    }
    if (this.lsPoint) {
      const [x, y] = this.lsPoint, r = 7 / P.view.scale;
      P.poly([[x, y + r], [x + r, y], [x, y - r], [x - r, y]], pal.lsq);
      P.text(`x̂ (${num(x)}, ${num(y)})`, x, y, pal.lsq, 10, -12);
    }
    for (const p of G.pts) {
      P.dot(p.x, p.y, p.color, 5);
      P.text(o.labels ? `${p.label} (${num(p.x)}, ${num(p.y)})` : p.label, p.x, p.y, p.color, 9, -11);
    }

    // hover overlay
    const pinTip = this.editable ? 'click to pin this point' : '';
    if (hov) {
      P.guides(hov.x, hov.y);
      P.ring(hov.sx, hov.sy);
      P.tooltip(h.sx, h.sy, this.tipFor(hov, G));
    } else if (this.snap && this.snap.curve) {
      const { x, y, curve: q } = this.snap, [sx, sy] = P.toS(x, y);
      P.guides(x, y, q.color);
      P.dot(x, y, q.color, 5);
      P.ring(sx, sy, q.color);
      P.tooltip(h.sx, h.sy, [
        { t: `${q.label}: ${q.text}`, c: q.color },
        `x = ${fmt(x, 3)},  y = ${fmt(y, 3)}`,
        `check: left = ${fmt(q.lhsF(x, y), 3)}, right = ${fmt(q.rhsF(x, y), 3)}`,
        { t: `a curve, not a line${pinTip ? ' · ' + pinTip : ''}`, c: pal.tipDim },
      ]);
    } else if (this.snap) {
      const { x, y, line: l } = this.snap, [sx, sy] = P.toS(x, y);
      P.guides(x, y, l.color);
      P.dot(x, y, l.color, 5);
      P.ring(sx, sy, l.color);
      P.tooltip(h.sx, h.sy, [
        { t: `${l.label}: ${linStr(l.a, l.b, l.c, l.op)}`, c: l.color },
        `x = ${num(x)},  y = ${num(y)}`,
        `check: ${subStr(l.a, l.b, x, y)} = ${num(l.a * x + l.b * y)}`,
        pinTip && { t: pinTip, c: pal.tipDim },
      ]);
    }
  }
  tipFor(t, G) {
    const pal = this.pal;
    const xy = `(${num(t.x)}, ${num(t.y)})`;
    const check = l => {
      const v = l.a * t.x + l.b * t.y, ok = satOp(v, l.op, l.c, 1e-6 * (1 + Math.abs(l.c)));
      return { t: `${l.label}: ${subStr(l.a, l.b, t.x, t.y)} = ${num(v)} ${ok ? '✓' : '✗'}`, c: l.color };
    };
    if (t.type === 'inter') return [{ t: `${t.l1.label} ∩ ${t.l2.label} = ${xy}`, c: pal.solution }, check(t.l1), check(t.l2),
      { t: t.eq ? 'both equations are true here → the solution of the system' : t.corner ? 'a corner of the feasible region' : 'two boundaries meet here', c: pal.tipMuted }];
    if (t.type === 'icept') return [{ t: `${t.axis}-intercept of ${t.l.label} = ${xy}`, c: t.l.color },
      { t: t.axis === 'x' ? 'the line crosses the x-axis here (y = 0)' : 'the line crosses the y-axis here (x = 0)', c: pal.tipMuted }];
    if (t.type === 'point') return [{ t: `${t.p.label} = ${xy}`, c: t.p.color }, ...G.lines.map(check)];
    if (t.type === 'subst') return [{ t: `${t.p.label} ∩ ${t.q.label} = ${xy}`, c: pal.solution },
      ...[t.p, t.q].map(e => ({ t: `${e.label}: left = ${num(e.lhsF(t.x, t.y))}, right = ${num(e.rhsF(t.x, t.y))} ✓`, c: e.color })),
      { t: 'solution found by substitution', c: pal.tipMuted }];
    return [{ t: `least-squares point x̂ = ${xy}`, c: pal.lsq }, { t: 'the total squared error of all equations is smallest here', c: pal.tipMuted }];
  }
  onClick() {
    if (!this.snap || !this.editable) return;
    const { x, y } = this.snap;
    if (this.items.some(i => i.kind === 'point' && Math.abs(i.x - x) < 1e-9 && Math.abs(i.y - y) < 1e-9)) return;
    this.push(`(${num(x)}, ${num(y)})`);
    this.refresh();
  }
}
