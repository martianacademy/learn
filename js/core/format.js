/* Number formatting, exact fractions and small HTML helpers.
   Pure functions (no DOM) so the practice generators can also run in Node.
   Ported from reference/lab/core.js (num, toFrac, Q, matHTML) with English messages. */

export const EPS = 1e-9;

export const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export function fmt(n, d = 4) {
  if (!isFinite(n)) return isNaN(n) ? '?' : (n > 0 ? '∞' : '−∞');
  let r = Number(n.toFixed(d));
  if (r === 0) r = 0; // drop "-0"
  return String(r).replace('-', '−');
}

/* best fraction p/q with q <= maxDen that equals x (continued fractions); null if none */
export function toFrac(x, maxDen = 1000) {
  if (!isFinite(x)) return null;
  const sgn = x < 0 ? -1 : 1, ax = Math.abs(x), tol = 1e-9 * Math.max(1, ax);
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0, b = ax;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(ax - h1 / k1) <= tol) return [sgn * h1, k1];
    const fr = b - a;
    if (fr < 1e-15) break;
    b = 1 / fr;
  }
  return null;
}

/* human-friendly number: 5, 7.5, 1/3, 0.1235 (uses the real minus sign −) */
export function num(n) {
  if (!isFinite(n)) return fmt(n);
  const ri = Math.round(n);
  if (Math.abs(n - ri) <= 1e-9 * Math.max(1, Math.abs(n))) return fmt(ri, 0);
  const f = toFrac(n, 100);
  if (f) {
    let q = f[1];
    while (q % 2 === 0) q /= 2;
    while (q % 5 === 0) q /= 5;
    if (q !== 1) return (f[0] < 0 ? '−' : '') + Math.abs(f[0]) + '/' + f[1]; // non-terminating decimal → fraction
  }
  return fmt(n, 4);
}

/* number wrapped in brackets when negative or a fraction: used inside products like 3·(−2) */
export const par = s => (s.startsWith('−') || s.includes('/') ? `(${s})` : s);
export const pn = n => par(num(n));

/* "(3, −1)" */
export const vecStr = v => `(${v.map(num).join(', ')})`;

/* "2x + 3y" style linear expression; terms = [[coef, 'x'], [coef, 'y'], [const, '']] */
function coefStr(k, v, first) {
  if (Math.abs(k) < EPS) return '';
  const mag = Math.abs(k);
  let ks = Math.abs(mag - 1) < EPS && v ? '' : num(mag);
  if (v && ks.includes('/')) ks = `(${ks})`;
  return (k < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ')) + ks + v;
}
export function polyStr(terms) {
  let s = '';
  for (const [k, v] of terms) s += coefStr(k, v, !s);
  return s || '0';
}
export const linStr = (a, b, c) => `${polyStr([[a, 'x'], [b, 'y']])} = ${num(c)}`;

/* ---------------- exact fractions (BigInt) ---------------- */

const babs = n => (n < 0n ? -n : n);
function bgcd(a, b) { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; }

export class Q {
  constructor(n, d = 1n) {
    if (typeof n === 'number') n = BigInt(n);
    if (typeof d === 'number') d = BigInt(d);
    if (d === 0n) throw new Error('Cannot divide by 0');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Q ? x : new Q(BigInt(x)); }
  add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = Q.of(o); if (o.n === 0n) throw new Error('Cannot divide by 0'); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  isZero() { return this.n === 0n; }
  eq(o) { o = Q.of(o); return this.n === o.n && this.d === o.d; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { const s = this.d === 1n ? babs(this.n).toString() : `${babs(this.n)}/${this.d}`; return (this.n < 0n ? '−' : '') + s; }
}

/* ---------------- HTML matrix ---------------- */

const cellStr = v => (v instanceof Q ? v.toString() : typeof v === 'number' ? num(v) : String(v));
export function matHTML(M, o = {}) {
  const hl = new Set(o.hl || []);
  let h = '<table class="mat">';
  M.forEach((row, i) => {
    h += `<tr${hl.has(i) ? ' class="hl"' : ''}>`;
    row.forEach(v => { h += `<td>${esc(cellStr(v))}</td>`; });
    h += '</tr>';
  });
  return h + '</table>';
}

/* column vector as a one-column matrix */
export const colHTML = v => matHTML(v.map(x => [x]));
