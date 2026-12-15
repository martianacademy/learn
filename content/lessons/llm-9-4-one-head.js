/* Lesson 9.4 — One attention head, step by step. All numbers come from the tiny model (js/llm/tiny-transformer.js,
   prompt "mars is a", layer 1, head 1); Qwen2.5-0.5B shapes from its config.json and the q/k/v tensor shapes in
   model.safetensors. Every number was recomputed (see the author's report). */
export default {
  id: 'llm-9-4-one-head',
  title: 'One attention head, step by step',
  minutes: 25,
  seo: {
    description: 'Follow one attention head through a real tiny transformer: queries, keys and values, scaled scores, the causal mask, softmax weights and the weighted sum.',
    teaches: ['Query, key and value projections per head', 'Scaled dot-product scores q·k / √d', 'The causal mask', 'Softmax attention weights and the weighted sum of values', 'Grouped-query attention (GQA)'],
  },
  summary: 'In 8.2 you computed attention by hand on toy numbers. Now follow one real head of the tiny X-ray model on "mars is a": every word makes a query, a key and a value, the queries are compared with the keys, the future is masked out, softmax turns scores into weights, and the weights mix the values. Every number on this page is the model\'s own.',
  objectives: [
    'describe what the query, key and value of a word are and how they are computed',
    'compute a scaled attention score q·k / √d and explain the scaling',
    'apply the causal mask and softmax to get attention weights',
    'compute a head\'s output as the weighted sum of value vectors, and explain grouped-query attention',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A question, labels and contents</h2>
<p>Picture a library. You come with a <b>question</b>. Every book has a <b>label</b> on its spine and <b>contents</b> inside. You compare your question with every label, and you read most from the books whose labels match best.</p>
<p>An attention head does this for every word. Each word makes three vectors from its own normalised vector <span class="m">n</span> (RMSNorm, see 9.5):</p>
<ul>
  <li>a <b>query</b> <span class="m">q = n · W_q</span>: what this word is looking for;</li>
  <li>a <b>key</b> <span class="m">k = n · W_k</span>: the label it shows to others;</li>
  <li>a <b>value</b> <span class="m">v = n · W_v</span>: the contents it passes on if chosen.</li>
</ul>
<p>W_q, W_k and W_v are learned matrices. In the tiny model, n has 8 numbers and each head works with 4: its query, key and value each have 4 numbers. The query and key are then turned by RoPE (9.3) so that they carry the word's position.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'qkv', focus: true, alt: 'Query, key and value stage of the LLM X-ray: for each word of “mars is a”, its query for the chosen head and its shared key and value, with one query number worked out as a dot product.' },
      caption: 'The queries, keys and values of all four tokens in layer 1. Switch between head 1 and head 2: the queries change, but the keys and values stay the same. That sharing is explained at the end of this lesson.',
    },
    {
      type: 'text',
      html: `
<h2>Step 1: scores</h2>
<p>Each word compares its query with the key of every word by a dot product, then divides by <span class="m">√d</span>, the square root of the head size. For the tiny model <span class="m">√4 = 2</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'score(i, j) = qᵢ · kⱼ / √d',
      caption: 'scaled dot-product score',
      explain: [
        ['qᵢ', 'query of word i, the word that is looking (after RoPE)'],
        ['kⱼ', 'key of word j, the word being looked at (after RoPE)'],
        ['√d', 'square root of the head size: 2 in the tiny model, 8 in Qwen2.5-0.5B (head size 64)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Why divide? A dot product adds d products. If the numbers are of size about 1, the sum typically grows like √d. Without the division, large heads would produce huge scores, and softmax would put almost all weight on one word, which makes training slow. Dividing by √d keeps scores in the same range for any head size.</p>
<p><b>Real numbers.</b> For the last word "a", head 1, layer 1, the scaled scores are:</p>
<table>
  <thead><tr><th>"a" looks at</th><th>&lt;bos&gt;</th><th>mars</th><th>is</th><th>a</th></tr></thead>
  <tbody><tr><th>score</th><td>−3.086</td><td>−0.320</td><td>−0.253</td><td>−1.233</td></tr></tbody>
</table>`,
    },
    { type: 'practice', generator: 'attention-score', level: 3, count: 2, title: 'Scaled scores', intro: 'Dot product of query and key, then divide by √d.' },
    {
      type: 'text',
      html: `
<h2>Step 2: the causal mask</h2>
<p>A language model learns to predict the <b>next</b> word, so no word may look at words that come after it. Otherwise, during training it could simply read the answer. The <b>causal mask</b> sets every score where j comes after i to −∞ before softmax. Then <span class="m">e<sup>−∞</sup> = 0</span>, so those words get weight exactly 0.</p>
<p>Look at the row of "mars" (position 1). Its raw scores are −1.292 for &lt;bos&gt;, −1.006 for itself, 1.313 for "is" and −1.561 for "a". The highest one, for "is", is a future word, so the mask removes it. Only &lt;bos&gt; and "mars" remain.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'mask', focus: true, alt: 'Causal mask stage of the LLM X-ray: the table of attention scores with every entry above the diagonal replaced by minus infinity.' },
      caption: 'The scores after the mask: everything above the diagonal is −∞. In the row of “mars”, only −1.29 (&lt;bos&gt;) and −1.01 (itself) are left; the raw 1.31 for “is” has become −∞. Switch to head 2 to see a different set of scores.',
    },
    {
      type: 'text',
      html: `
<h2>Step 3: softmax turns scores into weights</h2>
<p>Softmax (6.3) is applied to each row: raise e to every score and divide by the row's total. The weights are positive and add up to 1. For "a":</p>
<table>
  <thead><tr><th>"a" looks at</th><th>&lt;bos&gt;</th><th>mars</th><th>is</th><th>a</th></tr></thead>
  <tbody>
    <tr><th>score</th><td>−3.086</td><td>−0.320</td><td>−0.253</td><td>−1.233</td></tr>
    <tr><th>weight</th><td>0.025</td><td>0.395</td><td>0.422</td><td>0.158</td></tr>
  </tbody>
</table>
<p>"a" splits its attention mainly between "mars" (39.5%) and "is" (42.2%). The scores −0.320 and −0.253 are close, so their weights are close too. For "mars", softmax of its two remaining scores (−1.292 and −1.006) gives 0.429 and 0.571.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'attention', focus: true, alt: 'Attention weights stage of the LLM X-ray: a heatmap of softmax weights where each row adds up to 1 and masked entries are 0, with the softmax worked out for the chosen word.' },
      caption: 'The attention weights as a heatmap: each row adds up to 1, and the masked corner is all zeros. The working for the chosen word shows each e^score divided by the row total.',
    },
    { type: 'practice', generator: 'attention-softmax', level: 3, count: 2, title: 'Causal softmax', intro: 'Leave out the masked (future) words, then softmax the scores that remain.' },
    {
      type: 'text',
      html: `
<h2>Step 4: the weighted sum of values</h2>
<p>The head's output for a word is the average of all value vectors, weighted by its attention weights:</p>`,
    },
    {
      type: 'math',
      formula: 'oᵢ = Σⱼ weight(i, j) · vⱼ',
      caption: 'output of one head for word i',
      explain: [
        ['weight(i, j)', 'how much word i attends to word j (0 for future words)'],
        ['vⱼ', 'value vector of word j (4 numbers in the tiny model)'],
        ['oᵢ', 'the head\'s output for word i, also 4 numbers'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For "a" this gives <span class="m">o = (0.313, −0.788, −0.528, 1.008)</span>, mostly a mix of the values of "mars" and "is". This is how information moves between words: "a" now carries a blend of what "mars" and "is" offered.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'weighted', focus: true, values: true, alt: 'Weighted-sum stage of the LLM X-ray: each value vector times its attention weight, and their sum, the head output for the chosen word.' },
      caption: 'Each value vector scaled by its weight; the scaled rows add up to the output o. For “a”, check that the rows for “mars” and “is” contribute most.',
    },
    { type: 'practice', generator: 'llm-attention-output', count: 3, intro: 'Multiply each value by its weight and add. At level 3, use only the row of the word asked about.' },
    {
      type: 'text',
      html: `
<h2>Grouped-query attention</h2>
<p>You may have noticed that heads 1 and 2 of the tiny model have different queries but the <b>same</b> keys and values. This is <b>grouped-query attention</b> (GQA): several query heads share one key/value head. With the same keys, head 2 still gets different weights for "a" (0.033, 0.265, 0.465, 0.237) because its queries differ.</p>
<p>Qwen2.5-0.5B does the same at a larger scale. Each layer has 14 query heads of 64 numbers but only 2 key/value heads, so W_q maps 896 numbers to 14 × 64 = 896, while W_k and W_v each map 896 numbers to only 2 × 64 = 128. Each group of 7 query heads shares one key/value head. Fewer keys and values means fewer weights and, more importantly, a smaller KV cache when the model generates text (lesson 9.8).</p>`,
    },
    {
      type: 'ai',
      html: `
<p>This head is the only place in a transformer where words exchange information. Everything a word knows about the other words in the prompt arrives through weighted sums like the one above.</p>
<p>Real models run many heads side by side: Qwen2.5-0.5B has 14 query heads in each of its 24 layers. Different heads learn different patterns, such as attending to the previous word or to an earlier mention of the same name. Lesson 9.5 shows how their outputs are merged and added back into the word's vector, and 9.11 shows how researchers look at real attention patterns.</p>`,
    },
    {
      type: 'code',
      title: 'One causal attention head in NumPy',
      intro: `<p>The cell has 4 tokens with queries, keys and values of 4 numbers (made-up numbers, already after RoPE). Build the head yourself.</p>
<p><b>Task:</b> finish <span class="m">attention(Q, K, V)</span>: (1) <span class="m">scores = Q @ K.T / np.sqrt(d)</span>; (2) mask the future with <span class="m">n = Q.shape[0]</span> and <span class="m">scores[np.triu(np.ones((n, n), dtype=bool), k=1)] = -np.inf</span>; (3) softmax each row (subtract the row maximum, exponentiate, divide by the row sum); (4) <span class="m">out = weights @ V</span>. Expected: the first row of weights is <span class="m">[1. 0. 0. 0.]</span> and every row adds up to 1.</p>`,
      code: `import numpy as np

T, d = 4, 4
Q = np.array([[ 0.5,  0.2, -0.1,  0.3],
              [ 0.1,  0.8,  0.2, -0.3],
              [ 0.3, -0.5,  0.6,  0.1],
              [-0.2,  0.4,  0.9,  0.5]])
K = np.array([[ 0.4,  0.1,  0.0,  0.2],
              [ 0.2,  0.7,  0.3,  0.0],
              [ 0.1, -0.4,  0.5,  0.2],
              [-0.3,  0.2,  0.8,  0.6]])
V = np.array([[ 1.0,  0.0,  0.0,  0.1],
              [ 0.0,  1.0,  0.1,  0.0],
              [ 0.1,  0.1,  1.0,  0.0],
              [ 0.0,  0.2,  0.0,  1.0]])

def attention(Q, K, V):
    # TODO 1-4: scores, causal mask, softmax per row, weighted sum
    n = Q.shape[0]                       # number of tokens
    weights = np.full((n, n), 1 / n)     # wrong: everyone looks at everyone equally
    out = weights @ V
    return weights, out

weights, out = attention(Q, K, V)
print("weights =\\n", np.round(weights, 3))
print("output of the last token:", np.round(out[-1], 3))
`,
      check: `import numpy as _np
def _ref(Q, K, V):
    n, dd = Q.shape
    W = _np.zeros((n, n))
    for i in range(n):
        s = _np.array([Q[i] @ K[j] / _np.sqrt(dd) for j in range(i + 1)])
        e = _np.exp(s - s.max())
        W[i, :i + 1] = e / e.sum()
    return W, W @ V
_w, _o = attention(Q, K, V)
_rw, _ro = _ref(Q, K, V)
assert _np.allclose(_np.triu(_w, 1), 0), "Future words must get weight 0: everything above the diagonal should be 0 (causal mask)."
assert _np.allclose(_w.sum(axis=1), 1), "Every row of weights should add up to 1 (softmax per row)."
assert _np.allclose(_w, _rw, atol=1e-9), f"The weights should match scaled, masked softmax. Expected row 3 about {_np.round(_rw[3], 3)}, got {_np.round(_w[3], 3)}. Did you divide by np.sqrt(d)?"
assert _np.allclose(_o, _ro, atol=1e-9), "out should be weights @ V."
_Q2 = _np.random.default_rng(3).normal(0, 1, (3, 4)); _K2 = _np.random.default_rng(4).normal(0, 1, (3, 4)); _V2 = _np.random.default_rng(5).normal(0, 1, (3, 4))
assert _np.allclose(attention(_Q2, _K2, _V2)[1], _ref(_Q2, _K2, _V2)[1], atol=1e-9), "Your head must work for other inputs too (use Q.shape instead of the fixed T)."
print("Correct: your causal head matches. Weights of the last token:", _np.round(_w[-1], 3))`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is the role of a word\'s <b>key</b>?',
          options: ['It is what the word is looking for', 'It is the label other words compare their queries with', 'It is the information the word passes on', 'It is the word\'s position'],
          answer: 1,
          why: 'Queries are compared with keys to get scores. The value is what gets passed on, and the query is what the word itself is looking for. Position is added by rotating queries and keys (RoPE).',
        },
        {
          q: 'Why are scores divided by √d?',
          options: ['To make all scores positive', 'So that the weights add up to 1', 'Because a sum of d products typically grows like √d; dividing keeps scores in the same range for any head size', 'To apply the causal mask'],
          answer: 2,
          why: 'Without the division, larger heads would give larger scores, and softmax would become too sharp. Making weights add up to 1 is the job of softmax, not of the scaling.',
        },
        {
          q: 'In "mars is a", the raw score of "mars" for "is" is the highest in its row (1.313). What weight does "mars" give to "is"?',
          options: ['0, because "is" comes after "mars" and is masked', 'The largest weight in its row', 'About 0.5', '1'],
          answer: 0,
          why: 'The causal mask replaces every score for a later word with −∞ before softmax, so its weight is exactly 0, however high the raw score was.',
        },
        {
          q: 'Qwen2.5-0.5B has 14 query heads but only 2 key/value heads per layer. What does that save?',
          options: ['Nothing; it only changes the names of the heads', 'The softmax step', 'The output projection', 'Weights for keys and values, and memory in the KV cache'],
          answer: 3,
          why: 'With grouped-query attention, W_k and W_v produce 2 × 64 = 128 numbers instead of 896, and the model stores far fewer keys and values while generating (9.8). Softmax and the output projection are still needed.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>Each word makes a <b>query</b>, a <b>key</b> and a <b>value</b> from its normalised vector; queries and keys are turned by RoPE.</p>
<p><b>Scores</b> <span class="m">q·k / √d</span> compare every query with every key; the <b>causal mask</b> removes later words; <b>softmax</b> turns each row into weights that add up to 1.</p>
<p>The <b>output</b> is the weighted sum of values: for "a", mostly a mix of "mars" (0.395) and "is" (0.422).</p>
<p><b>GQA</b>: several query heads share one key/value head (Qwen2.5-0.5B: 14 query heads, 2 key/value heads).</p>
<p>Next: 9.5 — many heads together, and the residual stream they write into. Every stage is also in the full <a href="../../llm-xray/">LLM X-ray</a>.</p>`,
    },
  ],
};
