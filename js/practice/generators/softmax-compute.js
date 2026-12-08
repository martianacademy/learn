import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const LABELS = ['cat', 'dog', 'bird'];
const f3 = x => x.toFixed(3);

export default {
  id: 'softmax-compute',
  skill: 'prob.softmax',
  title: 'Softmax',
  levels: 3,
  make(rng, level) {
    const k = level === 1 ? 2 : 3;
    const z = Array.from({ length: k }, () => rng.int(-2, 3));
    const T = level === 3 ? rng.pick([2, 0.5]) : 1;
    const i = rng.int(0, k - 1);
    const s = z.map(v => v / T), e = s.map(Math.exp), S = e.reduce((a, b) => a + b, 0), p = e[i] / S;
    const lab = LABELS.slice(0, k);
    const scores = lab.map((l, j) => `${l}: ${num(z[j])}`).join(', ');
    const st = [];
    if (T !== 1) st.push(step(`divide by T = ${num(T)}: ${s.map(num).join(', ')}`, 'temperature first'));
    st.push(step(`e^(…): ${e.map(f3).join(', ')}`, 'exponentiate every score'));
    st.push(step(`sum = ${f3(S)}`));
    st.push(step(`p(${lab[i]}) = ${f3(e[i])} / ${f3(S)} ≈ ${p.toFixed(2)}`, 'divide by the sum'));
    return {
      prompt: `A model gives the scores (logits) ${m(scores)}.${T !== 1 ? ` Use softmax with temperature ${m(`T = ${num(T)}`)}.` : ''} What probability does softmax give to <b>${lab[i]}</b>? Round to 2 decimal places.`,
      answerType: 'number', answer: p, tol: 0.005, data: { z, T, i },
      hint: T !== 1 ? 'Divide every score by T, take e to the power of each, then divide by the sum.' : 'Take e to the power of every score (e ≈ 2.718), then divide the one you want by the sum.',
      solution: steps(...st) + ans(p.toFixed(2)),
    };
  },
  verify(p) {
    // independent: p_i = 1 / Σ_j e^((z_j − z_i)/T)
    const { z, T, i } = p.data;
    const q = 1 / z.reduce((acc, v) => acc + Math.exp((v - z[i]) / T), 0);
    return Math.abs(q - p.answer) < 1e-12;
  },
};
