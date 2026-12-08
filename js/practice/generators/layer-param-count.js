import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Counting learnable parameters in neural network and transformer layers (lessons 8.3–8.5).
   Level 1: one linear layer (with bias) or one embedding table.
   Level 2: a 2-layer feed-forward MLP (d → h → d, with biases).
   Level 3: attention projections W_Q, W_K, W_V, W_O (with or without biases) + optional layer norm. */
export default {
  id: 'layer-param-count',
  skill: 'ai.layer-param-count',
  title: 'Parameter count of a layer',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      if (rng.bool(0.5)) {
        const dIn = rng.pick([4, 6, 8, 10, 12, 16, 20, 32]);
        const dOut = rng.pick([4, 6, 8, 10, 12, 16, 24, 32]);
        const W = dIn * dOut, b = dOut, answer = W + b;
        return {
          prompt: `A linear layer maps ${m(`${dIn}`)}-entry vectors to ${m(`${dOut}`)}-entry vectors using ${m('y = Wx + b')}. How many learnable parameters does it have in total (weights plus bias)?`,
          answerType: 'number', answer,
          data: { kind: 'linear', shapes: [[dIn, dOut], [dOut]] },
          hint: 'Count the entries in W (input size × output size) and add one bias per output.',
          solution: steps(
            step(`W has ${dIn} × ${dOut} = ${W} weights`),
            step(`b has ${b} bias entries`, 'one bias per output'),
            step(`total = ${W} + ${b} = ${answer}`),
          ) + ans(num(answer)),
        };
      }
      const V = rng.pick([20, 28, 32, 50, 64, 100, 128, 256]);
      const d = rng.pick([4, 6, 8, 10, 12, 16, 32]);
      const answer = V * d;
      return {
        prompt: `An embedding table stores one vector of length ${m(`${d}`)} for each of ${m(`${V}`)} tokens (no bias). How many parameters are in the embedding table?`,
        answerType: 'number', answer,
        data: { kind: 'embed', shapes: [[V, d]] },
        hint: 'An embedding table is a V × d matrix: one row per token, one column per embedding number.',
        solution: steps(step(`parameters = ${V} × ${d} = ${answer}`, 'V rows, each of length d')) + ans(num(answer)),
      };
    }

    if (level === 2) {
      const d = rng.pick([4, 6, 8, 10, 12, 16]);
      const mult = rng.pick([2, 3, 4]);
      const h = d * mult;
      const p1 = d * h + h, p2 = h * d + d, answer = p1 + p2;
      return {
        prompt: `A transformer feed-forward MLP has two linear layers (both with biases): ${m(`${d} → ${h}`)} and then ${m(`${h} → ${d}`)}. How many parameters does the MLP have in total?`,
        answerType: 'number', answer,
        data: { kind: 'mlp', shapes: [[d, h], [h], [h, d], [d]] },
        hint: 'Add weights + bias for the first layer, then weights + bias for the second layer.',
        solution: steps(
          step(`layer 1 (${d} → ${h}): ${d}·${h} + ${h} = ${d * h} + ${h} = ${p1}`),
          step(`layer 2 (${h} → ${d}): ${h}·${d} + ${d} = ${h * d} + ${d} = ${p2}`),
          step(`total = ${p1} + ${p2} = ${answer}`),
        ) + ans(num(answer)),
      };
    }

    // Level 3: self-attention projections (W_Q, W_K, W_V, W_O) with optional biases or layer norm
    const d = rng.pick([4, 6, 8, 10, 12, 16, 20]);
    const mode = rng.pick(['attn-nobias', 'attn-bias', 'attn-ln']);
    if (mode === 'attn-nobias') {
      const answer = 4 * d * d;
      return {
        prompt: `A multi-head self-attention layer at width ${m(`d = ${d}`)} has four square projection matrices ${m('W_Q, W_K, W_V, W_O')}, each of shape ${m(`${d} × ${d}`)}, with <b>no biases</b>. How many parameters is that in total?`,
        answerType: 'number', answer,
        data: { kind: mode, shapes: [[d, d], [d, d], [d, d], [d, d]] },
        hint: 'Each square matrix has d² entries, and there are four of them.',
        solution: steps(
          step(`each matrix has ${d} × ${d} = ${d * d} weights`),
          step(`4 matrices: 4 × ${d * d} = ${answer}`),
        ) + ans(num(answer)),
      };
    }
    if (mode === 'attn-bias') {
      const one = d * d + d, answer = 4 * one;
      return {
        prompt: `A self-attention layer at width ${m(`d = ${d}`)} has four linear projections (${m('Q, K, V, O')}), each a ${m(`${d} × ${d}`)} weight matrix <b>plus</b> a bias vector of length ${m(`${d}`)}. How many parameters is that in total?`,
        answerType: 'number', answer,
        data: { kind: mode, shapes: [[d, d], [d], [d, d], [d], [d, d], [d], [d, d], [d]] },
        hint: 'Each projection has d² + d parameters; multiply by 4.',
        solution: steps(
          step(`one projection: ${d}·${d} + ${d} = ${one}`),
          step(`four projections: 4 × ${one} = ${answer}`),
        ) + ans(num(answer)),
      };
    }
    // attn-ln: 4 d×d matrices (no bias) + one layer norm (γ and β, each length d)
    const attn = 4 * d * d, ln = 2 * d, answer = attn + ln;
    return {
      prompt: `At width ${m(`d = ${d}`)}, a layer has four ${m(`${d} × ${d}`)} attention matrices (no bias) <b>plus</b> one layer normalization (scale ${m('γ')} and shift ${m('β')}, each of length ${m(`${d}`)}). How many parameters is that in total?`,
      answerType: 'number', answer,
      data: { kind: mode, shapes: [[d, d], [d, d], [d, d], [d, d], [d], [d]] },
      hint: 'Four d × d matrices give 4d², and layer norm adds 2d parameters (γ and β).',
      solution: steps(
        step(`attention matrices: 4 × (${d} × ${d}) = ${attn}`),
        step(`layer norm (γ and β): 2 × ${d} = ${ln}`),
        step(`total = ${attn} + ${ln} = ${answer}`),
      ) + ans(num(answer)),
    };
  },
  verify(p) {
    // independent: product of every tensor's shape summed across all tensors
    const total = p.data.shapes.reduce((s, sh) => s + sh.reduce((a, b) => a * b, 1), 0);
    return total === p.answer && Number.isInteger(p.answer) && p.answer > 0;
  },
};
