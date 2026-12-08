import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Softmax of one row of attention scores → one attention weight, 2 decimals (lesson 8.2).
   Level 1: two scores. Level 2: three scores. Level 3: four scores with a causal mask (future tokens hidden). */
const f4 = x => fmt(x, 4);

export default {
  id: 'attention-softmax',
  skill: 'ai.attention-softmax',
  title: 'Attention weights (softmax)',
  levels: 3,
  make(rng, level) {
    const n = level === 1 ? 2 : level === 2 ? 3 : 4;
    const s = Array.from({ length: n }, () => rng.int(-2, 3));
    const see = level === 3 ? rng.int(2, 3) : n;           // how many tokens the query may look at
    const ask = rng.int(0, see - 1);
    const allowed = s.slice(0, see);
    const ex = allowed.map(x => Math.exp(x)), Z = ex.reduce((a, b) => a + b, 0);
    const answer = ex[ask] / Z;
    const names = ['token 1', 'token 2', 'token 3', 'token 4'];
    const row = `(${s.map(num).join(', ')})`;
    const prompt = level === 3
      ? `A query at position ${see} has the scores ${m(row)} for tokens 1 to 4. With a <b>causal mask</b> it may only look at tokens 1 to ${see}. Find its attention weight on <b>${names[ask]}</b>. Round to 2 decimal places.`
      : `One row of attention scores is ${m(row)}. Apply softmax and find the weight on <b>${names[ask]}</b>. Round to 2 decimal places.`;
    const work = [];
    if (level === 3) work.push(step(`masked row = (${s.map((x, i) => (i < see ? num(x) : '−∞')).join(', ')})`, 'future tokens get −∞, and e^(−∞) = 0'));
    work.push(step(allowed.map(x => `e^${num(x)}`).join(', ') + ' = ' + ex.map(f4).join(', '), 'exponentiate each visible score'));
    work.push(step(`sum = ${f4(Z)}`));
    work.push(step(`weight = ${f4(ex[ask])} / ${f4(Z)} ≈ ${fmt(answer, 4)}`, 'divide by the sum so the weights add up to 1'));
    return {
      prompt, answerType: 'number', answer, tol: 0.005, data: { s, see, ask },
      hint: 'softmax: e^(score) for every visible token, then divide each by their sum.',
      solution: steps(...work) + ans(`≈ ${fmt(answer, 2)}`),
    };
  },
  verify(p) {
    // independent: w_i = 1 / Σ_j e^(s_j − s_i)
    const { s, see, ask } = p.data;
    let t = 0;
    for (let j = 0; j < see; j++) t += Math.exp(s[j] - s[ask]);
    return Math.abs(1 / t - p.answer) < 1e-12 && p.answer > 0 && p.answer < 1;
  },
};
