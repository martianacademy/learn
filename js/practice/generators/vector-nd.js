import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.7: the same rules in 3, 4 and 5 dimensions. */
const vec = (rng, n, lo, hi) => Array.from({ length: n }, () => rng.int(lo, hi));
/* 4-D integer vectors with whole-number length */
const T4 = [[1, 1, 1, 1], [1, 2, 2, 4], [2, 4, 5, 6], [1, 1, 3, 5], [2, 2, 4, 5], [1, 3, 3, 9], [1, 2, 4, 10], [1, 5, 5, 7], [3, 3, 3, 3]];
const len = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));

export default {
  id: 'vector-nd',
  skill: 'vectors.nd',
  title: 'Vectors in n dimensions',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const n = rng.pick([3, 4, 5]);
      const u = vec(rng, n, -5, 5), v = vec(rng, n, -5, 5);
      const a = rng.pick([1, 2, 3, -1]), b = rng.pick([1, -1, 2, -2]);
      const r = u.map((x, i) => a * x + b * v[i]);
      const expr = `${a === 1 ? '' : a === -1 ? '−' : num(a)}u ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : num(Math.abs(b))}v`;
      return {
        prompt: `In ${n} dimensions, let ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)}. Find ${m(expr)}.`,
        answerType: 'vector', answer: r, data: { kind: 'combo', u, v, a, b },
        hint: 'Exactly as in 2-D: work position by position, one entry at a time.',
        solution: steps(...r.map((x, i) => step(`entry ${i + 1}: ${a === 1 ? num(u[i]) : `${pn(a)}·${pn(u[i])}`} + ${b === 1 ? pn(v[i]) : `${pn(b)}·${pn(v[i])}`} = ${num(x)}`))) + ans(vecStr(r)),
      };
    }
    if (level === 2) {
      const n = rng.pick([4, 5]);
      const u = vec(rng, n, -5, 5), v = vec(rng, n, -5, 5);
      const pr = u.map((x, i) => x * v[i]), d = pr.reduce((s, x) => s + x, 0);
      return {
        prompt: `Find the dot product ${m('u·v')} of the ${n}-dimensional vectors ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)}.`,
        answerType: 'number', answer: d, data: { kind: 'dot', u, v },
        hint: 'Multiply the entries in the same position (all of them), then add.',
        solution: steps(step(`u·v = ${u.map((x, i) => `${pn(x)}·${pn(v[i])}`).join(' + ')}`), step(`= ${pr.map((x, i) => (i ? pn(x) : num(x))).join(' + ')} = ${num(d)}`)) + ans(num(d)),
      };
    }
    // level 3: length of a 4-D vector, or distance between two 4-D points (whole-number answers)
    const d = rng.shuffle(rng.pick(T4)).map(x => x * rng.sign());
    const L = Math.round(len(d));
    if (rng.bool()) {
      const A = vec(rng, 4, -4, 4), B = A.map((x, i) => x + d[i]);
      return {
        prompt: `What is the distance between the 4-D points ${m(`A = ${vecStr(A)}`)} and ${m(`B = ${vecStr(B)}`)}?`,
        answerType: 'number', answer: L, data: { kind: 'dist', A, B },
        hint: 'Find B − A, then its length: square every entry, add, take the square root.',
        solution: steps(step(`B − A = ${vecStr(d)}`), step(`|B − A|² = ${d.map(x => `${pn(x)}²`).join(' + ')} = ${L * L}`), step(`distance = √${L * L} = ${L}`)) + ans(num(L)),
      };
    }
    return {
      prompt: `What is the length of the 4-D vector ${m(`v = ${vecStr(d)}`)}?`,
      answerType: 'number', answer: L, data: { kind: 'len', v: d },
      hint: 'Same Pythagoras rule as in 2-D, with four squares: √(v₁² + v₂² + v₃² + v₄²).',
      solution: steps(step(`|v|² = ${d.map(x => `${pn(x)}²`).join(' + ')} = ${d.map(x => num(x * x)).join(' + ')} = ${L * L}`), step(`|v| = √${L * L} = ${L}`)) + ans(num(L)),
    };
  },
  verify(p) {
    const d = p.data;
    // independent recomputations (reverse loops / Math.hypot)
    if (d.kind === 'combo') { for (let i = d.u.length - 1; i >= 0; i--) if (p.answer[i] - d.b * d.v[i] !== d.a * d.u[i]) return false; return p.answer.length === d.u.length; }
    if (d.kind === 'dot') { let s = 0; for (let i = d.u.length - 1; i >= 0; i--) s += d.v[i] * d.u[i]; return s === p.answer; }
    if (d.kind === 'dist') return Math.abs(Math.hypot(...d.B.map((x, i) => x - d.A[i])) - p.answer) < 1e-9;
    return Math.abs(Math.hypot(...d.v) - p.answer) < 1e-9;
  },
};
