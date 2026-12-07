import { num, pn, linStr, polyStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const ONE = 'Exactly one solution', NONE = 'No solution', INF = 'Infinitely many solutions';

const sys = (e1, e2) => `<div class="sys"><div>${linStr(...e1)}</div><div>${linStr(...e2)}</div></div>`;

/* step-by-step elimination text (exact fractions) */
function solutionHTML([a1, b1, c1], [a2, b2, c2]) {
  const ly = new Q(a2 * b1 - a1 * b2), r = new Q(a2 * c1 - a1 * c2);
  const out = [
    step(`(1) × ${pn(a2)}:  ${linStr(a1 * a2, b1 * a2, c1 * a2)}<br>(2) × ${pn(a1)}:  ${linStr(a1 * a2, b2 * a1, c2 * a1)}`, 'make the x terms equal'),
    step(`subtract: ${ly.isZero() ? '0' : polyStr([[ly.toNumber(), 'y']])} = ${r}`, 'the x terms cancel'),
  ];
  if (ly.isZero()) {
    out.push(step(r.isZero() ? '0 = 0 — always true' : `0 = ${r} — impossible`,
      r.isZero() ? 'Both equations describe the same line, so every point on it is a solution.' : 'The lines are parallel and never meet.'));
    return { html: steps(...out), kind: r.isZero() ? 'infinite' : 'none' };
  }
  const y = r.div(ly), x = new Q(c1).sub(new Q(b1).mul(y)).div(a1);
  out.push(step(`y = ${r} / ${ly.toString().startsWith('−') ? `(${ly})` : ly} = ${y}`));
  out.push(step(`${polyStr([[a1, 'x']])} = ${num(c1)} − ${pn(b1)}·${y.toString().startsWith('−') || y.d !== 1n ? `(${y})` : y} → x = ${x}`, 'put y back into equation (1)'));
  return { html: steps(...out), kind: 'unique', x: x.toNumber(), y: y.toNumber(), xs: x.toString(), ys: y.toString() };
}

export default {
  id: 'solve-2x2',
  skill: 'systems.solve',
  title: 'Solve two equations',
  levels: 3,
  make(rng, level) {
    const coef = () => rng.nz(-5, 5);
    const kind = level === 1 ? 'unique' : level === 2 ? rng.pick(['unique', 'none', 'infinite']) : rng.pick(['unique', 'unique', 'unique', 'none', 'infinite']);
    let e1, e2;
    if (kind === 'unique') {
      let a1, b1, a2, b2;
      do { a1 = coef(); b1 = coef(); a2 = coef(); b2 = coef(); } while (a1 * b2 - a2 * b1 === 0);
      if (level === 1 || level === 2) {
        const x = rng.int(-6, 6), y = rng.int(-6, 6);
        e1 = [a1, b1, a1 * x + b1 * y]; e2 = [a2, b2, a2 * x + b2 * y];
      } else {
        e1 = [a1, b1, rng.int(-12, 12)]; e2 = [a2, b2, rng.int(-12, 12)];
      }
    } else {
      const a1 = coef(), b1 = coef(), c1 = rng.int(-10, 10), k = rng.pick([-3, -2, 2, 3]);
      e1 = [a1, b1, c1];
      e2 = [k * a1, k * b1, kind === 'infinite' ? k * c1 : k * c1 + rng.nz(-4, 4)];
    }
    const sol = solutionHTML(e1, e2);
    // Cramer's rule gives the stored answer (verify() uses elimination instead)
    const det = e1[0] * e2[1] - e2[0] * e1[1];
    const cr = det !== 0 ? [(e1[2] * e2[1] - e2[2] * e1[1]) / det, (e1[0] * e2[2] - e2[0] * e1[2]) / det] : null;

    if (level === 2) {
      const answer = kind === 'unique' ? ONE : kind === 'none' ? NONE : INF;
      return {
        prompt: `How many solutions does this system have?${sys(e1, e2)}`,
        answerType: 'choice', choices: [ONE, NONE, INF], answer, data: { e1, e2 },
        hint: 'Compare the two equations. If one is a multiple of the other on the left side, the lines are parallel (none) or the same line (infinitely many). Otherwise they cross once.',
        solution: sol.html + ans(answer),
      };
    }
    const answer = cr ? cr : kind;
    return {
      prompt: `Solve the system. Write the answer as ${m('(x, y)')}${level >= 3 ? ', or type <b>none</b> / <b>infinite</b>' : ''}.${sys(e1, e2)}`,
      answerType: 'pair', allowSpecial: level >= 3, answer, data: { e1, e2 },
      hint: 'Elimination: multiply the equations so the x terms match, subtract to remove x, solve for y, then put y back to find x.',
      solution: sol.html + ans(cr ? `(${sol.xs}, ${sol.ys})` : kind === 'none' ? 'no solution' : 'infinitely many solutions'),
    };
  },
  verify(p) {
    // independent: Gaussian elimination on the augmented matrix with exact fractions
    const [r1, r2] = [p.data.e1.map(v => new Q(v)), p.data.e2.map(v => new Q(v))];
    let A = r1, B = r2;
    if (A[0].isZero()) [A, B] = [B, A];
    const f = B[0].div(A[0]);
    const B2 = B.map((v, i) => v.sub(f.mul(A[i])));
    let kind, x, y;
    if (B2[1].isZero()) kind = B2[2].isZero() ? 'infinite' : 'none';
    else {
      kind = 'unique';
      y = B2[2].div(B2[1]);
      x = A[2].sub(A[1].mul(y)).div(A[0]);
    }
    if (p.answerType === 'choice') return p.answer === (kind === 'unique' ? ONE : kind === 'none' ? NONE : INF);
    if (kind !== 'unique') return p.answer === kind;
    return Array.isArray(p.answer) && Math.abs(p.answer[0] - x.toNumber()) < 1e-9 && Math.abs(p.answer[1] - y.toNumber()) < 1e-9;
  },
};
