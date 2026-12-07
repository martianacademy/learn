/* Track 1.2 — distance between two points with Pythagoras. */
import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]];

export default {
  id: 'point-distance',
  skill: 'coord.distance',
  title: 'Distance between two points',
  levels: 3,
  make(rng, level) {
    const x1 = rng.int(-6, 6), y1 = rng.int(-6, 6);
    let dx, dy;
    if (level === 1) {
      // straight across or straight up/down
      if (rng.bool()) { dx = rng.nz(-9, 9); dy = 0; } else { dx = 0; dy = rng.nz(-9, 9); }
    } else if (level === 2) {
      const [p, q] = rng.pick(TRIPLES);
      [dx, dy] = rng.bool() ? [p, q] : [q, p];
      dx *= rng.sign(); dy *= rng.sign();
    } else {
      do { dx = rng.nz(-6, 6); dy = rng.nz(-6, 6); } while (Number.isInteger(Math.sqrt(dx * dx + dy * dy)));
    }
    const x2 = x1 + dx, y2 = y1 + dy, s2 = dx * dx + dy * dy, d = Math.sqrt(s2);
    const exact = Number.isInteger(d);
    return {
      prompt: `Find the distance between ${m(`A = ${vecStr([x1, y1])}`)} and ${m(`B = ${vecStr([x2, y2])}`)}.${exact ? '' : ` Write it as ${m('√n')} or round to 2 decimal places.`}`,
      answerType: 'number', answer: d, data: { A: [x1, y1], B: [x2, y2] }, tol: exact ? 0 : 0.005,
      hint: 'Across = x₂ − x₁ and up = y₂ − y₁. Square both, add them, then take the square root.',
      solution: steps(
        step(`across: ${num(x2)} − ${pn(x1)} = ${num(dx)},   up: ${num(y2)} − ${pn(y1)} = ${num(dy)}`),
        step(`d = √(${pn(dx)}² + ${pn(dy)}²) = √(${dx * dx} + ${dy * dy}) = √${s2}${exact ? ` = ${d}` : ` ≈ ${d.toFixed(2)}`}`, 'Pythagoras: across² + up² = distance²'),
      ) + ans(exact ? num(d) : `√${s2} ≈ ${d.toFixed(2)}`),
    };
  },
  verify(p) {
    // independent: Math.hypot, and the answer squared must equal the sum of squares
    const [x1, y1] = p.data.A, [x2, y2] = p.data.B;
    const h = Math.hypot(x1 - x2, y1 - y2);
    return Math.abs(h - p.answer) < 1e-9 && Math.abs(p.answer * p.answer - ((x1 - x2) ** 2 + (y1 - y2) ** 2)) < 1e-6;
  },
};
