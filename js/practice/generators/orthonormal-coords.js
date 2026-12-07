/* Track 4.1 — coordinates in an orthonormal basis are just dot products: cᵢ = qᵢ·x. */
import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
const B3 = [[1, 2, 2], [2, 1, -2], [2, -2, 1]]; // rows/3 are orthonormal
const qStr = (v, k) => `(1/${k})·${vecStr(v)}`;

export default {
  id: 'orthonormal-coords',
  skill: 'ortho.coords',
  title: 'Coordinates in an orthonormal basis',
  levels: 3,
  make(rng, level) {
    let qs, k;
    if (level <= 2) {
      const [a, b, c] = level === 1 ? TRIPLES[0] : rng.pick(TRIPLES);
      const s = rng.sign();
      qs = rng.bool() ? [[a, b], [-s * b, s * a]] : [[b, a], [-s * a, s * b]];
      k = c;
    } else {
      const p = rng.shuffle([0, 1, 2]);
      qs = p.map(i => B3[i].map(x => x * 1));
      qs = qs.map(r => (rng.bool() ? r.map(x => -x) : r));
      k = 3;
    }
    const n = qs[0].length;
    const x = Array.from({ length: n }, () => rng.int(-6, 6));
    if (x.every(v => v === 0)) x[0] = k;
    const coords = qs.map(q => q.reduce((s, qi, i) => s + qi * x[i], 0) / k);
    const names = qs.map((_, i) => `q${'₁₂₃'[i]}`);
    const basis = qs.map((q, i) => m(`${names[i]} = ${qStr(q, k)}`)).join(level === 3 ? ', ' : ' and ');
    const sol = steps(...qs.map((q, i) => step(
      `c${'₁₂₃'[i]} = ${names[i]}·x = (${q.map((qi, j) => `${pn(qi)}·${pn(x[j])}`).join(' + ')}) / ${k} = ${num(coords[i])}`,
      i === 0 ? 'in an orthonormal basis, each coordinate is one dot product' : '')));
    if (level === 1) {
      return {
        prompt: `The vectors ${basis} form an orthonormal basis. Write ${m(`x = ${vecStr(x)}`)} as ${m('x = c₁q₁ + c₂q₂')}. What is ${m('c₁')}?`,
        answerType: 'number', answer: coords[0], data: { qs, k, x, only: 0 },
        hint: 'For an orthonormal basis you do not need to solve a system: c₁ is simply the dot product q₁·x.',
        solution: steps(step(`c₁ = q₁·x = (${qs[0].map((qi, j) => `${pn(qi)}·${pn(x[j])}`).join(' + ')}) / ${k} = ${num(coords[0])}`, 'each coordinate is one dot product')) + ans(num(coords[0])),
      };
    }
    return {
      prompt: `The vectors ${basis} form an orthonormal basis. Find the coordinates of ${m(`x = ${vecStr(x)}`)} in this basis, so that ${m(`x = ${names.map((q, i) => `c${'₁₂₃'[i]}${q}`).join(' + ')}`)}.`,
      answerType: 'vector', answer: coords, labels: names.map((_, i) => `c${'₁₂₃'[i]}`), data: { qs, k, x },
      hint: 'Each coordinate is a dot product: cᵢ = qᵢ·x. Remember the factor in front of each q.',
      solution: sol + ans(vecStr(coords)),
    };
  },
  verify(p) {
    // independent: rebuild x from the coordinates, c₁q₁ + c₂q₂ (+ c₃q₃), and compare with x
    const { qs, k, x } = p.data;
    const c = p.data.only === 0 ? null : p.answer;
    if (c) return x.every((xi, i) => Math.abs(qs.reduce((s, q, j) => s + c[j] * q[i] / k, 0) - xi) < 1e-9);
    // only c₁: project x out of q₂ and read c₁ from what is left: x − (q₂·x)q₂ = c₁q₁
    const q2 = qs[1].map(v => v / k), q1 = qs[0].map(v => v / k);
    const d2 = q2.reduce((s, v, i) => s + v * x[i], 0);
    const rest = x.map((xi, i) => xi - d2 * q2[i]);
    const i = Math.abs(q1[0]) > Math.abs(q1[1]) ? 0 : 1;
    return Math.abs(rest[i] / q1[i] - p.answer) < 1e-9;
  },
};
