import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { detQ, rankByMinors } from './solve-3x3.js';

const YES = 'Yes, it has an inverse', NO = 'No, it has no inverse';

export default {
  id: 'inverse-exists',
  skill: 'matrices.invertible',
  title: 'Does the inverse exist?',
  levels: 3,
  make(rng, level) {
    if (level === 3) {
      // [[a, b], [c, d]] with one entry unknown; row 2 = t·row 1 makes det 0
      const a = rng.nz(-3, 3), b = rng.nz(-6, 6), t = rng.nz(-4, 4), slot = rng.pick(['c', 'd']);
      const c = a * t, d = b * t, k = slot === 'c' ? c : d;
      const show = slot === 'c' ? [[a, b], ['k', d]] : [[a, b], [c, 'k']];
      const eq = slot === 'c' ? `${pn(a)}·${pn(d)} − ${pn(b)}·k = 0` : `${pn(a)}·k − ${pn(b)}·${pn(c)} = 0`;
      const solve = slot === 'c' ? `k = ${num(a * d)} / ${pn(b)} = ${num(k)}` : `k = ${num(b * c)} / ${pn(a)} = ${num(k)}`;
      return {
        prompt: `For which number ${m('k')} does ${matHTML(show)} have <b>no</b> inverse?`,
        answerType: 'number', answer: k, data: { a, b, c, d, slot },
        hint: 'No inverse means det = 0. Write ad − bc with k in it and solve for k.',
        solution: steps(step(eq, 'no inverse ⇔ det = 0'), step(solve, `then row 2 is ${num(t)} times row 1: the columns lie on one line`)) + ans(num(k)),
      };
    }
    const n = level === 1 ? 2 : 3, singular = rng.bool(), lim = level === 1 ? 5 : 3;
    let M;
    if (singular) {
      const r1 = Array.from({ length: n }, () => rng.int(-lim, lim));
      if (r1.every(v => v === 0)) r1[0] = 1;
      if (n === 2) { const t = rng.nz(-3, 3); M = rng.shuffle([r1, r1.map(v => t * v)]); }
      else {
        const r2 = Array.from({ length: 3 }, () => rng.int(-lim, lim)), p = rng.nz(-2, 2), q = rng.nz(-2, 2);
        M = rng.shuffle([r1, r2, r1.map((v, j) => p * v + q * r2[j])]);
      }
    } else {
      do M = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.int(-lim, lim)));
      while (detQ(M).isZero());
    }
    const det = detQ(M).toNumber(), answer = det === 0 ? NO : YES;
    let work;
    if (n === 2) {
      const [[a, b], [c, d]] = M;
      work = [step(`det = ${pn(a)}·${pn(d)} − ${pn(b)}·${pn(c)} = ${num(det)}`)];
    } else {
      const [[a, b, c], [d, e, f], [g, h, i]] = M;
      work = [step(`det = ${pn(a)}·(${pn(e)}·${pn(i)} − ${pn(f)}·${pn(h)}) − ${pn(b)}·(${pn(d)}·${pn(i)} − ${pn(f)}·${pn(g)}) + ${pn(c)}·(${pn(d)}·${pn(h)} − ${pn(e)}·${pn(g)}) = ${num(det)}`, 'expand along the first row')];
    }
    work.push(step(det === 0 ? 'det = 0 → no inverse' : 'det ≠ 0 → the inverse exists', det === 0 ? 'The transformation squashes space flat; different inputs land on the same output, so it cannot be undone.' : 'Nothing is squashed flat, so the transformation can be undone.'));
    return {
      prompt: `Does ${m('A')} = ${matHTML(M)} have an inverse?`,
      answerType: 'choice', choices: [YES, NO], answer, data: { M },
      hint: 'Compute the determinant. The inverse exists exactly when det ≠ 0.',
      solution: steps(...work) + ans(answer),
    };
  },
  verify(p) {
    // independent: rank by minors — full rank ⇔ invertible
    if (p.answerType === 'number') {
      const { a, b, c, d, slot } = p.data;
      const M = slot === 'c' ? [[a, b], [p.answer, d]] : [[a, b], [c, p.answer]];
      const coef = slot === 'c' ? -b : a; // det is linear in k with this coefficient; non-zero → k is the only answer
      return coef !== 0 && rankByMinors(M) < 2;
    }
    const n = p.data.M.length;
    return p.answer === (rankByMinors(p.data.M) === n ? YES : NO);
  },
};
