import { num, pn, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'neuron-output',
  skill: 'ml.neuron',
  title: 'Single neuron output',
  levels: 3,
  make(rng, level) {
    const dim = level === 1 ? 2 : level === 2 ? 3 : 4;
    const w = Array.from({ length: dim }, () => rng.int(-4, 4));
    if (w.every(v => v === 0)) w[0] = rng.nz(-4, 4);
    const x = Array.from({ length: dim }, () => rng.int(-4, 4));
    const b = rng.int(-5, 5);
    const z = w.reduce((s, v, i) => s + v * x[i], 0) + b;
    const out = Math.max(0, z);
    const terms = w.map((v, i) => `${pn(v)}·${pn(x[i])}`).join(' + ');
    return {
      prompt: `A ReLU neuron has weights ${m(`w = ${vecStr(w)}`)} and bias ${m(`b = ${num(b)}`)}. What is its output ${m('a = ReLU(w·x + b)')} for input ${m(`x = ${vecStr(x)}`)}?`,
      answerType: 'number', answer: out, data: { w, b, x },
      hint: 'Compute the dot product w·x, add the bias b, then apply ReLU(z) = max(0, z).',
      solution: steps(
        step(`z = w·x + b = ${terms} + ${pn(b)} = ${num(z)}`, 'pre-activation score'),
        step(`a = ReLU(${num(z)}) = max(0, ${num(z)}) = ${num(out)}`, z < 0 ? 'negative score becomes 0' : 'non-negative score stays unchanged'),
      ) + ans(num(out)),
    };
  },
  verify(p) {
    // independent: exact BigInt rational sum in reverse order + (z + |z|)/2
    const { w, b, x } = p.data;
    let z = Q.of(b);
    for (let i = w.length - 1; i >= 0; i--) z = z.add(Q.of(w[i]).mul(Q.of(x[i])));
    const zn = z.toNumber();
    const a = (zn + Math.abs(zn)) / 2;
    return Math.abs(a - p.answer) < 1e-12;
  },
};
