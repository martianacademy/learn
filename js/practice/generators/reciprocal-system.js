/* Track 1.5 — equations with x, y in denominators, solved by substitution u = 1/(…), v = 1/(…).
   Level 1: 1/x and 1/y. Levels 2–3: 1/(x + y) and 1/(x − y), e.g. 10/(x+y) + 2/(x−y) = 4, 15/(x+y) − 5/(x−y) = −2 → (3, 2). */
import { num, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const sys = (a, b) => `<div class="sys"><div>${a}</div><div>${b}</div></div>`;
const term = (k, den, first) => (k < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ') + `${Math.abs(k)}/${den}`;
const lin2 = (p, q, r, U, V) => `${p === 1 ? '' : p === -1 ? '−' : num(p)}${U}${q < 0 ? ' − ' : ' + '}${Math.abs(q) === 1 ? '' : Math.abs(q)}${V} = ${num(r)}`;

export default {
  id: 'reciprocal-system',
  skill: 'systems.reciprocal',
  title: 'Substitution with 1/(…)',
  levels: 3,
  make(rng, level) {
    let s, d, D1, D2, x0, y0;
    if (level === 1) {
      s = rng.nz(-6, 6); d = rng.nz(-6, 6); D1 = 'x'; D2 = 'y'; x0 = s; y0 = d;
    } else {
      const lim = level === 2 ? 7 : 9;
      do { s = level === 2 ? rng.int(1, lim) : rng.nz(-lim, lim); d = rng.nz(-lim, lim); } while ((s + d) % 2 !== 0 || s === d);
      D1 = '(x+y)'; D2 = '(x−y)'; x0 = (s + d) / 2; y0 = (s - d) / 2;
    }
    // coefficients p = s·k, q = d·l so that p/s + q/d = k + l is a whole number
    let k1, l1, k2, l2;
    do { k1 = rng.nz(-3, 3); l1 = rng.nz(-3, 3); k2 = rng.nz(-3, 3); l2 = rng.nz(-3, 3); } while (k1 * l2 === k2 * l1);
    const E = [[s * k1, d * l1, k1 + l1], [s * k2, d * l2, k2 + l2]];
    const eq = ([p, q, r]) => `${term(p, D1, true)}${term(q, D2, false)} = ${num(r)}`;
    // solve p·u + q·v = r with exact fractions (elimination of v)
    const [[p1, q1, r1], [p2, q2, r2]] = E;
    const det = p1 * q2 - p2 * q1, u = new Q(r1 * q2 - r2 * q1, det), v = new Q(r1).sub(new Q(p1).mul(u)).div(q1);
    const back = level === 1
      ? [step(`u = 1/x = ${u} → x = ${num(s)},   v = 1/y = ${v} → y = ${num(d)}`, 'turn each fraction upside down')]
      : [step(`u = 1/(x+y) = ${u} → x + y = ${num(s)},   v = 1/(x−y) = ${v} → x − y = ${num(d)}`, 'turn each fraction upside down'),
        step(`add: 2x = ${num(s + d)} → x = ${num(x0)};   y = ${num(s)} − ${x0 < 0 ? `(${num(x0)})` : num(x0)} = ${num(y0)}`, 'a small linear system again')];
    return {
      prompt: `Solve for ${m('(x, y)')}. Hint: substitute ${m(`u = 1/${D1}`)} and ${m(`v = 1/${D2}`)}.${sys(eq(E[0]), eq(E[1]))}`,
      answerType: 'pair', answer: [x0, y0], data: { E, kind: level === 1 ? 'xy' : 'pm' },
      hint: 'With u and v the two equations become ordinary linear equations. Solve for u and v first, then flip them: if u = 1/(x+y) = 1/5 then x + y = 5.',
      solution: steps(
        step(`${lin2(p1, q1, r1, 'u', 'v')}<br>${lin2(p2, q2, r2, 'u', 'v')}`, 'now the equations are linear in u and v'),
        step(`(1)·${q2 < 0 ? `(${num(q2)})` : num(q2)} − (2)·${q1 < 0 ? `(${num(q1)})` : num(q1)}:  ${num(det)}u = ${num(r1 * q2 - r2 * q1)} → u = ${u}`, 'eliminate v'),
        step(`v = (${num(r1)} − ${p1 < 0 ? `(${num(p1)})` : num(p1)}·${u.d === 1n && u.n >= 0n ? u : `(${u})`}) / ${q1 < 0 ? `(${num(q1)})` : num(q1)} = ${v}`, 'put u back into equation (1)'),
        ...back,
      ) + ans(vecStr([x0, y0])),
    };
  },
  verify(p) {
    // independent: plug the answer into the original equations with exact fractions; det ≠ 0 means it is the only solution
    const [x, y] = p.answer.map(t => new Q(Math.round(t * 2), 2));
    const [D1, D2] = p.data.kind === 'xy' ? [x, y] : [x.add(y), x.sub(y)];
    if (D1.isZero() || D2.isZero()) return false;
    const [[p1, q1], [p2, q2]] = p.data.E;
    if (p1 * q2 - p2 * q1 === 0) return false;
    return p.data.E.every(([a, b, r]) => new Q(a).div(D1).add(new Q(b).div(D2)).eq(r));
  },
};
