import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Embedding table parameter count: given V (vocab size) and d (dimension), compute V × d (lesson 9.2).
   Level 1: small nice numbers (toy models).
   Level 2: medium sizes (small real models).
   Level 3: large real models (Qwen, Llama). */

export default {
  id: 'llm-embedding-params',
  skill: 'llm.embedding.param-count',
  title: 'Embedding table size in parameters',
  levels: 3,
  make(rng, level) {
    let V, d, answer;
    
    if (level === 1) {
      // Level 1: toy models with small nice numbers
      const vocabs = [24, 50, 100, 256];
      const dims = [8, 16, 32, 64];
      V = rng.pick(vocabs);
      d = rng.pick(dims);
    } else if (level === 2) {
      // Level 2: smaller real-ish models
      const vocabs = [1000, 5000, 10000, 32000, 50000];
      const dims = [256, 512, 768, 1024];
      V = rng.pick(vocabs);
      d = rng.pick(dims);
    } else {
      // Level 3: realistic model sizes (GPT, Llama, Qwen)
      const vocabs = [32000, 50000, 100000, 128000, 151936];  // Llama, Qwen2.5, etc.
      const dims = [768, 1024, 1536, 2048, 4096, 8192];
      V = rng.pick(vocabs);
      d = rng.pick(dims);
    }
    
    answer = V * d;
    
    // Format the answer nicely (millions, billions, etc.)
    let answerStr;
    if (answer >= 1e9) {
      answerStr = `${(answer / 1e9).toFixed(1)}B`;  // e.g., "12.5B"
    } else if (answer >= 1e6) {
      answerStr = `${(answer / 1e6).toFixed(1)}M`;  // e.g., "38.4M"
    } else if (answer >= 1e3) {
      answerStr = `${(answer / 1e3).toFixed(1)}K`;
    } else {
      answerStr = num(answer);
    }
    
    const isLarge = answer > 1e6;
    
    return {
      prompt: `An embedding table has vocabulary size <span class="m">V = ${num(V)}</span> and embedding dimension <span class="m">d = ${num(d)}</span>. How many learned parameters (numbers) does it contain?${isLarge ? ' (Answer in millions M or billions B, e.g. "38.4M")' : ''}`,
      answerType: 'number',
      answer,
      tol: 0,  // exact answer required
      data: { V, d },
      hint: 'An embedding table has one learned vector per token: V rows and d columns in the matrix, so V × d total parameters.',
      solution: steps(
        step(`Embedding table shape: ${num(V)} (tokens) × ${num(d)} (dimensions per token)`),
        step(`Parameters = rows × columns = ${num(V)} × ${num(d)} = ${num(answer)}`),
        step(isLarge ? `= ${answerStr}` : ''),
      ) + ans(isLarge ? answerStr : num(answer)),
    };
  },
  verify(p) {
    return (p.data.V * p.data.d === p.answer);
  },
};
