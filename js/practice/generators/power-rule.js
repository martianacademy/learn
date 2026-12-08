import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { termsStr, dTerms, evalTerms, substStr, numDeriv, close } from './calc-util.js';

export default {
  id: 'power-rule',
  skill: 'calc.power',
  title: 'Power rule',
  levels: 3,
  make(rng, level) {
    let terms;
    if (level === 1) terms = [{ k: rng.nz(-5, 5), px: rng.pick([2, 3, 4]) }];
    else if (level === 2) terms = [{ k: rng.nz(-3, 3), px: 3 }, { k: rng.int(-4, 4), px: 2 }, { k: rng.nz(-6, 6), px: 1 }, { k: rng.int(-9, 9), px: 0 }];
    else terms = [{ k: rng.nz(-3, 3), px: rng.pick([2, 3]) }, { k: rng.nz(-8, 8), px: -1 }];
    const x0 = level === 3 ? rng.pick([-2, -1, 1, 2]) : rng.int(-3, 3);
    const d = dTerms(terms, 'x'), ansv = evalTerms(d, x0);
    const shown = level === 3 ? termsStr([terms[0]]) + (terms[1].k < 0 ? ' − ' : ' + ') + `${Math.abs(terms[1].k)}/x` : termsStr(terms);
    const st = [];
    if (level === 3) st.push(step(`${Math.abs(terms[1].k)}/x = ${num(Math.abs(terms[1].k))}x${'⁻¹'}`, 'write 1/x as a power: x⁻¹'));
    st.push(step(`f′(x) = ${termsStr(d)}`, 'power rule on each term: bring the power down, lower it by 1; a constant gives 0'));
    st.push(step(`f′(${num(x0)}) = ${substStr(d, x0)} = ${num(ansv)}`));
    return {
      prompt: `${m(`f(x) = ${shown}`)}. Find the derivative at ${m(`x = ${num(x0)}`)}, that is ${m(`f′(${num(x0)})`)}.`,
      answerType: 'number', answer: ansv, data: { terms, x0 },
      hint: level === 3 ? 'Write 1/x as x⁻¹. The power rule still works: n·xⁿ⁻¹ with n = −1.' : 'Power rule: the derivative of k·xⁿ is k·n·xⁿ⁻¹. Do each term, then put in the number.',
      solution: steps(...st) + ans(num(ansv)),
    };
  },
  verify(p) {
    const { terms, x0 } = p.data;
    return close(numDeriv(x => evalTerms(terms, x), x0), p.answer, 1e-5);
  },
};
