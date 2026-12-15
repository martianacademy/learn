/* 9.8 — how much work the KV cache saves. A prompt of P tokens, then n forward passes: pass 1 reads the prompt,
   every later pass comes after appending one token. Count the token rows each layer must compute.
   Without a cache, pass i recomputes all P + i − 1 rows; with a cache, pass 1 computes P rows and later passes 1.
   verify() simulates the passes one by one (make() uses the closed forms). */
import { m, step, steps, ans } from './util.js';

export default {
  id: 'llm-kv-recompute',
  skill: 'llm.kv-loop',
  title: 'Work saved by the KV cache',
  levels: 3,
  make(rng, level) {
    const P = level === 1 ? rng.int(3, 12) : rng.int(4, 30);
    const n = level === 1 ? rng.int(2, 9) : rng.int(3, 20);
    const intro = `A prompt has ${m(`${P}`)} tokens. The model makes ${m(`${n}`)} forward passes: pass 1 reads the prompt, and each later pass runs after one new token was appended.`;
    if (level === 1) {
      const i = rng.int(2, n), rows = P + i - 1;
      return {
        prompt: `${intro} <b>Without</b> a KV cache, how many token rows does each layer compute in pass ${m(`${i}`)}?`,
        answerType: 'number', answer: rows, data: { P, n, level, i },
        hint: 'Without a cache every pass recomputes every token so far: the prompt plus the tokens appended before this pass.',
        solution: steps(step(`tokens so far = ${P} + (${i} − 1) = ${rows}`, `${i - 1} token${i > 2 ? 's were' : ' was'} appended before pass ${i}`)) + ans(String(rows)),
      };
    }
    const without = n * P + (n * (n - 1)) / 2, withC = P + (n - 1);
    const answer = level === 2 ? without : without - withC;
    const st = [
      step(`without cache: ${P} + ${P + 1} + … + ${P + n - 1} = ${n}·${P} + ${n}·${n - 1}/2 = ${without}`, 'every pass recomputes every row so far'),
    ];
    if (level === 3) {
      st.push(step(`with cache: ${P} + ${n - 1}·1 = ${withC}`, 'the prompt once, then only the newest token'));
      st.push(step(`saved = ${without} − ${withC} = ${answer}`));
    }
    return {
      prompt: level === 2
        ? `${intro} <b>Without</b> a KV cache, how many token rows does each layer compute over all ${n} passes together?`
        : `${intro} How many token rows per layer does the KV cache <b>save</b> over all ${n} passes (rows without cache − rows with cache)?`,
      answerType: 'number', answer, data: { P, n, level },
      hint: level === 2 ? 'Pass 1 computes P rows, pass 2 computes P + 1, …, pass n computes P + n − 1. Add them up.'
        : 'Without a cache: P + (P + 1) + … + (P + n − 1). With a cache: P for the prompt, then 1 per later pass.',
      solution: steps(...st) + ans(String(answer)),
    };
  },
  verify(p) {
    const { P, n, level, i } = p.data;
    let tokens = P, without = 0, withC = 0, at = 0;
    for (let pass = 1; pass <= n; pass++) {
      if (pass > 1) tokens += 1;
      without += tokens;
      withC += pass === 1 ? P : 1;
      if (pass === i) at = tokens;
    }
    const want = level === 1 ? at : level === 2 ? without : without - withC;
    return want === p.answer;
  },
};
