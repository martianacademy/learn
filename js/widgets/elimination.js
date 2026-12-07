/* Elimination widget — Gauss–Jordan steps and a matrix calculator with exact fractions.
   Port of reference/lab/calc.js (CalcTab). No canvas: controls + a scrolling output pane. */
import { esc } from './lib/format.js';
import { parseMatrix, runCalc, CALC_EX, OP_LABELS, NEEDS_B } from './lib/elim.js';
import { Base } from './base.js';

const ALL_OPS = ['solve', 'det', 'inverse', 'rank', 'transpose', 'mul', 'add', 'sub'];
const LEARN = `
  <details class="mal-card mal-learn" open>
    <summary>Understand the idea</summary>
    <p><b>Gaussian elimination</b> allows only 3 moves, and none of them changes the solution:</p>
    <ul>
      <li>Swap two rows</li>
      <li>Multiply or divide a row by a non-zero number</li>
      <li>Add or subtract a multiple of one row to another</li>
    </ul>
    <p>Goal: a staircase shape = <b>RREF</b>. The first 1 in each row is a <b>pivot</b>.</p>
    <ul>
      <li>A pivot in every variable's column → <b>one</b> solution</li>
      <li>A column without a pivot → that variable is <b>free</b> → infinitely many solutions</li>
      <li>A row like <code>0 0 | 5</code> (0 = 5) → <b>no solution</b></li>
    </ul>
    <p><b>rank</b> = the number of pivots = how many rows are truly independent. <b>det</b>: a swap flips its sign; multiplying a row by k multiplies det by k; adding a multiple of a row leaves det unchanged.</p>
  </details>`;

export class EliminationWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    root.classList.add('mal-elim');
    this.last = OP_LABELS[cfg.op] ? cfg.op : 'solve';
    const a = cfg.a ?? CALC_EX[0].a, b = cfg.b ?? (this.full ? '5 6\n7 8' : '');
    const showB = this.full || !!b || NEEDS_B.has(this.last);
    let ops = Array.isArray(cfg.ops) ? cfg.ops.filter(o => OP_LABELS[o]) : ALL_OPS.filter(o => showB || !NEEDS_B.has(o));
    if (!ops.length) ops = ['solve'];
    const ro = this.editable ? '' : ' readonly';
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Matrix A</h3>
          <textarea data-role="a" spellcheck="false" aria-label="Matrix A"${ro}></textarea>
          <div class="mal-tip">One line = one row. For a system, write the right-hand side (b) after <code>|</code>. Fractions like <code>2/3</code> and decimals like <code>0.5</code> work.</div>
          ${showB ? `<h3 style="margin-top:12px">Matrix B <span class="mal-h3note">(only for A + B, A − B, A × B)</span></h3>
          <textarea data-role="b" spellcheck="false" style="min-height:64px" aria-label="Matrix B"${ro}></textarea>` : ''}
          <div class="mal-opgrid">${ops.map(o => `<button type="button" class="mal-btn${o === 'solve' ? ' primary' : ''}" data-op="${o}">${esc(OP_LABELS[o])}</button>`).join('')}</div>
        </div>
        ${this.full ? `<div class="mal-card"><h3>Examples</h3><div class="mal-chips" style="margin-top:0">${CALC_EX.map((e, i) => `<button type="button" class="mal-chip" data-ex="${i}">${esc(e.label)}</button>`).join('')}</div></div>` : ''}
        ${this.full ? LEARN : ''}
      </div>
      <div class="mal-out" aria-live="polite"></div>`;
    this.elA = this.$('[data-role="a"]'); this.elB = this.$('[data-role="b"]'); this.out = this.$('.mal-out');
    this.elA.value = a;
    if (this.elB) this.elB.value = b;
    this.root.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.op) this.run(btn.dataset.op);
      else if (btn.dataset.ex !== undefined) {
        const x = CALC_EX[+btn.dataset.ex];
        this.elA.value = x.a;
        if (x.b && this.elB) this.elB.value = x.b;
        this.run(x.op);
      } else if (btn.dataset.act === 'tograph' && this.host.toGraph) this.toGraph();
    }, this.sig);
    const onKey = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.run(this.last); } };
    this.elA.addEventListener('keydown', onKey);
    this.elA.addEventListener('input', () => this.emit());
    if (this.elB) { this.elB.addEventListener('keydown', onKey); this.elB.addEventListener('input', () => this.emit()); }
    this.run(this.last, false);
  }
  state() { return { a: this.elA.value, b: this.elB ? this.elB.value : '', op: this.last }; }
  setA(text) { this.elA.value = text; }
  run(op, emit = true) {
    this.last = op;
    this.out.innerHTML = runCalc(op, this.elA.value, this.elB ? this.elB.value : '', { toGraphButton: !!this.host.toGraph });
    this.out.scrollTop = 0;
    for (const b of this.$$('[data-op]')) b.classList.toggle('active', b.dataset.op === op);
    if (emit) this.emit();
  }
  toGraph() {
    const { M } = parseMatrix(this.elA.value);
    this.host.toGraph(M.map(r => r.map(q => q.toNumber())));
  }
}
