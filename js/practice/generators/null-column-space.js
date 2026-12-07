import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { forwardElim, rankByMinors, augHTML, elimStepsHTML } from './solve-3x3.js';

const YES = 'Yes', NO = 'No';

/* 3×3 matrix of rank exactly 2 whose null space is spanned by (p, q, 1) */
function rank2With(rng, p, q) {
  for (;;) {
    const row = () => { const a = rng.int(-3, 3), b = rng.int(-3, 3); return [a, b, -(a * p + b * q)]; };
    const r1 = row(), r2 = row(), s = rng.int(-2, 2), t = rng.int(-2, 2);
    const M = rng.shuffle([r1, r2, r1.map((v, j) => s * v + t * r2[j])]);
    if (forwardElim(M).rank === 2) return M;
  }
}
const Av = (M, v) => M.map(r => r.reduce((s, x, j) => s + x * v[j], 0));
const rowDots = (M, v) => M.map(r => `${r.map((x, j) => `${pn(x)}·${pn(v[j])}`).join(' + ')} = ${num(r.reduce((s, x, j) => s + x * v[j], 0))}`).join('<br>');

export default {
  id: 'null-column-space',
  skill: 'matrices.subspaces',
  title: 'Null space and column space',
  levels: 3,
  make(rng, level) {
    const p = rng.int(-3, 3), q = rng.int(-3, 3), M = rank2With(rng, p, q), n = [p, q, 1];
    if (level === 1) {
      const inside = rng.bool(), k = rng.nz(-2, 2);
      let v = n.map(x => k * x);
      if (!inside) { const j = rng.int(0, 2); v = v.slice(); v[j] += rng.nz(-2, 2); }
      const out = Av(M, v), zero = out.every(x => x === 0), answer = zero ? YES : NO;
      return {
        prompt: `Is ${m(`v = ${vecStr(v)}`)} in the null space of ${m('A')} = ${matHTML(M)}?`,
        answerType: 'choice', choices: [YES, NO], answer, data: { M, v },
        hint: 'v is in the null space exactly when A·v = 0. Take the dot product of each row with v.',
        solution: steps(step(rowDots(M, v), 'each row of A times v'), step(`A·v = ${vecStr(out)}`, zero ? 'all zeros: A squashes v to 0' : 'not all zeros, so A does not send v to 0')) + ans(answer),
      };
    }
    if (level === 2) {
      const { U, steps: st } = forwardElim(M);
      return {
        prompt: `${m('A')} = ${matHTML(M)} has rank 2, so its null space is a line. Find the vector ${m('(x, y, z)')} on that line with ${m('z = 1')}.`,
        answerType: 'vector', labels: ['x =', 'y =', 'z ='], answer: n, data: { M },
        hint: 'Eliminate A to a staircase (the right side is 0). Put z = 1, solve the second pivot row for y, then the first for x.',
        solution: steps(step(augHTML(M), 'solve A·x = 0'), elimStepsHTML(M, st), step(`set z = 1 (the free variable) and back-substitute in ${augHTML(U.slice(0, 2))}`), step(`x = ${num(p)}, y = ${num(q)}, z = 1`, 'check: every row of A times this vector gives 0')) + ans(vecStr(n)),
      };
    }
    // level 3: is b in the column space (does A·x = b have a solution)?
    const x = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
    let b = Av(M, x);
    if (rng.bool()) { const b0 = b; do { b = b0.slice(); b[rng.int(0, 2)] += rng.nz(-3, 3); } while (forwardElim(M.map((r, i) => [...r, b[i]])).rank === 2); }
    const Mb = M.map((r, i) => [...r, b[i]]), { steps: st, U } = forwardElim(Mb, 3);
    const answer = U[2][3].isZero() ? YES : NO;
    return {
      prompt: `Is ${m(`b = ${vecStr(b)}`)} in the column space of ${m('A')} = ${matHTML(M)}?<br>In other words: does ${m('A·x = b')} have a solution?`,
      answerType: 'choice', choices: [YES, NO], answer, data: { M, b },
      hint: 'Eliminate [A | b]. A has rank 2, so one row of A becomes all zeros. Check what happens to b in that row.',
      solution: steps(step(augHTML(Mb, 3), 'augmented matrix [A | b]'), elimStepsHTML(Mb, st, 3), step(`last row: 0 = ${U[2][3]}`, answer === YES ? 'true, so the system has solutions: b is a combination of the columns' : 'impossible, so no x works: b is outside the column space')) + ans(answer),
    };
  },
  verify(p) {
    const M = p.data.M;
    if (p.answerType === 'vector') return rankByMinors(M) === 2 && p.answer[2] === 1 && M.every(r => Math.abs(r.reduce((s, x, j) => s + x * p.answer[j], 0)) < 1e-9);
    if (p.data.v) {
      // independent: column view — A·v = v₁·(column 1) + v₂·(column 2) + v₃·(column 3)
      const cols = [0, 1, 2].map(j => M.map(r => r[j])), out = [0, 1, 2].map(i => cols.reduce((s, c, j) => s + c[i] * p.data.v[j], 0));
      return p.answer === (out.every(x => x === 0) ? YES : NO);
    }
    // independent: b reachable ⇔ rank([A | b]) = rank(A), ranks from minors
    const rA = rankByMinors(M), rAb = rankByMinors(M.map((r, i) => [...r, p.data.b[i]]));
    return p.answer === (rA === rAb ? YES : NO);
  },
};
