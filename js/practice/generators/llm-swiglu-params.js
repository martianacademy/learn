/* 9.6 — parameter count of a SwiGLU MLP (no biases): three matrices W_gate (d×f), W_up (d×f), W_down (f×d).
   make() uses 3·d·f per layer; verify() adds the three matrix sizes one by one, layer by layer. */
import { m, step, steps, ans } from './util.js';

const big = n => n.toLocaleString('en-US');

export default {
  id: 'llm-swiglu-params',
  skill: 'llm.mlp-params',
  title: 'SwiGLU MLP parameter count',
  levels: 3,
  make(rng, level) {
    let d, f, L;
    if (level === 1) { d = rng.pick([2, 4, 6, 8, 10]); f = d * rng.pick([2, 3, 4]); L = 1; }
    else if (level === 2) { d = rng.pick([4, 8, 12, 16, 32]); f = d * rng.pick([2, 3, 4]); L = rng.pick([2, 3, 4, 6, 12]); }
    else { d = rng.pick([256, 512, 768, 896, 1024]); f = rng.pick([1024, 2048, 2816, 3072, 4096, 4864]); L = rng.pick([1, 12, 24]); }
    const per = 3 * d * f, total = per * L;
    const st = [
      step(`W_gate: ${d} × ${f} = ${big(d * f)}`, `${d} inputs → ${f} hidden units`),
      step(`W_up: ${d} × ${f} = ${big(d * f)}`, 'same shape as the gate'),
      step(`W_down: ${f} × ${d} = ${big(d * f)}`, `${f} hidden units → back to ${d}`),
      step(`one layer: 3 · ${big(d * f)} = ${big(per)}`),
    ];
    if (L > 1) st.push(step(`${L} layers: ${big(per)} · ${L} = ${big(total)}`, 'every layer has its own MLP'));
    const where = L === 1 ? 'in <b>one</b> layer' : `in all <b>${L}</b> layers together`;
    return {
      prompt: `A transformer has model width ${m(`d = ${d}`)} and a SwiGLU MLP with ${m(`${f}`)} hidden units (no biases). How many weights do the MLPs have ${where}?${total >= 10000 ? ' Type the number without commas.' : ''}`,
      answerType: 'number', answer: total, data: { d, f, L },
      hint: 'A SwiGLU MLP has three weight matrices: gate and up (d × hidden) and down (hidden × d). Multiply out each, add them, then multiply by the number of layers.',
      solution: steps(...st) + ans(big(total)),
    };
  },
  verify(p) {
    const { d, f, L } = p.data;
    let s = 0;
    for (let l = 0; l < L; l++) for (const shape of [[d, f], [d, f], [f, d]]) s += shape[0] * shape[1];
    return s === p.answer;
  },
};
