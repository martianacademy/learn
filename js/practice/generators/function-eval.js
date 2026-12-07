/* Track 1.3 — evaluate a function f(x) at a number, and find the input that gives an output. */
import { num, pn, polyStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'function-eval',
  skill: 'func.eval',
  title: 'Evaluate a function',
  levels: 3,
  make(rng, level) {
    if (level === 3) {
      // f(x) = a·x + b and f(x) = k → x
      const a = rng.nz(-6, 6), b = rng.int(-10, 10), x = rng.int(-8, 8), k = a * x + b;
      const f = polyStr([[a, 'x'], [b, '']]);
      return {
        prompt: `${m(`f(x) = ${f}`)}. For which input ${m('x')} is ${m(`f(x) = ${num(k)}`)}?`,
        answerType: 'number', answer: x, data: { coef: [0, a, b], target: k },
        hint: 'Write the rule equal to the output, then undo the steps: first remove the added number, then divide by the number in front of x.',
        solution: steps(
          step(`${f} = ${num(k)}`),
          step(`${polyStr([[a, 'x']])} = ${num(k)} − ${pn(b)} = ${num(k - b)}`, 'remove the constant from both sides'),
          step(`x = ${num(k - b)} / ${pn(a)} = ${num(x)}`, 'divide both sides by the number in front of x'),
        ) + ans(`x = ${num(x)}`),
      };
    }
    // level 1: linear; level 2: quadratic, often at a negative input
    const a2 = level === 2 ? rng.nz(-3, 3) : 0, a = rng.int(-6, 6) || 2, b = rng.int(-9, 9);
    const x = level === 2 ? rng.int(-5, 4) : rng.int(-6, 6);
    const f = polyStr([[a2, 'x²'], [a, 'x'], [b, '']]);
    const val = a2 * x * x + a * x + b;
    const sub = [a2 ? `${a2 === 1 ? '' : a2 === -1 ? '−' : num(a2) + '·'}${pn(x)}²` : '', `${a === 1 ? '' : a === -1 ? '−' : num(a) + '·'}${pn(x)}`, b ? num(b) : '']
      .filter(Boolean).join(' + ').replace(/\+ −/g, '− ');
    const parts = [a2 ? `${a2 === 1 ? '' : a2 === -1 ? '−' : num(a2) + '·'}${x * x}` : '', num(a * x), b ? num(b) : ''].filter(Boolean).join(' + ').replace(/\+ −/g, '− ');
    return {
      prompt: `${m(`f(x) = ${f}`)}. Find ${m(`f(${num(x)})`)}.`,
      answerType: 'number', answer: val, data: { coef: [a2, a, b], x },
      hint: level === 2 ? 'Replace every x by the number in brackets. Square first: (−3)² = 9, not −9.' : 'Replace x by the number, then multiply before you add.',
      solution: steps(
        step(`f(${num(x)}) = ${sub}`, 'put the number in place of x'),
        step(`= ${parts} = ${num(val)}`, a2 ? 'powers first, then multiply, then add' : 'multiply first, then add'),
      ) + ans(num(val)),
    };
  },
  verify(p) {
    const [a2, a, b] = p.data.coef;
    const f = x => (a2 * x + a) * x + b; // Horner form
    if ('target' in p.data) return f(p.answer) === p.data.target;
    return f(p.data.x) === p.answer;
  },
};
