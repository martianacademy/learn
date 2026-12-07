/* Track 4.3 — eigenvector (1, y) of a 2×2 matrix for a given eigenvalue: solve (A − λI)·v = 0. */
import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { eigPick } from './eigenvalues-2x2.js';

export default {
  id: 'eigenvector-2x2',
  skill: 'eigen.vectors',
  title: 'Eigenvector of a 2 × 2 matrix',
  levels: 3,
  make(rng, level) {
    let pick, lam, y;
    for (;;) {
      pick = eigPick(rng, Math.max(2, level));
      const { P, l1, l2, s, t } = pick;
      // eigenvector for l1 is column 1 = (1, t); for l2 it is column 2 = (s, st ± 1) → (1, (st ± 1)/s) if s ≠ 0
      const useSecond = level >= 2 && s !== 0 && rng.bool();
      lam = useSecond ? l2 : l1;
      y = useSecond ? P[1][1] / P[0][1] : P[1][0];
      break;
    }
    const A = pick.A, [[a, b], [c, d]] = A;
    const r1 = [a - lam, b], r2 = [c, d - lam];
    const row = Math.abs(r1[1]) > 1e-12 ? r1 : r2; // a row with a non-zero second entry gives y directly
    return {
      prompt: `${m(`A = ${matHTML(A)}`)} has the eigenvalue ${m(`λ = ${num(lam)}`)}. Find its eigenvector of the form ${m('v = (1, y)')}: what is ${m('y')}?`,
      answerType: 'number', answer: y, data: { A, lam },
      hint: 'An eigenvector solves (A − λI)·v = 0. Subtract λ from the diagonal and use one row: (row)·(1, y) = 0.',
      solution: steps(
        step(`A − λI = ${matHTML([r1, r2])}`, `subtract ${num(lam)} from both diagonal entries`),
        step(`${num(row[0])}·1 + ${pn(row[1])}·y = 0 → y = ${num(-row[0])} / ${pn(row[1])} = ${num(y)}`, 'one row of (A − λI)·(1, y) = 0'),
        step(`check: A·${vecStr([1, y])} = ${vecStr([a + b * y, c + d * y])} = ${num(lam)}·${vecStr([1, y])}`),
      ) + ans(`y = ${num(y)}`),
    };
  },
  verify(p) {
    // independent: A·(1, y) must equal λ·(1, y) (both rows), and (1, y) is not the zero vector
    const [[a, b], [c, d]] = p.data.A, l = p.data.lam, y = p.answer;
    return Math.abs(a + b * y - l) < 1e-9 && Math.abs(c + d * y - l * y) < 1e-9;
  },
};
