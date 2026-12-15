/* Lesson 9.8 — The generation loop and the KV cache. Tiny-model numbers from js/llm/tiny-transformer.js (greedy
   generation from "mars is a"); Qwen2.5-0.5B-Instruct sizes from its config.json (24 layers, 2 KV heads, head size 64).
   Every number was recomputed with node / python (see the author's report). */
export default {
  id: 'llm-9-8-kv-cache',
  title: 'The generation loop and the KV cache',
  minutes: 20,
  seo: {
    description: 'How LLMs generate text one token at a time and why the KV cache reuses earlier keys and values: what is recomputed, cache memory size, and how GQA shrinks it.',
    teaches: ['The autoregressive generation loop', 'Why keys and values of earlier tokens can be cached', 'KV cache memory size', 'How grouped-query attention (GQA) shrinks the KV cache'],
  },
  summary: 'An LLM writes one token at a time: predict, append, run again. Because of the causal mask, the keys and values of earlier tokens never change, so they are stored in a KV cache and reused. Each new token then costs only one new row per layer, and the cache size can be computed exactly from the model\'s shape.',
  objectives: [
    'describe the generation loop: prefill, pick, append, repeat until a stop token',
    'explain why the keys and values of earlier tokens can be reused, and what is still computed for each new token',
    'compute the KV-cache memory of a model from its layers, KV heads, head size and number format',
    'explain how grouped-query attention (GQA) makes the cache smaller',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Writing one word at a time</h2>
<p>Imagine writing a story where, before each new word, you reread the whole story from page one. It would work, but it would get slower with every page. A sensible writer keeps notes on what they have read and only reads the newest sentence carefully.</p>
<p>An LLM generates text exactly one token at a time, and without a trick it would have the same problem. This lesson shows the loop and the trick: the <b>KV cache</b>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>The generation loop</h2>
<p>You now know every step of one forward pass, from tokens to a picked token (9.1 to 9.7). Generating text repeats that pass in a loop:</p>
<ol>
  <li><b>Prefill</b>: run the whole prompt through the model once.</li>
  <li><b>Pick</b> the next token from the last position's probabilities (greedy or sampling, 9.7).</li>
  <li><b>Append</b> it to the text.</li>
  <li><b>Repeat</b> from step 2 with the longer text, until the model picks a stop token (the tiny model's <span class="m">&lt;eos&gt;</span>, "end of sequence") or a length limit is reached.</li>
</ol>
<p>This is called <b>autoregressive</b> generation: each new token is predicted from all the tokens before it, including the ones the model wrote itself.</p>
<p><b>A real run.</b> The tiny X-ray model, greedy, prompt "mars is a": it picks "red", then "planet", then ".", then <span class="m">&lt;eos&gt;</span>. The text becomes "mars is a red planet ." and the model stops, because it has predicted the end of the sentence.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'kv', focus: true, temperature: 0, alt: 'KV-cache stage of the LLM X-ray: buttons to generate the next word, the growing text, the cached key and value rows of both layers marked new or reused, and a generation log.' },
      caption: 'Press “Generate next word” one step at a time (temperature 0 = greedy). After each step, read the log: how many rows were reused and how many were computed? Each layer\'s cache grows by one key row and one value row per token.',
    },
    {
      type: 'text',
      html: `
<h2>Why earlier keys and values never change</h2>
<p>Look at what a token's key and value depend on. In each layer, token j's key and value are computed from token j's own residual stream. That stream was built by attention, which, because of the <b>causal mask</b> (9.4), only looked at tokens 1 to j. So everything about token j depends only on tokens 1 to j.</p>
<p>Appending a new token at the end cannot change tokens 1 to j. Their keys and values in every layer are exactly the same as in the previous pass. Recomputing them is wasted work, so the model stores them in a <b>KV cache</b>: for every layer, a growing list of key rows and value rows. (With RoPE, 9.3, each key is rotated by its own position before it is stored, and that position never changes either.)</p>
<p>For each new token, one pass now computes only:</p>
<ul>
  <li>the new token's embedding, and in every layer its RMSNorm, its query, key and value;</li>
  <li>its attention: its query against <b>all</b> cached keys (old ones plus its own), and the weighted sum of all cached values;</li>
  <li>its MLP and residual adds, and at the end the logits for the next token.</li>
</ul>
<p>The earlier tokens are not processed again at all. Their outputs were only needed to make their own keys and values, which are already in the cache.</p>`,
    },
    {
      type: 'text',
      html: `
<p><b>How much work does that save?</b> Count token rows per layer. A prompt of 4 tokens: the prefill pass, then 4 more passes, each after appending one token:</p>
<ul>
  <li>without a cache: 4 + 5 + 6 + 7 + 8 = <b>30</b> rows (every pass redoes every token so far);</li>
  <li>with a cache: 4 for the prefill, then 1 per pass: 4 + 4 = <b>8</b> rows.</li>
</ul>
<p>The gap grows quickly: without a cache the total grows with the <b>square</b> of the length, with a cache only in step with it. (The new token's attention still reads every cached key, so each step does get a little slower as the text grows, but nothing is recomputed.)</p>`,
    },
    { type: 'practice', generator: 'llm-kv-recompute', count: 3, intro: 'Without a cache, each pass handles every token so far. With a cache: the prompt once, then 1 per pass.' },
    {
      type: 'text',
      html: `
<h2>How big is the cache?</h2>
<p>The cache stores, for every token, a key and a value in every layer for every key/value head. Each of those is a vector of head-size numbers. So the size is a product:</p>`,
    },
    {
      type: 'math',
      formula: 'KV cache = 2 × layers × KV heads × head size × tokens × bytes per number',
      caption: 'memory of the KV cache',
      explain: [
        ['2', 'one key and one value'],
        ['layers', 'every layer has its own cache'],
        ['KV heads', 'number of key/value heads per layer (not query heads)'],
        ['head size', 'numbers per key or value vector'],
        ['tokens', 'prompt plus generated tokens so far'],
        ['bytes per number', '2 for 16-bit formats such as fp16 and bf16, 4 for 32-bit'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Qwen2.5-0.5B</b> has 24 layers, 2 KV heads and a head size of 64. In 16-bit numbers (2 bytes):</p>
<ul>
  <li>per token: 2 × 24 × 2 × 64 × 2 = <b>12,288 bytes</b>, which is 12 KiB (1 KiB = 1,024 bytes);</li>
  <li>for its maximum length of 32,768 tokens: 12,288 × 32,768 = 402,653,184 bytes = <b>384 MiB</b> (1 MiB = 1,048,576 bytes).</li>
</ul>
<p>For comparison, the model's own weights in 16-bit take 494,032,768 × 2 ≈ 988 million bytes, about 942 MiB. A full-length cache adds about 40% to that, and every conversation running at the same time needs its own cache.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>GQA: share keys and values</h2>
<p>Notice that the formula counts <b>KV heads</b>, not query heads. Qwen2.5-0.5B has 14 query heads but only 2 KV heads: each group of 7 query heads shares one key and one value head. This is <b>grouped-query attention</b> (GQA), which you met in 9.5.</p>
<p>If every one of the 14 query heads had its own keys and values, the cache would be 7 times bigger: 2 × 24 × 14 × 64 × 2 = 86,016 bytes (84 KiB) per token, and 2,688 MiB (about 2.6 GiB) at 32,768 tokens instead of 384 MiB. The tiny X-ray model does the same on a small scale: its 2 query heads share 1 KV head, which halves its cache.</p>`,
    },
    { type: 'practice', generator: 'llm-kv-cache-size', count: 3, intro: 'Multiply 2 × layers × KV heads × head size × bytes, then × tokens. Convert units last.' },
    {
      type: 'ai',
      html: `
<p>The KV cache is why generating text has two speeds. The <b>prefill</b> processes the whole prompt at once and fills the cache. After that, each new token is one small pass that reads the whole cache. Serving systems for LLMs spend much of their design effort on this cache: how to fit many users' caches into memory at once, and how to make it smaller.</p>
<p>The formula tells you the levers: fewer KV heads (GQA), smaller numbers (for example 8-bit instead of 16-bit), or fewer cached tokens. Each one is a trade-off that model designers make on purpose, and you can now compute the cost of each choice yourself.</p>`,
    },
    {
      type: 'code',
      title: 'A KV-cache loop that matches full recompute',
      intro: `<p>The cell has one causal attention head with random weights (no RoPE, to keep it short) and 6 token vectors. <span class="m">attend_full(X)</span> recomputes everything for all tokens at once, which is what a model without a cache would do. <span class="m">attend_step(x, cache)</span> should handle <b>one</b> new token using a cache of earlier keys and values.</p>
<p><b>Task:</b> in <span class="m">attend_step</span>, compute k and v for x, append them to <span class="m">cache['K']</span> and <span class="m">cache['V']</span>, and attend over <b>all</b> cached rows (use <span class="m">np.array(cache['K'])</span>). Run it: <span class="m">matches full recompute: True</span> and a cache of 6 keys.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
d = 4
W_q = rng.normal(0, 0.5, (d, d))
W_k = rng.normal(0, 0.5, (d, d))
W_v = rng.normal(0, 0.5, (d, d))
X = rng.normal(0, 1, (6, d))          # 6 token vectors, one per row

def softmax(s):
    e = np.exp(s - s.max())
    return e / e.sum()

def attend_full(X):
    """No cache: recompute queries, keys and values of every token, causal attention for each row."""
    Q, K, V = X @ W_q, X @ W_k, X @ W_v
    out = np.zeros((len(X), d))
    for i in range(len(X)):
        w = softmax(Q[i] @ K[:i + 1].T / np.sqrt(d))   # row i only sees tokens 0..i
        out[i] = w @ V[:i + 1]
    return out

def attend_step(x, cache):
    """One new token x. Update the cache, then return x's attention output."""
    q = x @ W_q
    # TODO: compute k and v for x, append them to cache['K'] and cache['V'],
    #       then use ALL cached keys and values (earlier tokens + this one)
    K = np.array([x @ W_k])           # wrong: only the current token
    V = np.array([x @ W_v])
    w = softmax(q @ K.T / np.sqrt(d))
    return w @ V

cache = {'K': [], 'V': []}
rows = np.array([attend_step(x, cache) for x in X])   # feed tokens one at a time
print("matches full recompute:", np.allclose(rows, attend_full(X)))
print("cached keys:", len(cache['K']))
`,
      check: `import numpy as _np
_c = {'K': [], 'V': []}
_X = _np.random.default_rng(9).normal(0, 1, (5, 4))
_rows = _np.array([attend_step(_x, _c) for _x in _X])
assert len(_c['K']) == 5 and len(_c['V']) == 5, f"After 5 tokens the cache should hold 5 keys and 5 values, but it holds {len(_c['K'])} keys. Append k and v in every step."
assert _np.allclose(_np.array(_c['K']), _X @ W_k), "The cached keys should be x @ W_k for every token, in order."
assert _np.allclose(_rows, attend_full(_X), atol=1e-12), "The step-by-step outputs should equal attend_full: attend over all cached keys and values, not only the newest."
print("Correct: the cached loop gives exactly the same outputs as recomputing everything, with one new row per step.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why can the keys and values of earlier tokens be reused when a new token is appended?',
          options: ['Because the model\'s weights are frozen during generation', 'Because of the causal mask: earlier tokens never look at later ones, so nothing about them changes', 'Because the new token has no key', 'Because softmax ignores old tokens'],
          answer: 1,
          why: 'Frozen weights are necessary but not enough: without the causal mask, an earlier token\'s stream would change when a new token appears. With the mask, everything about token j depends only on tokens 1 to j.',
        },
        {
          q: 'With a KV cache, what does the model compute for a new token in each layer?',
          options: ['Only its query, key, value, its attention over all cached rows, and its MLP', 'The queries of all earlier tokens again', 'Nothing: the cache already holds the answer', 'Only the MLP of the earlier tokens'],
          answer: 0,
          why: 'Only the newest token is processed. Its query is compared with every cached key (including its own new one), and it continues through the MLP. The earlier tokens are not run again.',
        },
        {
          q: 'A model has 24 layers, 2 KV heads, head size 64, and stores 16-bit numbers. How many bytes of KV cache does one token take?',
          options: ['6,144', '86,016', '12,288', '3,072'],
          answer: 2,
          why: '2 × 24 × 2 × 64 × 2 = 12,288 bytes. 6,144 forgets either the factor 2 for K and V or the 2 bytes per number; 86,016 would be the cache with 14 KV heads (no GQA).',
        },
        {
          q: 'Grouped-query attention (GQA) shrinks the KV cache because …',
          options: ['it removes the value vectors', 'it uses fewer layers', 'it stores only the last token', 'several query heads share one key/value head, so fewer keys and values are stored'],
          answer: 3,
          why: 'The cache size depends on the number of KV heads. Qwen2.5-0.5B has 14 query heads but 2 KV heads, so its cache is 7 times smaller than if every query head had its own keys and values.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>The generation loop</b>: prefill the prompt, pick a token, append it, run again, until a stop token or a length limit.</p>
<p><b>The KV cache</b> stores every layer's keys and values. The causal mask guarantees they never change, so each new token computes only its own row and attends over the cache.</p>
<p><b>Cache size</b> = 2 × layers × KV heads × head size × tokens × bytes: 12,288 bytes per token for Qwen2.5-0.5B in 16-bit, 384 MiB at 32,768 tokens.</p>
<p><b>GQA</b> shares key/value heads between query heads; for Qwen2.5-0.5B it makes the cache 7 times smaller.</p>
<p>Next: 9.9 — where do all these weights come from? Pretraining. Run the loop yourself in the full <a href="../../llm-xray/">LLM X-ray</a>.</p>`,
    },
  ],
};
