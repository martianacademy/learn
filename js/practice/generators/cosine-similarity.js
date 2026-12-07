import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { sqrtStr, rootEq, fixed } from './vector-length.js';

/* 2-D integer vectors with whole-number length (so the answer is an exact fraction) */
const NICE = [];
for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) {
  const L = Math.hypot(a, b);
  if (L > 0 && L <= 13 && Number.isInteger(L)) NICE.push([a, b]);
}

const dotv = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
const sq = u => dotv(u, u);

export default {
  id: 'cosine-similarity',
  skill: 'vectors.cosine',
  title: 'Cosine similarity',
  levels: 3,
  make(rng, level) {
    let u, v;
    if (level === 1) {
      u = rng.pick(NICE);
      const r = rng.next();
      if (r < 0.15) v = u.map(x => x * rng.pick([2, 3]));            // same direction → 1
      else if (r < 0.3) v = u.map(x => -x * rng.pick([1, 2]));      // opposite → −1
      else if (r < 0.45) v = [-u[1], u[0]].map(x => x * rng.pick([1, 2])); // perpendicular → 0
      else v = rng.pick(NICE);
    } else {
      const n = level >= 3 ? 3 : 2;
      const g = () => Array.from({ length: n }, () => rng.int(-6, 6));
      do u = g(); while (sq(u) === 0);
      do v = g(); while (sq(v) === 0);
    }
    const d = dotv(u, v), su = sq(u), sv = sq(v);
    const cos = d / Math.sqrt(su * sv);
    const exact = Number.isInteger(Math.sqrt(su)) && Number.isInteger(Math.sqrt(sv));
    return {
      prompt: `Find the cosine similarity of ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)}.` +
        (exact ? ' A fraction or a decimal is fine.' : ' Round to 2 decimal places.'),
      answerType: 'number', answer: cos, tol: exact ? 0 : 0.005, data: { u, v },
      hint: 'cos θ = (u·v) / (|u|·|v|). Find the dot product first, then both lengths.',
      solution: steps(
        step(`u·v = ${u.map((x, i) => `${pn(x)}·${pn(v[i])}`).join(' + ')} = ${num(d)}`),
        step(`|u| = ${rootEq(su)},  |v| = ${rootEq(sv)}`),
        step(`cos θ = ${num(d)} / (${sqrtStr(su)}·${sqrtStr(sv)}) = ${exact ? num(cos) : `${num(d)} / ${fixed(Math.sqrt(su * sv), 4)} ≈ ${fixed(cos, 4)}`}`,
          Math.abs(cos - 1) < 1e-9 ? 'same direction' : Math.abs(cos + 1) < 1e-9 ? 'opposite directions' : Math.abs(cos) < 1e-9 ? 'perpendicular' : cos > 0 ? 'positive: the arrows point roughly the same way' : 'negative: the arrows point roughly opposite ways'),
      ) + ans(exact ? num(cos) : `≈ ${fixed(cos, 2)}`),
    };
  },
  verify(p) {
    // independent: law of cosines, |u − v|² = |u|² + |v|² − 2|u||v|cos θ
    const { u, v } = p.data;
    const a = Math.hypot(...u), b = Math.hypot(...v), c = Math.hypot(...u.map((x, i) => x - v[i]));
    const cos = (a * a + b * b - c * c) / (2 * a * b);
    return Math.abs(cos - p.answer) < 1e-9 && p.answer >= -1 - 1e-12 && p.answer <= 1 + 1e-12;
  },
};
