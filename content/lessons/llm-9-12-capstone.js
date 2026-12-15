/* Lesson 9.12 — Capstone: trace one prediction end to end.
   X-ray numbers for "mars is a" come from js/llm engine runs in node (the same code the widget uses), formatted the way
   the widget formats them: IDs [0, 2, 3, 4]; layer-1 rms of "a" 0.7376; RoPE turns at position 3: 171.9° and 17.2°;
   attention row of "a": L1H1 0.02/0.39/0.42/0.16, L2H1 0.01/0.01/0.06/0.93, L2H2 0.02/0.11/0.80/0.06; logit(red) 13.723,
   next best 4.499; p(red) 0.9995; after appending "red": 4 rows reused, 1 computed. Model sizes: tiny model from
   assets/tiny-llm/model.json config, Qwen2.5-0.5B from its config.json (TRACK9 brief) and its weight count 494,032,768.
   The NumPy cell's 160 weights were trained by us with PyTorch (Adam, 3,000 steps) on two sentences and rounded to
   1 decimal; with the rounded weights the forward pass gives "red" after "mars is a" and "blue" after "earth is a",
   checked in Python (probabilities 1.000 to 3 decimals). */
export default {
  id: 'llm-9-12-capstone',
  title: 'Capstone: trace one prediction end to end',
  minutes: 25,
  seo: {
    description: 'Trace one LLM forward pass end to end in a real tiny transformer: tokens, embeddings, attention, MLP, logits and sampling, then code the whole pass in NumPy.',
    teaches: ['The complete forward pass of a decoder-only transformer', 'Reading real numbers at every stage of a transformer', 'Counting the numbers produced at each stage', 'Coding a full tiny forward pass in NumPy'],
  },
  summary: 'Everything in this track, in one run. You will follow the prompt “mars is a” through all 19 stages of a real tiny transformer, read its actual numbers, connect each stage to the lesson that taught it, and then write a complete forward pass in NumPy that predicts the next word.',
  objectives: [
    'walk one prompt through every stage of a transformer and read its real numbers',
    'name the lesson and the idea behind each stage',
    'count how many numbers each stage produces for a given model and prompt',
    'write a complete tiny forward pass (embedding → attention → MLP → logits → softmax) in NumPy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>One prompt, all the way through</h2>
<p>A mechanic who has taken an engine apart piece by piece still needs to see it run as a whole once. That is this lesson. The X-ray below is the full tool, with all 19 stages (it also has its own page). Its prompt is “mars is a”, and its answer will be “red”.</p>
<p><b>How to use it:</b> press <b>Next →</b> (or use the arrow keys) to move one stage at a time. Keep the selected word on the last word, “a”, unless a question says otherwise. Turn on <b>show numbers</b> when you want the exact values in the colour strips. The questions after the X-ray ask about the numbers you will see.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'tokens', height: 640, alt: 'The full LLM X-ray: the prompt “mars is a” passes through 19 stages of a real 1,768-weight transformer, from tokens and embeddings through attention, the MLP and the logits to the predicted next word “red”.' },
      caption: 'Walk all 19 stages for “mars is a”. Check each answer below against what the X-ray shows. At stage 19, press “Generate until &lt;eos&gt;” to finish the sentence.',
    },
    {
      type: 'quiz',
      title: 'Read the X-ray',
      questions: [
        {
          q: 'Stage 1. What are the token IDs of “mars is a”?',
          options: ['[2, 3, 4]', '[0, 2, 3, 4]', '[1, 2, 3, 4]', '[0, 1, 2, 3]'],
          answer: 1,
          why: 'The start token &lt;bos&gt; (ID 0) is put first, then mars = 2, is = 3, a = 4 from the fixed 24-word vocabulary (lesson 9.1).',
        },
        {
          q: 'Stage 3, layer 1, word “a”: the RMS of its vector is 0.7376. What does RMSNorm do to it?',
          options: ['Scales it up: dividing by 0.7376 makes its typical size 1, then the gains are applied', 'Scales it down to 0.7376', 'Leaves it unchanged because 0.7376 is close to 1', 'Changes its direction to point at the next word'],
          answer: 0,
          why: 'RMSNorm divides by the rms, so a vector with rms below 1 grows. The direction is kept; the learned gains then reweight each entry (lesson 9.5).',
        },
        {
          q: 'Stage 5 (RoPE), word “a” at position 3: pair 1 turns 171.9° and pair 2 turns 17.2°. Why?',
          options: ['The angles are learned for each word', 'They are random', 'Each pair turns by position × its frequency: 3 × 1 rad ≈ 171.9° and 3 × 0.1 rad ≈ 17.2°', 'They depend on the word “a” itself'],
          answer: 2,
          why: 'RoPE angles depend only on the position and the pair’s fixed frequency (1 and 0.1 radians per step in this model), never on the word (lesson 9.3).',
        },
        {
          q: 'Stage 8, layer 2, head 2: where does the word “a” put most of its attention?',
          options: ['On “a” itself', 'On “is” (0.80)', 'On &lt;bos&gt;', 'On “red”'],
          answer: 1,
          why: 'Its row is 0.02, 0.11, 0.80, 0.06. (Head 1 of the same layer puts 0.93 on “a” itself.) “red” cannot be read at all: the causal mask hides words that come later (lesson 9.4).',
        },
        {
          q: 'Stages 16 and 17: “red” has logit 13.723 and the next best words have about 4.5. Why is p(red) as high as 0.9995?',
          options: ['Softmax divides each logit by the sum of logits', 'Logits are probabilities already', 'The model was told the answer', 'Softmax uses e^logit: a gap of about 9.2 makes each rival about e^−9.2 ≈ 0.0001 times as likely'],
          answer: 3,
          why: 'Probabilities depend on differences between logits through the exponential (lesson 6.3). A gap of 9 is enormous: e^9.2 ≈ 10,000.',
        },
        {
          q: 'Stage 19: after appending “red”, the X-ray reports “reused 4, computed 1”. What does that mean?',
          options: ['The keys and values of the 4 earlier tokens came from the KV cache; only the new token’s row was computed in each layer', '4 words were removed from the prompt', 'The model ran 4 times', '4 heads were reused'],
          answer: 0,
          why: 'Thanks to the causal mask, earlier keys and values never change, so they are cached and reused (lesson 9.8).',
        },
      ],
    },
    {
      type: 'text',
      html: `
<h2>The map: every stage and where you learned it</h2>
<table>
  <thead><tr><th>Stages</th><th>What happens</th><th>Lessons</th></tr></thead>
  <tbody>
    <tr><td>1. Text → tokens</td><td>split the text, look up token IDs, add &lt;bos&gt;</td><td>9.1</td></tr>
    <tr><td>2. Embedding lookup</td><td>each ID picks one row of the embedding table</td><td>9.2, 8.1</td></tr>
    <tr><td>3. RMSNorm</td><td>rescale each vector to a steady size, apply gains</td><td>9.5 (8.3 for layer norm)</td></tr>
    <tr><td>4. Query, key, value</td><td>three matrix products per token (with GQA)</td><td>9.4, 3.2</td></tr>
    <tr><td>5. RoPE</td><td>rotate pairs of q and k by position</td><td>9.3</td></tr>
    <tr><td>6–9. Scores, mask, softmax, weighted sum</td><td>dot products, hide the future, weights, mix the values</td><td>9.4, 8.2, 2.4, 6.3</td></tr>
    <tr><td>10–11. Merge heads, residual add</td><td>output projection, add to the notebook</td><td>9.5</td></tr>
    <tr><td>12–13. SwiGLU MLP, residual add</td><td>expand, gate, shrink, add</td><td>9.6</td></tr>
    <tr><td>14. Layer 2</td><td>the same steps with new weights; the logit lens view</td><td>9.5, 9.11</td></tr>
    <tr><td>15–17. Final norm, logits, probabilities</td><td>dot product with every embedding row, then softmax</td><td>9.7, 9.11, 6.3</td></tr>
    <tr><td>18. Pick the next word</td><td>greedy, temperature, top-k, top-p</td><td>9.7</td></tr>
    <tr><td>19. Append and repeat</td><td>the generation loop with a KV cache</td><td>9.8</td></tr>
  </tbody>
</table>
<p>Two lessons sit outside the forward pass: the weights themselves came from <b>pretraining</b> (9.9), and a chat model adds a <b>template and fine-tuning</b> on top (9.10).</p>`,
    },
    {
      type: 'text',
      html: `
<h2>From tiny to real: same stages, bigger numbers</h2>
<p>Qwen2.5-0.5B runs exactly the same 19 stages. Only the sizes change (tiny model from its own file, Qwen from its configuration):</p>
<table>
  <thead><tr><th></th><th>tiny X-ray model</th><th>Qwen2.5-0.5B</th></tr></thead>
  <tbody>
    <tr><td>numbers per token vector (d)</td><td>8</td><td>896</td></tr>
    <tr><td>layers</td><td>2</td><td>24</td></tr>
    <tr><td>query heads / key-value heads</td><td>2 / 1</td><td>14 / 2</td></tr>
    <tr><td>head size</td><td>4</td><td>64</td></tr>
    <tr><td>MLP hidden size</td><td>24</td><td>4,864</td></tr>
    <tr><td>vocabulary</td><td>24 words</td><td>151,936 tokens</td></tr>
    <tr><td>weights</td><td>1,768</td><td>494,032,768</td></tr>
  </tbody>
</table>
<p>Counting how many numbers each stage produces is a good way to make the sizes concrete. For a prompt of T tokens: the embedding gives T × d numbers, each head’s attention table is T × T (with T(T + 1)/2 entries left after the mask), and every position ends with V logits.</p>`,
    },
    { type: 'practice', generator: 'llm-forward-shapes', count: 4, intro: 'Embedding: T × d. Head size: d ÷ heads. Unmasked weights per head: 1 + 2 + … + T. Logits: V per position.' },
    { type: 'practice', generator: 'softmax-compute', count: 2, intro: 'The last stage of every forward pass: turn logits into probabilities (lesson 6.3).' },
    {
      type: 'ai',
      html: `
<p>What you just traced is, stage for stage, what happens inside the chat assistants people use every day, for every single token they write. An answer of 500 tokens takes 500 forward passes, each one running all of these stages through every layer, with the KV cache making each step cheap.</p>
<p>That is also why the ideas in this course matter in practice: the cost of a model grows with d, the number of layers and the vocabulary; the KV cache grows with the context length; and every “knob” you can turn when you use a model (the system prompt, temperature, top-p) acts on one specific stage you now understand.</p>`,
    },
    {
      type: 'code',
      title: 'A complete forward pass in NumPy',
      intro: `<p>Here is a whole decoder-only transformer with one layer and one attention head: 8 words, vectors of 4 numbers, 160 weights. We trained it beforehand on two sentences, “mars is a red planet” and “earth is a blue planet”. To keep it short it leaves out RMSNorm and RoPE and uses a plain ReLU MLP instead of SwiGLU.</p>
<p><b>Task:</b> (1) in <span class="m">forward</span>, apply the causal mask to <span class="m">scores</span> (set every entry above the diagonal to <span class="m">-np.inf</span>, for example with <span class="m">np.triu(np.ones((T, T)), 1) &gt; 0</span>) and then <span class="m">softmax</span> each row; (2) compute the logits of the last position with the tied head, <span class="m">E @ x[-1]</span>, and turn them into probabilities with <span class="m">softmax</span>. Run it: “mars is a” should give “red” and “earth is a” should give “blue”.</p>`,
      code: `import numpy as np

vocab = ["<bos>", "mars", "earth", "is", "a", "red", "blue", "planet"]
stoi = {w: i for i, w in enumerate(vocab)}
d = 4

# Weights of a toy 1-layer model, trained beforehand on the two sentences
# "mars is a red planet" and "earth is a blue planet" (160 numbers, rounded to 1 decimal)
E = np.array([
    [-0.4, -1.0,  0.1,  0.1],
    [-0.1,  0.1,  0.1, -1.4],
    [ 0.4, -0.3,  0.7, -1.0],
    [-0.9,  1.2,  1.4, -0.4],
    [-1.0, -1.3,  0.9,  1.5],
    [-0.4, -1.2, -1.0,  1.7],
    [ 0.8, -1.2, -1.0,  0.5],
    [ 1.4,  1.0, -0.2,  0.4],
])
Wq = np.array([
    [-0.6, -0.4, -0.5, -0.2],
    [ 0.1,  0.8,  1.1,  1.1],
    [ 0.1,  0.7,  0.1,  0.4],
    [ 1.0,  1.1, -1.4, -1.6],
])
Wk = np.array([
    [ 0.2,  0.7,  0.4, -0.1],
    [ 0.3,  0.0,  0.8,  0.3],
    [-0.8,  0.0,  1.7,  2.7],
    [-1.2, -1.0,  0.6, -0.3],
])
Wv = np.array([
    [ 0.3,  0.1,  1.1,  0.3],
    [-1.4,  1.8, -0.9, -0.1],
    [-0.7, -1.3,  0.0, -0.4],
    [ 0.3,  1.0,  0.6,  0.3],
])
Wo = np.array([
    [ 0.1, -0.1, -0.9,  0.1],
    [ 0.9, -0.4,  1.0,  0.8],
    [ 0.6,  1.0, -1.6,  0.2],
    [ 0.2,  0.1, -0.3,  0.5],
])
W1 = np.array([
    [ 0.0, -0.2,  0.6, -0.4, -1.7, -1.0, -1.0,  0.8],
    [ 0.9,  0.6,  0.5,  0.8, -0.2, -1.0, -0.4,  0.1],
    [ 0.3, -1.6, -0.9,  0.3,  1.3, -0.5, -0.6, -0.5],
    [-1.4, -0.7,  1.6, -1.0,  0.4,  1.6,  1.4,  0.8],
])
W2 = np.array([
    [-1.2,  0.9,  0.7,  0.9],
    [ 0.6, -0.1,  1.3, -1.4],
    [ 0.9,  0.8, -0.1, -0.4],
    [-0.9,  0.0,  0.9,  0.4],
    [-0.7, -0.8, -0.4,  1.1],
    [ 0.8, -0.4, -1.1,  0.6],
    [ 1.0, -0.9, -1.5, -0.4],
    [ 0.2,  0.6,  0.3,  0.4],
])

def softmax(z):
    e = np.exp(z - z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

def forward(words):
    ids = [stoi["<bos>"]] + [stoi[w] for w in words.split()]
    T = len(ids)
    x = E[ids]                                   # 1. embedding lookup: (T, 4)
    q, k, v = x @ Wq, x @ Wk, x @ Wv             # 2. queries, keys, values
    scores = q @ k.T / np.sqrt(d)                # 3. scores: (T, T)
    # TODO 1: causal mask (no looking at later tokens), then softmax on each row
    weights = np.ones((T, T)) / T
    x = x + (weights @ v) @ Wo                   # 4. attention output, added to the residual stream
    x = x + np.maximum(0, x @ W1) @ W2           # 5. MLP (ReLU), added to the residual stream
    # TODO 2: logits of the LAST position = its vector times every row of E (tied head), then softmax
    probs = np.ones(len(vocab)) / len(vocab)
    return weights, probs

for prompt in ["mars is a", "earth is a"]:
    weights, probs = forward(prompt)
    k = int(np.argmax(probs))
    print(f"{prompt!r:14} -> {vocab[k]!r} ({probs[k]:.3f})")
    print("   attention of the last word:", np.round(weights[-1], 2))
`,
      check: `import numpy as _np
def _ref(words):
    ids = [0] + [stoi[w] for w in words.split()]
    T = len(ids); x = E[ids]
    s = (x @ Wq) @ (x @ Wk).T / _np.sqrt(d)
    s = _np.where(_np.tril(_np.ones((T, T))) > 0, s, -_np.inf)
    w = _np.exp(s - s.max(axis=1, keepdims=True)); w = w / w.sum(axis=1, keepdims=True)
    x = x + (w @ (x @ Wv)) @ Wo
    x = x + _np.maximum(0, x @ W1) @ W2
    z = E @ x[-1]
    p = _np.exp(z - z.max())
    return w, p / p.sum()
for _pr in ["mars is a", "earth is a", "mars is", "earth is a blue"]:
    _w, _p = forward(_pr)
    _rw, _rp = _ref(_pr)
    _w = _np.asarray(_w, dtype=float); _p = _np.asarray(_p, dtype=float)
    assert _w.shape == _rw.shape, f"weights should have shape {_rw.shape} for {_pr!r}."
    assert _np.allclose(_np.triu(_w, 1), 0, atol=1e-9), f"For {_pr!r} some words still look at LATER words. Set scores above the diagonal to -np.inf before the softmax (np.triu or np.tril helps)."
    assert _np.allclose(_w.sum(axis=1), 1, atol=1e-6), "Each row of attention weights must add up to 1: use softmax(scores) after the mask."
    assert _np.allclose(_w, _rw, atol=1e-6), f"The attention weights for {_pr!r} are not right yet: mask first, then softmax(scores)."
    assert _p.shape == (len(vocab),), "probs should have one entry per vocabulary word (8)."
    assert _np.allclose(_p, _rp, atol=1e-6), f"The next-word probabilities for {_pr!r} are not right yet: logits = E @ x[-1] (or x[-1] @ E.T), then softmax."
print("Correct: your forward pass gives 'mars is a' -> 'red' and 'earth is a' -> 'blue'. The word 'a' looks back differently in the two prompts: that is how the subject reaches the last position.")
`,
    },
    {
      type: 'text',
      html: `
<p>Look at the attention printout of the solved model. The word “a” reads almost only “mars” (0.91) in the first prompt, but mostly &lt;bos&gt; (0.93) in the second. The two rows are completely different, and that difference is what reaches the last position and tips the logits towards “red” or “blue”. With only one head and 160 weights the model can only memorise these two sentences, but every step it takes is a real transformer step.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Where to go next</h2>
<ul>
  <li><b>Build it in PyTorch.</b> Lesson 8.5, <a href="../next-steps-pytorch-colab/">Next steps: PyTorch and Colab</a>, shows how your NumPy code maps to PyTorch and how to run it on a free GPU. Andrej Karpathy’s open-source <a href="https://github.com/karpathy/nanoGPT">nanoGPT</a> is a compact, readable next step for training a small GPT yourself.</li>
  <li><b>Experiment with the tools.</b> The full <a href="../../llm-xray/">LLM X-ray</a> accepts your own prompts from its 24 words, and the <a href="../../logit-lens/">logit lens</a> and <a href="../../llm-sampling-playground/">sampling playground</a> use real Qwen2.5 data.</li>
  <li><b>Review in one sitting.</b> The <a href="../../learn-llms-in-60-minutes/">LLMs in 60 minutes</a> path and the <a href="../../glossary/">glossary</a> collect every idea from this track.</li>
</ul>`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Which stage is the only place where information moves between different token positions?',
          options: ['The MLP', 'RMSNorm', 'Attention (scores, softmax and the weighted sum of values)', 'The embedding lookup'],
          answer: 2,
          why: 'Norms, MLPs and the embedding work on each token on its own. Only attention lets one position read from others, which is how “mars” can influence the prediction made at “a”.',
        },
        {
          q: 'Why does every stage keep vectors at the same size d (8 in the tiny model, 896 in Qwen2.5-0.5B)?',
          options: ['To save memory', 'Because each layer adds its result to the residual stream, and adding needs equal sizes; this also lets layers be stacked', 'Because softmax needs it', 'It is a coincidence'],
          answer: 1,
          why: 'x ← x + Δ only works if Δ has the same shape as x. Keeping d fixed is what makes the residual stream and deep stacks possible.',
        },
        {
          q: 'The tiny model and Qwen2.5-0.5B both run the same stages. What mostly explains the huge difference in ability?',
          options: ['Scale: far more weights, layers and training data, plus fine-tuning for chat', 'Qwen uses a different kind of maths', 'Qwen does not use attention', 'The tiny model has no softmax'],
          answer: 0,
          why: 'The recipe is the same; the sizes (494 million vs 1,768 weights, 24 vs 2 layers) and the training data differ enormously (lessons 9.9 and 9.10).',
        },
        {
          q: 'In your NumPy forward pass, what goes wrong if you forget the causal mask?',
          options: ['Nothing; the mask only saves time', 'The embedding lookup fails', 'The probabilities would not add up to 1', 'Earlier positions could read later tokens, so during training they would see the answer they are supposed to predict'],
          answer: 3,
          why: 'Without the mask, the position that must predict “red” could read “red” itself during training. The mask keeps every prediction honest, which is what makes training on all positions at once valid.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A forward pass is a fixed pipeline: <b>tokens → embeddings → (norm → attention → add → norm → MLP → add) × layers → final norm → logits → softmax → pick</b>.</p>
<p>In the tiny model, “mars is a” ends with logit 13.723 for “red” and probability 0.9995; generation then continues with the KV cache.</p>
<p>A real LLM runs the same stages with far larger sizes, weights learned by pretraining (9.9), and a chat format on top (9.10).</p>
<p>You can now code the whole pass yourself. Next: lesson 8.5 and nanoGPT to train one at a larger scale.</p>`,
    },
  ],
};
