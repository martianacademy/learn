import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { termsStr, dTerms, evalTerms, substStr, close } from './calc-util.js';
import { makeF2, numPartial } from './partial-derivative.js';

export default {
  id: 'gradient-vector',
  skill: 'calc.gradient',
  title: 'Gradient vector',
  levels: 3,
  make(rng, level) {
    const terms = makeF2(rng, level);
    const x0 = rng.int(-3, 3), y0 = rng.int(-3, 3);
    const dx = dTerms(terms, 'x'), dy = dTerms(terms, 'y');
    const gx = evalTerms(dx, x0, y0), gy = evalTerms(dy, x0, y0);
    return {
      prompt: `${m(`f(x, y) = ${termsStr(terms)}`)}. Find the gradient ${m('∇f')} at ${m(`(${num(x0)}, ${num(y0)})`)}.`,
      answerType: 'vector', answer: [gx, gy], labels: ['∂f/∂x', '∂f/∂y'], data: { terms, x0, y0 },
      hint: 'The gradient is the list of both partial derivatives: (∂f/∂x, ∂f/∂y). Find each one, then put in the point.',
      solution: steps(
        step(`∂f/∂x = ${termsStr(dx)} → ${substStr(dx, x0, y0)} = ${num(gx)}`, 'y fixed'),
        step(`∂f/∂y = ${termsStr(dy)} → ${substStr(dy, x0, y0)} = ${num(gy)}`, 'x fixed'),
      ) + ans(`∇f = (${num(gx)}, ${num(gy)})`),
    };
  },
  verify(p) {
    const { terms, x0, y0 } = p.data;
    return close(numPartial(terms, 'x', x0, y0), p.answer[0], 1e-5) && close(numPartial(terms, 'y', x0, y0), p.answer[1], 1e-5);
  },
};
