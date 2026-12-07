/* Broadcasting widget — type two NumPy shapes and see them lined up from the right, padded with 1s, compared
   position by position, with the result shape or the error NumPy would raise. No canvas.
   config: { a: '4, 3', b: '3', editable: true, height, alt } */
import { esc } from './lib/format.js';

const CSS = `
.mal-w .mal-bc{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;height:var(--mal-h,300px);overflow:auto}
.mal-w .mal-bc-in{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}
.mal-w .mal-bc-in label{display:flex;align-items:center;gap:8px;font:13px var(--mono);color:var(--muted)}
.mal-w .mal-bc-in input{width:130px}
.mal-w .mal-bc-tab{border-collapse:collapse;margin:14px 0 8px;font:14px var(--mono)}
.mal-w .mal-bc-tab th{color:var(--dim);font-weight:400;text-align:left;padding:4px 12px 4px 0;font-size:12px}
.mal-w .mal-bc-tab td{padding:4px 10px;text-align:center;border:1px solid var(--line);min-width:44px}
.mal-w .mal-bc-tab td.pad{color:var(--dim);font-style:italic}
.mal-w .mal-bc-tab td.ok{color:var(--ok)}
.mal-w .mal-bc-tab td.str{color:var(--warn)}
.mal-w .mal-bc-tab td.bad{color:var(--bad);border-color:color-mix(in srgb,var(--bad) 60%,transparent)}
.mal-w .mal-bc-res{font:14px var(--mono);margin:6px 0}
.mal-w .mal-bc-res b.ok{color:var(--ok)} .mal-w .mal-bc-res b.bad{color:var(--bad)}
.mal-w .mal-bc-key{color:var(--dim);font-size:12px;margin-top:6px}`;

function ensureStyle() {
  if (typeof document === 'undefined' || document.querySelector('style[data-mal="broadcast-shapes"]')) return;
  const st = document.createElement('style');
  st.dataset.mal = 'broadcast-shapes';
  st.textContent = CSS;
  document.head.appendChild(st);
}

/* "(4, 3)", "4,3", "4 3", "(3,)", "()" → [4, 3] …; throws on anything else */
export function parseShape(text) {
  const s = String(text).trim().replace(/^\(|\)$/g, '').trim();
  if (!s) return [];
  const parts = s.split(/[\s,]+/).filter(Boolean);
  return parts.map(p => {
    if (!/^\d+$/.test(p)) throw new Error(`"${p}" is not a whole number`);
    return +p;
  });
}
export const shapeText = s => (s.length === 1 ? `(${s[0]},)` : `(${s.join(', ')})`);

/* NumPy rule: align from the right, pad with 1s; sizes must be equal or one of them 1 */
export function broadcast(a, b) {
  const n = Math.max(a.length, b.length), pa = n - a.length, pb = n - b.length;
  const A = [...Array(pa).fill(1), ...a], B = [...Array(pb).fill(1), ...b];
  const cols = A.map((x, i) => {
    const y = B[i];
    const status = x === y ? 'ok' : x === 1 || y === 1 ? 'str' : 'bad';
    return { x, y, padA: i < pa, padB: i < pb, status, out: status === 'bad' ? null : Math.max(x, y) };
  });
  const bad = cols.findIndex(c => c.status === 'bad');
  return { cols, out: bad < 0 ? cols.map(c => c.out) : null, bad };
}

export class BroadcastShapesWidget {
  constructor(root, cfg = {}) {
    ensureStyle();
    this.root = root; this.cfg = cfg;
    this.a = cfg.a != null ? String(cfg.a) : '4, 3';
    this.b = cfg.b != null ? String(cfg.b) : '3';
    this._ac = new AbortController();
    const ro = cfg.editable === false ? ' readonly' : '';
    root.innerHTML = `<div class="mal-bc">
      <div class="mal-bc-in">
        <label>a.shape <input type="text" data-k="a" spellcheck="false" aria-label="shape of a"${ro}></label>
        <label>b.shape <input type="text" data-k="b" spellcheck="false" aria-label="shape of b"${ro}></label>
      </div>
      ${cfg.editable === false ? '' : `<div class="mal-chips">${[['4, 3', '3'], ['4, 3', '4'], ['4, 1', '1, 3'], ['4, 1', '3'], ['2, 3, 4', '3, 1'], ['32, 28, 28', '28']].map(([x, y]) => `<button type="button" class="mal-chip" data-a="${x}" data-b="${y}">${shapeText(parseShape(x))} + ${shapeText(parseShape(y))}</button>`).join('')}</div>`}
      <div data-role="out"></div>
    </div>`;
    this.inp = { a: root.querySelector('[data-k="a"]'), b: root.querySelector('[data-k="b"]') };
    this.inp.a.value = this.a; this.inp.b.value = this.b;
    const sig = { signal: this._ac.signal };
    for (const k of ['a', 'b']) this.inp[k].addEventListener('input', () => { this[k] = this.inp[k].value; this.update(); }, sig);
    root.addEventListener('click', e => {
      const btn = e.target.closest('button[data-a]');
      if (!btn) return;
      this.a = this.inp.a.value = btn.dataset.a; this.b = this.inp.b.value = btn.dataset.b; this.update();
    }, sig);
    this.update(false);
  }
  result() {
    try { const a = parseShape(this.a), b = parseShape(this.b); return { a, b, ...broadcast(a, b) }; }
    catch (e) { return { error: e.message }; }
  }
  update(emit = true) {
    const out = this.root.querySelector('[data-role="out"]'), R = this.result();
    if (R.error) out.innerHTML = `<p class="mal-err">${esc(R.error)} — type sizes like <code>4, 3</code> or <code>(3,)</code></p>`;
    else {
      const cell = (v, pad, st) => `<td class="${pad ? 'pad' : st}">${v}</td>`;
      const n = R.cols.length;
      let h = '<table class="mal-bc-tab"><tr><th></th>' + R.cols.map((_, i) => `<th>axis ${i - n}</th>`).join('') + '</tr>';
      h += `<tr><th>a</th>${R.cols.map(c => cell(c.x, c.padA, c.status)).join('')}</tr>`;
      h += `<tr><th>b</th>${R.cols.map(c => cell(c.y, c.padB, c.status)).join('')}</tr>`;
      h += `<tr><th>a + b</th>${R.cols.map(c => `<td class="${c.status}">${c.out == null ? '✕' : c.out}</td>`).join('')}</tr></table>`;
      h += R.out
        ? `<div class="mal-bc-res">(a + b).shape = <b class="ok">${shapeText(R.out)}</b></div>`
        : `<div class="mal-bc-res"><b class="bad">ValueError</b>: sizes ${R.cols[R.bad].x} and ${R.cols[R.bad].y} at axis ${R.bad - n} are different and neither is 1</div>`;
      h += '<div class="mal-bc-key">Shapes are lined up from the right. <i>Italic</i> = a 1 added on the left. Yellow = a size-1 axis is stretched (copied) to match. Green = sizes already equal.</div>';
      out.innerHTML = h;
    }
    if (emit && typeof this.cfg.onChange === 'function') this.cfg.onChange(this.state());
  }
  state() { const R = this.result(); return { a: this.a, b: this.b, out: R.out || null, error: R.error || (R.out ? null : 'cannot broadcast') }; }
  destroy() { this._ac.abort(); this.root.innerHTML = ''; }
}
