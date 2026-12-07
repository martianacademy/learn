import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { termsStr, evalTerms, substStr } from './calc-util.js';

export default {
  id: 'average-rate',
  skill: 'calc.rate',
  title: 'Average rate of change',
  levels: 3,
  make(rng, level) {
    let terms;
    if (level === 1) terms = [{ k: rng.pick([1, 2, 3, -1]), px: 2 }, { k: rng.int(-5, 5), px: 0 }];
    else if (level === 2) terms = [{ k: rng.nz(-3, 3), px: 2 }, { k: rng.nz(-5, 5), px: 1 }, { k: rng.int(-6, 6), px: 0 }];
    else terms = [{ k: rng.pick([1, -1]), px: 3 }, { k: rng.int(-4, 4), px: 1 }, { k: rng.int(-3, 3), px: 0 }];
    let x1 = rng.int(-3, 3), x2;
    do x2 = rng.int(-3, 4); while (x2 === x1);
    if (x2 < x1) [x1, x2] = [x2, x1];
    const f = x => evalTerms(terms, x), f1 = f(x1), f2 = f(x2), rate = (f2 - f1) / (x2 - x1);
    return {
      prompt: `For ${m(`f(x) = ${termsStr(terms)}`)}, find the average rate of change from ${m(`x = ${num(x1)}`)} to ${m(`x = ${num(x2)}`)}.`,
      answerType: 'number', answer: rate, data: { terms, x1, x2 },
      hint: 'Work out f at both x values. Average rate = (change in f) / (change in x).',
      solution: steps(
        step(`f(${num(x1)}) = ${substStr(terms, x1)} = ${num(f1)}`),
        step(`f(${num(x2)}) = ${substStr(terms, x2)} = ${num(f2)}`),
        step(`rate = (${num(f2)} − ${pn(f1)}) / (${num(x2)} − ${pn(x1)}) = ${num(f2 - f1)} / ${num(x2 - x1)} = ${num(rate)}`, 'rise over run'),
      ) + ans(num(rate)),
    };
  },
  verify(p) {
    // independent: (x2ⁿ − x1ⁿ)/(x2 − x1) = x2ⁿ⁻¹ + x2ⁿ⁻²·x1 + … + x1ⁿ⁻¹, term by term (no division)
    const { terms, x1, x2 } = p.data;
    let s = 0;
    for (const t of terms) {
      let q = 0;
      for (let j = 0; j < t.px; j++) q += Math.pow(x2, j) * Math.pow(x1, t.px - 1 - j);
      s += t.k * q;
    }
    return Math.abs(s - p.answer) < 1e-9;
  },
};
