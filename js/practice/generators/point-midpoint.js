/* Track 1.2 — midpoint of a segment, and the missing endpoint when the midpoint is known. */
import { num, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'point-midpoint',
  skill: 'coord.midpoint',
  title: 'Midpoint',
  levels: 3,
  make(rng, level) {
    if (level === 3) {
      // given A and the midpoint M, find B = 2M − A
      const A = [rng.int(-6, 6), rng.int(-6, 6)], M = [rng.int(-5, 5), rng.int(-5, 5)];
      if (A[0] === M[0] && A[1] === M[1]) M[0] += 1;
      const B = [2 * M[0] - A[0], 2 * M[1] - A[1]];
      return {
        prompt: `${m('M')} is the midpoint of the segment from ${m(`A = ${vecStr(A)}`)} to ${m('B')}. If ${m(`M = ${vecStr(M)}`)}, what is ${m('B')}?`,
        answerType: 'pair', answer: B, data: { A, M, mode: 'end' },
        hint: 'M is halfway, so going from A to M and then the same amount again lands on B: B = 2·M − A.',
        solution: steps(
          step(`from A to M: across ${num(M[0] - A[0])}, up ${num(M[1] - A[1])}`),
          step(`B = M + (M − A) = (${num(M[0])} + ${num(M[0] - A[0])}, ${num(M[1])} + ${num(M[1] - A[1])}) = ${vecStr(B)}`.replace(/\+ −/g, '− ').replace(/\+ -/g, '− '), 'take the same step again'),
        ) + ans(vecStr(B)),
      };
    }
    // levels 1 and 2: midpoint of A and B (level 1: whole-number answers, level 2: halves allowed)
    const A = [rng.int(-8, 8), rng.int(-8, 8)];
    let B;
    do {
      B = [rng.int(-8, 8), rng.int(-8, 8)];
      if (level === 1) { if ((A[0] + B[0]) % 2) B[0] += B[0] < 8 ? 1 : -1; if ((A[1] + B[1]) % 2) B[1] += B[1] < 8 ? 1 : -1; }
    } while (B[0] === A[0] && B[1] === A[1]);
    const Mx = (A[0] + B[0]) / 2, My = (A[1] + B[1]) / 2;
    return {
      prompt: `Find the midpoint of ${m(`A = ${vecStr(A)}`)} and ${m(`B = ${vecStr(B)}`)}.${level === 2 ? ' Halves like 2.5 are fine.' : ''}`,
      answerType: 'pair', answer: [Mx, My], data: { A, B, mode: 'mid' },
      hint: 'The midpoint is the average: add the two x values and halve, then do the same for the y values.',
      solution: steps(
        step(`x = (${num(A[0])} + ${B[0] < 0 ? `(${num(B[0])})` : num(B[0])}) / 2 = ${num(A[0] + B[0])} / 2 = ${num(Mx)}`),
        step(`y = (${num(A[1])} + ${B[1] < 0 ? `(${num(B[1])})` : num(B[1])}) / 2 = ${num(A[1] + B[1])} / 2 = ${num(My)}`),
      ) + ans(vecStr([Mx, My])),
    };
  },
  verify(p) {
    const d = p.data, [x, y] = p.answer;
    if (d.mode === 'end') {
      // independent: the midpoint of A and the answer must be M
      return (d.A[0] + x) / 2 === d.M[0] && (d.A[1] + y) / 2 === d.M[1];
    }
    // independent: the answer is the same distance from A and from B, and lies on segment AB (collinear, between)
    const dA = Math.hypot(x - d.A[0], y - d.A[1]), dB = Math.hypot(x - d.B[0], y - d.B[1]);
    const cross = (d.B[0] - d.A[0]) * (y - d.A[1]) - (d.B[1] - d.A[1]) * (x - d.A[0]);
    return Math.abs(dA - dB) < 1e-9 && Math.abs(cross) < 1e-9 && Math.abs(dA + dB - Math.hypot(d.B[0] - d.A[0], d.B[1] - d.A[1])) < 1e-9;
  },
};
