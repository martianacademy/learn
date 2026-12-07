import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.2: tip-to-tail walks and simple vector equations. */
const vec = (rng, n, lo, hi) => Array.from({ length: n }, () => rng.int(lo, hi));
const nonzero = (rng, n, lo, hi) => { let v; do v = vec(rng, n, lo, hi); while (v.every(x => x === 0)); return v; };

export default {
  id: 'vector-equation',
  skill: 'vectors.equation',
  title: 'Tip to tail and vector equations',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const u = nonzero(rng, 2, -5, 5), v = nonzero(rng, 2, -5, 5), w = nonzero(rng, 2, -5, 5);
      const s = u.map((x, i) => x + v[i] + w[i]);
      return {
        prompt: `A robot starts at the origin and makes three moves, one after the other: ${m(`u = ${vecStr(u)}`)}, then ${m(`v = ${vecStr(v)}`)}, then ${m(`w = ${vecStr(w)}`)}. Where does it end?`,
        answerType: 'vector', answer: s, data: { u, v, w },
        hint: 'Moves placed tip to tail add up: the end point is u + v + w. Add the first numbers, then the second numbers.',
        solution: steps(
          step(`first: ${num(u[0])} + ${pn(v[0])} + ${pn(w[0])} = ${num(s[0])}`),
          step(`second: ${num(u[1])} + ${pn(v[1])} + ${pn(w[1])} = ${num(s[1])}`),
        ) + ans(vecStr(s)),
      };
    }
    const n = rng.bool(0.3) ? 3 : 2;
    const x = vec(rng, n, -5, 5), u = vec(rng, n, -6, 6);
    const a = level === 2 ? 1 : rng.pick([-3, -2, 2, 3]);
    const w = x.map((xi, i) => a * xi + u[i]);
    const lhs = a === 1 ? 'u + x' : `${num(a)}x + u`;
    const r = w.map((wi, i) => wi - u[i]);
    return {
      prompt: `Let ${m(`u = ${vecStr(u)}`)} and ${m(`w = ${vecStr(w)}`)}. Find the vector ${m('x')} with ${m(`${lhs} = w`)}.`,
      answerType: 'vector', answer: x, data: { a, u, w },
      hint: a === 1 ? 'Undo the addition: x = w − u.' : `Subtract u from both sides, then divide every entry by ${num(a)}.`,
      solution: steps(
        step(`${a === 1 ? 'x' : `${num(a)}x`} = w − u = ${vecStr(r)}`, 'subtract u from both sides, position by position'),
        ...(a === 1 ? [] : [step(`x = ${vecStr(r)} / ${pn(a)} = ${vecStr(x)}`, `divide every entry by ${num(a)}`)]),
      ) + ans(vecStr(x)),
    };
  },
  verify(p) {
    const d = p.data, x = p.answer;
    // independent: plug the answer back into the equation
    if (d.w && d.a !== undefined) return x.every((xi, i) => d.a * xi + d.u[i] === d.w[i]);
    return x.every((s, i) => s - d.u[i] - d.v[i] - d.w[i] === 0);
  },
};
