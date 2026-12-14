/* Sampling maths for the 'sampling-playground' widget: temperature → top-k → top-p (nucleus), in the same order
   as Hugging Face transformers' generate(). Pure functions, no DOM: node-importable (dev/check-llm-data.mjs). */

/** Softmax of scores divided by temperature T (T ≤ 0 → all probability on the largest score). */
export function softmaxT(logits, T) {
  if (!(T > 0)) {
    let best = 0;
    logits.forEach((v, i) => { if (v > logits[best]) best = i; });
    return logits.map((_, i) => (i === best ? 1 : 0));
  }
  const s = logits.map(v => v / T), m = Math.max(...s);
  const e = s.map(v => Math.exp(v - m)), sum = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / sum);
}

/** Entropy in bits of a probability list (0·log 0 counts as 0). */
export function entropyBits(p) {
  return p.reduce((h, v) => (v > 0 ? h - v * Math.log2(v) : h), 0);
}

/**
 * Apply temperature, top-k and top-p to a list of next-token scores.
 * @param {number[]} logits scores of the candidate tokens (any order)
 * @param {{ temperature:number, topK:number, topP:number }} o temperature ≥ 0 (0 = greedy), topK ≥ 1, 0 < topP ≤ 1
 * @returns {{ tempP:number[], kept:boolean[], final:number[], keptShare:number, keptCount:number, greedy:number, entropy:number }}
 *   tempP: softmax(logits / T) over these candidates; kept: survives top-k and top-p; final: the distribution the
 *   sampler draws from (kept tokens renormalised); keptShare: share of tempP that was kept; greedy: index of the
 *   largest score; entropy: bits of `final`.
 */
export function applySampling(logits, o) {
  const n = logits.length;
  const T = Number(o.temperature), K = Math.max(1, Math.min(n, Math.round(Number(o.topK) || n)));
  const P = Math.min(1, Math.max(1e-9, Number(o.topP) || 1));
  const order = logits.map((_, i) => i).sort((a, b) => logits[b] - logits[a] || a - b);
  const tempP = softmaxT(logits, T);
  const kept = new Array(n).fill(false);
  /* top-k: the K largest scores */
  const topk = order.slice(0, K);
  /* top-p: on the top-k distribution renormalised, keep the smallest prefix whose sum reaches P (at least one) */
  const sk = topk.reduce((s, i) => s + tempP[i], 0);
  let cum = 0;
  for (const i of topk) {
    if (cum >= P - 1e-12 && cum > 0) break;
    kept[i] = true;
    cum += sk > 0 ? tempP[i] / sk : 0;
  }
  const keptShare = tempP.reduce((s, v, i) => s + (kept[i] ? v : 0), 0);
  const final = tempP.map((v, i) => (kept[i] && keptShare > 0 ? v / keptShare : 0));
  return { tempP, kept, final, keptShare, keptCount: kept.filter(Boolean).length, greedy: order[0], entropy: entropyBits(final) };
}

/** Draw one index from a probability list using a random number u in [0, 1). */
export function drawIndex(p, u) {
  let c = 0, last = -1;
  for (let i = 0; i < p.length; i++) {
    if (p[i] <= 0) continue;
    c += p[i]; last = i;
    if (u < c) return i;
  }
  return last; // rounding: u ≥ the (≈1) total
}
