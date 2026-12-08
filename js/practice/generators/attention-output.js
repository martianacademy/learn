import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Weighted sum of value vectors: out = Σ w_i v_i (lesson 8.2).
   Level 1: 2 tokens, 2-D values, clean weights (0.5/0.5 or 0.25/0.75 or 0.2/0.8).
   Level 2: 3 tokens, 2-D values, weights in tenths summing to 1.
   Level 3: 3 tokens, 3-D values, weights in tenths summing to 1. */
const W2 = [
  [1, 1, 2],    // 0.5, 0.5
  [1, 3, 4],    // 0.25, 0.75
  [3, 1, 4],    // 0.75, 0.25
  [1, 4, 5],    // 0.2, 0.8
  [2, 3, 5],    // 0.4, 0.6
  [3, 2, 5],    // 0.6, 0.4
  [4, 1, 5],    // 0.8, 0.2
];
const W3 = [
  [2, 3, 5, 10],
  [1, 2, 7, 10],
  [1, 3, 6, 10],
  [2, 2, 6, 10],
  [1, 4, 5, 10],
  [3, 3, 4, 10],
  [2, 4, 4, 10],
  [5, 3, 2, 10],
  [6, 3, 1, 10],
  [7, 2, 1, 10],
];

export default {
  id: 'attention-output',
  skill: 'ai.attention-output',
  title: 'Attention output (weights · V)',
  levels: 3,
  make(rng, level) {
    const dim = level === 3 ? 3 : 2;
    const raw = level === 1 ? rng.pick(W2) : rng.pick(W3);
    const den = raw[raw.length - 1];
    const nums = raw.slice(0, -1);
    const k = nums.length;
    const ws = nums.map(x => x / den);
    // pick integer value vectors (not all identical)
    const V = [];
    for (let i = 0; i < k; i++) V.push(Array.from({ length: dim }, () => rng.int(-4, 5)));
    if (V.every(v => v.join() === V[0].join())) V[1][0] += 2;
    const out = Array.from({ length: dim }, (_, j) =>
      nums.reduce((s, w, i) => s + w * V[i][j], 0) / den
    );
    const wStr = `(${ws.map(num).join(', ')})`;
    const vList = V.map((v, i) => `v<sub>${i + 1}</sub> = ${vecStr(v)}`).join(', &nbsp; ');
    const expr = ws.map((w, i) => `${num(w)}·${vecStr(V[i])}`).join(' + ');
    const coordSteps = Array.from({ length: dim }, (_, j) => {
      const terms = ws.map((w, i) => `${num(w)}·${pn(V[i][j])}`).join(' + ');
      return step(`entry ${j + 1}: ${terms} = ${num(out[j])}`);
    });
    return {
      prompt: `A query has attention weights ${m(wStr)} on ${k} tokens with value vectors ${m(vList)}. Find the attention output vector ${m('w₁v₁ + ' + (k === 2 ? 'w₂v₂' : 'w₂v₂ + w₃v₃'))}.`,
      answerType: 'vector',
      answer: out,
      data: { nums, den, V },
      hint: 'Multiply each value vector by its weight, then add the vectors entry by entry.',
      solution: steps(
        step(`output = ${expr}`, 'weighted average of the value vectors'),
        ...coordSteps,
      ) + ans(vecStr(out)),
    };
  },
  verify(p) {
    // independent: compute V^T @ w via integer numerator sum divided by den, and verify weights sum to 1
    const { nums, den, V } = p.data;
    if (nums.reduce((a, b) => a + b, 0) !== den) return false;
    const dim = V[0].length;
    if (!Array.isArray(p.answer) || p.answer.length !== dim) return false;
    for (let j = 0; j < dim; j++) {
      let acc = 0;
      for (let i = 0; i < V.length; i++) acc += (nums[i] / den) * V[i][j];
      if (Math.abs(acc - p.answer[j]) > 1e-9) return false;
    }
    return true;
  },
};
