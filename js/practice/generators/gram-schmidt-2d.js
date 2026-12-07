/* Track 4.1 — one Gram–Schmidt step: w = b − proj_a(b) is perpendicular to a. Integer answers by construction. */
import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

export default {
  id: 'gram-schmidt-2d',
  skill: 'ortho.gram-schmidt',
  title: 'Gram–Schmidt step',
  levels: 3,
  make(rng, level) {
    let a, w;
    const t = rng.nz(-2, 2);
    if (level <= 2) {
      const R = level === 1 ? 3 : 5;
      do a = [rng.int(-R, R), rng.int(-R, R)]; while (a[0] === 0 && a[1] === 0);
      const kk = rng.nz(level === 1 ? -2 : -3, level === 1 ? 2 : 3);
      w = [-a[1] * kk, a[0] * kk];
    } else {
      do a = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)]; while (a.filter(x => x !== 0).length < 2);
      do w = cross(a, [rng.int(-1, 1), rng.int(-1, 1), rng.int(-1, 1)]); while (w.every(x => x === 0));
    }
    const b = a.map((x, i) => t * x + w[i]);
    const ab = dot(a, b), aa = dot(a, a), c = ab / aa, p = a.map(x => c * x);
    return {
      prompt: `Gram–Schmidt step: keep ${m(`a = ${vecStr(a)}`)} and make ${m(`b = ${vecStr(b)}`)} perpendicular to it. Find ${m('w = b − proj<sub>a</sub>(b)')}.`,
      answerType: 'vector', answer: w, labels: a.length === 2 ? ['x', 'y'] : ['x', 'y', 'z'], data: { a, b },
      hint: 'First proj_a(b) = (a·b / a·a)·a. Then subtract it from b.',
      solution: steps(
        step(`a·b = ${a.map((x, i) => `${pn(x)}·${pn(b[i])}`).join(' + ')} = ${num(ab)}`),
        step(`a·a = ${a.map(x => `${pn(x)}²`).join(' + ')} = ${num(aa)}`),
        step(`proj<sub>a</sub>(b) = (${num(ab)}/${num(aa)})·a = ${num(c)}·${vecStr(a)} = ${vecStr(p)}`, 'the part of b that points along a'),
        step(`w = ${vecStr(b)} − ${vecStr(p)} = ${vecStr(w)}`, 'what is left is perpendicular to a'),
        step(`check: a·w = ${a.map((x, i) => `${pn(x)}·${pn(w[i])}`).join(' + ')} = 0`),
      ) + ans(vecStr(w)),
    };
  },
  verify(p) {
    // independent: w must be perpendicular to a, and b − w must be parallel to a (all 2×2 minors zero)
    const { a, b } = p.data, w = p.answer;
    if (Math.abs(dot(a, w)) > 1e-9) return false;
    const d = b.map((x, i) => x - w[i]);
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.abs(d[i] * a[j] - d[j] * a[i]) > 1e-9) return false;
    return true;
  },
};
