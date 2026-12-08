import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { termsStr, evalTerms, dTerms, substStr, numDeriv, close, sup } from './calc-util.js';

export default {
  id: 'chain-rule',
  skill: 'calc.chain',
  title: 'Chain rule',
  levels: 3,
  make(rng, level) {
    let inner, n, k = 1;
    if (level === 1) { inner = [{ k: rng.nz(-3, 3), px: 1 }, { k: rng.int(-4, 4), px: 0 }]; n = rng.pick([2, 3]); }
    else if (level === 2) { inner = [{ k: rng.pick([1, 2, -1]), px: 2 }, { k: rng.int(-3, 3), px: 0 }]; n = rng.pick([2, 3]); }
    else { inner = [{ k: rng.nz(-3, 3), px: 1 }, { k: rng.int(-4, 4), px: 0 }]; n = -1; k = rng.nz(-6, 6); }
    let x0, u0;
    do { x0 = rng.int(-2, 2); u0 = evalTerms(inner, x0); } while (n < 0 ? (u0 === 0 || Math.abs(u0) > 4) : Math.abs(u0) > 5);
    const du = dTerms(inner, 'x'), du0 = evalTerms(du, x0);
    const outerD = k * n * Math.pow(u0, n - 1), a = outerD * du0;
    const g = `(${termsStr(inner)})`;
    const shown = n === -1 ? `${num(k)} / ${g}` : `${g}${sup(n)}`;
    const st = [
      step(`inner: u = ${termsStr(inner)}, so u′ = ${termsStr(du)}`, 'the inside function and its derivative'),
      n === -1
        ? step(`outer: ${num(k)}·u⁻¹, derivative ${num(-k)}·u⁻²`, 'power rule with n = −1')
        : step(`outer: u${sup(n)}, derivative ${n}u${n - 1 > 1 ? sup(n - 1) : ''}`, 'power rule on the outside'),
      step(`at x = ${num(x0)}: u = ${substStr(inner, x0)} = ${num(u0)}, u′ = ${num(du0)}`),
      n === -1
        ? step(`f′(${num(x0)}) = ${num(-k)}·${pn(u0)}⁻²·${pn(du0)} = ${num(-k)}/${num(u0 * u0)}·${pn(du0)} = ${num(a)}`, 'chain rule: outer derivative × inner derivative')
        : step(`f′(${num(x0)}) = ${n}·${pn(u0)}${n - 1 > 1 ? sup(n - 1) : ''}·${pn(du0)} = ${num(a)}`, 'chain rule: outer derivative × inner derivative'),
    ];
    return {
      prompt: `${m(`f(x) = ${shown}`)}. Use the chain rule to find ${m(`f′(${num(x0)})`)}.`,
      answerType: 'number', answer: a, data: { inner, n, k, x0 },
      hint: 'Call the inside u. Derivative of the outside (with u kept inside) times the derivative of u.',
      solution: steps(...st) + ans(num(a)),
    };
  },
  verify(p) {
    const { inner, n, k, x0 } = p.data;
    return close(numDeriv(x => k * Math.pow(evalTerms(inner, x), n), x0, 1e-5), p.answer, 1e-5);
  },
};
