import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const LABELS = ['cat', 'dog', 'bird'];
const TRIPLES = [[0.7, 0.2, 0.1], [0.5, 0.3, 0.2], [0.6, 0.3, 0.1], [0.8, 0.15, 0.05], [0.4, 0.4, 0.2], [0.9, 0.05, 0.05], [0.25, 0.5, 0.25], [0.45, 0.35, 0.2]];
const f3 = x => x.toFixed(3);

export default {
  id: 'cross-entropy-compute',
  skill: 'prob.ce',
  title: 'Cross-entropy loss',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const p = rng.shuffle(rng.pick(TRIPLES)), y = rng.int(0, 2), L = -Math.log(p[y]);
      return {
        prompt: `A classifier outputs ${m(LABELS.map((l, j) => `${l}: ${num(p[j])}`).join(', '))}. The correct answer is <b>${LABELS[y]}</b>. What is the cross-entropy loss? Use the natural log (ln) and round to 2 decimal places.`,
        answerType: 'number', answer: L, tol: 0.005, data: { p, y },
        hint: 'Cross-entropy for one example = −ln(probability given to the correct class). Ignore the other probabilities.',
        solution: steps(step(`p(correct) = p(${LABELS[y]}) = ${num(p[y])}`), step(`loss = −ln(${num(p[y])}) ≈ ${L.toFixed(2)}`)) + ans(L.toFixed(2)),
      };
    }
    if (level === 2) {
      const z = [rng.int(-2, 3), rng.int(-2, 3), rng.int(-2, 3)], y = rng.int(0, 2);
      const e = z.map(Math.exp), S = e.reduce((a, b) => a + b, 0), py = e[y] / S, L = -Math.log(py);
      return {
        prompt: `A classifier gives the scores (logits) ${m(LABELS.map((l, j) => `${l}: ${num(z[j])}`).join(', '))}. The correct answer is <b>${LABELS[y]}</b>. Apply softmax, then find the cross-entropy loss (natural log). Round to 2 decimal places.`,
        answerType: 'number', answer: L, tol: 0.005, data: { z, y },
        hint: 'First softmax: p(correct) = e^(its score) / sum of e^(every score). Then loss = −ln p(correct).',
        solution: steps(
          step(`e^(scores): ${e.map(f3).join(', ')};  sum = ${f3(S)}`),
          step(`p(${LABELS[y]}) = ${f3(e[y])} / ${f3(S)} ≈ ${py.toPrecision(4)}`, 'softmax (keep all the digits)'),
          step(`loss = −ln(${py.toPrecision(4)}) ≈ ${L.toFixed(2)}`, `same as ln(sum) − score = ln(${f3(S)}) − ${z[y] < 0 ? `(−${-z[y]})` : z[y]}`),
        ) + ans(L.toFixed(2)),
      };
    }
    const ps = [rng.pick([0.9, 0.8, 0.6, 0.5, 0.4]), rng.pick([0.7, 0.5, 0.3, 0.2, 0.1])];
    const ls = ps.map(v => -Math.log(v)), L = (ls[0] + ls[1]) / 2;
    return {
      prompt: `In a batch of two examples, the model gives the correct class probability ${m(num(ps[0]))} in the first and ${m(num(ps[1]))} in the second. What is the average cross-entropy loss over the batch (natural log)? Round to 2 decimal places.`,
      answerType: 'number', answer: L, tol: 0.005, data: { ps },
      hint: 'Loss of each example = −ln(p correct). The batch loss is the average of the two.',
      solution: steps(
        step(`−ln(${num(ps[0])}) ≈ ${f3(ls[0])},  −ln(${num(ps[1])}) ≈ ${f3(ls[1])}`),
        step(`average = (${f3(ls[0])} + ${f3(ls[1])}) / 2 ≈ ${L.toFixed(2)}`),
      ) + ans(L.toFixed(2)),
    };
  },
  verify(p) {
    const d = p.data;
    let want;
    if (d.ps) want = -Math.log(d.ps[0] * d.ps[1]) / 2;                         // log of a product = sum of logs
    else if (d.z) { const mx = Math.max(...d.z); want = mx + Math.log(d.z.reduce((s, v) => s + Math.exp(v - mx), 0)) - d.z[d.y]; } // log-sum-exp − z_correct
    else want = -Math.log2(d.p[d.y]) * Math.LN2;                                // change of log base
    return Math.abs(want - p.answer) < 1e-9;
  },
};
