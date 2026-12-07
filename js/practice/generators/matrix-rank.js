import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { forwardElim, augHTML, elimStepsHTML, rankByMinors } from './solve-3x3.js';

/* a rows×cols integer matrix with exactly the requested rank (checked by elimination) */
function withRank(rng, rows, cols, rank, lim) {
  for (;;) {
    const basis = Array.from({ length: rank }, () => Array.from({ length: cols }, () => rng.int(-lim, lim)));
    const M = basis.slice();
    while (M.length < rows) {
      const coef = basis.map(() => rng.int(-2, 2));
      M.push(Array.from({ length: cols }, (_, j) => basis.reduce((s, r, k) => s + coef[k] * r[j], 0)));
    }
    const S = rng.shuffle(M);
    if (forwardElim(S).rank === rank) return S;
  }
}

export default {
  id: 'matrix-rank',
  skill: 'matrices.rank',
  title: 'Rank and nullity',
  levels: 3,
  make(rng, level) {
    let rows, cols, rank;
    if (level === 1) { rows = 2; cols = rng.pick([2, 3]); rank = rng.pick([1, 2]); }
    else if (level === 2) { rows = 3; cols = 3; rank = rng.pick([1, 2, 2, 3]); }
    else { rows = 3; cols = rng.pick([3, 4]); rank = rng.pick([1, 2, 2, 3]); }
    const M = withRank(rng, rows, cols, rank, 3), { steps: st, rank: r } = forwardElim(M);
    const work = [step(augHTML(M), 'eliminate to a staircase')];
    if (st.length) work.push(elimStepsHTML(M, st));
    work.push(step(`pivots: ${r}  →  rank = ${r}`, 'count the rows that are not all zero after elimination'));
    if (level === 3) {
      const nullity = cols - r;
      work.push(step(`nullity = n − rank = ${cols} − ${r} = ${nullity}`, `${cols} columns (unknowns); every column without a pivot is a free variable`));
      return {
        prompt: `How many free variables does ${m('A·x = 0')} have for ${m('A')} = ${augHTML(M)} (this is the <b>nullity</b> of A, the dimension of its null space)?`,
        answerType: 'number', answer: nullity, data: { M, q: 'nullity' },
        hint: 'Find the rank by elimination, then subtract it from the number of columns.',
        solution: steps(...work) + ans(num(nullity)),
      };
    }
    return {
      prompt: `What is the rank of ${m('A')} = ${augHTML(M)}?`,
      answerType: 'number', answer: r, data: { M, q: 'rank' },
      hint: 'Eliminate until you get a staircase, then count the pivots (non-zero rows). A row that is a multiple or a sum of other rows turns into zeros.',
      solution: steps(...work) + ans(num(r)),
    };
  },
  verify(p) {
    // independent: rank from minors (largest non-zero sub-determinant)
    const rk = rankByMinors(p.data.M);
    return p.answer === (p.data.q === 'nullity' ? p.data.M[0].length - rk : rk);
  },
};
