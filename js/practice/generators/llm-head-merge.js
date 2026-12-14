/* 9.5 — merging two attention heads: Δ = [o₁ | o₂] · W_o, read one entry of Δ (and, at level 3, add it to the
   residual stream). make() uses the per-head block sum; verify() multiplies the full concat row by the full matrix. */
import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const ORD = ['first', 'second', 'third', 'fourth'];

export default {
  id: 'llm-head-merge',
  skill: 'llm.head-merge',
  title: 'Merge attention heads',
  levels: 3,
  make(rng, level) {
    const lo = level === 1 ? 0 : -3, hi = 3;
    const wlo = level === 1 ? -1 : -2, whi = 2;
    const o1 = [rng.int(lo, hi), rng.int(lo, hi)], o2 = [rng.int(lo, hi), rng.int(lo, hi)];
    const Wo = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => rng.int(wlo, whi)));
    const j = level === 1 ? 0 : rng.int(0, 3);
    const col = Wo.map(r => r[j]);
    const part1 = o1[0] * col[0] + o1[1] * col[1];
    const part2 = o2[0] * col[2] + o2[1] * col[3];
    const delta = part1 + part2;
    const x = level === 3 ? rng.int(-4, 4) : 0;
    const answer = level === 3 ? x + delta : delta;
    const concat = [...o1, ...o2];
    const st = [
      step(`[o₁ | o₂] = ${vecStr(concat)}`, 'place the two head outputs side by side'),
      step(`head 1 part = ${pn(o1[0])}·${pn(col[0])} + ${pn(o1[1])}·${pn(col[1])} = ${num(part1)}`, `head 1 meets rows 1–2 of column ${j + 1}`),
      step(`head 2 part = ${pn(o2[0])}·${pn(col[2])} + ${pn(o2[1])}·${pn(col[3])} = ${num(part2)}`, `head 2 meets rows 3–4 of column ${j + 1}`),
      step(`Δ${'₁₂₃₄'[j]} = ${num(part1)} + ${pn(part2)} = ${num(delta)}`, 'the heads’ parts add up'),
    ];
    if (level === 3) st.push(step(`x${'₁₂₃₄'[j]} + Δ${'₁₂₃₄'[j]} = ${num(x)} + ${pn(delta)} = ${num(answer)}`, 'residual add: the stream keeps x and adds Δ'));
    const ask = level === 3
      ? `The ${ORD[j]} entry of this token's residual stream is ${m(`x${'₁₂₃₄'[j]} = ${num(x)}`)}. What is it <b>after</b> the residual add ${m('x + Δ')}?`
      : `What is the ${ORD[j]} entry ${m(`Δ${'₁₂₃₄'[j]}`)} of ${m('Δ = [o₁ | o₂] · W_o')}?`;
    return {
      prompt: `Two attention heads each output 2 numbers for one token: ${m(`o₁ = ${vecStr(o1)}`)} and ${m(`o₂ = ${vecStr(o2)}`)}. They are concatenated (4 numbers) and multiplied by the output projection<div class="sol-math">W_o = ${matHTML(Wo)}</div>${ask}`,
      answerType: 'number', answer, data: { o1, o2, Wo, j, x, level },
      hint: `Glue the heads into one row of 4 numbers, then take its dot product with column ${j + 1} of W_o.`,
      solution: steps(...st) + ans(num(answer)),
    };
  },
  verify(p) {
    // independent: full row-vector × matrix product, then pick entry j
    const { o1, o2, Wo, j, x, level } = p.data;
    const c = [...o1, ...o2];
    const full = [0, 1, 2, 3].map(k => c.reduce((s, v, i) => s + v * Wo[i][k], 0));
    return full[j] + (level === 3 ? x : 0) === p.answer;
  },
};
