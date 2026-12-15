/* 9.2 — size of an embedding table: V rows (one per token) × d numbers per row.
   Level 1: toy sizes, exact count.  Level 2: small-model sizes, exact count (below 1e9, so the answer checker's
   relative tolerance cannot accept an off-by-one).  Level 3: real-model sizes, answered in MILLIONS rounded to
   1 decimal place (tol 0.05), sometimes with a separate (untied) output head of the same size.
   verify() counts the table row by row instead of multiplying once. */
import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const big = n => n.toLocaleString('en-US');

export default {
  id: 'llm-embedding-params',
  skill: 'llm.embedding.param-count',
  title: 'Embedding table size in parameters',
  levels: 3,
  make(rng, level) {
    if (level <= 2) {
      const V = level === 1 ? rng.pick([24, 50, 100, 256, 1000]) : rng.pick([5000, 8000, 10000, 32000, 50000]);
      const d = level === 1 ? rng.pick([4, 8, 16, 32, 64]) : rng.pick([128, 256, 512, 768]);
      const answer = V * d;
      return {
        prompt: `An embedding table has a vocabulary of ${m(`V = ${big(V)}`)} tokens and ${m(`d = ${d}`)} numbers per token. How many learned numbers does the table hold?${answer >= 10000 ? ' Type the number without commas.' : ''}`,
        answerType: 'number', answer, data: { V, d, untied: false, millions: false },
        hint: 'One row of d numbers for every token: V × d.',
        solution: steps(step(`${big(V)} rows × ${d} numbers = ${big(answer)}`, 'one learned row per token')) + ans(big(answer)),
      };
    }
    const [V, d] = rng.pick([[32000, 4096], [50257, 768], [151936, 896], [151936, 1536], [128256, 2048], [100000, 1024], [65536, 2560]]);
    const untied = rng.bool(0.5);
    const total = V * d * (untied ? 2 : 1);
    const answer = total / 1e6;
    return {
      prompt: `A model has a vocabulary of ${m(`V = ${big(V)}`)} tokens and width ${m(`d = ${big(d)}`)}. ${untied ? 'Its output head is a <b>separate</b> matrix of the same size (not tied). How many learned numbers do the embedding table and the output head hold together' : 'Its output head is <b>tied</b> to the embedding table (the same matrix is reused). How many learned numbers does the embedding table hold'}, in <b>millions</b>? Round to 1 decimal place (for example 38.4).`,
      answerType: 'number', answer, tol: 0.05, data: { V, d, untied, millions: true },
      hint: untied ? 'V × d for the table, the same again for the separate output head, then divide by 1,000,000.' : 'V × d, then divide by 1,000,000. Tying adds no new numbers.',
      solution: steps(
        step(`table: ${big(V)} × ${big(d)} = ${big(V * d)}`),
        ...(untied ? [step(`+ output head of the same size: 2 × ${big(V * d)} = ${big(total)}`, 'not tied, so it is a second matrix')] : [step('tied output head: + 0', 'the same matrix is reused')]),
        step(`${big(total)} / 1,000,000 ≈ ${answer.toFixed(1)} million`),
      ) + ans(answer.toFixed(1)),
    };
  },
  verify(p) {
    const { V, d, untied, millions } = p.data;
    let n = 0;
    for (let r = 0; r < V; r++) n += d;          // one row of d numbers per token
    if (untied) n *= 2;
    return millions ? Math.abs(n / 1e6 - p.answer) < 1e-9 : n === p.answer;
  },
};
