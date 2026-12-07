/* Track 4.3 — eigenvalues of a 2×2 matrix from det(A − λI) = 0. Built as A = P·D·P⁻¹ with det P = 1 → integer eigenvalues. */
import { num, pn, matHTML, polyStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* A = P·diag(l1, l2)·P⁻¹ for P = [[1, s], [t, st + e]] with det P = e = ±1 (so P⁻¹ is an integer matrix) */
export function eigBuild(s, t, l1, l2, e = 1) {
  const P = [[1, s], [t, s * t + e]], Pi = [[e * (s * t + e), -e * s], [-e * t, e]];
  const PD = [[P[0][0] * l1, P[0][1] * l2], [P[1][0] * l1, P[1][1] * l2]];
  const A = [0, 1].map(i => [0, 1].map(j => PD[i][0] * Pi[0][j] + PD[i][1] * Pi[1][j]));
  return { A, P };
}
export function eigPick(rng, level) {
  for (;;) {
    let s, t, e = 1;
    if (level === 1) { s = rng.int(-3, 3); t = 0; if (rng.bool()) [s, t] = [0, s]; }
    else { const R = level === 2 ? 1 : 2; s = rng.int(-R, R); t = rng.int(-R - 1, R + 1); e = rng.sign(); }
    const L = level === 1 ? 5 : level === 2 ? 5 : 6;
    const l1 = rng.int(-L, L), l2 = rng.int(-L, L);
    if (l1 === l2) continue;
    const { A, P } = eigBuild(s, t, l1, l2, e);
    if (A.flat().some(x => Math.abs(x) > 12)) continue;
    return { A, P, s, t, l1, l2 };
  }
}
const charPoly = (tr, det) => `λ² ${tr >= 0 ? '−' : '+'} ${num(Math.abs(tr))}λ ${det >= 0 ? '+' : '−'} ${num(Math.abs(det))}`.replace(' 1λ', ' λ').replace('− 0λ ', '').replace('+ 0λ ', '').replace(/ [+−] 0$/, '');

export default {
  id: 'eigenvalues-2x2',
  skill: 'eigen.values',
  title: 'Eigenvalues of a 2 × 2 matrix',
  levels: 3,
  make(rng, level) {
    const { A, l1, l2 } = eigPick(rng, level);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    const [[a, b], [c, d]] = A, tr = a + d, det = a * d - b * c;
    const tri = b === 0 || c === 0;
    return {
      prompt: `Find both eigenvalues of ${m(`A = ${matHTML(A)}`)}. Put the larger one first.`,
      answerType: 'vector', answer: [hi, lo], labels: ['λ₁ (larger)', 'λ₂ (smaller)'], data: { A },
      hint: tri ? 'The matrix is triangular (a 0 in a corner), so det(A − λI) is just (a − λ)(d − λ).' : 'Solve det(A − λI) = 0, which for a 2 × 2 matrix is λ² − (a + d)·λ + (ad − bc) = 0.',
      solution: steps(
        step(`det(A − λI) = (${num(a)} − λ)(${num(d)} − λ) − ${pn(b)}·${pn(c)}`),
        step(`= ${charPoly(tr, det)}`, `trace a + d = ${num(tr)}, determinant ad − bc = ${num(det)}`),
        step(`= (λ − ${pn(hi)})(λ − ${pn(lo)}) = 0`, 'two numbers that add to the trace and multiply to the determinant'),
        step(`λ₁ = ${num(hi)}, λ₂ = ${num(lo)}`),
      ) + ans(`${num(hi)}, ${num(lo)}`),
    };
  },
  verify(p) {
    // independent: both numbers must make A − λI singular (determinant 0), and they must be different
    const [[a, b], [c, d]] = p.data.A, [x, y] = p.answer;
    const sing = l => Math.abs((a - l) * (d - l) - b * c) < 1e-9;
    return sing(x) && sing(y) && x > y;
  },
};
