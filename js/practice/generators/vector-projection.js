import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.5: projection of u onto b, and the perpendicular part u − proj. */
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const nz2 = (rng, lo, hi) => { let v; do v = [rng.int(lo, hi), rng.int(lo, hi)]; while (v[0] === 0 && v[1] === 0); return v; };

export default {
  id: 'vector-projection',
  skill: 'vectors.projection',
  title: 'Projection',
  levels: 3,
  make(rng, level) {
    const b = nz2(rng, -3, 3);
    let u;
    if (level === 2 || (level === 3 && rng.bool(0.4))) {
      do u = nz2(rng, -5, 5); while (dot(u, b) === 0 || Math.abs(u[0] * b[1] - u[1] * b[0]) === 0);
    } else {
      // u = k·b + c·perp(b): the projection is k·b (whole numbers)
      const k = rng.nz(-3, 3), c = level === 3 ? rng.nz(-2, 2) : rng.int(-2, 2), pb = [-b[1], b[0]];
      u = b.map((x, i) => k * x + c * pb[i]);
    }
    const ub = dot(u, b), bb = dot(b, b), c = ub / bb;
    const proj = b.map(x => c * x);
    const perp = u.map((x, i) => x - proj[i]);
    const common = [
      step(`u·b = ${pn(u[0])}·${pn(b[0])} + ${pn(u[1])}·${pn(b[1])} = ${num(ub)}`),
      step(`b·b = ${pn(b[0])}² + ${pn(b[1])}² = ${num(bb)}`),
      step(`proj = (${num(ub)} / ${num(bb)})·${vecStr(b)} = ${pn(c)}·${vecStr(b)} = ${vecStr(proj)}`, 'how many copies of b, times b'),
    ];
    if (level === 3) {
      return {
        prompt: `Split ${m(`u = ${vecStr(u)}`)} into a part along ${m(`b = ${vecStr(b)}`)} and a part perpendicular to ${m('b')}. Find the perpendicular part ${m('u − proj')}.`,
        answerType: 'vector', answer: perp, tol: 1e-9, data: { u, b, want: 'perp' },
        hint: 'First find the projection of u onto b, then subtract it from u.',
        solution: steps(...common, step(`u − proj = ${vecStr(u)} − ${vecStr(proj)} = ${vecStr(perp)}`, `check: ${vecStr(perp)}·b = 0`)) + ans(vecStr(perp)),
      };
    }
    return {
      prompt: `Find the projection of ${m(`u = ${vecStr(u)}`)} onto ${m(`b = ${vecStr(b)}`)}. Fractions are fine.`,
      answerType: 'vector', answer: proj, tol: 1e-9, data: { u, b, want: 'proj' },
      hint: 'proj = (u·b / b·b)·b. Compute the two dot products, divide, then multiply b by that number.',
      solution: steps(...common) + ans(vecStr(proj)),
    };
  },
  verify(p) {
    // independent geometric test: the projection lies on the line of b, and what is left over is perpendicular to b
    const { u, b, want } = p.data, a = p.answer;
    const pr = want === 'proj' ? a : u.map((x, i) => x - a[i]);
    const rest = u.map((x, i) => x - pr[i]);
    const onLine = Math.abs(pr[0] * b[1] - pr[1] * b[0]) < 1e-9;
    const square = Math.abs(rest[0] * b[0] + rest[1] * b[1]) < 1e-9;
    return onLine && square;
  },
};
