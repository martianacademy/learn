/* Number formatting and small string helpers for the widgets.
   Ported from reference/lab/core.js — same maths, English text. Pure (no DOM). */

export const EPS = 1e-9;
export const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';
export const COLORS = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#f87171', '#22d3ee', '#fb923c', '#a3e635', '#e879f9'];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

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

/* human-friendly number: 5, 7.5, 1/3, 0.1235 */
export function num(n) {
  if (!isFinite(n)) return fmt(n);
  const ri = Math.round(n);
  if (Math.abs(n - ri) <= 1e-9 * Math.max(1, Math.abs(n))) return fmt(ri, 0);
  const f = toFrac(n, 100);
  if (f) {
    let q = f[1];
    while (q % 2 === 0) q /= 2;
    while (q % 5 === 0) q /= 5;
    if (q !== 1) return (f[0] < 0 ? '−' : '') + Math.abs(f[0]) + '/' + f[1]; // non-terminating decimal → show fraction
  }
  return fmt(n, 4);
}

export const par = s => (s.startsWith('−') || s.includes('/') ? `(${s})` : s);
export const prod = (x, y) => `${par(num(x))}·${par(num(y))}`;

export function coefStr(k, v, first) {
  if (Math.abs(k) < EPS) return '';
  const mag = Math.abs(k);
  let ks = Math.abs(mag - 1) < EPS && v ? '' : num(mag);
  if (v && ks.includes('/')) ks = `(${ks})`;
  return (k < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ')) + ks + v;
}
/* terms = [[coef, 'x'], [coef, 'y'], [const, '']] */
export function polyStr(terms) {
  let s = '';
  for (const [k, v] of terms) s += coefStr(k, v, !s);
  return s || '0';
}
export const OPS = { '=': '=', '<=': '≤', '>=': '≥', '<': '<', '>': '>' };
export const FLIP = { '=': '=', '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
export const linStr = (a, b, c, op = '=') => `${polyStr([[a, 'x'], [b, 'y']])} ${OPS[op]} ${num(c)}`;

/* "2·1 − 3·(−1)" : the left side a·x + b·y with numbers put in */
export function subStr(a, b, x, y) {
  const t = (k, v) => {
    if (Math.abs(k) < EPS) return null;
    const vs = v < 0 ? `(${num(v)})` : num(v), mag = Math.abs(k);
    return { neg: k < 0, s: (Math.abs(mag - 1) < EPS ? '' : par(num(mag)) + '·') + vs };
  };
  return [t(a, x), t(b, y)].filter(Boolean).map((q, i) => (i === 0 ? (q.neg ? '−' : '') : (q.neg ? ' − ' : ' + ')) + q.s).join('') || '0';
}

export function satOp(v, op, c, tol = 1e-9) {
  switch (op) {
    case '=': return Math.abs(v - c) <= tol;
    case '<=': return v <= c + tol;
    case '>=': return v >= c - tol;
    case '<': return v < c - tol;
    case '>': return v > c + tol;
  }
  return false;
}

export const sq = v => (v < 0 ? `(${num(v)})²` : `${num(v)}²`);
export const vstr = v => `(${num(v[0])}, ${num(v[1])})`;
