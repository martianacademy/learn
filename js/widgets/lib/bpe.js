/* Byte-pair encoding (BPE), the tokenizer idea used by GPT, Llama and Qwen — a small, readable version that is
   trained in the browser. Pure functions, no DOM: node-importable (dev/check-llm-data.mjs unit-tests it).

   Steps
   1. Pre-split the text into "words" (pre-tokens). A space stays glued to the front of the word after it
      (" cat"), letters stick together, every digit is its own pre-token (Qwen does this too), and runs of
      other symbols stick together. Merges never cross a pre-token boundary.
   2. Each pre-token starts as its UTF-8 bytes: ids 0–255 are the 256 possible bytes. An emoji is 4 bytes,
      so before any merges it costs 4 tokens.
   3. Training: count every pair of neighbouring ids over the whole corpus (weighted by how often each word
      occurs), merge the most frequent pair into a new id (256, 257, …) and repeat. Ties go to the pair with
      the smaller first id, then the smaller second id, so training is deterministic. Training stops early
      when no pair occurs at least twice.
   4. Encoding new text: split it the same way, then inside each pre-token apply the learned merges in the
      order they were learned (lowest rank first), exactly like GPT-2's encoder.
   Because training is greedy, the first k merges of a long run are exactly what training with k merges
   gives — so one run of `trainBPE` serves every position of a "number of merges" slider. */

const ENC = new TextEncoder();
const DEC = new TextDecoder('utf-8', { fatal: true });

/* pre-token pattern (see step 1), modelled on GPT-2's: an optional leading space + letters (with an apostrophe
   inside, "don't"), an optional space + one digit, an optional space + other symbols; whitespace runs stay their
   own pieces except the last space, which joins the next word (\s+(?!\S)) */
const PRE = / ?\p{L}+(?:['’]\p{L}+)?| ?\p{N}| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;

/** Split text into pre-tokens. @param {string} text @returns {string[]} */
export function preTokenize(text) {
  return String(text).match(PRE) || [];
}

/** UTF-8 bytes of a string as an array of ids 0–255. @param {string} s @returns {number[]} */
export function toBytes(s) {
  return Array.from(ENC.encode(s));
}

/* replace every non-overlapping (a, b) pair, left to right, by id */
function mergePair(seq, a, b, id) {
  const out = [];
  for (let i = 0; i < seq.length; i++) {
    if (i < seq.length - 1 && seq[i] === a && seq[i + 1] === b) { out.push(id); i++; }
    else out.push(seq[i]);
  }
  return out;
}

/**
 * Train BPE merges on a corpus.
 * @param {string} corpus training text
 * @param {number} maxMerges how many merges to learn at most
 * @returns {{ merges: {a:number,b:number,id:number,count:number}[], vocab: Map<number, number[]>, stopped: string }}
 *   merges in learning order; vocab maps every id to its bytes; stopped explains why training ended.
 */
export function trainBPE(corpus, maxMerges) {
  const counts = new Map();
  for (const w of preTokenize(corpus)) counts.set(w, (counts.get(w) || 0) + 1);
  let words = [...counts].map(([w, n]) => ({ seq: toBytes(w), n }));
  const vocab = new Map();
  for (let i = 0; i < 256; i++) vocab.set(i, [i]);
  const merges = [];
  let stopped = `reached ${maxMerges} merges`;
  for (let k = 0; k < maxMerges; k++) {
    const pairs = new Map(); // key a*2^20+b → count
    for (const { seq, n } of words) for (let i = 0; i < seq.length - 1; i++) {
      const key = seq[i] * 1048576 + seq[i + 1];
      pairs.set(key, (pairs.get(key) || 0) + n);
    }
    let best = -1, bestN = 0;
    for (const [key, n] of pairs) if (n > bestN || (n === bestN && key < best)) { best = key; bestN = n; }
    if (bestN < 2) { stopped = merges.length ? 'no pair of tokens appears twice any more' : 'the text is too short: no pair appears twice'; break; }
    const a = Math.floor(best / 1048576), b = best % 1048576, id = 256 + merges.length;
    merges.push({ a, b, id, count: bestN });
    vocab.set(id, vocab.get(a).concat(vocab.get(b)));
    words = words.map(w => ({ seq: mergePair(w.seq, a, b, id), n: w.n }));
  }
  return { merges, vocab, stopped };
}

/**
 * Encode text with the first `k` merges.
 * @param {string} text
 * @param {{a:number,b:number,id:number}[]} merges learned merges (learning order)
 * @param {number} [k] how many merges to use (default all)
 * @returns {{ id:number, word:number }[]} token ids in order; word = index of the pre-token it came from
 */
export function encodeBPE(text, merges, k = merges.length) {
  const rank = new Map();
  for (let r = 0; r < k && r < merges.length; r++) rank.set(merges[r].a * 1048576 + merges[r].b, r);
  const out = [];
  preTokenize(text).forEach((w, wi) => {
    let seq = toBytes(w);
    for (;;) {
      let bestR = Infinity, bestI = -1;
      for (let i = 0; i < seq.length - 1; i++) {
        const r = rank.get(seq[i] * 1048576 + seq[i + 1]);
        if (r !== undefined && r < bestR) { bestR = r; bestI = i; }
      }
      if (bestI < 0) break;
      const m = merges[bestR];
      seq = mergePair(seq, m.a, m.b, m.id);
    }
    for (const id of seq) out.push({ id, word: wi });
  });
  return out;
}

/**
 * Human-readable text of a token: its bytes as UTF-8 when they form whole characters, otherwise the bytes
 * in hex (e.g. "‹f0 9f›" — part of an emoji).
 * @param {number[]} bytes @returns {{ text: string, partial: boolean }}
 */
export function bytesLabel(bytes) {
  try { return { text: DEC.decode(new Uint8Array(bytes)), partial: false }; }
  catch { return { text: `‹${bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')}›`, partial: true }; }
}

/** Show whitespace visibly: space → ␣, newline → ⏎, tab → ⇥. @param {string} s @returns {string} */
export function showSpaces(s) {
  return s.replace(/ /g, '␣').replace(/\n/g, '⏎').replace(/\t/g, '⇥');
}
