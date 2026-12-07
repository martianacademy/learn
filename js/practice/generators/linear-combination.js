import { num, pn, vecStr, polyStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.6: find s and t with s·u + t·v = w (= the coordinates of w in the basis {u, v}). */
const nz2 = (rng, lo, hi) => { let v; do v = [rng.int(lo, hi), rng.int(lo, hi)]; while (v[0] === 0 && v[1] === 0); return v; };
const lin = (a, b) => polyStr([[a, 's'], [b, 't']]);

export default {
  id: 'linear-combination',
  skill: 'vectors.combination',
  title: 'Linear combinations: find s and t',
  levels: 3,
  make(rng, level) {
    let u, v, det;
    do {
      if (level === 1) { u = [rng.int(1, 3), rng.int(0, 2)]; v = [rng.int(0, 2), rng.int(1, 3)]; }
      else { u = nz2(rng, -4, 4); v = nz2(rng, -4, 4); }
      det = u[0] * v[1] - u[1] * v[0];
    } while (det === 0 || (level === 1 && det < 0));
    const s = level === 1 ? rng.int(1, 3) : rng.nz(-3, 3), t = level === 1 ? rng.int(1, 3) : rng.int(-3, 3);
    const w = [s * u[0] + t * v[0], s * u[1] + t * v[1]];
    const basis = level === 3;
    return {
      prompt: basis
        ? `The vectors ${m(`u = ${vecStr(u)}`)} and ${m(`v = ${vecStr(v)}`)} form a basis of the plane. Find the coordinates ${m('(s, t)')} of ${m(`w = ${vecStr(w)}`)} in this basis, so that ${m('s·u + t·v = w')}.`
        : `Find the numbers ${m('s')} and ${m('t')} with ${m('s·u + t·v = w')}, where ${m(`u = ${vecStr(u)}`)}, ${m(`v = ${vecStr(v)}`)} and ${m(`w = ${vecStr(w)}`)}.`,
      answerType: 'vector', answer: [s, t], labels: ['s =', 't ='], data: { u, v, w },
      hint: 'Write one equation for the first entries and one for the second entries, then solve the two equations for s and t (as in lesson 1.5).',
      solution: steps(
        step(`${lin(u[0], v[0])} = ${num(w[0])}`, 'first entries'),
        step(`${lin(u[1], v[1])} = ${num(w[1])}`, 'second entries'),
        step(`det = ${pn(u[0])}·${pn(v[1])} − ${pn(u[1])}·${pn(v[0])} = ${num(det)}`, 'not 0, so there is exactly one answer'),
        step(`s = (${pn(w[0])}·${pn(v[1])} − ${pn(w[1])}·${pn(v[0])}) / ${pn(det)} = ${num(s)}`),
        step(`t = (${pn(u[0])}·${pn(w[1])} − ${pn(u[1])}·${pn(w[0])}) / ${pn(det)} = ${num(t)}`),
        step(`check: ${pn(s)}·${vecStr(u)} + ${pn(t)}·${vecStr(v)} = ${vecStr(w)}`),
      ) + ans(`s = ${num(s)}, t = ${num(t)}`),
    };
  },
  verify(p) {
    // independent: eliminate s exactly with fractions, back-substitute, compare
    const { u, v, w } = p.data;
    const [a, b, e] = [new Q(u[0]), new Q(v[0]), new Q(w[0])], [c, d, f] = [new Q(u[1]), new Q(v[1]), new Q(w[1])];
    let s, t;
    if (!a.isZero()) {
      const r = c.div(a); // row2 − r·row1
      t = f.sub(r.mul(e)).div(d.sub(r.mul(b)));
      s = e.sub(b.mul(t)).div(a);
    } else {
      // a = 0 → first row gives t directly
      t = e.div(b);
      s = f.sub(d.mul(t)).div(c);
    }
    return s.eq(p.answer[0]) && t.eq(p.answer[1]);
  },
};
