// Node check for the Track 9 LLM playgrounds:
//   1. validates assets/llm-data/sampling.json and logit-lens.json (made by tools/llm-data/export_qwen_data.py)
//   2. unit-tests the in-browser BPE tokenizer (js/widgets/lib/bpe.js) on hand-checked examples
//   3. unit-tests the sampling maths (js/widgets/lib/sampling.js)
// Run: node dev/check-llm-data.mjs   (exit code 1 on any failure)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { trainBPE, encodeBPE, preTokenize, toBytes, bytesLabel } from '../js/widgets/lib/bpe.js';
import { applySampling, softmaxT, entropyBits, drawIndex } from '../js/widgets/lib/sampling.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
function check(name, ok, got = '') {
  if (ok) pass++; else fail++;
  if (!ok || process.env.VERBOSE) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${got !== '' ? `  →  ${got}` : ''}`);
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const isProb = p => typeof p === 'number' && Number.isFinite(p) && p >= 0 && p <= 1;
const nonIncreasing = xs => xs.every((v, i) => i === 0 || v <= xs[i - 1]);

/* ---------- 1. data files ---------- */
const files = { sampling: 'assets/llm-data/sampling.json', lens: 'assets/llm-data/logit-lens.json' };
const sizes = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, fs.statSync(path.join(ROOT, f)).size]));
const S = JSON.parse(fs.readFileSync(path.join(ROOT, files.sampling), 'utf8'));
const L = JSON.parse(fs.readFileSync(path.join(ROOT, files.lens), 'utf8'));
const total = sizes.sampling + sizes.lens;
check(`data size < 400 KB`, total < 400_000, `sampling ${sizes.sampling} B + logit-lens ${sizes.lens} B = ${total} B`);
for (const [name, d] of [['sampling', S], ['logit-lens', L]]) {
  const m = d.meta || {};
  check(`${name}: meta names the model, revision, licence and library versions`,
    m.model === 'Qwen/Qwen2.5-0.5B-Instruct' && /^[0-9a-f]{40}$/.test(m.revision) && m.license === 'Apache-2.0' && !!m.torch && !!m.transformers,
    `${m.model} @ ${m.revision} (${m.license}), torch ${m.torch}, transformers ${m.transformers}`);
}

check('sampling: 6 prompts', Array.isArray(S.prompts) && S.prompts.length === 6, S.prompts.length);
for (const P of S.prompts) {
  const T = P.tokens, ps = T.map(t => t.p), lg = T.map(t => t.logit);
  const tag = `sampling "${P.prompt}"`;
  check(`${tag}: 50 tokens with id, text, logit, p`, T.length === 50 && T.every(t => Number.isInteger(t.id) && typeof t.text === 'string' && Number.isFinite(t.logit)), T.length);
  check(`${tag}: ids unique`, new Set(T.map(t => t.id)).size === T.length);
  check(`${tag}: probabilities in [0, 1]`, ps.every(isProb));
  check(`${tag}: sorted by logit and by probability (descending)`, nonIncreasing(lg) && nonIncreasing(ps));
  const sum = ps.reduce((a, b) => a + b, 0);
  check(`${tag}: top-50 mass reported and equal to the sum of p`, isProb(P.top50_mass) && P.top50_mass > 0 && near(sum, P.top50_mass, 2e-3), `reported ${P.top50_mass}, sum ${sum.toFixed(5)}`);
  // softmax consistency: p_i / p_0 must equal exp(logit_i − logit_0) (within the rounding of the stored numbers)
  let worst = 0;
  for (const t of T) if (t.p > 1e-4) worst = Math.max(worst, Math.abs(Math.log(t.p / T[0].p) - (t.logit - T[0].logit)));
  check(`${tag}: p and logit agree (softmax), worst |Δ log p| < 0.01`, worst < 0.01, worst.toExponential(2));
  check(`${tag}: entropy reported`, Number.isFinite(P.entropy_bits_full_vocab) && P.entropy_bits_full_vocab > 0, P.entropy_bits_full_vocab);
  console.log(`  ${tag}: top-3 ${T.slice(0, 3).map(t => `${JSON.stringify(t.text)} ${t.p}`).join(', ')}; top-50 mass ${P.top50_mass}`);
}

const nLayers = L.meta.layers + 1;
check('logit-lens: 4 prompts, 25 layers stored (embedding + 24 blocks)', L.prompts.length === 4 && nLayers === 25 && L.meta.layers_stored === 25, `${L.prompts.length} prompts, ${nLayers} layers`);
for (const P of L.prompts) {
  const tag = `lens "${P.prompt}"`, n = P.input_ids.length, last = n - 1;
  check(`${tag}: one list per layer`, P.layers.length === nLayers && P.answer_p.length === nLayers && P.answer_rank.length === nLayers, P.layers.length);
  let complete = true, sorted = true, probs = true, known = true, sumOk = true;
  for (const row of P.layers) {
    if (row.length !== n) complete = false;
    for (const top of row) {
      if (top.length !== 5) complete = false;
      if (!nonIncreasing(top.map(x => x[1]))) sorted = false;
      if (!top.every(x => isProb(x[1]))) probs = false;
      if (!top.every(x => P.tokens[String(x[0])])) known = false;
      if (top.reduce((s, x) => s + x[1], 0) > 1 + 1e-3) sumOk = false;
    }
  }
  check(`${tag}: every layer × position has a top-5 list`, complete);
  check(`${tag}: top-5 lists sorted, p in [0, 1], sum ≤ 1`, sorted && probs && sumOk);
  check(`${tag}: every token id has readable text`, known && P.input_ids.every(i => P.tokens[String(i)]) && !!P.tokens[String(P.answer_id)]);
  check(`${tag}: answer p in [0, 1], ranks are integers ≥ 1`, P.answer_p.every(isProb) && P.answer_rank.every(r => Number.isInteger(r) && r >= 1));
  const fin = P.layers[nLayers - 1][last][0];
  check(`${tag}: answer = top-1 of the last layer`, fin[0] === P.answer_id && P.answer_rank[nLayers - 1] === 1 && near(fin[1], P.answer_p[nLayers - 1], 1e-9), `${JSON.stringify(P.tokens[String(P.answer_id)].text)} ${fin[1]}`);
  // where the answer is in the top 5, the stored list and the answer curve must agree
  let agree = true;
  P.answer_rank.forEach((r, l) => { if (r <= 5) { const e = P.layers[l][last][r - 1]; if (!e || e[0] !== P.answer_id || !near(e[1], P.answer_p[l], 1e-9)) agree = false; } });
  check(`${tag}: answer curve matches the top-5 lists`, agree);
  check(`${tag}: lens of the last block reproduces the model logits`, P.final_check_max_abs_diff <= 1e-3, P.final_check_max_abs_diff);
  const first = P.answer_rank.findIndex(r => r === 1);
  console.log(`  ${tag}: answer ${JSON.stringify(P.tokens[String(P.answer_id)].text)} p@L12 ${P.answer_p[12]} p@L20 ${P.answer_p[20]} p@L24 ${P.answer_p[24]}; top-1 from layer ${first}`);
}

/* ---------- 2. BPE tokenizer ---------- */
const ids = s => toBytes(s);
const [a, b, c, d] = ids('abcd');
// (a) Wikipedia's example "aaabdaaabac": aa → Z, then ab → Y (tie with Z+a, broken by the smaller first id), then ZY → X
{
  const { merges, vocab } = trainBPE('aaabdaaabac', 10);
  const got = merges.map(m => `${bytesLabel(vocab.get(m.id)).text}×${m.count}`).join(' ');
  check('BPE "aaabdaaabac": merges aa×4, ab×2, aaab×2, then stop', got === 'aa×4 ab×2 aaab×2', got);
  check('BPE "aaabdaaabac": merge ids/pairs', merges.length === 3 && merges[0].a === a && merges[0].b === a && merges[0].id === 256 &&
    merges[1].a === a && merges[1].b === b && merges[1].id === 257 && merges[2].a === 256 && merges[2].b === 257 && merges[2].id === 258);
  const toks = encodeBPE('aaabdaaabac', merges).map(t => t.id);
  check('BPE "aaabdaaabac": tokens X d X a c = [258, 100, 258, 97, 99]', JSON.stringify(toks) === JSON.stringify([258, d, 258, a, c]), JSON.stringify(toks));
}
// (b) "the cat the hat": pre-tokens the | ␣cat | ␣the | ␣hat; pairs at, he, th each ×2 → at (97,116) first, he (104,101), then t+he
{
  check('pre-split "the cat the hat"', JSON.stringify(preTokenize('the cat the hat')) === JSON.stringify(['the', ' cat', ' the', ' hat']), JSON.stringify(preTokenize('the cat the hat')));
  const { merges, vocab } = trainBPE('the cat the hat', 10);
  const got = merges.map(m => bytesLabel(vocab.get(m.id)).text).join(',');
  check('BPE "the cat the hat": merges at, he, the (3 merges)', got === 'at,he,the', got);
  const toks = encodeBPE('the hat that', merges).map(t => t.id);
  // the → [258]; ␣hat → [32, 104, 256]; ␣that → [32, 116, 104, 256]  (t+h was never learned)
  check('BPE encode "the hat that" → 8 tokens [258,32,104,256,32,116,104,256]', JSON.stringify(toks) === JSON.stringify([258, 32, 104, 256, 32, 116, 104, 256]), JSON.stringify(toks));
  check('BPE encode with k = 1 merge uses only "at"', JSON.stringify(encodeBPE('the hat', merges, 1).map(t => t.id)) === JSON.stringify([116, 104, 101, 32, 104, 256]));
}
// (c) bytes: emoji = 4 bytes, Devanagari letters = 3 bytes each; labels of partial bytes are hex
{
  check('emoji 🙂 is 4 byte tokens with no merges', encodeBPE('🙂', []).length === 4);
  check('"नमस्ते" is 18 bytes', toBytes('नमस्ते').length === 18);
  check('partial byte label is hex', bytesLabel([0xf0, 0x9f]).text === '‹f0 9f›' && bytesLabel([0xf0, 0x9f]).partial === true, bytesLabel([0xf0, 0x9f]).text);
  check('whole character label', bytesLabel(toBytes('é')).text === 'é');
  check('digits are split one per pre-token', JSON.stringify(preTokenize('in 2026')) === JSON.stringify(['in', ' 2', '0', '2', '6']), JSON.stringify(preTokenize('in 2026')));
}
// (d) properties on a longer text: prefix property, lossless round trip, compression grows with merges
{
  const corpus = 'the lower the slower, the newer the fewer; lowest slowest newest fewest. '.repeat(3) + 'Mixed: café 🙂 नमस्ते 12345.';
  const long = trainBPE(corpus, 60), short = trainBPE(corpus, 20);
  check('prefix property: first 20 of a 60-merge run = a 20-merge run', JSON.stringify(long.merges.slice(0, 20)) === JSON.stringify(short.merges));
  const enc = encodeBPE(corpus, long.merges);
  const back = enc.flatMap(t => long.vocab.get(t.id));
  check('round trip: token bytes join back into the exact text', JSON.stringify(back) === JSON.stringify(toBytes(corpus)));
  const n0 = encodeBPE(corpus, long.merges, 0).length, n20 = encodeBPE(corpus, long.merges, 20).length, n60 = enc.length;
  check('more merges → fewer tokens', n0 === toBytes(corpus).length && n20 < n0 && n60 < n20, `${n0} → ${n20} → ${n60}`);
  check('training stops early on a text with no repeated pair', trainBPE('abc', 5).merges.length === 0);
}

/* ---------- 3. sampling maths ---------- */
{
  const lg = [Math.log(0.5), Math.log(0.3), Math.log(0.2)];
  const r1 = applySampling(lg, { temperature: 1, topK: 3, topP: 1 });
  check('sampling: T=1, no filters = softmax', r1.final.every((v, i) => near(v, [0.5, 0.3, 0.2][i], 1e-12)) && r1.keptCount === 3 && near(r1.keptShare, 1, 1e-12));
  const r2 = applySampling(lg, { temperature: 1, topK: 3, topP: 0.6 });
  check('sampling: top-p 0.6 keeps 0.5 + 0.3 → [0.625, 0.375, 0]', near(r2.final[0], 0.625, 1e-12) && near(r2.final[1], 0.375, 1e-12) && r2.final[2] === 0 && near(r2.keptShare, 0.8, 1e-12), r2.final.map(v => v.toFixed(3)).join(', '));
  const r2b = applySampling(lg, { temperature: 1, topK: 3, topP: 0.5 });
  check('sampling: top-p 0.5 keeps only the top token (0.5 already reaches p)', r2b.keptCount === 1);
  const r3 = applySampling(lg, { temperature: 1, topK: 1, topP: 1 });
  check('sampling: top-k 1 = greedy', r3.keptCount === 1 && r3.final[0] === 1);
  const r4 = applySampling(lg, { temperature: 0, topK: 3, topP: 1 });
  check('sampling: temperature 0 = greedy', r4.final[0] === 1 && r4.entropy === 0);
  const r5 = applySampling(lg, { temperature: 2, topK: 3, topP: 1 });
  check('sampling: T=2 flattens (higher entropy than T=1)', r5.entropy > r1.entropy, `${r1.entropy.toFixed(3)} → ${r5.entropy.toFixed(3)} bits`);
  check('sampling: entropy of a fair coin = 1 bit', near(entropyBits([0.5, 0.5]), 1, 1e-12));
  check('sampling: softmaxT sums to 1', near(softmaxT([3, 1, -2, 0.5], 0.7).reduce((s, v) => s + v, 0), 1, 1e-12));
  check('sampling: drawIndex walks the cumulative sum', drawIndex([0.5, 0.3, 0.2], 0.49) === 0 && drawIndex([0.5, 0.3, 0.2], 0.5) === 1 && drawIndex([0.5, 0.3, 0.2], 0.95) === 2 && drawIndex([0, 1, 0], 0.999999) === 1);
  // on the real data: T=1, top-k 50, top-p 1 renormalises the stored probabilities exactly
  const P = S.prompts[0], r = applySampling(P.tokens.map(t => t.logit), { temperature: 1, topK: 50, topP: 1 });
  let worst = 0;
  P.tokens.forEach((t, i) => { worst = Math.max(worst, Math.abs(r.final[i] - t.p / P.top50_mass)); });
  check('sampling on real data: T=1 equals stored p / top-50 mass', worst < 5e-4, worst.toExponential(2));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
