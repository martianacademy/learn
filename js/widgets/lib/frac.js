/* Exact fractions (BigInt) and the HTML matrix renderer.
   Ported from reference/lab/core.js — same maths, English messages. Pure. */
import { esc, num } from './format.js';

const babs = n => (n < 0n ? -n : n);
function bgcd(a, b) { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; }

export class Q {
  constructor(n, d = 1n) {
    if (d === 0n) throw new Error("Can't divide by 0");
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static parse(str) {
    const s = String(str).trim().replace(/[−–]/g, '-').replace(/^\+/, '');
    let m = s.match(/^(-?\d+)\/(-?\d+)$/);
    if (m) return new Q(BigInt(m[1]), BigInt(m[2]));
    m = s.match(/^(-?)(\d*)(?:\.(\d*))?$/);
    if (m && (m[2] || m[3])) {
      const frac = m[3] || '';
      const n = BigInt((m[2] || '0') + frac) * (m[1] ? -1n : 1n);
      return new Q(n, 10n ** BigInt(frac.length));
    }
    throw new Error(`"${str}" doesn't look like a number (write it like 3, −1.5 or 2/3)`);
  }
  static int(k) { return new Q(BigInt(k)); }
  add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Q(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0n) throw new Error("Can't divide by 0"); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  abs() { return new Q(babs(this.n), this.d); }
  isZero() { return this.n === 0n; }
  isOne() { return this.n === 1n && this.d === 1n; }
  sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { const s = this.d === 1n ? babs(this.n).toString() : `${babs(this.n)}/${this.d}`; return (this.n < 0n ? '−' : '') + s; }
}
export const qp = q => (q.sign() < 0 || q.d !== 1n ? `(${q})` : `${q}`);

const cellStr = v => (v instanceof Q ? v.toString() : typeof v === 'number' ? num(v) : String(v));
/* o: { aug: column index of the "|" line, hl: highlighted rows, piv: [row, col] } */
export function matHTML(M, o = {}) {
  const hl = new Set(o.hl || []), aug = o.aug ?? -1;
  let h = '<table class="mal-mat">';
  M.forEach((row, i) => {
    h += `<tr${hl.has(i) ? ' class="hl"' : ''}>`;
    row.forEach((v, j) => {
      const cls = [j === aug ? 'aug' : '', o.piv && o.piv[0] === i && o.piv[1] === j ? 'piv' : ''].filter(Boolean).join(' ');
      h += `<td${cls ? ` class="${cls}"` : ''}>${esc(cellStr(v))}</td>`;
    });
    h += '</tr>';
  });
  return h + '</table>';
}
