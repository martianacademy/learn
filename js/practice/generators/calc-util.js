/* Shared helpers for the Track 5 calculus generators (pure, Node-safe). Not a generator itself.
   A polynomial in x (and y) is a list of terms { k, px, py }: k·x^px·y^py. */
import { num, pn } from '../../core/format.js';

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = n => String(n).split('').map(c => SUP[c] ?? c).join('');
const pow = (v, p) => (p === 0 ? '' : p === 1 ? v : v + sup(p));

/* "3x²y − x + 4" */
export function termsStr(terms) {
  let s = '';
  for (const t of terms) {
    if (Math.abs(t.k) < 1e-12) continue;
    const vars = pow('x', t.px || 0) + pow('y', t.py || 0);
    const mag = Math.abs(t.k);
    let ks = mag === 1 && vars ? '' : num(mag);
    if (vars && ks.includes('/')) ks = `(${ks})`;
    s += (t.k < 0 ? (s ? ' − ' : '−') : (s ? ' + ' : '')) + ks + vars;
  }
  return s || '0';
}

/* exact symbolic partial derivative of a term list with respect to 'x' or 'y' */
export function dTerms(terms, v) {
  const out = [];
  for (const t of terms) {
    const p = v === 'x' ? (t.px || 0) : (t.py || 0);
    if (!p) continue;
    out.push(v === 'x' ? { k: t.k * p, px: p - 1, py: t.py || 0 } : { k: t.k * p, px: t.px || 0, py: p - 1 });
  }
  return out;
}

export const evalTerms = (terms, x, y = 0) => terms.reduce((s, t) => s + t.k * Math.pow(x, t.px || 0) * Math.pow(y, t.py || 0), 0);

/* the same terms with the numbers written in: "3·(−2)²·4 − (−2)" */
export function substStr(terms, x, y = 0) {
  let s = '';
  for (const t of terms) {
    if (Math.abs(t.k) < 1e-12) continue;
    const parts = [];
    const mag = Math.abs(t.k);
    if (mag !== 1 || t.k < 0 || (!t.px && !t.py)) parts.push(num(mag)); // −1·2³, not −2³
    if (t.px) parts.push(pn(x) + (t.px !== 1 ? sup(t.px) : ''));
    if (t.py) parts.push(pn(y) + (t.py !== 1 ? sup(t.py) : ''));
    s += (t.k < 0 ? (s ? ' − ' : '−') : (s ? ' + ' : '')) + parts.join('·');
  }
  return s || '0';
}

/* central-difference derivative, used by verify() as an independent check of the exact rules */
export function numDeriv(f, x, h = 1e-4) { return (f(x + h) - f(x - h)) / (2 * h); }
export const close = (a, b, rel = 1e-5) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(b));
