import { num, pn, vecStr, linStr, polyStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'line-slope',
  skill: 'lines.slope',
  title: 'Slope of a line',
  levels: 3,
  make(rng, level) {
    if (level >= 3) {
      // slope from the standard form a·x + b·y = c
      const a = rng.nz(-6, 6), b = rng.nz(-6, 6), c = rng.int(-12, 12);
      const slope = -a / b;
      return {
        prompt: `What is the slope of the line ${m(linStr(a, b, c))}?`,
        answerType: 'number', answer: slope, data: { form: 'std', a, b, c },
        hint: 'Get y alone on the left side (y = m·x + c). The number in front of x is the slope.',
        solution: steps(
          step(`${linStr(a, b, c)}`),
          step(`${polyStr([[b, 'y']])} = ${num(c)} ${a > 0 ? '−' : '+'} ${num(Math.abs(a))}x`, 'move the x term to the right side'),
          step(`y = ${polyStr([[slope, 'x'], [c / b, '']])}`, `divide everything by ${num(b)}`),
        ) + ans(`m = ${num(slope)}`),
      };
    }
    let x1, y1, x2, y2;
    if (level === 1) {
      const slope = rng.int(-4, 4), dx = rng.nz(-4, 4);
      x1 = rng.int(-5, 5); y1 = rng.int(-6, 6);
      x2 = x1 + dx; y2 = y1 + slope * dx;
    } else {
      x1 = rng.int(-8, 8); y1 = rng.int(-8, 8);
      do { x2 = rng.int(-8, 8); } while (x2 === x1);
      do { y2 = rng.int(-8, 8); } while (y2 === y1);
    }
    const rise = y2 - y1, run = x2 - x1, slope = rise / run;
    return {
      prompt: `A line goes through ${m(`A = ${vecStr([x1, y1])}`)} and ${m(`B = ${vecStr([x2, y2])}`)}. What is its slope?`,
      answerType: 'number', answer: slope, data: { form: 'points', x1, y1, x2, y2 },
      hint: 'Slope = (change in y) ÷ (change in x) = (y₂ − y₁) / (x₂ − x₁). Keep the signs.',
      solution: steps(
        step(`change in y = ${num(y2)} − ${pn(y1)} = ${num(rise)}`),
        step(`change in x = ${num(x2)} − ${pn(x1)} = ${num(run)}`),
        step(`slope = ${num(rise)} / ${pn(run)} = ${num(slope)}`, slope === 0 ? 'zero rise: the line is flat (horizontal)' : slope > 0 ? 'positive: the line goes up to the right' : 'negative: the line goes down to the right'),
      ) + ans(num(slope)),
    };
  },
  verify(p) {
    const d = p.data;
    let s;
    if (d.form === 'std') {
      // two points on the line: x = 0 and x = 1
      const yAt = x => new Q(d.c).sub(new Q(d.a).mul(x)).div(d.b);
      s = yAt(1).sub(yAt(0));
    } else {
      if (d.x1 === d.x2) return false;
      s = new Q(d.y2 - d.y1, d.x2 - d.x1);
    }
    return Math.abs(s.toNumber() - p.answer) < 1e-12;
  },
};
