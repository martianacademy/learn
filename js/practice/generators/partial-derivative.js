import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { termsStr, dTerms, evalTerms, substStr, numDeriv, close } from './calc-util.js';

/* f(x, y) by level; shared with gradient-vector */
export function makeF2(rng, level) {
  if (level === 1) return [{ k: rng.nz(-4, 4), px: 2 }, { k: rng.nz(-4, 4), py: 2 }, { k: rng.int(-5, 5), px: 1 }];
  if (level === 2) return [{ k: rng.nz(-3, 3), px: 2 }, { k: rng.nz(-4, 4), px: 1, py: 1 }, { k: rng.nz(-3, 3), py: 2 }, { k: rng.int(-5, 5), py: 1 }];
  return [{ k: rng.nz(-3, 3), px: 2, py: 1 }, { k: rng.nz(-2, 2), py: 3 }, { k: rng.int(-5, 5), px: 1 }];
}
export const numPartial = (terms, v, x, y) => (v === 'x' ? numDeriv(t => evalTerms(terms, t, y), x) : numDeriv(t => evalTerms(terms, x, t), y));

export default {
  id: 'partial-derivative',
  skill: 'calc.partial',
  title: 'Partial derivatives',
  levels: 3,
  make(rng, level) {
    const terms = makeF2(rng, level), v = rng.pick(['x', 'y']), other = v === 'x' ? 'y' : 'x';
    const x0 = rng.int(-3, 3), y0 = rng.int(-3, 3);
    const d = dTerms(terms, v), a = evalTerms(d, x0, y0);
    return {
      prompt: `${m(`f(x, y) = ${termsStr(terms)}`)}. Find ${m(`∂f/∂${v}`)} at the point ${m(`(${num(x0)}, ${num(y0)})`)}.`,
      answerType: 'number', answer: a, data: { terms, v, x0, y0 },
      hint: `Treat ${other} as a fixed number (a constant) and take the ordinary derivative with respect to ${v}. Terms without ${v} give 0.`,
      solution: steps(
        step(`∂f/∂${v} = ${termsStr(d)}`, `${other} stays fixed; power rule in ${v}`),
        step(`at (${num(x0)}, ${num(y0)}): ${substStr(d, x0, y0)} = ${num(a)}`),
      ) + ans(num(a)),
    };
  },
  verify(p) {
    const { terms, v, x0, y0 } = p.data;
    return close(numPartial(terms, v, x0, y0), p.answer, 1e-5);
  },
};
