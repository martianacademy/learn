/* comp-graph widget (Track 5, reusable in 7.6): a tiny computation graph. Sliders set the inputs; the forward pass
   writes every node's value; the backward pass is revealed one node at a time (output first), each node showing
   ∂(output)/∂(node). "Nudge" compares the predicted change (gradient × 0.01) with the real change.
   For the 'neuron' preset a "Gradient step" button updates w and b with learning rate lr.
   Config: { preset: 'mul' | 'neuron' | 'square', values: { x: 3, … }, train: true, lr: 0.05, editable, height, alt } */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { fx, ensureStyle } from './calcprob-common.js';

/* nodes in forward (topological) order; the last node is the output. col/row place the box. */
export const GRAPH_PRESETS = {
  mul: {
    out: 'f',
    nodes: [
      { id: 'x', op: 'input', col: 0, row: 0, v: 3 }, { id: 'y', op: 'input', col: 0, row: 1, v: 1 }, { id: 'z', op: 'input', col: 0, row: 2, v: -2 },
      { id: 'q', op: 'add', args: ['x', 'y'], col: 1, row: 0.5 },
      { id: 'f', op: 'mul', args: ['q', 'z'], col: 2, row: 1.25 },
    ],
  },
  neuron: {
    out: 'L', params: ['w', 'b'],
    nodes: [
      { id: 'w', op: 'input', col: 0, row: 0, v: 1 }, { id: 'x', op: 'input', col: 0, row: 1, v: 2, min: -4, max: 4 },
      { id: 'b', op: 'input', col: 0, row: 2, v: 1 }, { id: 't', op: 'input', col: 0, row: 3, v: 7, min: -10, max: 10 },
      { id: 'm', op: 'mul', args: ['w', 'x'], col: 1, row: 0.5 },
      { id: 'y', op: 'add', args: ['m', 'b'], col: 2, row: 1.2 },
      { id: 'e', op: 'sub', args: ['y', 't'], col: 3, row: 2 },
      { id: 'L', op: 'sq', args: ['e'], col: 4, row: 2 },
    ],
  },
  square: {
    out: 'f',
    nodes: [
      { id: 'x', op: 'input', col: 0, row: 0, v: 2 }, { id: 'y', op: 'input', col: 0, row: 1, v: 3 }, { id: 'z', op: 'input', col: 0, row: 2, v: -1 },
      { id: 'p', op: 'mul', args: ['x', 'y'], col: 1, row: 0.5 },
      { id: 's', op: 'add', args: ['p', 'z'], col: 2, row: 1.25 },
      { id: 'f', op: 'sq', args: ['s'], col: 3, row: 1.25 },
    ],
  },
};
const SYM = { add: '+', sub: '−', mul: '×', sq: '( )²' };
const FWD = { add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, sq: a => a * a };
let UID = 0;
const nodeText = n => (n.op === 'input' ? n.id : `${n.id} = ${n.op === 'sq' ? `${n.args[0]}²` : `${n.args[0]} ${SYM[n.op]} ${n.args[1]}`}`);

/* forward and backward pass over a preset with the given input values → { val, grad } */
export function runGraph(P, inputs) {
  const val = {}, grad = {};
  for (const n of P.nodes) val[n.id] = n.op === 'input' ? inputs[n.id] : FWD[n.op](...n.args.map(a => val[a]));
  for (const n of P.nodes) grad[n.id] = 0;
  grad[P.out] = 1;
  for (const n of [...P.nodes].reverse()) {
    if (n.op === 'input') continue;
    const g = grad[n.id], [a, b] = n.args;
    if (n.op === 'add') { grad[a] += g; grad[b] += g; }
    else if (n.op === 'sub') { grad[a] += g; grad[b] -= g; }
    else if (n.op === 'mul') { grad[a] += g * val[b]; grad[b] += g * val[a]; }
    else if (n.op === 'sq') grad[a] += g * 2 * val[a];
  }
  return { val, grad };
}

export class CompGraphWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureStyle();
    root.classList.add('mal-cgraph');
    this.P = GRAPH_PRESETS[cfg.preset] || GRAPH_PRESETS.mul;
    this.inputs = {};
    for (const n of this.P.nodes) if (n.op === 'input') this.inputs[n.id] = isFinite(cfg.values?.[n.id]) ? +cfg.values[n.id] : n.v;
    this.init = { ...this.inputs };
    this.lr = isFinite(cfg.lr) && cfg.lr > 0 ? +cfg.lr : 0.05;
    this.train = !!(cfg.train && this.P.params);
    this.order = [...this.P.nodes].reverse().map(n => n.id); // backward reveal order
    this.shown = 0; this.history = [];
    const ins = this.P.nodes.filter(n => n.op === 'input'), dis = this.editable ? '' : ' disabled';
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Inputs</h3>
          ${ins.map(n => `<div class="mal-slider"><label>${esc(n.id)}</label><input type="range" data-in="${esc(n.id)}" min="${n.min ?? -5}" max="${n.max ?? 5}" step="0.5" aria-label="${esc(n.id)}"${dis}><output data-out="${esc(n.id)}"></output></div>`).join('')}
        </div>
        <div class="mal-card">
          <h3>Backward pass</h3>
          <div class="mcp-btns">
            <button type="button" class="mal-btn primary" data-act="next">Next backward step</button>
            <button type="button" class="mal-btn" data-act="all">Show all</button>
            <button type="button" class="mal-btn" data-act="hide">Hide</button>
          </div>
          <div class="mcp-status mal-muted" data-role="bstatus"></div>
        </div>
        <div class="mal-card">
          <h3>Check a gradient by nudging</h3>
          <div class="mal-row"><select data-role="nudge" aria-label="input to nudge">${ins.map(n => `<option>${esc(n.id)}</option>`).join('')}</select><button type="button" class="mal-btn" data-act="nudge">Nudge +0.01</button></div>
          <div class="mal-math" data-role="nout"></div>
        </div>
        ${this.train ? `<div class="mal-card">
          <h3>Learn: one gradient-descent step</h3>
          <div class="mcp-sub">${this.P.params.join(' and ')} move against their gradients with η = ${fx(this.lr, 3)}.</div>
          <div class="mcp-btns"><button type="button" class="mal-btn primary" data-act="train">Gradient step</button><button type="button" class="mal-btn" data-act="reset">Reset</button></div>
          <div class="mal-math" data-role="tout"></div>
        </div>` : ''}
      </div>
      <div class="mcp-svgwrap"><svg role="img" aria-label="${esc(cfg.alt || 'computation graph')}"></svg></div>`;
    this.svg = this.$('svg');
    this.mid = `cgArr${++UID}`;
    this.$$('input[data-in]').forEach(inp => inp.addEventListener('input', () => { this.inputs[inp.dataset.in] = +inp.value; this.history = []; this.$('[data-role="nout"]').textContent = ''; this.refresh(); this.emit(); }, this.sig));
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'next') this.shown = Math.min(this.order.length, this.shown + 1);
      else if (a === 'all') this.shown = this.order.length;
      else if (a === 'hide') this.shown = 0;
      else if (a === 'nudge') this.nudge();
      else if (a === 'train') this.step();
      else if (a === 'reset') { this.inputs = { ...this.init }; this.history = []; }
      this.refresh(); this.emit();
    }, this.sig);
    this._ro = new ResizeObserver(() => this.draw());
    this._ro.observe(this.svg.parentElement);
    this.refresh();
  }
  nudge() {
    const id = this.$('[data-role="nudge"]').value, d = 0.01, P = this.P;
    const r0 = runGraph(P, this.inputs), r1 = runGraph(P, { ...this.inputs, [id]: this.inputs[id] + d });
    const pred = r0.grad[id] * d, real = r1.val[P.out] - r0.val[P.out];
    this.$('[data-role="nout"]').innerHTML = `${id}: ${fx(this.inputs[id], 2)} → ${fx(this.inputs[id] + d, 2)}\npredicted change in ${P.out}: ∂${P.out}/∂${id} × 0.01 = ${fx(pred, 5)}\nreal change in ${P.out}: ${fx(r1.val[P.out], 5)} − ${fx(r0.val[P.out], 5)} = ${fx(real, 5)}`;
  }
  step() {
    const r = runGraph(this.P, this.inputs), before = r.val[this.P.out];
    for (const p of this.P.params) this.inputs[p] = Math.round((this.inputs[p] - this.lr * r.grad[p]) * 1e6) / 1e6;
    const after = runGraph(this.P, this.inputs).val[this.P.out];
    this.history.push([before, after]);
  }
  refresh() {
    this.$$('input[data-in]').forEach(inp => { inp.value = this.inputs[inp.dataset.in]; });
    this.$$('output[data-out]').forEach(o => { o.textContent = fx(this.inputs[o.dataset.out], 3); });
    const n = this.shown, ord = this.order;
    this.$('[data-role="bstatus"]').textContent = n === 0 ? 'Gradients hidden. Start at the output.'
      : n >= ord.length ? 'All gradients shown.' : `Shown down to ${ord[n - 1]}. Next: ${ord[n]}.`;
    const t = this.$('[data-role="tout"]');
    if (t) {
      const r = runGraph(this.P, this.inputs);
      t.innerHTML = `${this.P.params.map(p => `${p} = ${fx(this.inputs[p], 4)}`).join(',  ')}\n${this.P.out} = ${fx(r.val[this.P.out], 4)}` +
        (this.history.length ? `\nsteps so far: ${this.history.length}; ${this.P.out} went ${fx(this.history[0][0], 4)} → ${fx(r.val[this.P.out], 4)}` : '');
    }
    this.draw();
  }
  draw() {
    const svg = this.svg, W = svg.clientWidth, H = svg.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const P = this.P, { val, grad } = runGraph(P, this.inputs);
    const cols = Math.max(...P.nodes.map(n => n.col)) + 1, rows = Math.max(...P.nodes.map(n => n.row)) + 1;
    const bw = Math.min(132, (W - 20) / cols - 14), bh = 58;
    const X = c => 10 + bw / 2 + c * ((W - 20 - bw) / Math.max(1, cols - 1)), Y = r => 16 + bh / 2 + r * ((H - 32 - bh) / Math.max(1, rows - 1));
    const pos = {};
    for (const n of P.nodes) pos[n.id] = [X(n.col), Y(n.row)];
    const shown = new Set(this.order.slice(0, this.shown));
    let g = `<defs><marker id="${this.mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#4b515b"/></marker></defs>`;
    for (const n of P.nodes) if (n.args) for (const a of n.args) {
      const [x1, y1] = pos[a], [x2, y2] = pos[n.id];
      g += `<line x1="${x1 + bw / 2}" y1="${y1}" x2="${x2 - bw / 2 - 2}" y2="${y2}" stroke="#4b515b" stroke-width="1.5" marker-end="url(#${this.mid})"/>`;
    }
    for (const n of P.nodes) {
      const [cx, cy] = pos[n.id], isOut = n.id === P.out, isIn = n.op === 'input';
      const stroke = isOut ? '#fbbf24' : isIn ? '#60a5fa' : '#8a919c';
      g += `<rect x="${cx - bw / 2}" y="${cy - bh / 2}" width="${bw}" height="${bh}" rx="9" fill="#101216" stroke="${stroke}" stroke-width="1.4"/>`;
      g += `<text x="${cx}" y="${cy - 12}" text-anchor="middle" style="fill:#e7e9ee;font-size:12px">${esc(nodeText(n))}</text>`;
      g += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" style="fill:#4ade80;font-size:12px">value ${fx(val[n.id], 3)}</text>`;
      if (shown.has(n.id)) g += `<text x="${cx}" y="${cy + 21}" text-anchor="middle" style="fill:#f472b6;font-size:12px">∂${P.out}/∂${n.id} = ${fx(grad[n.id], 3)}</text>`;
    }
    g += `<text x="10" y="${H - 8}" style="font-size:11px"><tspan style="fill:#4ade80">green = forward value</tspan>   <tspan style="fill:#f472b6">pink = gradient of ${P.out} (backward)</tspan></text>`;
    svg.innerHTML = g;
  }
  state() { const r = runGraph(this.P, this.inputs); return { inputs: { ...this.inputs }, values: r.val, grads: r.grad, shown: this.shown, steps: this.history.length }; }
  destroy() { this._ro.disconnect(); super.destroy(); }
}
