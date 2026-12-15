/* 9.4 — the output of one attention head for one token: o = Σⱼ wⱼ·vⱼ, the weighted sum of value vectors.
   Weights are tenths that add up to 1 (as after softmax), values are small integers, so answers have one decimal.
   Level 1: 2 positions, 1 number per value.  Level 2: 3 positions, 1 number per value.
   Level 3: a causal 3 × 3 weight matrix (zeros above the diagonal), 2 numbers per value; output of one row.
   make() works in whole tenths; verify() recomputes with plain floating-point sums. */
import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const WORDS = ['mars', 'is', 'a'];
const t = k => num(k / 10);                    // tenths → "0.3"

/* n whole numbers ≥ 0 that add up to 10 (weights in tenths), each ≥ 1 */
function tenths(rng, n) {
  if (n === 1) return [10];
  for (;;) {
    const w = Array.from({ length: n - 1 }, () => rng.int(1, 8));
    const last = 10 - w.reduce((s, v) => s + v, 0);
    if (last >= 1) return [...w, last];
  }
}

export default {
  id: 'llm-attention-output',
  skill: 'llm.attention.output',
  title: 'Attention output: weighted sum of values',
  levels: 3,
  make(rng, level) {
    if (level <= 2) {
      const n = level === 1 ? 2 : 3;
      const w = tenths(rng, n);
      const v = Array.from({ length: n }, () => rng.int(-5, 6));
      const sum10 = w.reduce((s, wj, j) => s + wj * v[j], 0);
      const answer = sum10 / 10;
      const terms = w.map((wj, j) => `${t(wj)}·${pn(v[j])}`).join(' + ');
      return {
        prompt: `One attention head looks from the word “${WORDS[n - 1]}” at ${n === 2 ? 'two' : 'three'} words with attention weights ${m(vecStr(w.map(x => x / 10)))}. Their values (one number each) are ${m(vecStr(v))}. What is the head's output ${m('o = Σ wⱼ·vⱼ')}?`,
        answerType: 'number', answer, data: { level, w: w.map(x => x / 10), V: v.map(x => [x]), row: n - 1 },
        hint: 'Multiply each value by its weight, then add. The weights already add up to 1.',
        solution: steps(step(`o = ${terms}`, 'weight times value, for every word'), step(`= ${w.map((wj, j) => (j ? pn((wj * v[j]) / 10) : num((wj * v[j]) / 10))).join(' + ')} = ${num(answer)}`)) + ans(num(answer)),
      };
    }
    const row = rng.int(1, 2);
    const W = [0, 1, 2].map(i => (i <= row ? [...tenths(rng, i + 1), 0, 0].slice(0, 3) : [0, 0, 0]));
    W[0] = [10, 0, 0];
    const V = [0, 1, 2].map(() => [rng.int(-4, 5), rng.int(-4, 5)]);
    const wr = W[row];
    const o10 = [0, 1].map(c => wr.reduce((s, wj, j) => s + wj * V[j][c], 0));
    const answer = o10.map(x => x / 10);
    const shown = [0, 1, 2].map(i => (i <= row ? W[i] : [...tenths(rng, i + 1), 0, 0].slice(0, 3)));
    const matRows = shown.map(r => `(${r.map(t).join(', ')})`).join(', ');
    const live = wr.map((wj, j) => [wj, j]).filter(([wj]) => wj > 0);
    return {
      prompt: `A causal attention head on “mars is a” has the weight matrix (rows = word looking, columns = word looked at) ${m(`[${matRows}]`)} and value vectors ${m(`v₁ = ${vecStr(V[0])}, v₂ = ${vecStr(V[1])}, v₃ = ${vecStr(V[2])}`)}. What is the output for “${WORDS[row]}” (row ${row + 1})?`,
      answerType: 'vector', answer, labels: ['o₁', 'o₂'], data: { level, w: wr.map(x => x / 10), V, row },
      hint: `Use row ${row + 1} only. The zeros above the diagonal are the causal mask: later words get weight 0.`,
      solution: steps(
        step(`row ${row + 1} weights: ${vecStr(wr.map(x => x / 10))}`, 'future words have weight 0'),
        step(`o = ${live.map(([wj, j]) => `${t(wj)}·${vecStr(V[j])}`).join(' + ')}`),
        step(`= ${vecStr(answer)}`, 'add number by number'),
      ) + ans(vecStr(answer)),
    };
  },
  verify(p) {
    const { level, w, V } = p.data;
    const dims = V[0].length;
    const o = Array.from({ length: dims }, (_, c) => w.reduce((s, wj, j) => s + wj * V[j][c], 0));
    if (Math.abs(w.reduce((s, x) => s + x, 0) - 1) > 1e-9) return false;
    if (level <= 2) return Math.abs(o[0] - p.answer) < 1e-9;
    return o.every((x, c) => Math.abs(x - p.answer[c]) < 1e-9);
  },
};
