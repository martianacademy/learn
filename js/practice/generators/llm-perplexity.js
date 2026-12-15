import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Perplexity = e^(average loss) (lesson 9.9).
   Level 1: a model that spreads its probability evenly over k tokens → perplexity k.
   Level 2: from an average loss to perplexity (2 decimals).
   Level 3: from per-position probabilities (powers of 1/2) → average loss → perplexity (a whole number). */
const KS = [2, 3, 4, 5, 8, 10, 12, 16, 20, 24, 50, 64, 100, 1000];

export default {
  id: 'llm-perplexity',
  skill: 'llm.perplexity',
  title: 'Perplexity from loss',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const k = rng.pick(KS);
      return {
        prompt: `A model has not learned anything yet: at every position it gives each of ${m(String(k))} possible tokens the same probability ${m(`1/${k}`)}. What is its perplexity?`,
        answerType: 'number', answer: k, data: { k },
        hint: 'Its loss at every position is −ln(1/k) = ln k. Perplexity is e^(loss).',
        solution: steps(step(`loss = −ln(1/${k}) = ln ${k}`), step(`perplexity = e^(ln ${k}) = ${k}`, 'as unsure as picking uniformly among k tokens')) + ans(String(k)),
      };
    }
    if (level === 2) {
      const L = rng.int(5, 300) / 100, P = Math.exp(L);
      return {
        prompt: `A language model's average loss on some text is ${m(num(L))} (natural log). What is its perplexity? Round to 2 decimal places.`,
        answerType: 'number', answer: P, tol: 0.005, data: { L },
        hint: 'perplexity = e^(average loss).',
        solution: steps(step(`perplexity = e^${num(L)} ≈ ${fmt(P, 4)}`)) + ans(P.toFixed(2)),
      };
    }
    const n = rng.int(2, 3);
    let a;
    do { a = Array.from({ length: n }, () => rng.int(1, 5)); } while (a.reduce((s, x) => s + x, 0) % n !== 0);
    const ps = a.map(x => 2 ** -x), S = a.reduce((s, x) => s + x, 0), PP = 2 ** (S / n);
    return {
      prompt: `Over ${n} positions the model gives the correct tokens the probabilities ${m(a.map(x => `1/${2 ** x}`).join(', '))}. Find the average loss and then the perplexity. (Hint: every probability is a power of 1/2.)`,
      answerType: 'number', answer: PP, data: { ps },
      hint: '−ln(1/2^a) = a · ln 2. Average the losses, then take e to that power.',
      solution: steps(
        step(`losses: ${a.map(x => `${x}·ln 2`).join(', ')}`, `because 1/${2 ** a[0]} = (1/2)^${a[0]}, and so on`),
        step(`average loss = (${a.join(' + ')}) · ln 2 / ${n} = ${S / n} · ln 2`),
        step(`perplexity = e^(${S / n} · ln 2) = 2^${S / n} = ${PP}`),
      ) + ans(String(PP)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.ps) { // geometric mean of 1/p
      const g = Math.pow(d.ps.reduce((a, b) => a / b, 1), 1 / d.ps.length);
      return Math.abs(g - p.answer) < 1e-9;
    }
    if (d.L !== undefined) return Math.abs(Math.log(p.answer) - d.L) < 1e-12;
    return Math.abs(Math.exp(-Math.log(1 / d.k)) - p.answer) < 1e-9;
  },
};
