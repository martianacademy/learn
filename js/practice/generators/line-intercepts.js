import { num, pn, linStr, polyStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

export default {
  id: 'line-intercepts',
  skill: 'lines.intercepts',
  title: 'Intercepts of a line',
  levels: 3,
  make(rng, level) {
    let a, b, c;
    if (level <= 2) {
      // build the line from nice intercepts: x/p + y/q = 1  →  q·x + p·y = p·q
      const p = level === 1 ? rng.int(1, 8) : rng.nz(-8, 8);
      const q = level === 1 ? rng.int(1, 8) : rng.nz(-8, 8);
      const g = gcd(gcd(q, p), p * q);
      a = q / g; b = p / g; c = (p * q) / g;
      if (a < 0 && b < 0) { a = -a; b = -b; c = -c; }
    } else {
      a = rng.nz(-7, 7); b = rng.nz(-7, 7); c = rng.nz(-12, 12);
    }
    const xi = c / a, yi = c / b;
    return {
      prompt: `Find where the line ${m(linStr(a, b, c))} crosses the axes.`,
      answerType: 'vector', labels: ['x-intercept', 'y-intercept'], answer: [xi, yi], data: { a, b, c },
      hint: 'On the x-axis y is 0, so set y = 0 and solve for x. On the y-axis x is 0, so set x = 0 and solve for y.',
      solution: steps(
        step(`y = 0: ${polyStr([[a, 'x']])} = ${num(c)} → x = ${num(c)} / ${pn(a)} = ${num(xi)}`, `the line crosses the x-axis at (${num(xi)}, 0)`),
        step(`x = 0: ${polyStr([[b, 'y']])} = ${num(c)} → y = ${num(c)} / ${pn(b)} = ${num(yi)}`, `the line crosses the y-axis at (0, ${num(yi)})`),
      ) + ans(`x-intercept ${num(xi)}, y-intercept ${num(yi)}`),
    };
  },
  verify(p) {
    const { a, b, c } = p.data, [xi, yi] = p.answer;
    // independent: the two points (xi, 0) and (0, yi) must satisfy a·x + b·y = c
    return Math.abs(a * xi + b * 0 - c) < 1e-9 && Math.abs(a * 0 + b * yi - c) < 1e-9 && p.labels.length === 2;
  },
};
