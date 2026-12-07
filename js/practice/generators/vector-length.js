import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* integer-length vectors (2-D and 3-D) */
const T2 = [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [7, 24], [0, 5], [0, 7]];
const T3 = [[1, 2, 2], [2, 3, 6], [2, 6, 9], [4, 4, 7], [1, 4, 8], [2, 10, 11], [4, 8, 8], [6, 6, 7]];

const isSq = k => Number.isInteger(Math.sqrt(k));
export const sqrtStr = k => (isSq(k) ? num(Math.sqrt(k)) : `√${k}`);
/* "√25 = 5" or just "√45" */
export const rootEq = k => (isSq(k) ? `√${k} = ${num(Math.sqrt(k))}` : `√${k}`);
export const fixed = (x, d) => x.toFixed(d).replace('-', '−');

function signedShuffle(rng, t) {
  return rng.shuffle(t).map(x => x * rng.sign());
}

export default {
  id: 'vector-length',
  skill: 'vectors.length',
  title: 'Length and distance',
  levels: 3,
  make(rng, level) {
    if (level === 2) {
      // distance between two points
      const d = signedShuffle(rng, rng.bool(0.6) ? rng.pick(T2) : rng.pick(T3));
      const A = d.map(() => rng.int(-5, 5)), B = A.map((x, i) => x + d[i]);
      const sq = d.reduce((s, x) => s + x * x, 0);
      return {
        prompt: `What is the distance between the points ${m(`A = ${vecStr(A)}`)} and ${m(`B = ${vecStr(B)}`)}?`,
        answerType: 'number', answer: Math.sqrt(sq), data: { A, B },
        hint: 'The distance is the length of the arrow from A to B. First find B − A, then take its length.',
        solution: steps(
          step(`B − A = ${vecStr(d)}`, 'subtract position by position'),
          step(`length² = ${d.map(x => `${pn(x)}²`).join(' + ')} = ${d.map(x => num(x * x)).join(' + ')} = ${sq}`),
          step(`distance = ${rootEq(sq)}`),
        ) + ans(sqrtStr(sq)),
      };
    }
    let v;
    if (level === 1) v = signedShuffle(rng, rng.pick(T2));
    else { do v = Array.from({ length: rng.bool(0.3) ? 3 : 2 }, () => rng.int(-7, 7)); while (v.every(x => x === 0)); }
    const sq = v.reduce((s, x) => s + x * x, 0);
    const exact = isSq(sq);
    return {
      prompt: `What is the length of ${m(`v = ${vecStr(v)}`)}?` + (exact ? '' : ` Write it as ${m('√k')} (type <code>sqrt(k)</code>) or as a decimal with 2 places.`),
      answerType: 'number', answer: Math.sqrt(sq), data: { v },
      hint: 'Square each number, add the squares, then take the square root (Pythagoras).',
      solution: steps(
        step(`|v|² = ${v.map(x => `${pn(x)}²`).join(' + ')} = ${v.map(x => num(x * x)).join(' + ')} = ${sq}`),
        step(`|v| = ${rootEq(sq)}${exact ? '' : ` ≈ ${fixed(Math.sqrt(sq), 2)}`}`),
      ) + ans(exact ? sqrtStr(sq) : `√${sq} ≈ ${fixed(Math.sqrt(sq), 2)}`),
    };
  },
  verify(p) {
    // independent: Math.hypot on the raw data
    const d = p.data.v || p.data.B.map((x, i) => x - p.data.A[i]);
    return Math.abs(Math.hypot(...d) - p.answer) < 1e-9 && p.answer > 0;
  },
};
