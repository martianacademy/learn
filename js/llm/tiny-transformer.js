/* Tiny modern transformer engine (Llama / Qwen style, decoder-only) — pure ES module, no DOM.
   Same maths as tools/tiny-llm/train.py: Pre-RMSNorm, GQA (q_heads share kv_heads), RoPE on Q and K, causal softmax
   attention, SwiGLU MLP, final RMSNorm, output head tied to the embedding table, no biases. Float64 throughout.

   createModel(json)                 → model { cfg, vocab, id, W }
   tokenize(model, text)             → { ids, tokens, unknown } (lower-case words, '.' split off, <bos> prepended)
   forward(model, ids)               → trace with EVERY intermediate (see the object built below)
   prefill(model, ids)               → KV cache after processing the prompt (+ stats of rows computed)
   decodeStep(model, cache, id)      → appends one token: computes only its new K/V row per layer, reuses the rest
   samplingDist(logits, opts)        → the distribution after temperature, top-k, top-p
   sample(logits, opts, rng)         → { id, dist, kept }: one draw from samplingDist
   lens(model, x)                    → final norm + tied head applied to any residual vector (logit lens)
   generate(model, ids, opts)        → { ids, steps } using the KV cache
   makeRng(seed)                     → deterministic RNG (mulberry32) with .next() in [0, 1) */

export function createModel(json) {
  const c = json.config;
  const cfg = {
    d: c.d_model, L: c.n_layers, hq: c.q_heads, hkv: c.kv_heads, hd: c.head_dim, ff: c.ffn, eps: c.eps,
    invFreq: c.rope_inv_freq.slice(), ropeBase: c.rope_base, maxLen: c.max_len || 16, params: c.params,
  };
  const vocab = json.vocab.slice();
  const id = new Map(vocab.map((w, i) => [w, i]));
  const w = json.weights;
  const layers = [];
  for (let l = 0; l < cfg.L; l++) {
    const g = k => w[`L${l}.${k}`];
    layers.push({ g1: g('g1'), Wq: g('Wq'), Wk: g('Wk'), Wv: g('Wv'), Wo: g('Wo'), g2: g('g2'), Wg: g('Wg'), Wu: g('Wu'), Wd: g('Wd') });
  }
  return { cfg, vocab, id, W: { E: w.E, gf: w.gf, layers }, corpus: json.corpus || [], training: json.training || null };
}

/* ---------- small linear algebra (row vectors, y = x W) ---------- */
export function vecMat(x, W) {
  const n = W[0].length, y = new Array(n).fill(0);
  for (let i = 0; i < x.length; i++) { const xi = x[i], r = W[i]; for (let j = 0; j < n; j++) y[j] += xi * r[j]; }
  return y;
}
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const silu = x => x / (1 + Math.exp(-x));

export function rmsnorm(x, g, eps) {
  const ms = x.reduce((s, v) => s + v * v, 0) / x.length;
  const rms = Math.sqrt(ms + eps);
  return { ms, rms, out: x.map((v, i) => (v / rms) * g[i]) };
}

export function softmax(z) {
  let m = -Infinity;
  for (const v of z) if (v > m) m = v;
  const e = z.map(v => (v === -Infinity ? 0 : Math.exp(v - m)));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / s);
}

/* RoPE angle (radians) for each pair at position pos */
export const ropeAngles = (cfg, pos) => cfg.invFreq.map(f => pos * f);
/* rotate pairs (0,1), (2,3), … of x by the angles for position pos */
export function rope(x, cfg, pos) {
  const out = x.slice();
  cfg.invFreq.forEach((f, i) => {
    const a = pos * f, c = Math.cos(a), s = Math.sin(a), x0 = x[2 * i], x1 = x[2 * i + 1];
    out[2 * i] = x0 * c - x1 * s;
    out[2 * i + 1] = x0 * s + x1 * c;
  });
  return out;
}

export function tokenize(model, text) {
  const words = String(text || '').toLowerCase().replace(/\./g, ' . ').split(/\s+/).filter(Boolean)
    .filter(w => w !== '<bos>');
  const unknown = [...new Set(words.filter(w => !model.id.has(w)))];
  const known = words.filter(w => model.id.has(w));
  const tokens = ['<bos>', ...known];
  return { tokens, ids: tokens.map(w => model.id.get(w)), unknown };
}

/* one position through one layer, given the K/V rows of all earlier positions (the cache) */
function layerAt(model, p, x, pos, cacheK, cacheV) {
  const { cfg } = model, { hq, hkv, hd } = cfg;
  const n1 = rmsnorm(x, p.g1, cfg.eps);
  const q = vecMat(n1.out, p.Wq), k = vecMat(n1.out, p.Wk), v = vecMat(n1.out, p.Wv);
  const kRot = [], vRows = [];
  for (let h = 0; h < hkv; h++) {
    kRot.push(rope(k.slice(h * hd, (h + 1) * hd), cfg, pos));
    vRows.push(v.slice(h * hd, (h + 1) * hd));
  }
  const K = cacheK.map((rows, h) => [...rows, kRot[h]]), V = cacheV.map((rows, h) => [...rows, vRows[h]]);
  const heads = [];
  const group = hq / hkv;
  for (let h = 0; h < hq; h++) {
    const kv = Math.floor(h / group);
    const qRaw = q.slice(h * hd, (h + 1) * hd), qRot = rope(qRaw, cfg, pos);
    const scores = K[kv].map(kr => dot(qRot, kr) / Math.sqrt(hd));
    const weights = softmax(scores);
    const out = new Array(hd).fill(0);
    weights.forEach((wj, j) => { for (let c = 0; c < hd; c++) out[c] += wj * V[kv][j][c]; });
    heads.push({ kv, qRaw, qRot, scores, weights, out });
  }
  const concat = heads.flatMap(hh => hh.out);
  const attnOut = vecMat(concat, p.Wo);
  /* what each head alone pushes into the stream (its slice of Wo) — they add up to attnOut */
  const headPush = heads.map((hh, h) => vecMat(hh.out, p.Wo.slice(h * hd, (h + 1) * hd)));
  const xMid = add(x, attnOut);
  const n2 = rmsnorm(xMid, p.g2, cfg.eps);
  const gate = vecMat(n2.out, p.Wg), up = vecMat(n2.out, p.Wu);
  const gateAct = gate.map(silu), act = gateAct.map((g, i) => g * up[i]);
  const down = vecMat(act, p.Wd);
  const xOut = add(xMid, down);
  return {
    xIn: x, rms1: n1.rms, ms1: n1.ms, norm1: n1.out, q, k, v, kRot, vRows, heads, concat, attnOut, headPush, xMid,
    rms2: n2.rms, ms2: n2.ms, norm2: n2.out, gate, gateAct, up, act, down, xOut,
  };
}

function headOut(model, x) {
  const { cfg, W } = model;
  const nf = rmsnorm(x, W.gf, cfg.eps);
  const logits = W.E.map(e => dot(nf.out, e));
  return { rmsF: nf.rms, msF: nf.ms, hF: nf.out, logits, probs: softmax(logits) };
}

/* Full forward over a sequence. Returns per-position, per-layer traces plus convenient matrices:
   trace.layers[l] = { xIn[T][d], norm1, q, k, v, kRot[T][hkv][hd], vRows, concat, attnOut, xMid, norm2, gate, gateAct,
                       up, act, down, xOut, rms1[T], rms2[T],
                       heads[h] = { kv, qRaw[T], qRot[T], kRaw[T], kRot[T], v[T], scores[T][T] (−∞ above the diagonal =
                                    causal mask), rawScores[T][T] (before the mask), weights[T][T], out[T], push[T] } }
   trace.{ ids, tokens, x0, ropeDeg[T][pairs], rmsF, hF, logits, probs } */
export function forward(model, ids) {
  const { cfg, W, vocab } = model, T = ids.length;
  const x0 = ids.map(i => W.E[i].slice());
  const tr = { ids: ids.slice(), tokens: ids.map(i => vocab[i]), x0, layers: [],
    ropeDeg: ids.map((_, pos) => ropeAngles(cfg, pos).map(a => (a * 180) / Math.PI)) };
  let xs = x0;
  for (let l = 0; l < cfg.L; l++) {
    const p = W.layers[l];
    const per = [];
    const cK = Array.from({ length: cfg.hkv }, () => []), cV = Array.from({ length: cfg.hkv }, () => []);
    for (let t = 0; t < T; t++) {
      const r = layerAt(model, p, xs[t], t, cK, cV);
      r.kRot.forEach((row, h) => cK[h].push(row));
      r.vRows.forEach((row, h) => cV[h].push(row));
      per.push(r);
    }
    const col = k => per.map(r => r[k]);
    const Lt = {
      xIn: col('xIn'), rms1: col('rms1'), norm1: col('norm1'), q: col('q'), k: col('k'), v: col('v'), kRot: col('kRot'),
      vRows: col('vRows'), concat: col('concat'), attnOut: col('attnOut'), xMid: col('xMid'), rms2: col('rms2'),
      norm2: col('norm2'), gate: col('gate'), gateAct: col('gateAct'), up: col('up'), act: col('act'), down: col('down'),
      xOut: col('xOut'), heads: [],
    };
    for (let h = 0; h < cfg.hq; h++) {
      const kv = per[0].heads[h].kv, hd = cfg.hd;
      const scores = per.map((r, i) => Array.from({ length: T }, (_, j) => (j <= i ? r.heads[h].scores[j] : -Infinity)));
      const rawScores = per.map(r => Array.from({ length: T }, (_, j) => dot(r.heads[h].qRot, per[j].kRot[kv]) / Math.sqrt(hd)));
      Lt.heads.push({
        kv, qRaw: per.map(r => r.heads[h].qRaw), qRot: per.map(r => r.heads[h].qRot),
        kRaw: per.map(r => r.k.slice(kv * hd, (kv + 1) * hd)), kRot: per.map(r => r.kRot[kv]), v: per.map(r => r.vRows[kv]),
        scores, rawScores, weights: per.map(r => [...r.heads[h].weights, ...new Array(T - r.heads[h].weights.length).fill(0)]),
        out: per.map(r => r.heads[h].out), push: per.map(r => r.headPush[h]),
      });
    }
    tr.layers.push(Lt);
    xs = Lt.xOut;
  }
  const outs = xs.map(x => headOut(model, x));
  Object.assign(tr, { xFinal: xs, rmsF: outs.map(o => o.rmsF), hF: outs.map(o => o.hF), logits: outs.map(o => o.logits), probs: outs.map(o => o.probs) });
  return tr;
}

/* ---------- KV cache ---------- */
/* cache.layers[l] = { K: [hkv][pos][hd] (already RoPE-rotated), V: [hkv][pos][hd] }.
   Each call returns stats: rows reused from the cache and rows newly computed, per layer. */
export function prefill(model, ids) {
  const cache = { ids: [], layers: Array.from({ length: model.cfg.L }, () => ({ K: Array.from({ length: model.cfg.hkv }, () => []), V: Array.from({ length: model.cfg.hkv }, () => []) })), logits: null, probs: null };
  for (const id of ids) decodeStep(model, cache, id);
  cache.last = { kind: 'prefill', reused: 0, computed: ids.length, positions: ids.length };
  return cache;
}

export function decodeStep(model, cache, id) {
  const pos = cache.ids.length;
  let x = model.W.E[id].slice();
  const reused = cache.layers[0].K[0].length;
  for (let l = 0; l < model.cfg.L; l++) {
    const C = cache.layers[l];
    const r = layerAt(model, model.W.layers[l], x, pos, C.K, C.V);
    r.kRot.forEach((row, h) => C.K[h].push(row));
    r.vRows.forEach((row, h) => C.V[h].push(row));
    x = r.xOut;
  }
  const o = headOut(model, x);
  cache.ids.push(id);
  cache.logits = o.logits; cache.probs = o.probs;
  cache.last = { kind: 'step', pos, reused, computed: 1, positions: pos + 1 };
  return { pos, reused, computed: 1, logits: o.logits, probs: o.probs };
}

/* ---------- sampling ---------- */
export function makeRng(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return {
    next() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/* The distribution the sampler draws from. opts: { temperature (0 = greedy), topK (0 = off), topP (1 = off) }.
   Returns { dist (zeros for filtered words), kept (ids, best first), order (all ids, best first), greedy }. */
export function samplingDist(logits, opts = {}) {
  const T = Number(opts.temperature ?? 1), topK = Number(opts.topK || 0), topP = Number(opts.topP ?? 1);
  const n = logits.length;
  const order = [...logits.keys()].sort((a, b) => logits[b] - logits[a] || a - b);
  if (!(T > 0)) {
    const dist = new Array(n).fill(0); dist[order[0]] = 1;
    return { dist, kept: [order[0]], order, greedy: true };
  }
  const p = softmax(logits.map(z => z / T));
  let kept = order.slice();
  if (topK > 0 && topK < n) kept = kept.slice(0, topK);
  if (topP < 1) {
    const out = []; let cum = 0;
    for (const i of kept) { out.push(i); cum += p[i]; if (cum >= topP - 1e-12) break; }
    kept = out;
  }
  const keep = new Set(kept);
  const s = kept.reduce((a, i) => a + p[i], 0);
  return { dist: p.map((v, i) => (keep.has(i) ? v / s : 0)), kept, order, greedy: false };
}

/* draw one id from samplingDist (greedy needs no random number) */
export function sample(logits, opts = {}, rng = null) {
  const d = samplingDist(logits, opts);
  if (d.greedy) return { id: d.kept[0], ...d };
  const r = rng ? rng.next() : Math.random();
  let cum = 0, id = d.kept[d.kept.length - 1];
  for (const i of d.kept) { cum += d.dist[i]; if (r < cum) { id = i; break; } }
  return { id, r, ...d };
}

/* logit lens: what the output head would predict from any residual-stream vector x */
export function lens(model, x) { return headOut(model, x); }

/* generate with the KV cache. opts: { maxNew, temperature, topK, topP, seed, stopAtEos (default true) } */
export function generate(model, ids, opts = {}) {
  const rng = makeRng(opts.seed ?? 1);
  const maxNew = Math.min(opts.maxNew ?? model.cfg.maxLen, model.cfg.maxLen - ids.length);
  const cache = prefill(model, ids);
  const steps = [{ ...cache.last }];
  const eos = model.id.get('<eos>');
  const out = ids.slice();
  for (let s = 0; s < maxNew; s++) {
    const pick = sample(cache.logits, opts, rng);
    out.push(pick.id);
    steps.push({ kind: 'pick', id: pick.id, word: model.vocab[pick.id], dist: pick.dist, cacheRows: cache.ids.length });
    if ((pick.id === eos && opts.stopAtEos !== false) || out.length >= model.cfg.maxLen) break;
    const st = decodeStep(model, cache, pick.id);
    steps.push({ kind: 'step', pos: st.pos, reused: st.reused, computed: st.computed });
  }
  return { ids: out, steps, cache };
}
