// Node check: the JS tiny-transformer engine (js/llm/tiny-transformer.js) matches the PyTorch reference.
// Run: node dev/check-tiny-llm.mjs
//  1. JS logits vs torch float64 logits (assets/tiny-llm/reference.json): max |Δ| < 1e-5 for every prompt
//  2. JS greedy generation == torch greedy generation for every prompt
//  3. KV-cache generation == full recompute (logits at every step, max |Δ| < 1e-9; same ids)
//  4. js/llm/tiny-llm-weights.js holds the same object as assets/tiny-llm/model.json
//  5. internal consistency: softmax rows sum to 1, causal mask, per-head pushes add up to the attention output
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createModel, forward, generate, prefill, decodeStep, sample, makeRng, tokenize } from '../js/llm/tiny-transformer.js';
import weights from '../js/llm/tiny-llm-weights.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modelJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/tiny-llm/model.json'), 'utf8'));
const ref = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/tiny-llm/reference.json'), 'utf8'));
const model = createModel(modelJson);

let pass = 0, fail = 0;
function check(name, ok, got) {
  if (ok) { pass++; console.log(`PASS  ${name}  →  ${got}`); } else { fail++; console.log(`FAIL  ${name}  →  ${got}`); }
}
const maxAbs = (A, B) => { let m = 0; A.forEach((r, i) => r.forEach((v, j) => { m = Math.max(m, Math.abs(v - B[i][j])); })); return m; };

check('weights module == model.json', JSON.stringify(weights) === JSON.stringify(modelJson), `${JSON.stringify(weights).length} chars`);

let worst = 0;
for (const p of ref.prompts) {
  const tk = tokenize(model, p.prompt);
  check(`tokenize "${p.prompt}"`, JSON.stringify(tk.ids) === JSON.stringify(p.ids) && tk.unknown.length === 0, tk.tokens.join(' '));
  const tr = forward(model, p.ids);
  const d = maxAbs(tr.logits, p.logits);
  worst = Math.max(worst, d);
  check(`logits "${p.prompt}" max|Δ| < 1e-5`, d < 1e-5, d.toExponential(2));
  const g = generate(model, p.ids, { temperature: 0 });
  check(`greedy "${p.prompt}"`, JSON.stringify(g.ids) === JSON.stringify(p.greedy_ids), g.ids.map(i => model.vocab[i]).join(' '));
}
console.log(`worst logits |Δ| over ${ref.prompts.length} prompts: ${worst.toExponential(2)}`);

// KV cache vs full recompute, with sampling (several seeds/temperatures) so the paths differ from greedy
for (const [seed, temperature, topK, topP] of [[1, 0, 0, 1], [7, 1.0, 0, 1], [3, 1.5, 5, 0.9], [11, 0.8, 3, 1]]) {
  const prompt = tokenize(model, 'the earth').ids;
  const rng = makeRng(seed);
  const cache = prefill(model, prompt);
  const ids = prompt.slice();
  let d = 0, reuseOk = true, steps = 0;
  while (ids.length < model.cfg.maxLen) {
    const full = forward(model, ids);
    d = Math.max(d, maxAbs([cache.logits], [full.logits[ids.length - 1]]));
    const pick = sample(cache.logits, { temperature, topK, topP }, rng);
    ids.push(pick.id);
    if (model.vocab[pick.id] === '<eos>' || ids.length >= model.cfg.maxLen) break;
    const before = cache.ids.length;
    const st = decodeStep(model, cache, pick.id);
    reuseOk = reuseOk && st.reused === before && st.computed === 1 && cache.layers.every(L => L.K[0].length === before + 1);
    steps++;
  }
  const g = generate(model, prompt, { temperature, topK, topP, seed });
  check(`KV cache == full recompute (seed ${seed}, T ${temperature}, k ${topK}, p ${topP})`, d < 1e-9 && reuseOk && JSON.stringify(g.ids) === JSON.stringify(ids),
    `max|Δ| ${d.toExponential(2)}, ${steps} cached steps: ${ids.map(i => model.vocab[i]).join(' ')}`);
}

// internal consistency on one prompt
{
  const tr = forward(model, tokenize(model, 'phobos is a moon of').ids);
  let ok = true;
  for (const L of tr.layers) for (const h of L.heads) h.weights.forEach((row, i) => {
    if (Math.abs(row.reduce((a, b) => a + b, 0) - 1) > 1e-12) ok = false;
    row.forEach((w, j) => { if (j > i && w !== 0) ok = false; });
    h.scores[i].forEach((s, j) => { if ((j > i) !== (s === -Infinity)) ok = false; });
  });
  check('softmax rows sum to 1, causal mask zeroes the future', ok, `${tr.layers.length} layers × ${tr.layers[0].heads.length} heads`);
  let dd = 0;
  for (const L of tr.layers) L.attnOut.forEach((row, t) => row.forEach((v, c) => { dd = Math.max(dd, Math.abs(v - L.heads.reduce((s, h) => s + h.push[t][c], 0))); }));
  check('per-head pushes add up to the attention output', dd < 1e-12, dd.toExponential(2));
  check('probabilities sum to 1', tr.probs.every(p => Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-12), `${tr.probs.length} positions`);
  const unk = tokenize(model, 'Pluto is a planet');
  check('unknown words reported', unk.unknown.join() === 'pluto', `unknown: ${unk.unknown.join(', ')}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
