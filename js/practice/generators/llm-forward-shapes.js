import { m, step, steps, ans } from './util.js';

/* How many numbers at each stage of a forward pass (lesson 9.12). Configs: the tiny X-ray model, Qwen2.5-0.5B
   (from its config.json) and two made-up toy models.
   Level 1: embedding output (T × d) or the logits of the last position (V).
   Level 2: size of one head's query vector (d / heads) or the unmasked weights of one head (T(T+1)/2).
   Level 3: logits for every position (T × V) or the unmasked attention weights of all query heads in one layer. */
const CFGS = [
  { name: 'the tiny X-ray model', d: 8, h: 2, V: 24, ffn: 24 },
  { name: 'Qwen2.5-0.5B', d: 896, h: 14, V: 151936, ffn: 4864 },
  { name: 'a toy model', d: 64, h: 4, V: 1000, ffn: 256 },
  { name: 'a toy model', d: 128, h: 8, V: 5000, ffn: 512 },
];
const fmtN = n => n.toLocaleString('en-US');
const desc = c => `${c.name} (vectors of d = ${fmtN(c.d)} numbers, ${c.h} query heads per layer, vocabulary V = ${fmtN(c.V)})`;

export default {
  id: 'llm-forward-shapes',
  skill: 'llm.shapes',
  title: 'Counting numbers in a forward pass',
  levels: 3,
  make(rng, level) {
    const c = rng.pick(CFGS), T = rng.int(3, 12), kind = rng.int(0, 1);
    let q, answer, work, hint;
    if (level === 1 && kind === 0) {
      answer = T * c.d;
      q = `After the embedding lookup, how many numbers hold the whole prompt?`;
      work = [step(`one row of ${fmtN(c.d)} numbers per token`), step(`${T} × ${fmtN(c.d)} = ${fmtN(answer)}`)];
      hint = 'Each token becomes one vector of d numbers.';
    } else if (level === 1) {
      answer = c.V;
      q = `At the end, how many logits does the model compute for the <b>last</b> position?`;
      work = [step(`one score for every word in the vocabulary = ${fmtN(c.V)}`, 'the length of the prompt does not matter here')];
      hint = 'The output head gives one score per vocabulary entry.';
    } else if (level === 2 && kind === 0) {
      answer = c.d / c.h;
      q = `How many numbers are in one head's query vector for one token?`;
      work = [step(`head size = d / heads = ${fmtN(c.d)} / ${c.h} = ${answer}`)];
      hint = 'The d numbers of the queries are split evenly between the query heads.';
    } else if (level === 2) {
      answer = (T * (T + 1)) / 2;
      q = `In one attention head, how many attention weights are <b>not</b> removed by the causal mask?`;
      work = [step(`token i may look at tokens 1 … i: 1 + 2 + … + ${T}`), step(`= ${T}·${T + 1} / 2 = ${answer}`)];
      hint = 'Row i of the T × T weight table keeps i entries (itself and the tokens before it).';
    } else if (kind === 0) {
      answer = T * c.V;
      q = `During training the model predicts the next token at <b>every</b> position at once. How many logits does one forward pass produce?`;
      work = [step(`${fmtN(c.V)} logits per position × ${T} positions = ${fmtN(answer)}`)];
      hint = 'Every position gets its own full row of V logits.';
    } else {
      answer = c.h * (T * (T + 1)) / 2;
      q = `Counting all ${c.h} query heads of one layer, how many attention weights are not removed by the causal mask?`;
      work = [step(`per head: ${T}·${T + 1} / 2 = ${(T * (T + 1)) / 2}`), step(`× ${c.h} heads = ${fmtN(answer)}`)];
      hint = 'Find the unmasked weights of one head (1 + 2 + … + T), then multiply by the number of query heads.';
    }
    return {
      prompt: `Take ${desc(c)} and a prompt of T = ${T} tokens. ${q}`,
      answerType: 'number', answer, data: { c, T, level, kind },
      hint, solution: steps(...work) + ans(fmtN(answer)),
    };
  },
  verify(p) {
    const { c, T, level, kind } = p.data;
    let n = 0;
    if (level === 1 && kind === 0) for (let t = 0; t < T; t++) n += c.d;
    else if (level === 1) n = c.V;
    else if (level === 2 && kind === 0) { let r = c.d; n = 0; while (r >= c.h) { r -= c.h; n++; } if (r) return false; }
    else if (level === 3 && kind === 0) for (let t = 0; t < T; t++) n += c.V;
    else { // count the unmasked cells (j ≤ i) of one T × T table, then per head
      let cells = 0;
      for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) if (j <= i) cells++;
      n = level === 2 ? cells : cells * c.h;
    }
    return n === p.answer;
  },
};
