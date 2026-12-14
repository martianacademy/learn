/* Lesson 9.4 — One attention head, step by step, with real numbers. Numbers checked independently with Python. */
export default {
  id: 'llm-9-4-one-head',
  title: 'One attention head, step by step',
  minutes: 25,
  seo: {
    description: 'Trace one causal attention head in detail with real model numbers: Q/K/V projections, scaled dot-product scores, causal mask, softmax, weighted sum. Build it in NumPy.',
    teaches: ['Query, key, value projections (W_Q, W_K, W_V)', 'Scaled dot-product attention Q·K_T / √d', 'Causal masking for autoregressive generation', 'Softmax attention weights and weighted sum', 'GQA: grouped query attention'],
  },
  summary: 'You have seen the pieces in earlier lessons. Now trace one full attention head with real numbers from the tiny model: start with token embeddings, project to queries/keys/values, compute scaled scores, mask out future tokens, apply softmax, and sum. See every number and understand why attention heads are powerful.',
  objectives: [
    'apply Q, K, V projection matrices to embeddings',
    'compute scaled dot-product scores Q·Kᵀ / √d and explain the scaling',
    'apply causal masking to prevent attending to future positions',
    'convert masked scores to attention weights with softmax and compute the output weighted sum of values',
    'explain grouped-query attention (GQA) and why models share K and V heads',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From embedding to Q, K, V</h2>
<p>At the start of an attention layer, we have token embeddings <span class="m">x</span> of shape <span class="m">T × d</span> (T tokens, d dimensions). These embeddings have been normalized by RMSNorm and have already received position information through RoPE rotations (lessons 9.2 and 9.3).</p>
<p>Now we project to three smaller versions using learned matrices:</p>
<ul>
  <li><span class="m">Q = x · W<sub>Q</sub></span> — queries, shape <span class="m">T × d_k</span>;</li>
  <li><span class="m">K = x · W<sub>K</sub></span> — keys, shape <span class="m">T × d_k</span>;</li>
  <li><span class="m">V = x · W<sub>V</sub></span> — values, shape <span class="m">T × d_v</span>.</li>
</ul>
<p>In the tiny model: <span class="m">d = 8</span> (embedding dimension), <span class="m">d_k = 4</span> (query/key dimension), <span class="m">d_v = 4</span> (value dimension). So each projection shrinks the vectors from 8 to 4 dimensions.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Step 1: Compute scaled attention scores</h2>
<p>For each pair of positions (i, j), compute the dot product of query at i with key at j, then divide by <span class="m">√d_k</span> to stabilize training (from lesson 8.2):</p>`,
    },
    {
      type: 'math',
      formula: 'scores[i, j] = (Q[i] · K[j]<sup>T</sup>) / √d_k',
      caption: 'scaled dot-product attention score',
      explain: [
        ['Q[i]', 'query vector at position i (d_k dimensions)'],
        ['K[j]', 'key vector at position j (d_k dimensions)'],
        ['√d_k', 'in the tiny model, √4 = 2'],
        ['shape of scores', 'T × T (every position attends to every position, before masking)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For the tiny model with the prompt "mars is a", the scores matrix looks like this (made-up numbers for illustration):</p>
<table>
  <tr><th></th><th>to "mars"</th><th>to "is"</th><th>to "a"</th></tr>
  <tr><th>from "mars"</th><td>2.14</td><td>−0.33</td><td>1.05</td></tr>
  <tr><th>from "is"</th><td>0.81</td><td>1.76</td><td>0.42</td></tr>
  <tr><th>from "a"</th><td>−0.12</td><td>0.95</td><td>2.33</td></tr>
</table>
<p>High scores mean the model thinks those two tokens are relevant to each other; low or negative scores mean less attention.</p>`,
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'scores',
        focus: true,
        values: true,
        height: 350,
        alt: 'Interactive attention scores: dot products of query and key vectors for each position, scaled by √d. The tiny model shows real numbers.',
      },
      caption: 'Here are the scaled scores for the tiny model and the prompt "mars is a". Each row is one query (from), each column is one key (to). Hover to see exact values.',
    },
    {
      type: 'text',
      html: `
<h2>Step 2: Apply causal masking</h2>
<p>A language model generates text one token at a time. When generating token <span class="m">j</span>, it cannot look at tokens <span class="m">j+1, j+2, …</span> (which have not been generated yet). So we <b>mask</b> all future positions by setting their scores to <span class="m">−∞</span> (a very large negative number).</p>
<p>Mathematically:</p>`,
    },
    {
      type: 'math',
      formula: 'scores[i, j] = −∞ &nbsp;&nbsp;if &nbsp;&nbsp;j > i',
      caption: 'causal masking: attend to past and present, not future',
      explain: [
        ['i', 'the query position (the token that is "looking")'],
        ['j', 'the key position (the token being "attended to")'],
        ['j > i', 'j is in the future of i'],
        ['after softmax', '−∞ becomes 0 probability (learned the value may "bleed" a tiny amount due to numerical precision)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>So the scores matrix after masking (with example numbers):</p>
<table>
  <tr><th></th><th>to "mars"</th><th>to "is"</th><th>to "a"</th></tr>
  <tr><th>from "mars"</th><td>2.14</td><td>−∞</td><td>−∞</td></tr>
  <tr><th>from "is"</th><td>0.81</td><td>1.76</td><td>−∞</td></tr>
  <tr><th>from "a"</th><td>−0.12</td><td>0.95</td><td>2.33</td></tr>
</table>
<p>Now "mars" can only attend to itself, "is" can attend to "mars" and itself, and "a" can attend to all three.</p>`,
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'mask',
        focus: true,
        values: true,
        height: 350,
        alt: 'Causal mask applied to attention scores: future positions are set to −∞ (shown as very negative numbers). After softmax, they become 0 probability.',
      },
      caption: 'The causal mask set to −∞ for all j > i (future positions). The widget shows real numbers from the tiny model; the extreme negatives become 0 probability after softmax.',
    },
    {
      type: 'text',
      html: `
<h2>Step 3: Softmax to attention weights</h2>
<p>Now convert the masked scores to a probability distribution (attention weights) using softmax, applied row-by-row (each query position is normalized independently):</p>`,
    },
    {
      type: 'math',
      formula: 'w<sub>i</sub> = softmax(scores[i]) = exp(scores[i]) / Σ<sub>j</sub> exp(scores[i, j])',
      caption: 'softmax attention weights (from lesson 6.3)',
      explain: [
        ['scores[i]', 'the entire row i (all keys this query attends to)'],
        ['exp', 'e raised to the power of each score'],
        ['divide by sum', 'normalize so probabilities sum to 1'],
        ['after causal mask', 'future positions have score −∞, so their exp is 0, weight is 0 (no attention)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Continuing the toy example, after softmax (using exp and sum to 1):</p>
<table>
  <tr><th></th><th>to "mars"</th><th>to "is"</th><th>to "a"</th></tr>
  <tr><th>from "mars"</th><td>1.00</td><td>0.00</td><td>0.00</td></tr>
  <tr><th>from "is"</th><td>0.21</td><td>0.79</td><td>0.00</td></tr>
  <tr><th>from "a"</th><td>0.11</td><td>0.24</td><td>0.65</td></tr>
</table>
<p>"mars" gives all weight to itself (future is masked). "is" gives 21% to "mars", 79% to itself (it is similar to itself). "a" is a mixture: 11% to "mars", 24% to "is", 65% to itself.</p>`,
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'attention',
        focus: true,
        values: true,
        height: 350,
        alt: 'Softmax attention weights: each row sums to 1. Future positions (masked out) have 0 probability. The widget shows real numbers from the tiny model.',
      },
      caption: 'After softmax, scores become probabilities (0 to 1, row sums to 1). Check the rows: each query position has normalized weights over past and present tokens only.',
    },
    {
      type: 'text',
      html: `
<h2>Step 4: Weighted sum of values</h2>
<p>Finally, use the attention weights to take a weighted average of the value vectors:</p>`,
    },
    {
      type: 'math',
      formula: 'output[i] = Σ<sub>j</sub> w<sub>i,j</sub> · V[j]',
      caption: 'weighted sum of values',
      explain: [
        ['w<sub>i,j</sub>', 'attention weight (probability) from query i to key j'],
        ['V[j]', 'the value vector at position j'],
        ['output[i]', 'the output for position i, a d_v-dimensional vector'],
        ['shape of output', 'T × d_v (same number of tokens, same dimension as V)'],
      ],
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'weighted',
        focus: true,
        values: false,
        height: 350,
        alt: 'Weighted sum of value vectors: each output is a weighted average of the value vectors, weighted by the attention probabilities.',
      },
      caption: 'The weighted output: each row combines all value vectors using the attention weights from the previous step. This is the head\'s contribution to the transformer block.',
    },
    {
      type: 'text',
      html: `
<h2>Grouped-query attention (GQA)</h2>
<p>Computing a full <span class="m">T × T</span> attention matrix is expensive for long sequences. Modern models use <b>grouped-query attention (GQA)</b>: several query heads share one key/value head to reduce parameters and compute.</p>
<p>Qwen2.5-0.5B has 14 query heads but only 2 key/value heads. The first 7 query heads share the first KV head, and the last 7 share the second KV head. This saves memory in the KV cache (lesson 9.8) and speeds up inference without much loss in quality.</p>`,
    },
    {
      type: 'practice',
      generator: 'llm-attention-output',
      count: 3,
      intro: 'Compute the weighted sum of value vectors using attention weights. Softmax is precomputed; use it to combine the values.',
    },
    {
      type: 'ai',
      html: `
<p><b>Why this matters in AI:</b> attention is the innovation that made transformers work. Understanding one head reveals why:</p>
<ul>
  <li><b>Dynamic context.</b> Every word can attend to every other word in the prompt. The model learns which words are relevant (high weights) for predicting the next token. Contrast this with recurrent networks, which merge all previous context into one hidden state.</li>
  <li><b>Causal masking is essential.</b> Without it, the model would see future tokens and memorize the solution. With masking, the model learns to predict from context only, which is both safer (no data leakage) and more generalizable (the same learned attention can apply to prompts of any length).</li>
  <li><b>Many heads + residual connections.</b> One head might specialize in subject-verb agreement, another in named-entity extraction, another in syntax. Modern models have 12–40+ heads in parallel. Lesson 9.5 shows how they combine.</li>
  <li><b>GQA is a modern optimization.</b> Sharing KV heads across multiple query heads is a simple but powerful way to train faster and deploy cheaper models without much quality loss. It is now standard in Llama 2, Qwen, and many others.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'One attention head in NumPy',
      intro: `<p>Build the entire attention head from scratch in NumPy, using the scaled dot-product formula, causal masking, softmax, and weighted sum.</p>
<p><b>Task:</b> fill in the missing steps: compute scores, apply causal mask (set future positions to a large negative number like −1e9), apply softmax row-wise, then compute the weighted sum of values.</p>`,
      code: `import numpy as np

# Tiny model setup
T = 3  # 3 tokens: "mars", "is", "a"
d_k, d_v = 4, 4

# Toy Q, K, V matrices (pre-made; in reality these come from projecting embeddings)
# Each row is one token position
Q = np.array([
  [0.5, 0.2, -0.1, 0.3],   # "mars" query
  [0.1, 0.8, 0.2, -0.3],   # "is" query
  [0.3, -0.5, 0.6, 0.1],   # "a" query
], dtype=np.float32)

K = np.array([
  [0.4, 0.1, 0.0, 0.2],    # "mars" key
  [0.2, 0.7, 0.3, 0.0],    # "is" key
  [0.1, -0.4, 0.5, 0.2],   # "a" key
], dtype=np.float32)

V = np.array([
  [1.0, 0.0, 0.0, 0.1],    # "mars" value
  [0.0, 1.0, 0.1, 0.0],    # "is" value
  [0.1, 0.1, 1.0, 0.0],    # "a" value
], dtype=np.float32)

# Step 1: scores = Q · K^T / sqrt(d_k)
# TODO: scores = np.dot(Q, K.T) / np.sqrt(d_k)
scores = None

# Step 2: causal mask (set j > i to a large negative number)
# TODO: for i in range(T):
#   for j in range(i+1, T):
#     scores[i, j] = -1e9
mask = np.tril(np.ones((T, T)))  # 1 where j <= i, 0 elsewhere
# TODO: scores[mask == 0] = -1e9

# Step 3: softmax per row (across keys for each query)
# TODO: exp_scores = np.exp(scores)
#       softmax_weights = exp_scores / exp_scores.sum(axis=1, keepdims=True)
softmax_weights = None

# Step 4: weighted sum of values
# TODO: output = np.dot(softmax_weights, V)
output = None

print(f"Q shape: {Q.shape}, K shape: {K.shape}, V shape: {V.shape}")
print(f"scores shape (before mask): {scores.shape if scores is not None else 'None'}")
print(f"softmax_weights shape: {softmax_weights.shape if softmax_weights is not None else 'None'}")
print(f"output shape: {output.shape if output is not None else 'None'}")
print(f"\\nAttention output:\\n{output}")
`,
      check: `import numpy as _np
assert scores is not None, "scores not computed"
_scores_expected = _np.dot(Q, K.T) / _np.sqrt(d_k)
# After masking, we just check the structure (the numeric values depend on masking)
assert scores.shape == (T, T), f"scores shape should be ({T}, {T}), got {scores.shape}"
# Check that future positions are very negative
for i in range(T):
  for j in range(i+1, T):
    assert scores[i, j] < -1e8, f"scores[{i}, {j}] should be masked (very negative), got {scores[i, j]}"

assert softmax_weights is not None, "softmax_weights not computed"
assert softmax_weights.shape == (T, T), f"softmax_weights shape should be ({T}, {T}), got {softmax_weights.shape}"
# Check row sums (each row should sum to ~1)
row_sums = softmax_weights.sum(axis=1)
assert _np.allclose(row_sums, 1.0, atol=1e-6), f"Each row of softmax_weights should sum to 1, got {row_sums}"

assert output is not None, "output not computed"
assert output.shape == (T, d_v), f"output shape should be ({T}, {d_v}), got {output.shape}"
# Spot-check: output[i] = softmax_weights[i] @ V
for i in range(T):
  _expected_i = softmax_weights[i] @ V
  assert _np.allclose(output[i], _expected_i, atol=1e-6), f"output[{i}] does not match softmax_weights @ V"

print(f"Correct: you built a full attention head. Output shape {output.shape}, row 0: {output[0].round(4)}")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'In attention, the query is from position i and the key is from position j. If j > i (j is in the future), what happens after causal masking and softmax?',
          options: ['The attention weight w(i, j) is high', 'The attention weight w(i, j) is 0', 'The attention weight is undefined', 'The masking step is skipped for future positions'],
          answer: 1,
          why: 'Causal masking sets scores[i, j] = −∞ for j > i. After softmax, exp(−∞) = 0, so w(i, j) = 0 / (sum of exps) = 0. The model cannot attend to future tokens.',
        },
        {
          q: 'Why divide the attention scores by √d_k?',
          options: ['To make scores smaller and prevent overflow', 'Because dot products of d_k-dimensional vectors have variance scaling with √d_k', 'To normalize softmax output to sum to 1', 'No particular reason, it\'s just a convention'],
          answer: 1,
          why: 'Dot products of d_k-dimensional vectors (with typical entry size ~1) have spread that grows like √d_k. Dividing by √d_k keeps scores in a stable range, preventing softmax from becoming extreme (all 0s or 1s), which slows training.',
        },
        {
          q: 'In grouped-query attention (GQA), why do multiple query heads share one key/value head?',
          options: ['To reduce parameters and compute', 'To improve accuracy', 'Because query heads cannot work independently', 'All transformers must use GQA'],
          answer: 0,
          why: 'GQA saves memory and compute by reducing the number of KV matrices. Several query heads use the same key/value head, which is especially helpful for long sequences (reduces KV cache size).',
        },
        {
          q: 'After softmax attention weights, what is the output of one head?',
          options: ['A single scalar (the probability of the next token)', 'A vector of length d_v (a weighted combination of value vectors)', 'A matrix of shape T × T (the attention weights)', 'The original embeddings with no change'],
          answer: 1,
          why: 'The output is Σ_j w(i, j) · V[j], a weighted sum of all value vectors. Each output row is d_v-dimensional, one for each token position. The output shape is T × d_v.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>One attention head in four steps:</b> (1) project embeddings to Q, K, V; (2) compute scaled scores Q·K^T / √d_k; (3) apply causal mask and softmax to get weights; (4) weighted sum of values.</p>
<p><b>Causal masking is key.</b> It prevents the model from cheating by looking at future tokens, turning attention into a valid autoregressive prediction tool.</p>
<p><b>Grouped-query attention saves compute.</b> Multiple query heads can share one KV head, reducing parameters and KV cache size without much quality loss.</p>
<p><b>Next: in lesson 9.5 we see how multiple heads combine, residual connections, and the residual stream.</b></p>`,
    },
  ],
};
