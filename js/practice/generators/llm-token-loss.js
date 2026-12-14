import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Next-token loss in pretraining (lesson 9.9).
   Level 1: loss of one position, −ln p.  Level 2: average loss over a short sentence (3–4 positions).
   Level 3: backwards: from the loss of one position to the probability the model gave the correct token. */
const PS = [0.9, 0.8, 0.75, 0.7, 0.6, 0.5, 0.4, 0.3, 0.25, 0.2, 0.1, 0.05];
const SENTS = [
  ['mars', 'is', 'a', 'red'], ['the', 'sun', 'is', 'hot'], ['io', 'is', 'a', 'moon'],
  ['the', 'cat', 'sat', 'down'], ['water', 'is', 'very', 'wet'], ['one', 'two', 'three', 'four'],
];
const f3 = x => fmt(x, 3);

export default {
  id: 'llm-token-loss',
  skill: 'llm.token-loss',
  title: 'Next-token loss',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const p = rng.pick(PS), ctx = rng.pick(SENTS), k = rng.int(1, ctx.length - 1);
      const L = -Math.log(p);
      return {
        prompt: `During pretraining the model has read ${m(`“${ctx.slice(0, k).join(' ')}”`)} and gives the correct next token ${m(`“${ctx[k]}”`)} the probability ${m(num(p))}. What is the loss at this position? Use the natural log and round to 2 decimal places.`,
        answerType: 'number', answer: L, tol: 0.005, data: { p },
        hint: 'The loss at one position is −ln(probability of the correct next token). The other tokens do not matter here.',
        solution: steps(step(`loss = −ln(${num(p)})`, 'cross-entropy at one position (lesson 6.4)'), step(`= ${f3(L)}`)) + ans(L.toFixed(2)),
      };
    }
    if (level === 2) {
      const s = rng.pick(SENTS), n = rng.int(3, 4);
      const ps = Array.from({ length: n }, () => rng.pick(PS));
      const ls = ps.map(p => -Math.log(p)), L = ls.reduce((a, b) => a + b, 0) / n;
      const targets = s.slice(4 - n);
      const rows = targets.map((w, i) => `“${w}”: ${num(ps[i])}`).join(', ');
      return {
        prompt: `On one training sentence the model gives the correct next token these probabilities, one per position: ${m(rows)}. What is the average loss over these ${n} positions (natural log)? Round to 2 decimal places.`,
        answerType: 'number', answer: L, tol: 0.005, data: { ps },
        hint: 'Find −ln p at every position, add them up, and divide by the number of positions.',
        solution: steps(
          step(ps.map(p => `−ln(${num(p)})`).join(' + ') + ` = ${ls.map(f3).join(' + ')}`, 'loss at each position'),
          step(`= ${f3(ls.reduce((a, b) => a + b, 0))}`),
          step(`average = ${f3(ls.reduce((a, b) => a + b, 0))} / ${n} ≈ ${f3(L)}`),
        ) + ans(L.toFixed(2)),
      };
    }
    const p = rng.pick(PS), Ls = Number((-Math.log(p)).toFixed(3)), P = Math.exp(-Ls);
    return {
      prompt: `At one position the loss was ${m(num(Ls))}. What probability did the model give the correct next token? Round to 2 decimal places.`,
      answerType: 'number', answer: P, tol: 0.005, data: { Ls },
      hint: 'loss = −ln p, so ln p = −loss. Undo the ln with e: p = e^(−loss).',
      solution: steps(step(`−ln p = ${num(Ls)}  →  ln p = −${num(Ls)}`), step(`p = e^(−${num(Ls)}) ≈ ${f3(P)}`)) + ans(P.toFixed(2)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.ps) { // −ln of the product, divided by n
      const prod = d.ps.reduce((a, b) => a * b, 1);
      return Math.abs(Math.log(1 / prod) / d.ps.length - p.answer) < 1e-9;
    }
    if (d.Ls !== undefined) return Math.abs(-Math.log(p.answer) - d.Ls) < 1e-9 && p.answer > 0 && p.answer <= 1;
    return Math.abs(Math.log(1 / d.p) - p.answer) < 1e-12;
  },
};
