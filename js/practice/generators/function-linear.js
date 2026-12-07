/* Track 1.3 — is this function linear? From a table (levels 1, 3) or from a formula (level 2). */
import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const LIN = 'Linear', NON = 'Not linear';

/* formulas with known answers; f is used by verify() to test numerically */
const FORMULAS = [
  [(a, b) => `y = ${a}x + ${b}`, (a, b) => x => a * x + b, true, 'only x to the first power, times a number, plus a number'],
  [(a, b) => `y = x/${a} − ${b}`, (a, b) => x => x / a - b, true, 'x/a is the same as (1/a)·x, a number times x'],
  [(a) => `y = ${a}`, (a) => () => a, true, 'a flat line: the slope is 0, which is still a straight line'],
  [(a, b) => `y = ${b} − ${a}x`, (a, b) => x => b - a * x, true, 'a number times x plus a number, just written in another order'],
  [(a, b) => `y = x² + ${b}`, (a, b) => x => x * x + b, false, 'x is squared, so the graph bends (a parabola)'],
  [(a) => `y = ${a}/x`, (a) => x => a / x, false, 'x is in the denominator, so the graph is a curve'],
  [(a, b) => `y = ${a}x² − ${b}x`, (a, b) => x => a * x * x - b * x, false, 'there is an x² term'],
  [(a) => `y = x³ − ${a}`, (a) => x => x ** 3 - a, false, 'x is cubed'],
  [(a, b) => `y = √x + ${b}`, (a, b) => x => Math.sqrt(x) + b, false, 'a square root of x is not a number times x'],
  [(a, b) => `y = ${a}(x + ${b})`, (a, b) => x => a * (x + b), true, `multiply out the bracket: a·x + a·b, a number times x plus a number`],
];

export default {
  id: 'function-linear',
  skill: 'func.linear',
  title: 'Linear or not?',
  levels: 3,
  make(rng, level) {
    if (level === 2) {
      const i = rng.int(0, FORMULAS.length - 1), a = rng.int(2, 5), b = rng.int(1, 9);
      const [txt, , lin, why] = FORMULAS[i];
      const answer = lin ? LIN : NON;
      return {
        prompt: `Is ${m(txt(a, b))} a linear function (its graph a straight line)?`,
        answerType: 'choice', choices: [LIN, NON], answer, data: { formula: i, a, b },
        hint: 'A linear function can be written as y = m·x + c: x only to the first power, multiplied by a fixed number, plus a fixed number.',
        solution: steps(step(why)) + ans(answer),
      };
    }
    // a table of values; level 1 uses x = 0, 1, 2, 3; level 3 uses uneven x steps
    const xs = level === 1 ? [0, 1, 2, 3] : (() => { const s = new Set(); while (s.size < 4) s.add(rng.int(-4, 6)); return [...s].sort((p, q) => p - q); })();
    const lin = rng.bool();
    const mm = rng.nz(-4, 4), c = rng.int(-6, 6);
    let f;
    if (lin) f = x => mm * x + c;
    else {
      const k = rng.nz(-2, 2);
      f = rng.bool() ? x => k * x * x + mm * x + c : x => mm * x + c + (x === xs[2] ? rng.pick([-1, 1]) * rng.int(1, 3) : 0); // one value off the line
    }
    const ys = xs.map(f);
    const answer = lin ? LIN : NON;
    const cell = 'style="border:1px solid var(--line2);padding:4px 12px;text-align:center"';
    const table = `<table style="border-collapse:collapse;margin:10px 0 4px;font:14px var(--mono)"><tr><th ${cell}>x</th>${xs.map(x => `<td ${cell}>${num(x)}</td>`).join('')}</tr><tr><th ${cell}>y</th>${ys.map(y => `<td ${cell}>${num(y)}</td>`).join('')}</tr></table>`;
    const slopes = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
    return {
      prompt: `Could this table come from a linear function?${table}`,
      answerType: 'choice', choices: [LIN, NON], answer, data: { xs, ys },
      hint: level === 1 ? 'x goes up by 1 each time. Does y go up (or down) by the same amount each time?' : 'The x steps are not equal, so compare the slope (change in y) / (change in x) between neighbouring columns.',
      solution: steps(
        step(`slopes between neighbouring columns: ${slopes.map(num).join(', ')}`, '(change in y) / (change in x)'),
        step(lin ? 'all the same → the points lie on one straight line' : 'not all the same → the points do not lie on one line'),
      ) + ans(answer),
    };
  },
  verify(p) {
    const d = p.data;
    let lin;
    if ('formula' in d) {
      // independent: sample the formula at x = 1, 2, 4 (all inside every domain) and test for a constant slope
      const f = FORMULAS[d.formula][1](d.a, d.b);
      const [y1, y2, y4] = [f(1), f(2), f(4)];
      lin = Math.abs((y2 - y1) / 1 - (y4 - y2) / 2) < 1e-9;
    } else {
      // independent: area of the triangle between the first point and every other pair (0 = collinear)
      const { xs, ys } = d;
      lin = xs.every((_, i) => i < 2 || Math.abs((xs[1] - xs[0]) * (ys[i] - ys[0]) - (ys[1] - ys[0]) * (xs[i] - xs[0])) < 1e-9);
    }
    return p.answer === (lin ? LIN : NON);
  },
};
