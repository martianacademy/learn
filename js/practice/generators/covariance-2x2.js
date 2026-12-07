/* Track 4.6 — covariance matrix of a few 2-D points (dividing by n, as in the lesson). Means are integers by construction. */
import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const devs = (rng, n, R) => { for (;;) { const d = Array.from({ length: n - 1 }, () => rng.int(-R, R)); const last = -d.reduce((s, x) => s + x, 0); if (Math.abs(last) <= R + 1) return [...d, last]; } };

export default {
  id: 'covariance-2x2',
  skill: 'pca.cov',
  title: 'Covariance matrix of 2-D data',
  levels: 2,
  make(rng, level) {
    const n = level === 1 ? 3 : 4;
    let dx, dy;
    do { dx = devs(rng, n, 3); dy = devs(rng, n, 3); } while (dx.every(v => v === 0) || dy.every(v => v === 0));
    const mx = rng.int(-3, 5), my = rng.int(-3, 5);
    const pts = dx.map((d, i) => [mx + d, my + dy[i]]);
    const sxx = dx.reduce((s, d) => s + d * d, 0), syy = dy.reduce((s, d) => s + d * d, 0), sxy = dx.reduce((s, d, i) => s + d * dy[i], 0);
    const C = [[sxx / n, sxy / n], [sxy / n, syy / n]];
    return {
      prompt: `Find the covariance matrix ${m('C = (1/n)·XᵀX')} of the points ${m(pts.map(p => `(${num(p[0])}, ${num(p[1])})`).join(', '))}, where ${m('X')} holds the <b>centred</b> points (mean subtracted) as rows.`,
      answerType: 'matrix', answer: C, data: { pts },
      hint: 'First subtract the mean point. Then C = [[avg of x², avg of x·y], [avg of x·y, avg of y²]] using the centred numbers.',
      solution: steps(
        step(`mean = (${num(mx)}, ${num(my)})`, `add the x's and divide by ${n}; same for y`),
        step(`centred points: ${dx.map((d, i) => `(${num(d)}, ${num(dy[i])})`).join(', ')}`),
        step(`Σx² = ${num(sxx)}, Σy² = ${num(syy)}, Σxy = ${dx.map((d, i) => `${pn(d)}·${pn(dy[i])}`).join(' + ')} = ${num(sxy)}`),
        step(`C = (1/${n})·${matHTML([[sxx, sxy], [sxy, syy]])} = ${matHTML(C)}`),
      ) + ans('C'),
    };
  },
  verify(p) {
    // independent: average of products minus product of averages, from the raw (uncentred) points
    const P = p.data.pts, n = P.length, avg = f => P.reduce((s, q) => s + f(q), 0) / n;
    const mx = avg(q => q[0]), my = avg(q => q[1]);
    const want = [[avg(q => q[0] * q[0]) - mx * mx, avg(q => q[0] * q[1]) - mx * my], [0, avg(q => q[1] * q[1]) - my * my]];
    want[1][0] = want[0][1];
    return want.every((r, i) => r.every((x, j) => Math.abs(x - p.answer[i][j]) < 1e-9));
  },
};
