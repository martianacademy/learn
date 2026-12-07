/* Track 4.6 — principal direction of a 2×2 covariance matrix: the eigenvector with the largest eigenvalue.
   Built as C = (λ₁·u·uᵀ + λ₂·v·vᵀ)/(p² + q²) with u = (p, q), v = (−q, p), keeping only integer matrices. */
import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const DIRS = [[1, 1], [1, -1], [1, 2], [2, 1], [1, -2], [2, -1], [1, 3], [3, 1], [1, -3], [1, 0]];

export default {
  id: 'pca-direction',
  skill: 'pca.direction',
  title: 'Principal direction and its variance',
  levels: 3,
  make(rng, level) {
    let p, q, l1, l2, C;
    for (;;) {
      [p, q] = level === 1 ? rng.pick([[1, 1], [1, -1]]) : rng.pick(level === 3 ? DIRS.slice(0, -1) : DIRS);
      l1 = rng.int(2, 12); l2 = rng.int(0, l1 - 1);
      const s = p * p + q * q;
      const a = (l1 * p * p + l2 * q * q) / s, b = ((l1 - l2) * p * q) / s, c = (l1 * q * q + l2 * p * p) / s;
      if ([a, b, c].every(Number.isInteger)) { C = [[a, b], [b, c]]; break; }
    }
    const y = q / p, [[a, b], [, c]] = C, tr = a + c, det = a * c - b * b;
    const base = `The covariance matrix of some centred 2-D data is ${m(`C = ${matHTML(C)}`)}.`;
    const eigSteps = [
      step(`trace = ${num(tr)}, det = ${num(det)} → λ² − ${num(tr)}λ${det ? ` + ${num(det)}` : ''} = 0`, 'eigenvalues of C'),
      step(`λ₁ = ${num(l1)}, λ₂ = ${num(l2)}`, 'the larger one belongs to the first principal direction'),
    ];
    if (level <= 2) {
      return {
        prompt: `${base} What is the variance of the data along its first principal direction (the largest eigenvalue ${m('λ₁')})?`,
        answerType: 'number', answer: l1, data: { C, kind: 'var' },
        hint: 'The variance along the first principal direction is the largest eigenvalue of C. Use λ² − (trace)·λ + det = 0.',
        solution: steps(...eigSteps) + ans(num(l1)),
      };
    }
    const row = Math.abs(b) > 0 ? [a - l1, b] : [0, 0];
    return {
      prompt: `${base} Its first principal direction can be written as ${m('(1, y)')}. What is ${m('y')}?`,
      answerType: 'number', answer: y, data: { C, kind: 'dir' },
      hint: 'Find the largest eigenvalue λ₁ of C first, then solve (C − λ₁I)·(1, y) = 0 with one row.',
      solution: steps(...eigSteps,
        step(`${num(row[0])}·1 + ${pn(row[1])}·y = 0 → y = ${num(y)}`, 'first row of (C − λ₁I)·(1, y) = 0'),
        step(`check: C·${vecStr([1, y])} = ${vecStr([a + b * y, b + c * y])} = ${num(l1)}·${vecStr([1, y])}`)) + ans(`y = ${num(y)}`),
    };
  },
  verify(p) {
    const [[a, b], [, c]] = p.data.C;
    // independent: maximise the variance uᵀCu over unit vectors u by scanning the angle
    let best = -Infinity, bt = 0;
    for (let i = 0; i < 3600; i++) {
      const t = (Math.PI * i) / 3600, u = [Math.cos(t), Math.sin(t)];
      const v = a * u[0] * u[0] + 2 * b * u[0] * u[1] + c * u[1] * u[1];
      if (v > best) { best = v; bt = t; }
    }
    if (p.data.kind === 'var') {
      // the scan is within 1e-5 of the max; confirm exactly via det(C − λI) = 0
      return Math.abs(best - p.answer) < 1e-3 && Math.abs((a - p.answer) * (c - p.answer) - b * b) < 1e-9;
    }
    const u = [1, p.answer], L = Math.hypot(...u), v = (a * u[0] * u[0] + 2 * b * u[0] * u[1] + c * u[1] * u[1]) / (L * L);
    return Math.abs(v - best) < 1e-3 && Math.abs(Math.tan(bt) - p.answer) < 0.05 * Math.max(1, Math.abs(p.answer));
  },
};
