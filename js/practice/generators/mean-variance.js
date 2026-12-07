import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'mean-variance',
  skill: 'prob.meanvar',
  title: 'Mean, variance and standard deviation',
  levels: 3,
  make(rng, level) {
    const n = level === 1 ? rng.pick([4, 5, 6]) : level === 2 ? rng.pick([4, 5]) : rng.pick([4, 5, 6]);
    const hi = level === 1 ? 20 : 12;
    const xs = Array.from({ length: n }, () => rng.int(0, hi));
    if (level <= 2) { const r = xs.reduce((s, x) => s + x, 0) % n; if (r) xs[n - 1] += n - r; } // whole-number mean
    const sum = xs.reduce((s, x) => s + x, 0), mean = sum / n;
    const dev = xs.map(x => x - mean), sq = dev.map(d => d * d), ssq = sq.reduce((s, x) => s + x, 0);
    const variance = ssq / n, std = Math.sqrt(variance);
    const list = m(xs.map(num).join(', '));
    const meanStep = step(`mean = (${xs.map(num).join(' + ')}) / ${n} = ${num(sum)} / ${n} = ${num(mean)}`, 'add them up, divide by how many');
    if (level === 1) {
      return {
        prompt: `Find the mean of ${list}.`, answerType: 'number', answer: mean, data: { xs, what: 'mean' },
        hint: 'Add all the numbers, then divide by how many numbers there are.',
        solution: steps(meanStep) + ans(num(mean)),
      };
    }
    const varSteps = [
      meanStep,
      step(`distances from the mean: ${dev.map(num).join(', ')}`, 'each value minus the mean'),
      step(`squared: ${sq.map(num).join(', ')}  (sum ${num(ssq)})`),
      step(`variance = ${num(ssq)} / ${n} = ${num(variance)}`, 'average of the squared distances'),
    ];
    if (level === 2) {
      return {
        prompt: `Find the variance of ${list}. (Divide by the number of values, ${n}.)`, answerType: 'number', answer: variance, data: { xs, what: 'variance' },
        hint: 'Find the mean, subtract it from every value, square those differences, and take their average.',
        solution: steps(...varSteps) + ans(num(variance)),
      };
    }
    return {
      prompt: `Find the standard deviation of ${list}. (Divide by the number of values, ${n}.) Round to 2 decimal places.`,
      answerType: 'number', answer: std, tol: 0.005, data: { xs, what: 'std' },
      hint: 'Standard deviation = √variance. Variance = average of the squared distances from the mean.',
      solution: steps(...varSteps, step(`std = √${pn(variance)} ≈ ${std.toFixed(2)}`)) + ans(std.toFixed(2)),
    };
  },
  verify(p) {
    // independent: variance = mean of squares − square of the mean
    const { xs, what } = p.data, n = xs.length;
    const m1 = xs.reduce((s, x) => s + x, 0) / n, m2 = xs.reduce((s, x) => s + x * x, 0) / n, v = m2 - m1 * m1;
    const want = what === 'mean' ? m1 : what === 'variance' ? v : Math.sqrt(v);
    return Math.abs(want - p.answer) < 1e-9;
  },
};
