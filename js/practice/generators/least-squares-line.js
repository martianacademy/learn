/* Track 4.2 — best-fit line y = w·x + b through 3 or 4 points via the normal equations AᵀA·x̂ = Aᵀy.
   Built from the answer: residuals are chosen perpendicular to the columns (1, …, 1) and (x₁, …, xₙ). */
import { num, pn, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

export default {
  id: 'least-squares-line',
  skill: 'lsq.line',
  title: 'Least-squares line',
  levels: 3,
  make(rng, level) {
    let xs, r;
    const w = rng.int(-3, 3), b = rng.int(-3, 4);
    if (level === 1) { xs = [0, 1, 2]; const sg = rng.nz(-1, 1); r = [1, -2, 1].map(v => v * sg); }
    else if (level === 2) {
      const pool = rng.shuffle([-2, -1, 0, 1, 2, 3, 4]);
      xs = pool.slice(0, 3).sort((p, q) => p - q);
      const c = cross([1, 1, 1], xs), g = Math.abs(c.reduce((p, q) => { let A = Math.abs(p), B = Math.abs(q); while (B) [A, B] = [B, A % B]; return A; }));
      const sg = rng.nz(-1, 1); r = c.map(v => (v / g) * sg);
    } else {
      xs = [0, 1, 2, 3];
      const al = rng.int(-1, 1), be = al === 0 ? rng.nz(-1, 1) : rng.int(-1, 1);
      r = [al, -2 * al + be, al - 2 * be, be];
    }
    const ys = xs.map((x, i) => w * x + b + r[i]);
    const n = xs.length, Sx = xs.reduce((s, x) => s + x, 0), Sxx = xs.reduce((s, x) => s + x * x, 0);
    const Sy = ys.reduce((s, y) => s + y, 0), Sxy = xs.reduce((s, x, i) => s + x * ys[i], 0);
    const pts = xs.map((x, i) => `(${num(x)}, ${num(ys[i])})`).join(', ');
    return {
      prompt: `Find the least-squares line ${m('y = w·x + b')} through the points ${m(pts)}.`,
      answerType: 'vector', answer: [w, b], labels: ['w', 'b'], data: { xs, ys },
      hint: 'Each point gives one equation w·xᵢ + b = yᵢ. Write them as A·(w, b) = y, then solve AᵀA·(w, b) = Aᵀy.',
      solution: steps(
        step(`A has rows (xᵢ, 1); AᵀA = [[Σx², Σx], [Σx, n]] = [[${num(Sxx)}, ${num(Sx)}], [${num(Sx)}, ${num(n)}]]`, 'Σ means “add up over all points”'),
        step(`Aᵀy = (Σxy, Σy) = (${num(Sxy)}, ${num(Sy)})`),
        step(`${num(Sxx)}w + ${pn(Sx)}b = ${num(Sxy)} and ${num(Sx)}w + ${num(n)}b = ${num(Sy)}`, 'the two normal equations'),
        step(`w = ${num(w)}, b = ${num(b)}`, 'solve the 2 × 2 system (elimination or Cramer)'),
        step(`errors yᵢ − (w·xᵢ + b) = ${vecStr(r)}: they add to 0 and Σ xᵢ·errorᵢ = 0`, 'the error vector is perpendicular to both columns of A'),
      ) + ans(`w = ${num(w)}, b = ${num(b)}`),
    };
  },
  verify(p) {
    // independent: solve the normal equations with exact fractions (Cramer's rule)
    const { xs, ys } = p.data;
    let Sx = new Q(0), Sxx = new Q(0), Sy = new Q(0), Sxy = new Q(0);
    xs.forEach((x, i) => { Sx = Sx.add(x); Sxx = Sxx.add(x * x); Sy = Sy.add(ys[i]); Sxy = Sxy.add(x * ys[i]); });
    const n = new Q(xs.length), D = Sxx.mul(n).sub(Sx.mul(Sx));
    if (D.isZero()) return false;
    const w = Sxy.mul(n).sub(Sx.mul(Sy)).div(D), b = Sxx.mul(Sy).sub(Sx.mul(Sxy)).div(D);
    return Math.abs(w.toNumber() - p.answer[0]) < 1e-9 && Math.abs(b.toNumber() - p.answer[1]) < 1e-9;
  },
};
