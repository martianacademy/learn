import { num, pn, vecStr, linStr, polyStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const YES = 'Yes, it is on the line', NO = 'No, it is not on the line';

export default {
  id: 'point-on-line',
  skill: 'lines.point-on',
  title: 'Is the point on the line?',
  levels: 3,
  make(rng, level) {
    const on = rng.bool();
    const off = on ? 0 : rng.nz(-3, 3);
    if (level >= 3) {
      // slope–intercept form y = k·x + q
      const k = rng.nz(-4, 4), q = rng.int(-6, 6), x = rng.int(-5, 5);
      const y = k * x + q + off;
      const rhs = k * x + q;
      const eq = `y = ${polyStr([[k, 'x'], [q, '']])}`;
      return {
        prompt: `Is the point ${m(vecStr([x, y]))} on the line ${m(eq)}?`,
        answerType: 'choice', choices: [YES, NO], answer: on ? YES : NO, data: { form: 'slope', k, q, x, y },
        hint: `Put x = ${num(x)} into the right side. Does it give y = ${num(y)}?`,
        solution: steps(
          step(`y = ${num(k)}·${pn(x)} + ${pn(q)} = ${num(rhs)}`, `put x = ${num(x)} into ${eq}`),
          step(`The line gives y = ${num(rhs)}, the point has y = ${num(y)}.`, rhs === y ? 'They match.' : 'They are different.'),
        ) + ans(on ? YES : NO),
      };
    }
    const lo = level === 1 ? 1 : -6, hi = 6;
    const a = rng.nz(lo, hi), b = rng.nz(lo, hi);
    const x = rng.int(level === 1 ? 0 : -5, 5), y = rng.int(level === 1 ? 0 : -5, 5);
    const lhs = a * x + b * y, c = lhs + off;
    return {
      prompt: `Does the point ${m(vecStr([x, y]))} lie on the line ${m(linStr(a, b, c))}?`,
      answerType: 'choice', choices: [YES, NO], answer: on ? YES : NO, data: { form: 'std', a, b, c, x, y },
      hint: `Replace x with ${num(x)} and y with ${num(y)} in the left side. Is the result exactly ${num(c)}?`,
      solution: steps(
        step(`${num(a)}·${pn(x)} + ${pn(b)}·${pn(y)} = ${num(a * x)} + ${pn(b * y)} = ${num(lhs)}`, 'put the numbers into the left side'),
        step(`${num(lhs)} ${lhs === c ? '=' : '≠'} ${num(c)}`, lhs === c ? 'The equation is true, so the point is on the line.' : 'The equation is false, so the point is not on the line.'),
      ) + ans(on ? YES : NO),
    };
  },
  verify(p) {
    const d = p.data;
    const holds = d.form === 'std' ? d.a * d.x + d.b * d.y === d.c : d.y === d.k * d.x + d.q;
    return p.choices.includes(p.answer) && p.answer === (holds ? YES : NO);
  },
};
