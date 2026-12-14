/* Track 4.4 — a 2-state Markov chain (sunny / rainy). Columns of M = "from today", rows = "to tomorrow".
   Level 1: one step M·x. Levels 2–3: the steady state, the eigenvector of M for λ = 1 with entries adding to 1. */
import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const r10 = x => Math.round(x * 10) / 10;

export default {
  id: 'markov-steady-state',
  skill: 'eigen.markov',
  title: 'Markov chain: next day and steady state',
  levels: 3,
  make(rng, level) {
    const a = rng.int(1, level === 3 ? 9 : 5) / 10, b = rng.int(1, level === 3 ? 9 : 5) / 10; // a: sunny→rainy, b: rainy→sunny
    const M = [[r10(1 - a), b], [a, r10(1 - b)]];
    const intro = `Weather model: if today is sunny, tomorrow is rainy with probability ${num(a)}; if today is rainy, tomorrow is sunny with probability ${num(b)}. So ${m(`M = ${matHTML(M)}`)} (columns: today sunny / rainy; rows: tomorrow sunny / rainy).`;
    if (level === 1) {
      const p = rng.int(0, 10) / 10, x = [p, r10(1 - p)];
      const y = [M[0][0] * x[0] + M[0][1] * x[1], M[1][0] * x[0] + M[1][1] * x[1]];
      return {
        prompt: `${intro} Today: ${m(`x = ${vecStr(x)}`)} (chance of sunny, chance of rainy). Find tomorrow's probabilities ${m('M·x')}.`,
        answerType: 'vector', answer: y, tol: 1e-9, labels: ['sunny', 'rainy'], data: { a, b, x },
        hint: 'Matrix times vector: each row of M dotted with x.',
        solution: steps(
          step(`sunny: ${num(M[0][0])}·${num(x[0])} + ${num(M[0][1])}·${num(x[1])} = ${num(y[0])}`),
          step(`rainy: ${num(M[1][0])}·${num(x[0])} + ${num(M[1][1])}·${num(x[1])} = ${num(y[1])}`, 'the two entries still add up to 1'),
        ) + ans(vecStr(y)),
      };
    }
    const s = [b / (a + b), a / (a + b)];
    return {
      prompt: `${intro} Find the <b>steady state</b> ${m('s = (sunny, rainy)')}: the probabilities with ${m('M·s = s')} that add up to 1.`,
      answerType: 'vector', answer: s, tol: 1e-9, labels: ['sunny', 'rainy'], data: { a, b },
      hint: 'In the steady state, the flow sunny → rainy equals the flow rainy → sunny: a·(sunny) = b·(rainy). Then use sunny + rainy = 1.',
      solution: steps(
        step(`M·s = s ⇔ (M − I)·s = 0: first row gives −${num(a)}·s₁ + ${num(b)}·s₂ = 0`, 's is an eigenvector of M for λ = 1'),
        step(`so s₁ : s₂ = ${num(b)} : ${num(a)}`),
        step(`s₁ = ${num(b)} / (${num(a)} + ${num(b)}) = ${num(s[0])}, s₂ = ${num(a)} / (${num(a)} + ${num(b)}) = ${num(s[1])}`, 'scale so the entries add to 1'),
      ) + ans(vecStr(s)),
    };
  },
  verify(p) {
    const { a, b, x } = p.data;
    const M = [[1 - a, b], [a, 1 - b]];
    if (x) return Math.abs(p.answer[0] - (x[0] - a * x[0] + b * x[1])) < 1e-9 && Math.abs(p.answer[1] - (a * x[0] + x[1] - b * x[1])) < 1e-9;
    // independent: run the chain for many days from "sunny today" and compare
    let v = [1, 0];
    for (let i = 0; i < 400; i++) v = [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
    return Math.abs(v[0] - p.answer[0]) < 1e-9 && Math.abs(v[1] - p.answer[1]) < 1e-9;
  },
};
