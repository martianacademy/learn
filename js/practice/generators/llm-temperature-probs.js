/* 9.7 — temperature: p = softmax(logits / T) over three candidate next words. Level 3 asks how much the top word's
   probability changes between T = 1 and another temperature. verify(): p_i = 1 / Σ_j e^((z_j − z_i)/T). */
import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const CONTEXTS = [
  ['The sky is', ['blue', 'clear', 'dark']],
  ['I drink my tea with', ['milk', 'sugar', 'lemon']],
  ['Mars is a red', ['planet', 'world', 'dot']],
  ['She opened the', ['door', 'window', 'box']],
];
const f3 = v => v.toFixed(3).replace('-', '−');
const fx2 = v => v.toFixed(2).replace('-', '−');

function probs(z, T) {
  const s = z.map(v => v / T), e = s.map(Math.exp), S = e.reduce((a, b) => a + b, 0);
  return { s, e, S, p: e.map(v => v / S) };
}

export default {
  id: 'llm-temperature-probs',
  skill: 'llm.temperature',
  title: 'Temperature and softmax',
  levels: 3,
  make(rng, level) {
    const [ctx, words] = rng.pick(CONTEXTS);
    const top = rng.int(1, 3);
    const z = [top, top - rng.int(1, 2), top - rng.int(2, 3)]; // descending, gaps 1–3
    if (z[2] >= z[1]) z[2] = z[1] - 1;
    const T = level === 1 ? 1 : rng.pick([0.5, 2]);
    const { s, e, S, p } = probs(z, T);
    let i = level === 3 ? 0 : rng.int(0, 2);
    if (p[i] < 0.02) i = 0;                 // avoid answers that round to 0.00
    const list = words.map((w, k) => `${w}: ${num(z[k])}`).join(', ');
    const st = [];
    if (T !== 1) st.push(step(`logits / T = ${s.map(num).join(', ')}`, `divide every logit by T = ${num(T)}`));
    st.push(step(`e^(…) = ${e.map(f3).join(', ')}, sum = ${f3(S)}`));
    st.push(step(`p(${words[i]}) = ${f3(e[i])} / ${f3(S)} ≈ ${f3(p[i])}`));
    let answer = p[i], prompt;
    if (level === 3) {
      const p1 = probs(z, 1).p[0];
      answer = p[0] - p1;
      st.push(step(`at T = 1: p(${words[0]}) ≈ ${f3(p1)}`, 'same steps without dividing'));
      st.push(step(`change = ${f3(p[0])} − ${f3(p1)} ≈ ${f3(answer)}`, T < 1 ? 'T below 1 sharpens: the top word gains' : 'T above 1 flattens: the top word loses'));
      prompt = `After “${ctx}” a model gives the logits ${m(list)}. By how much does the probability of <b>${words[0]}</b> change when the temperature goes from ${m('T = 1')} to ${m(`T = ${num(T)}`)}? Give p(at T = ${num(T)}) − p(at T = 1), rounded to 2 decimal places (negative if it drops).`;
    } else {
      prompt = `After “${ctx}” a model gives the logits ${m(list)}. With temperature ${m(`T = ${num(T)}`)}, what probability does softmax give to <b>${words[i]}</b>? Round to 2 decimal places.`;
    }
    return {
      prompt,
      answerType: 'number', answer, tol: level === 3 ? 0.01 : 0.005, data: { z, T, i, level },
      hint: 'Divide every logit by T, take e to the power of each, then divide the one you want by the sum.',
      solution: steps(...st) + ans(fx2(answer)),
    };
  },
  verify(p) {
    const { z, T, i, level } = p.data;
    const pr = (k, t) => 1 / z.reduce((a, v) => a + Math.exp((v - z[k]) / t), 0);
    const want = level === 3 ? pr(0, T) - pr(0, 1) : pr(i, T);
    return Math.abs(want - p.answer) < 1e-12;
  },
};
