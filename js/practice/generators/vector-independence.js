import { num, pn, vecStr, polyStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.6: are two vectors independent (det ≠ 0) or dependent (det = 0, one is a multiple of the other)? */
const nz2 = (rng, lo, hi) => { let v; do v = [rng.int(lo, hi), rng.int(lo, hi)]; while (v[0] === 0 && v[1] === 0); return v; };
const CH = ['independent', 'dependent'];

export default {
  id: 'vector-independence',
  skill: 'vectors.independence',
  title: 'Independent or dependent?',
  levels: 3,
  make(rng, level) {
    if (level === 3) {
      // find k that makes (a, b) and (c, k) dependent
      let u; do u = nz2(rng, -5, 5); while (u[0] === 0);
      const c = rng.nz(-6, 6), k = (u[1] * c) / u[0];
      return {
        prompt: `For which number ${m('k')} are ${m(`u = ${vecStr(u)}`)} and ${m(`v = (${num(c)}, k)`)} dependent (on one line through the origin)?`,
        answerType: 'number', answer: k, data: { u, c },
        hint: 'Dependent means det(u, v) = u₁v₂ − u₂v₁ = 0. Write it with k in it and solve for k.',
        solution: steps(
          step(`det = ${pn(u[0])}·k − ${pn(u[1])}·${pn(c)} = ${polyStr([[u[0], 'k'], [-u[1] * c, '']])}`),
          step(`${polyStr([[u[0], 'k']])} = ${num(u[1] * c)} → k = ${num(u[1] * c)} / ${pn(u[0])} = ${num(k)}`, 'set det = 0 and solve'),
        ) + ans(`k = ${num(k)}`),
      };
    }
    let u, v;
    const dep = rng.bool();
    if (dep) {
      // both are multiples of one base vector
      const base = nz2(rng, -3, 3);
      const [p, q] = level === 1 ? [1, rng.pick([-3, -2, 2, 3])] : rng.pick([[2, 3], [3, 2], [2, -3], [-3, 4], [4, 3], [3, -5], [2, 5]]);
      u = base.map(x => p * x); v = base.map(x => q * x);
    } else {
      do { u = nz2(rng, -6, 6); v = nz2(rng, -6, 6); } while (u[0] * v[1] - u[1] * v[0] === 0 || (level === 2 && Math.abs(u[0] * v[1] - u[1] * v[0]) > 3));
    }
    const det = u[0] * v[1] - u[1] * v[0];
    const answer = det === 0 ? 'dependent' : 'independent';
    return {
      prompt: `Are ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)} independent or dependent?`,
      answerType: 'choice', choices: CH.slice(), answer, data: { u, v },
      hint: 'Compute det(u, v) = u₁v₂ − u₂v₁. Zero means they lie on one line (dependent).',
      solution: steps(
        step(`det = ${pn(u[0])}·${pn(v[1])} − ${pn(u[1])}·${pn(v[0])} = ${num(u[0] * v[1])} − ${pn(u[1] * v[0])} = ${num(det)}`),
        step(det === 0 ? 'det = 0 → one is a multiple of the other: they lie on one line' : 'det ≠ 0 → they point in truly different directions: together they reach the whole plane'),
      ) + ans(answer),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.c !== undefined) {
      // independent: with v = (c, k), the cosine of the angle must be ±1 (Cauchy–Schwarz equality)
      const v = [d.c, p.answer], dot = d.u[0] * v[0] + d.u[1] * v[1];
      return Math.abs(Math.abs(dot) - Math.hypot(...d.u) * Math.hypot(...v)) < 1e-9 * Math.max(1, Math.abs(dot));
    }
    const { u, v } = d, dot = u[0] * v[0] + u[1] * v[1];
    const onLine = Math.abs(Math.abs(dot) - Math.hypot(...u) * Math.hypot(...v)) < 1e-9 * Math.max(1, Math.abs(dot));
    return p.answer === (onLine ? 'dependent' : 'independent');
  },
};
