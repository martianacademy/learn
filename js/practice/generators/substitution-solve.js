/* Track 1.5 — solve a 2×2 system by substitution (one equation already gives y or x, or is easy to rearrange). */
import { num, pn, polyStr, linStr, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const sys = (a, b) => `<div class="sys"><div>${a}</div><div>${b}</div></div>`;

export default {
  id: 'substitution-solve',
  skill: 'systems.substitution',
  title: 'Solve by substitution',
  levels: 3,
  make(rng, level) {
    const x0 = rng.int(-6, 6), y0 = rng.int(-6, 6);
    let a, b;
    if (level === 1 || level === 3) {
      // first equation gives y = mm·x + c  (level 3 writes it as p·x + y = q)
      const mm = rng.nz(-4, 4), c = y0 - mm * x0;
      do { a = rng.nz(-5, 5); b = rng.nz(-5, 5); } while (a + b * mm === 0);
      const d = a * x0 + b * y0;
      const e1 = level === 1 ? `y = ${polyStr([[mm, 'x'], [c, '']])}` : linStr(-mm, 1, c);
      const coefX = a + b * mm, rhs = d - b * c;
      const pre = level === 3 ? [step(`y = ${polyStr([[mm, 'x'], [c, '']])}`, 'rearrange equation (1): move the x term to the right side')] : [];
      return {
        prompt: `Solve by substitution. Write the answer as ${m('(x, y)')}.${sys(e1, linStr(a, b, d))}`,
        answerType: 'pair', answer: [x0, y0], data: { rows: [[-mm, 1, c], [a, b, d]] },
        hint: level === 1 ? 'Equation (1) already says what y is. Put that expression in place of y in equation (2), solve for x, then find y.' : 'Rearrange equation (1) to get y on its own, then put that into equation (2).',
        solution: steps(
          ...pre,
          step(`${polyStr([[a, 'x']])} + ${pn(b)}·(${polyStr([[mm, 'x'], [c, '']])}) = ${num(d)}`, 'replace y in equation (2)'),
          step(`${polyStr([[coefX, 'x'], [b * c, '']])} = ${num(d)}  →  ${polyStr([[coefX, 'x']])} = ${num(rhs)}${coefX === 1 ? '' : `  →  x = ${num(x0)}`}`, 'multiply out, collect the x terms, divide'),
          step(`y = ${mm === 1 ? '' : mm === -1 ? '−' : num(mm) + '·'}${pn(x0)} + ${pn(c)} = ${num(y0)}`, 'put x back into the expression for y'),
        ) + ans(vecStr([x0, y0])),
      };
    }
    // level 2: first equation gives x = k·y + c
    const k = rng.nz(-4, 4), c = x0 - k * y0;
    do { a = rng.nz(-5, 5); b = rng.nz(-5, 5); } while (a * k + b === 0);
    const d = a * x0 + b * y0, coefY = a * k + b, rhs = d - a * c;
    return {
      prompt: `Solve by substitution. Write the answer as ${m('(x, y)')}.${sys(`x = ${polyStr([[k, 'y'], [c, '']])}`, linStr(a, b, d))}`,
      answerType: 'pair', answer: [x0, y0], data: { rows: [[1, -k, c], [a, b, d]] },
      hint: 'Equation (1) says what x is. Put that expression in place of x in equation (2), solve for y, then find x.',
      solution: steps(
        step(`${pn(a)}·(${polyStr([[k, 'y'], [c, '']])}) ${b < 0 ? '−' : '+'} ${polyStr([[Math.abs(b), 'y']])} = ${num(d)}`, 'replace x in equation (2)'),
        step(`${polyStr([[coefY, 'y'], [a * c, '']])} = ${num(d)}  →  ${polyStr([[coefY, 'y']])} = ${num(rhs)}${coefY === 1 ? '' : `  →  y = ${num(y0)}`}`, 'multiply out, collect the y terms, divide'),
        step(`x = ${num(k)}·${pn(y0)} + ${pn(c)} = ${num(x0)}`, 'put y back into equation (1)'),
      ) + ans(vecStr([x0, y0])),
    };
  },
  verify(p) {
    // independent: Cramer's rule with exact fractions on the standard-form rows
    const [[a1, b1, c1], [a2, b2, c2]] = p.data.rows;
    const det = new Q(a1 * b2 - a2 * b1);
    if (det.isZero()) return false;
    const x = new Q(c1 * b2 - c2 * b1).div(det), y = new Q(a1 * c2 - a2 * c1).div(det);
    return x.toNumber() === p.answer[0] && y.toNumber() === p.answer[1];
  },
};
