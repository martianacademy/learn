import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const C1 = 'Class 1 (p > 0.5)', C0 = 'Class 0 (p < 0.5)', CB = 'On the boundary (p = 0.5)';
const CHOICES = [C1, CB, C0];

export default {
  id: 'logistic-predict',
  skill: 'ml.logistic-predict',
  title: 'Logistic decision boundary',
  levels: 3,
  make(rng, level) {
    const dim = level === 3 ? 3 : 2;
    const lim = level === 1 ? 3 : 5;
    let w, x, b;
    do w = Array.from({ length: dim }, () => rng.int(-lim, lim)); while (w.every(v => v === 0));
    x = Array.from({ length: dim }, () => rng.int(-lim, lim));
    const dot = w.reduce((s, v, i) => s + v * x[i], 0);
    // ~20% exact boundary cases so all 3 choices appear regularly
    b = rng.bool(0.2) ? -dot : rng.int(-lim, lim);
    const z = dot + b;
    const answer = z > 0 ? C1 : z < 0 ? C0 : CB;
    const dotTerms = w.map((v, i) => `${pn(v)}·${pn(x[i])}`).join(' + ');
    return {
      prompt: `A logistic regression model has ${m(`w = ${vecStr(w)}`)} and ${m(`b = ${num(b)}`)}. How does it classify ${m(`x = ${vecStr(x)}`)}?`,
      answerType: 'choice', choices: CHOICES, answer, data: { w, b, x },
      hint: 'Compute z = w·x + b. Since σ(0) = 0.5, z > 0 means p > 0.5 (Class 1), z < 0 means Class 0, and z = 0 lies on the boundary.',
      solution: steps(
        step(`z = w·x + b = ${dotTerms} + ${pn(b)} = ${num(z)}`, 'linear score'),
        step(z > 0 ? 'z > 0 → σ(z) > 0.5 → Class 1' : z < 0 ? 'z < 0 → σ(z) < 0.5 → Class 0' : 'z = 0 → σ(0) = 0.5 → right on the boundary'),
      ) + ans(answer),
    };
  },
  verify(p) {
    // independent: evaluate sigmoid directly and compare against 0.5
    const { w, b, x } = p.data;
    let z = b;
    for (let i = w.length - 1; i >= 0; i--) z += x[i] * w[i];
    const prob = 1 / (1 + Math.exp(-z));
    const expected = Math.abs(prob - 0.5) < 1e-12 ? CB : prob > 0.5 ? C1 : C0;
    return expected === p.answer;
  },
};
