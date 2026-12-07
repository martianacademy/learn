import { num, pn, Q, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'inverse-2x2',
  skill: 'matrices.inverse2',
  title: 'Inverse of a 2×2 matrix',
  levels: 3,
  make(rng, level) {
    let a, b, c, d, det;
    const okDet = level === 1 ? x => Math.abs(x) === 1 : level === 2 ? x => Math.abs(x) >= 2 && Math.abs(x) <= 5 : x => Math.abs(x) === 1 || Math.abs(x) === 2;
    do { a = rng.int(-5, 5); b = rng.int(-5, 5); c = rng.int(-5, 5); d = rng.int(-5, 5); det = a * d - b * c; }
    while (!okDet(det) || (b === 0 && c === 0));
    const M = [[a, b], [c, d]], D = new Q(det);
    const invQ = [[new Q(d).div(D), new Q(-b).div(D)], [new Q(-c).div(D), new Q(a).div(D)]];
    const inv = invQ.map(r => r.map(q => q.toNumber()));
    const work = [
      step(`det = ${pn(a)}·${pn(d)} − ${pn(b)}·${pn(c)} = ${num(det)}`, 'not 0, so the inverse exists'),
      step(`swap a and d, change the signs of b and c: ${matHTML([[d, -b], [-c, a]])}`),
      step(`divide every entry by det = ${num(det)}: ${matHTML(invQ)}`),
    ];
    if (level === 3) {
      const x = [rng.int(-5, 5), rng.int(-5, 5)], bv = [a * x[0] + b * x[1], c * x[0] + d * x[1]];
      const qp = q => (q.n < 0n || q.d !== 1n ? `(${q})` : q.toString());
      work.push(step(`x = A⁻¹·b = (${qp(invQ[0][0])}·${pn(bv[0])} + ${qp(invQ[0][1])}·${pn(bv[1])}, ${qp(invQ[1][0])}·${pn(bv[0])} + ${qp(invQ[1][1])}·${pn(bv[1])}) = (${num(x[0])}, ${num(x[1])})`, 'multiply the inverse by b, row by row'));
      return {
        prompt: `Solve ${m('A·x = b')} using the inverse, where ${m('A')} = ${matHTML(M)} and ${m(`b = (${num(bv[0])}, ${num(bv[1])})`)}.`,
        answerType: 'vector', labels: ['x₁ =', 'x₂ ='], answer: x, data: { M, b: bv },
        hint: 'First find A⁻¹ with the 2×2 formula, then compute A⁻¹·b.',
        solution: steps(...work) + ans(`x = (${num(x[0])}, ${num(x[1])})`),
      };
    }
    return {
      prompt: `Find the inverse of ${m('A')} = ${matHTML(M)}${level === 2 ? ' Fractions like 3/4 are fine.' : ''}`,
      answerType: 'matrix', answer: inv, data: { M },
      hint: 'A⁻¹ = (1/det)·[d, −b; −c, a]: swap the diagonal, flip the signs of the other two, divide by det.',
      solution: steps(...work) + `<div class="sol-answer">Answer: ${matHTML(invQ)}</div>`,
    };
  },
  verify(p) {
    // independent: multiply back — A·(answer) must be I, or A·x must be b
    const [[a, b], [c, d]] = p.data.M;
    if (p.answerType === 'vector') {
      const [x, y] = p.answer;
      return Math.abs(a * x + b * y - p.data.b[0]) < 1e-9 && Math.abs(c * x + d * y - p.data.b[1]) < 1e-9;
    }
    const [[e, f], [g, h]] = p.answer, I = [[a * e + b * g, a * f + b * h], [c * e + d * g, c * f + d * h]];
    return Math.abs(I[0][0] - 1) < 1e-9 && Math.abs(I[0][1]) < 1e-9 && Math.abs(I[1][0]) < 1e-9 && Math.abs(I[1][1] - 1) < 1e-9;
  },
};
