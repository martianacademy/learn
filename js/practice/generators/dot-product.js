import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const vec = (rng, n, lo, hi) => Array.from({ length: n }, () => rng.int(lo, hi));

export default {
  id: 'dot-product',
  skill: 'vectors.dot',
  title: 'Dot product',
  levels: 3,
  make(rng, level) {
    if (level >= 3) {
      // find k so that the vectors are perpendicular
      const n = rng.bool(0.5) ? 3 : 2;
      const u = vec(rng, n, -6, 6);
      if (u[0] === 0) u[0] = rng.nz(-6, 6);
      const rest = vec(rng, n - 1, -6, 6);
      const s = rest.reduce((acc, x, i) => acc + u[i + 1] * x, 0); // u₂v₂ (+ u₃v₃)
      const k = -s / u[0];
      const vShow = ['k', ...rest.map(num)];
      return {
        prompt: `For which number ${m('k')} are ${m(`u = ${vecStr(u)}`)} and ${m(`v = (${vShow.join(', ')})`)} perpendicular?`,
        answerType: 'number', answer: k, data: { u, rest },
        hint: 'Perpendicular means the dot product is 0. Write u·v with k in it, set it equal to 0, and solve for k.',
        solution: steps(
          step(`u·v = ${pn(u[0])}·k + ${rest.map((x, i) => `${pn(u[i + 1])}·${pn(x)}`).join(' + ')} = ${num(u[0])}k + ${pn(s)}`),
          step(`${num(u[0])}k + ${pn(s)} = 0 → k = ${num(-s)} / ${pn(u[0])} = ${num(k)}`, 'perpendicular ⇔ dot product = 0'),
        ) + ans(`k = ${num(k)}`),
      };
    }
    const n = level === 1 ? 2 : 3;
    const u = vec(rng, n, level === 1 ? -5 : -6, level === 1 ? 5 : 6), v = vec(rng, n, level === 1 ? -5 : -6, level === 1 ? 5 : 6);
    const prods = u.map((x, i) => x * v[i]);
    const dot = prods.reduce((s, x) => s + x, 0);
    return {
      prompt: `Find the dot product ${m('u·v')} for ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)}.`,
      answerType: 'number', answer: dot, data: { u, v },
      hint: 'Multiply the numbers in the same position, then add the results.',
      solution: steps(
        step(`u·v = ${u.map((x, i) => `${pn(x)}·${pn(v[i])}`).join(' + ')}`, 'multiply position by position'),
        step(`= ${prods.map((x, i) => (i ? pn(x) : num(x))).join(' + ')} = ${num(dot)}`, 'add the products'),
      ) + ans(num(dot)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.rest) {
      // independent: plug k back in and check the dot product is 0
      const v = [p.answer, ...d.rest];
      return Math.abs(d.u.reduce((s, x, i) => s + x * v[i], 0)) < 1e-9;
    }
    let s = 0;
    for (let i = d.u.length - 1; i >= 0; i--) s += d.v[i] * d.u[i];
    return s === p.answer;
  },
};
