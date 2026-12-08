import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'layer-param-count',
  skill: 'ml.param-count',
  title: 'Neural network parameter count',
  levels: 3,
  make(rng, level) {
    let sizes;
    if (level === 1) {
      sizes = [rng.int(2, 12), rng.int(2, 10)];
    } else if (level === 2) {
      sizes = [rng.int(2, 10), rng.int(3, 12), rng.int(1, 8)];
    } else {
      sizes = [rng.pick([4, 8, 16, 25, 35, 64]), rng.pick([4, 8, 12, 16, 32]), rng.pick([4, 8, 16]), rng.pick([1, 3, 5, 10])];
    }
    const layerSteps = [];
    let total = 0;
    for (let i = 0; i < sizes.length - 1; i++) {
      const a = sizes[i], b = sizes[i + 1];
      const w = a * b, p = w + b;
      total += p;
      layerSteps.push(step(`Layer ${i + 1} (${a} → ${b}): ${a}·${b} weights + ${b} biases = ${num(w)} + ${num(b)} = ${num(p)}`));
    }
    if (sizes.length > 2) {
      const parts = [];
      for (let i = 0; i < sizes.length - 1; i++) parts.push(num(sizes[i] * sizes[i + 1] + sizes[i + 1]));
      layerSteps.push(step(`Total = ${parts.join(' + ')} = ${num(total)}`, 'add all layers'));
    }
    const arch = sizes.join(' → ');
    const prompt = sizes.length === 2
      ? `A fully connected layer takes ${m(String(sizes[0]))} inputs and produces ${m(String(sizes[1]))} outputs (with one bias per output). How many trainable parameters (weights + biases) does it have?`
      : `A fully connected network has layer sizes ${m(arch)} (with a bias on every neuron after the input). How many trainable parameters does it have in total?`;
    return {
      prompt,
      answerType: 'number', answer: total, data: { sizes },
      hint: 'Each layer from n_in to n_out has n_in × n_out weights plus n_out biases. Add this up for every layer.',
      solution: steps(...layerSteps) + ans(num(total)),
    };
  },
  verify(p) {
    // independent: factored formula sum (n_in + 1) * n_out
    const s = p.data.sizes;
    let total = 0;
    for (let i = 0; i < s.length - 1; i++) total += (s[i] + 1) * s[i + 1];
    return total === p.answer;
  },
};
