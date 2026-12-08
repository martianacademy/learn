import { num, pn, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'mse-compute',
  skill: 'ml.mse',
  title: 'Mean squared error (MSE)',
  levels: 3,
  make(rng, level) {
    if (level === 3) {
      // Given a linear model y_hat = w*x + b and 3 points (x_i, y_i), find MSE
      const w = rng.nz(-3, 3), b = rng.int(-4, 4);
      const xs = rng.shuffle([-2, -1, 0, 1, 2, 3]).slice(0, 3).sort((a, c) => a - c);
      const errs = xs.map(() => rng.int(-3, 3));
      if (errs.every(e => e === 0)) errs[0] = rng.sign() * rng.int(1, 3);
      const preds = xs.map(x => w * x + b);
      const ys = preds.map((yh, i) => yh - errs[i]);
      const sqs = errs.map(e => e * e);
      const total = sqs.reduce((s, v) => s + v, 0);
      const mse = total / xs.length;
      const pts = xs.map((x, i) => `(${num(x)}, ${num(ys[i])})`).join(', ');
      const bStr = b === 0 ? '' : b > 0 ? ` + ${num(b)}` : ` − ${num(-b)}`;
      return {
        prompt: `A model predicts ${m(`ŷ = ${num(w)}x${bStr}`)}. Find the <b>mean squared error (MSE)</b> on the points ${m(pts)}.`,
        answerType: 'number', answer: mse, data: { xs, ys, w, b },
        hint: 'First compute ŷ = wx + b for each point, subtract y, square each error, and take the average.',
        solution: steps(
          step(`ŷ = (${preds.map(num).join(', ')})`, 'plug each x into the model'),
          step(`errors (ŷ − y) = (${errs.map(num).join(', ')})`, 'subtract the true y values'),
          step(`squared errors = (${sqs.map(num).join(', ')}) → sum = ${num(total)}`),
          step(`MSE = ${num(total)} / ${xs.length} = ${num(mse)}`, 'divide by the number of points'),
        ) + ans(num(mse)),
      };
    }
    const n = level === 1 ? 2 : rng.pick([3, 4]);
    const ys = Array.from({ length: n }, () => rng.int(-4, 8));
    let errs;
    if (level === 1) {
      // choose errors whose sum of squares is even so MSE is an integer
      const e1 = rng.int(-5, 5);
      let e2 = rng.int(-5, 5);
      if ((e1 * e1 + e2 * e2) % 2 !== 0) e2 += e2 >= 0 ? -1 : 1;
      if (e1 === 0 && e2 === 0) e2 = 2;
      errs = [e1, e2];
    } else {
      errs = Array.from({ length: n }, () => rng.int(-4, 4));
      if (errs.every(e => e === 0)) errs[0] = rng.sign() * rng.int(1, 4);
    }
    const preds = ys.map((y, i) => y + errs[i]);
    const sqs = errs.map(e => e * e);
    const sumSq = sqs.reduce((s, v) => s + v, 0);
    const mse = sumSq / n;
    return {
      prompt: `True values are ${m(`y = (${ys.map(num).join(', ')})`)} and predictions are ${m(`ŷ = (${preds.map(num).join(', ')})`)}. Find the <b>MSE</b>.`,
      answerType: 'number', answer: mse, data: { ys, preds },
      hint: 'Compute each error ŷᵢ − yᵢ, square them, add them up, and divide by how many points there are.',
      solution: steps(
        step(`errors (ŷ − y) = (${errs.map(num).join(', ')})`, 'prediction minus true value'),
        step(`squared = ${errs.map(e => `${pn(e)}²`).join(' + ')} = ${sqs.map(num).join(' + ')} = ${num(sumSq)}`),
        step(`MSE = ${num(sumSq)} / ${n} = ${num(mse)}`, `average over ${n} points`),
      ) + ans(num(mse)),
    };
  },
  verify(p) {
    // independent: exact BigInt rational sum of (y - y_hat)^2 / n
    const d = p.data;
    const preds = d.preds || d.xs.map(x => d.w * x + d.b);
    let sum = new Q(0);
    for (let i = 0; i < d.ys.length; i++) {
      const diff = Q.of(d.ys[i]).sub(Q.of(preds[i]));
      sum = sum.add(diff.mul(diff));
    }
    const q = sum.div(Q.of(d.ys.length));
    return Math.abs(q.toNumber() - p.answer) < 1e-12;
  },
};
