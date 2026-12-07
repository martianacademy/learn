/* Track 4.5 — singular values of a 2×2 matrix: σ = √(eigenvalues of AᵀA). Nice cases only. */
import { num, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const isSq = n => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
const rootStr = n => (isSq(n) ? num(Math.round(Math.sqrt(n))) : `√${n}`);

export default {
  id: 'svd-singular-values-2x2',
  skill: 'svd.values',
  title: 'Singular values of a 2 × 2 matrix',
  levels: 3,
  make(rng, level) {
    let A;
    for (;;) {
      if (level === 1) {
        const p = rng.nz(-5, 5), q = rng.nz(-5, 5);
        A = rng.bool() ? [[p, 0], [0, q]] : [[0, p], [q, 0]];
      } else if (level === 2) {
        const a = rng.int(-4, 4), b = rng.nz(-4, 4);
        A = rng.pick([[[a, b], [b, a]], [[a, -b], [b, a]], [[3, 4], [-4, 3]].map(r => r.map(x => x * (rng.bool() ? 1 : -1)))]);
        if (rng.bool(0.3)) { const [[a1, b1], [c1, d1]] = A; A = [[c1, d1], [a1, b1]]; } // swapping rows does not change σ
      } else {
        A = [[rng.int(-4, 4), rng.int(-4, 4)], [rng.int(-4, 4), rng.int(-4, 4)]];
      }
      const F = A.flat().reduce((s, x) => s + x * x, 0), D = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const disc = F * F - 4 * D * D;
      if (F === 0 || !isSq(disc)) continue;
      if (level === 3 && (A.flat().filter(x => x !== 0).length < 3)) continue;
      const sq = Math.round(Math.sqrt(disc)), e1 = (F + sq) / 2, e2 = (F - sq) / 2;
      const AtA = [[A[0][0] ** 2 + A[1][0] ** 2, A[0][0] * A[0][1] + A[1][0] * A[1][1]], [0, A[0][1] ** 2 + A[1][1] ** 2]];
      AtA[1][0] = AtA[0][1];
      const tr = AtA[0][0] + AtA[1][1], det = AtA[0][0] * AtA[1][1] - AtA[0][1] ** 2;
      return {
        prompt: `Find the two singular values ${m('σ₁ ≥ σ₂')} of ${m(`A = ${matHTML(A)}`)}. Exact forms like ${m('sqrt(45)')} are fine, or round to 2 decimal places.`,
        answerType: 'vector', answer: [Math.sqrt(e1), Math.sqrt(e2)], labels: ['σ₁', 'σ₂'], data: { A },
        hint: 'Compute AᵀA, find its two eigenvalues (they are never negative), and take their square roots.',
        solution: steps(
          step(`AᵀA = ${matHTML(AtA)}`, 'Aᵀ times A is always symmetric'),
          step(`trace = ${num(tr)}, determinant = ${num(det)} → λ² − ${num(tr)}λ${det ? ` + ${num(det)}` : ''} = 0`),
          step(`λ = ${num(e1)} and ${num(e2)}`, 'eigenvalues of AᵀA'),
          step(`σ₁ = ${rootStr(e1)}, σ₂ = ${rootStr(e2)}`, 'singular values are the square roots'),
        ) + ans(`${rootStr(e1)}, ${rootStr(e2)}`),
      };
    }
  },
  verify(p) {
    // independent: σ₁ = largest and σ₂ = smallest length of A·u over all unit vectors u (search the angle numerically)
    const [[a, b], [c, d]] = p.data.A;
    const len = th => Math.hypot(a * Math.cos(th) + b * Math.sin(th), c * Math.cos(th) + d * Math.sin(th));
    const refine = (th, sgn) => {
      let lo = th - 0.01, hi = th + 0.01;
      for (let i = 0; i < 100; i++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (sgn * len(m1) < sgn * len(m2)) lo = m1; else hi = m2;
      }
      return len((lo + hi) / 2);
    };
    let best = 0, worst = 0;
    for (let i = 0; i < 2000; i++) {
      const th = (Math.PI * i) / 2000;
      if (len(th) > len(best)) best = th;
      if (len(th) < len(worst)) worst = th;
    }
    const s1 = refine(best, 1), s2 = refine(worst, -1);
    return Math.abs(s1 - p.answer[0]) < 1e-6 && Math.abs(s2 - p.answer[1]) < 1e-6;
  },
};
