/* Lesson 8.2 — Attention = dot products + softmax. Every number checked independently with Python (verify_all.py). */
export default {
  id: 'ai-8-2-attention',
  title: 'Attention = dot products + softmax',
  minutes: 30,
  seo: {
    description: 'Understand self-attention from scratch: queries, keys, values, scaled dot-product scores, softmax weights, causal masking, and NumPy code.',
    teaches: ['Queries, keys and values (Q, K, V)', 'Scaled dot-product attention scores', 'Row-wise softmax attention weights', 'Causal masking for language models'],
  },
  summary: 'Static embeddings give a word one fixed vector. Self-attention lets every token look at the other tokens in the sentence — using nothing more than dot products, softmax, and a weighted average.',
  objectives: [
    'explain the roles of queries (Q), keys (K), and values (V)',
    'compute scaled attention scores Q·Kᵀ / √d and explain why we divide by √d',
    'turn a row of scores into attention weights with softmax and compute the output weights·V',
    'apply a causal mask so tokens cannot look at future positions',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Why static embeddings are not enough</h2>
<p>Compare two sentences: <em>“She sat on the river <b>bank</b>”</em> and <em>“She walked into the <b>bank</b>”</em>. The word <b>bank</b> has the exact same token ID and therefore the exact same row in the embedding table from lesson 8.1. Yet its meaning depends on the words around it.</p>
<p><b>Self-attention</b> solves this by letting every token in a sequence read from the other tokens and build a new, context-aware vector. Every step of attention uses tools you already know: dot products (lesson 2.4), matrix multiplication (lesson 3.4), and softmax (lesson 6.3).</p>
<h2>Queries, keys, and values</h2>
<p>For each token vector <span class="m">x<sub>i</sub></span> in a sequence of <span class="m">T</span> tokens, the layer multiplies it by three learned weight matrices <span class="m">W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub></span> to make three smaller vectors:</p>
<ul>
  <li><b>Query</b> (<span class="m">q<sub>i</sub></span>) — what this token is looking for in the rest of the sentence;</li>
  <li><b>Key</b> (<span class="m">k<sub>j</sub></span>) — a label advertising what token <span class="m">j</span> contains;</li>
  <li><b>Value</b> (<span class="m">v<sub>j</sub></span>) — the actual information token <span class="m">j</span> will pass along if it is chosen.</li>
</ul>
<p>Stacking all <span class="m">T</span> tokens as rows gives three matrices: <span class="m">Q</span> and <span class="m">K</span> of shape <span class="m">T × d</span>, and <span class="m">V</span> of shape <span class="m">T × d<sub>v</sub></span>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Step 1: scores = Q · Kᵀ / √d</h2>
<p>How much should token <span class="m">i</span> pay attention to token <span class="m">j</span>? Take the dot product of query <span class="m">q<sub>i</sub></span> and key <span class="m">k<sub>j</sub></span>: a large positive dot product means the query and key point in a similar direction. Computing all <span class="m">T × T</span> pairs at once is a single matrix product, <span class="m">Q · Kᵀ</span>.</p>
<p>Then we divide every score by <span class="m">√d</span>, where <span class="m">d</span> is the length of each query/key vector. Why? If entries have typical size 1, a dot product of length <span class="m">d</span> adds <span class="m">d</span> terms together, so its spread grows roughly like <span class="m">√d</span>. Without dividing by <span class="m">√d</span>, scores get very large when <span class="m">d</span> is big (say 64 or 128), pushing softmax into extreme 0s and 1s where gradients become tiny and training slows down.</p>
<p><b>Worked example (<span class="m">d = 4</span>, so <span class="m">√d = 2</span>).</b> Suppose one query is <span class="m">q₁ = (2, 0, 1, 1)</span> and two keys are <span class="m">k₁ = (1, 0, 2, 0)</span> and <span class="m">k₂ = (2, 0, 2, 0)</span>.</p>
<ul>
  <li>Raw dot products: <span class="m">q₁·k₁ = 2 + 0 + 2 + 0 = 4</span>, and <span class="m">q₁·k₂ = 4 + 0 + 2 + 0 = 6</span>.</li>
  <li>Scaled by <span class="m">√4 = 2</span>: the scores become <span class="m">(4/2, 6/2) = (2, 3)</span>.</li>
</ul>`,
    },
    {
      type: 'practice',
      generator: 'attention-score',
      count: 4,
      intro: 'Compute q·k (and at level 3, divide by √4 = 2 to get the scaled attention score).',
    },
    {
      type: 'text',
      html: `
<h2>Step 2: softmax turns each row of scores into weights</h2>
<p>Scores can be any real numbers — positive, negative, or huge. To turn row <span class="m">i</span> into a clean blend of tokens, we apply <b>softmax</b> (from lesson 6.3) across each row separately: replace every score <span class="m">s<sub>j</sub></span> with <span class="m">e<sup>s<sub>j</sub></sup></span>, then divide each by the sum of the row.</p>
<p>Every weight is now strictly positive and each row adds up to <b>1</b>. Continuing our worked example with scaled scores <span class="m">(2, 3)</span>:</p>
<p class="m">e² ≈ 7.3891, &nbsp; e³ ≈ 20.0855, &nbsp; sum ≈ 27.4746</p>
<p class="m">weights = (7.3891 / 27.4746, &nbsp; 20.0855 / 27.4746) ≈ (0.2689, &nbsp; 0.7311)</p>
<p>Token 1 puts about 27% of its attention on key 1 and 73% on key 2.</p>
<h2>Step 3: output = weights · V</h2>
<p>Finally, token <span class="m">i</span> forms its new output vector as the weighted average of all value vectors using its row of weights. If <span class="m">v₁ = (1, 0)</span> and <span class="m">v₂ = (0, 4)</span>, then:</p>
<p class="m">out₁ = 0.2689 · (1, 0) + 0.7311 · (0, 4) ≈ (0.2689, 2.9242)</p>
<p>For all <span class="m">T</span> tokens at once, that weighted average is simply the matrix multiplication <span class="m">weights · V</span>. Putting all three steps together gives the famous formula for <b>scaled dot-product attention</b>:</p>`,
    },
    {
      type: 'math',
      formula: 'Attention(Q, K, V) = softmax( (Q · Kᵀ) / √d ) · V',
      caption: 'scaled dot-product attention',
      explain: [
        ['Q, K', 'query and key matrices, each of shape T × d'],
        ['Q · Kᵀ', 'all T × T query-key dot products (row i, column j = qᵢ · kⱼ)'],
        ['√d', 'scaling factor that keeps scores in a well-behaved range as d grows'],
        ['softmax(…)', 'applied row by row so every token’s attention weights are positive and sum to 1'],
        ['· V', 'multiplies the T × T weights by the T × d_v value matrix, producing T output vectors'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Causal masking: hiding the future</h2>
<p>When a language model predicts the next token, position <span class="m">i</span> must <b>not</b> peek at tokens <span class="m">j &gt; i</span> (the future). To block future tokens without changing the formula, we add a <b>causal mask</b> right before softmax: every entry with <span class="m">j &gt; i</span> is replaced by <span class="m">−∞</span>.</p>
<p>Because <span class="m">e<sup>−∞</sup> = 0</span>, softmax automatically assigns weight <b>0</b> to every future token and spreads 100% of the weight across tokens <span class="m">1 … i</span>.</p>`,
    },
    {
      type: 'widget',
      name: 'attention-demo',
      config: {
        preset: 'bank',
        scale: true,
        causal: false,
        selectedRow: 0,
        alt: 'Interactive self-attention calculator showing editable Q, K, V vectors for a 4-token sentence, the score heatmap, row-wise softmax weights, output vectors, and a causal mask toggle.',
      },
      caption: 'Try all three presets. On "bank by the river", click the "bank" row: its query aligns with "river" (weight ≈ 0.94), pulling its output vector toward (0, 0, 3). Then switch to "Maya saw her cat", toggle "causal mask" on, and watch the upper-right triangle drop to −∞ and 0.00. Edit any number in Q, K, or V to see everything recalculate live.',
    },
    {
      type: 'practice',
      generator: 'attention-softmax',
      count: 4,
      intro: 'Turn one row of attention scores into a softmax weight. At level 3, ignore masked future tokens.',
    },
    {
      type: 'practice',
      generator: 'attention-output',
      count: 3,
      intro: 'Compute the output vector as the weighted sum of the value vectors.',
    },
    {
      type: 'ai',
      html: `
<p>Self-attention is the engine inside every transformer model (GPT, Claude, Gemini, Llama, and vision transformers). Unlike older recurrent networks that had to read a sentence one word at a time from left to right, self-attention connects any two positions in a single matrix multiply <span class="m">Q · Kᵀ</span>.</p>
<p>That direct connection also creates its main computational cost: the score matrix has shape <span class="m">T × T</span>, so doubling the sequence length <span class="m">T</span> quadruples the number of attention scores.</p>`,
    },
    {
      type: 'code',
      title: 'Scaled dot-product attention in NumPy',
      intro: `<p>Implement the full formula <span class="m">softmax(Q @ K.T / sqrt(d)) @ V</span>, with an optional <span class="m">causal=True</span> mask. Remember the numerical-stability trick from lesson 6.3: subtract each row's maximum before calling <span class="m">np.exp</span>.</p>
<p><b>Task:</b> complete <span class="m">attention(Q, K, V, causal=False)</span> so it returns <span class="m">(out, weights)</span>.</p>`,
      code: `import numpy as np

def attention(Q, K, V, causal=False):
    T, d = Q.shape
    # TODO:
    # 1. scores = (Q @ K.T) / np.sqrt(d)
    # 2. if causal: mask upper triangle (j > i) with -np.inf
    # 3. row-wise softmax (subtract row max first for stability)
    # 4. out = weights @ V
    weights = np.full((T, T), 1.0 / T)
    out = weights @ V
    return out, weights

Q = np.array([[1., 0.], [2., 1.], [1., 2.], [0., 2.]])
K = np.array([[1., 0.], [2., 1.], [0., 2.], [1., 1.]])
V = np.array([[1., 0.], [0., 2.], [2., 1.], [1., 3.]])

out, w = attention(Q, K, V, causal=False)
print("unmasked weights (row 0):", np.round(w[0], 4))
print("unmasked output  (row 0):", np.round(out[0], 4))
show_matrix(np.round(w, 3))
`,
      check: `import numpy as _np
_Q = _np.array([[1., 0.], [2., 1.], [1., 2.], [0., 2.]])
_K = _np.array([[1., 0.], [2., 1.], [0., 2.], [1., 1.]])
_V = _np.array([[1., 0.], [0., 2.], [2., 1.], [1., 3.]])
_out, _w = attention(_Q, _K, _V, causal=False)
assert _w.shape == (4, 4), f"weights should have shape (4, 4), got {_w.shape}."
assert _np.allclose(_w.sum(axis=-1), 1.0, atol=1e-6), "Every row of weights must sum to 1 (apply softmax along axis=-1)."
_exp_w0 = _np.array([0.221181, 0.448581, 0.109057, 0.221181])
assert _np.allclose(_w[0], _exp_w0, atol=1e-4), f"Row 0 weights should be about {_exp_w0.round(4)}, got {_w[0].round(4)}. Check scaling by np.sqrt(d)."
_exp_o0 = _np.array([0.660477, 1.669762])
assert _np.allclose(_out[0], _exp_o0, atol=1e-4), f"Row 0 output should be about {_exp_o0.round(4)}, got {_out[0].round(4)}."
_outc, _wc = attention(_Q, _K, _V, causal=True)
assert _np.allclose(_wc[_np.triu_indices(4, k=1)], 0.0, atol=1e-9), "With causal=True, all weights above the diagonal (j > i) must be 0."
_exp_wc1 = _np.array([0.107042, 0.892958, 0.0, 0.0])
assert _np.allclose(_wc[1], _exp_wc1, atol=1e-4), f"Causal row 1 weights should be about {_exp_wc1.round(4)}, got {_wc[1].round(4)}."
# test a different d_k and d_v so hard-coding fails
_Q2 = _np.array([[2., 0., 1., 1.], [0., 1., 0., 2.]])
_K2 = _np.array([[1., 0., 2., 0.], [2., 0., 2., 0.]])
_V2 = _np.array([[1., 0.], [0., 4.]])
_o2, _w2 = attention(_Q2, _K2, _V2, causal=False)
assert _np.allclose(_w2[0], [0.26894142, 0.73105858], atol=1e-5), "Failed on d=4 check: divide by np.sqrt(Q.shape[-1]), not a fixed constant."
assert _np.allclose(_o2[0], [0.26894142, 2.92423431], atol=1e-5), "Output should equal weights @ V."
print("Correct: attention() matches unmasked, causal, and d=4 checks.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why do we divide the attention scores <span class="m">Q · Kᵀ</span> by <span class="m">√d</span> before applying softmax?',
          options: ['To make every score strictly positive', 'To stop large dot products (when d is big) from pushing softmax into extreme 0s and 1s with tiny gradients', 'Because matrix multiplication requires dividing by the column count', 'To force every output vector to have length 1'],
          answer: 1,
          why: 'Adding d products makes the spread of q·k grow roughly like √d. Scaling by 1/√d keeps the variance of the scores stable so softmax stays smooth and trainable.',
        },
        {
          q: 'In <span class="m">weights · V</span>, what is each row of the output matrix?',
          options: ['The largest single value vector in V', 'A weighted average of all value vectors in V, using that token’s attention weights', 'The dot product of Q and V', 'A probability distribution over the vocabulary'],
          answer: 1,
          why: 'Each row of weights is non-negative and sums to 1, so multiplying that row by V produces a weighted average of the rows of V.',
        },
        {
          q: 'How does a causal mask prevent token 2 from attending to token 3 or token 4?',
          options: ['By setting those scores to 0 before softmax', 'By setting those scores to −∞ before softmax so e^(−∞) = 0', 'By deleting tokens 3 and 4 from the vocabulary', 'By reversing the order of V'],
          answer: 1,
          why: 'Setting a score to 0 before softmax does NOT zero its weight because e⁰ = 1. Setting it to −∞ makes e^(−∞) = 0 so the future weight is genuinely 0.',
        },
        {
          q: 'If a sequence has <span class="m">T = 10</span> tokens and <span class="m">d = 64</span>, what is the shape of the attention weight matrix <span class="m">softmax(Q·Kᵀ / √d)</span>?',
          options: ['64 × 64', '10 × 64', '10 × 10', '64 × 10'],
          answer: 2,
          why: 'Q has shape 10 × 64 and Kᵀ has shape 64 × 10, so Q·Kᵀ (and the softmax weights) has shape 10 × 10 — one weight for every pair of tokens.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>Each token produces a <b>Query</b>, <b>Key</b>, and <b>Value</b> vector.</p>
<p><b>Scores</b> = <span class="m">(Q · Kᵀ) / √d</span>; <b>weights</b> = row-wise <span class="m">softmax</span>; <b>output</b> = <span class="m">weights · V</span>.</p>
<p>A <b>causal mask</b> sets future scores (<span class="m">j &gt; i</span>) to <span class="m">−∞</span> before softmax so language models cannot look ahead.</p>
<p>Next: lesson 8.3 — wrapping multi-head self-attention with positional information, residual connections, layer norm, and an MLP to build a complete <b>transformer block</b>.</p>`,
    },
  ],
};
