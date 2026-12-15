/* Lesson 9.6 — The MLP: where knowledge lives. Tiny-model numbers from js/llm/tiny-transformer.js / model.json;
   Qwen2.5-0.5B-Instruct parameter counts from its config.json and the tensor shapes in model.safetensors
   (total 494,032,768). Every number was recomputed with node / python (see the author's report). */
export default {
  id: 'llm-9-6-mlp',
  title: 'The MLP: where knowledge lives',
  minutes: 20,
  seo: {
    description: 'How the transformer MLP (feed-forward layer) works: SwiGLU gate and up projections, SiLU, expand-then-shrink shapes, and why MLPs hold most LLM parameters.',
    teaches: ['The per-token feed-forward MLP in a transformer', 'SwiGLU: gate, up and down projections with SiLU', 'Expand-then-shrink MLP shapes', 'Counting MLP parameters in a real LLM'],
  },
  summary: 'After attention has moved information between tokens, every token goes through the same small network on its own: the MLP. Modern LLMs use the SwiGLU version, which widens the vector, lets one copy gate the other, and shrinks it back. These MLPs hold most of a model\'s weights, and research suggests many stored facts live there.',
  objectives: [
    'explain why the MLP works on each token separately and what attention does instead',
    'compute one SwiGLU hidden unit: SiLU(gate) · up',
    'describe the expand-then-shrink shapes (8 → 24 → 8 in the tiny model, 896 → 4864 → 896 in Qwen2.5-0.5B)',
    'count the weights of a SwiGLU MLP and its share of a real model',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A meeting, then desk work</h2>
<p>Think of a team meeting followed by quiet desk work. In the meeting, people exchange information. Back at their desks, each person works alone with what they now know, using their own experience.</p>
<p>A transformer layer has the same two phases. <b>Attention</b> is the meeting: it moves information between tokens (9.4 and 9.5). The <b>MLP</b> is the desk work: each token's vector is processed on its own, and no token looks at another. The MLP is also called the <b>feed-forward network</b> (FFN).</p>
<p>"On its own" has a precise meaning. Every token of every prompt goes through the <b>same</b> MLP weights of that layer, one token at a time. If you change the word before "a", the MLP's work on "a" changes only because attention has already changed what "a" carries.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>SwiGLU: a gate and a value</h2>
<p>In 8.3 you built an MLP with ReLU: widen, apply ReLU, shrink. Llama, Qwen and many other recent LLMs use a variant called <b>SwiGLU</b>. It widens the normalised vector <span class="m">n</span> <b>twice</b>, with two different matrices:</p>
<ul>
  <li><b>gate</b> = <span class="m">n · W_gate</span>, then passed through SiLU (below). It decides how open each hidden unit is.</li>
  <li><b>up</b> = <span class="m">n · W_up</span>. This is the value that the gate lets through.</li>
</ul>
<p>The two are multiplied number by number, and a third matrix <span class="m">W_down</span> shrinks the result back to the model width. That is Δ_mlp, the note the MLP adds to the residual stream.</p>`,
    },
    {
      type: 'math',
      formula: 'h = SiLU(n · W_gate) ⊙ (n · W_up) &nbsp;&nbsp;→&nbsp;&nbsp; Δ_mlp = h · W_down',
      caption: 'a SwiGLU MLP for one token (no biases)',
      explain: [
        ['n', 'the token vector after RMSNorm (9.5): d numbers'],
        ['W_gate, W_up', 'two learned d × f matrices; f, the hidden size, is larger than d'],
        ['SiLU(z)', 'z / (1 + e<sup>−z</sup>), applied to every gate number'],
        ['⊙', 'multiply number by number: hidden unit k is gate<sub>k</sub> · up<sub>k</sub>'],
        ['W_down', 'a learned f × d matrix that shrinks h back to d numbers'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>SiLU</b> ("sigmoid linear unit") is <span class="m">SiLU(z) = z · σ(z)</span>, where σ is the sigmoid from 7.4. It behaves like a soft ReLU:</p>
<ul>
  <li>a large positive z passes almost unchanged: SiLU(3) = 3 / (1 + e<sup>−3</sup>) ≈ <b>2.86</b>;</li>
  <li>z = 0 gives 0;</li>
  <li>a negative z gives a small negative number: SiLU(−2) = −2 / (1 + e<sup>2</sup>) ≈ <b>−0.24</b>. The gate is nearly closed.</li>
</ul>
<p><b>Example.</b> One hidden unit has gate value 2 and up value 1.5 (toy numbers). SiLU(2) = 2 / (1 + e<sup>−2</sup>) ≈ 1.76, so the unit outputs 1.76 · 1.5 ≈ <b>2.64</b>. With gate value −2 the same up value would give only −0.24 · 1.5 ≈ −0.36.</p>`,
    },
    { type: 'practice', generator: 'llm-swiglu-unit', count: 3, intro: 'SiLU(z) = z / (1 + e^(−z)). Work out the gate first, then multiply by the up value.' },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'mlp', focus: true, alt: 'SwiGLU MLP stage of the LLM X-ray: for the chosen word, the 24 hidden units as gate after SiLU, up, and their product, the strongest units worked out, and the 8-number output Δ_mlp.' },
      caption: 'The real tiny model, word “a”, layer 1. The bar chart shows all 24 hidden units: the gate after SiLU (top), the up value (middle) and their product (bottom). Find units where a large up value is cancelled by a closed gate. Then switch word or layer.',
    },
    {
      type: 'text',
      html: `
<h2>Expand, then shrink</h2>
<p>The MLP first <b>widens</b> each vector and then <b>shrinks</b> it back. The wide middle gives the network many hidden units, each able to respond to its own pattern in the input. The shrink step lets the output fit back into the residual stream.</p>
<table>
  <thead><tr><th></th><th>model width d</th><th>hidden size f</th><th>f / d</th></tr></thead>
  <tbody>
    <tr><td>tiny X-ray model</td><td>8</td><td>24</td><td>3</td></tr>
    <tr><td>Qwen2.5-0.5B</td><td>896</td><td>4,864</td><td>about 5.4</td></tr>
  </tbody>
</table>
<p>Counting weights is now simple multiplication. A SwiGLU MLP has three matrices of the same size, d × f, and no biases in these models:</p>`,
    },
    {
      type: 'math',
      formula: 'MLP weights per layer = 3 · d · f',
      explain: [
        ['3', 'W_gate, W_up and W_down'],
        ['d · f', 'the size of each one: d × f for gate and up, f × d for down'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Tiny model:</b> 3 · 8 · 24 = 576 per layer, and with 2 layers 1,152. The whole model has 1,768 weights, so the MLPs hold 1,152 / 1,768 ≈ <b>65%</b> of them.</p>
<p><b>Qwen2.5-0.5B:</b> 3 · 896 · 4,864 = 13,074,432 per layer, and with 24 layers <b>313,786,368</b>. The model has 494,032,768 weights in total (counted from its weight file), so the MLPs hold about <b>63.5%</b>. For comparison, its attention weights (all four projections plus their small biases) add up to 44,067,840 (about 8.9%), and the embedding table 136,134,656 (about 27.6%). Leaving out the embedding table, the MLPs hold about 88% of the rest.</p>`,
    },
    { type: 'practice', generator: 'llm-swiglu-params', count: 3, intro: 'Three matrices of size d × hidden size, then times the number of layers. Type large answers without commas.' },
    {
      type: 'text',
      html: `
<h2>Where knowledge lives (a useful picture)</h2>
<p>A model that completes "The capital of France is" with "Paris" must have that fact stored somewhere in its weights. Research on trained transformers suggests that the MLP layers store a large share of such facts. One way to picture it:</p>
<ul>
  <li>each hidden unit's <b>gate and up columns</b> act like a pattern detector: the unit switches on when the token's vector matches a certain direction;</li>
  <li>the matching <b>row of W_down</b> is what that unit writes into the residual stream when it is on.</li>
</ul>
<p>So an MLP can work like a huge table of "if the stream looks like this, add that". Keep this as a picture, not a law. Facts are spread across many units and layers, attention helps move the right information into place first, and nobody can point to one neuron that "is" Paris. Lesson 9.11 shows tools researchers use to look inside.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Because MLPs hold most of the weights, they also do most of the multiplications for each token, at least for short texts (attention's share grows with the length of the text). In Qwen2.5-0.5B, every generated token passes through 24 MLPs with 13,074,432 weights each.</p>
<p>This is why many larger models use a <b>mixture of experts</b> (MoE): instead of one big MLP per layer, they have many smaller "expert" MLPs and a small router that sends each token to only a few of them. The model can then store more in its MLP weights while each token still uses only part of them. The SwiGLU unit you computed above is the building block either way.</p>`,
    },
    {
      type: 'code',
      title: 'A SwiGLU MLP in NumPy',
      intro: `<p>The cell builds an MLP with the tiny model's shapes (8 → 24 → 8) and random weights (no training), and applies it to 3 token vectors at once. Each row is a token; the MLP treats every row on its own.</p>
<p><b>Task:</b> finish <span class="m">swiglu(n)</span>: compute <span class="m">silu(n @ W_gate) * (n @ W_up)</span>, then multiply by <span class="m">W_down</span>. Then set <span class="m">n_params</span> to the number of weights in the three matrices (use their <span class="m">.size</span>). Expected: <span class="m">n_params = 576</span>.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
d, f = 8, 24                                  # model width, hidden size (tiny X-ray model)
W_gate = rng.normal(0, 0.4, (d, f))
W_up   = rng.normal(0, 0.4, (d, f))
W_down = rng.normal(0, 0.4, (f, d))

def silu(z):
    return z / (1 + np.exp(-z))

def swiglu(n):
    # TODO: gate = silu(n @ W_gate), up = n @ W_up, h = gate * up, return h @ W_down
    return np.zeros(n.shape[:-1] + (d,))

N = rng.normal(0, 1, (3, d))                  # 3 normalised token vectors, one per row
out = swiglu(N)
print("output shape:", out.shape)
print("token 1 output:", np.round(out[0], 3))

n_params = 0   # TODO: count the weights of W_gate, W_up and W_down
print("MLP weights:", n_params)
print("Qwen2.5-0.5B, one layer:", 3 * 896 * 4864)
`,
      check: `import numpy as _np
_sig = lambda z: 0.5 * (1 + _np.tanh(z / 2))
def _ref(n):
    _g = n @ W_gate
    return ((_g * _sig(_g)) * (n @ W_up)) @ W_down
_X = _np.random.default_rng(5).normal(0, 1, (4, 8))
assert swiglu(_X).shape == (4, 8), f"swiglu should keep the model width: shape (4, 8), got {swiglu(_X).shape}."
assert _np.allclose(swiglu(_X), _ref(_X), atol=1e-9), "swiglu(n) should be (silu(n @ W_gate) * (n @ W_up)) @ W_down."
assert _np.allclose(swiglu(_X[1]), _ref(_X)[1], atol=1e-9), "Each token is processed on its own: swiglu of one row must equal that row of the batch result."
assert n_params == 576, f"n_params should be 3 · 8 · 24 = 576, got {n_params}. Add W_gate.size + W_up.size + W_down.size."
print("Correct: your SwiGLU MLP works on each token separately and has 576 weights.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What does the MLP do that attention does not?',
          options: ['It compares each token with the earlier tokens', 'It processes each token\'s vector on its own, with the same weights for every token', 'It picks the next word', 'It adds position information'],
          answer: 1,
          why: 'Attention moves information between tokens. The MLP works on one token vector at a time, with the same weights for every position. Picking the next word happens only at the very end, in the output head.',
        },
        {
          q: 'In SwiGLU, what is the job of <span class="m">SiLU(n · W_gate)</span>?',
          options: ['It decides how much of each up value passes through: a gate', 'It normalises the vector to size 1', 'It turns the vector into probabilities', 'It shrinks the vector back to the model width'],
          answer: 0,
          why: 'The gate is multiplied number by number with the up values. A strongly negative gate value makes SiLU close to 0, which nearly blocks that unit. Shrinking back is the job of W_down.',
        },
        {
          q: 'Qwen2.5-0.5B has d = 896, a hidden size of 4,864 and 24 layers. Roughly what share of its 494 million weights are in the MLPs?',
          options: ['About 9%', 'About 28%', 'About 50%', 'About 64%'],
          answer: 3,
          why: '3 · 896 · 4,864 · 24 = 313,786,368, and 313,786,368 / 494,032,768 ≈ 63.5%. About 9% is the attention share, and about 28% is the embedding table.',
        },
        {
          q: 'Which statement about "knowledge lives in the MLP" is the most accurate?',
          options: ['Each fact is stored in exactly one neuron', 'MLPs store nothing; all facts are in attention', 'Research suggests MLP layers store many facts, but facts are spread out and attention also plays a part', 'Facts are stored in the tokenizer'],
          answer: 2,
          why: 'Studies of trained transformers point to MLP layers as a main store of factual associations, but no single neuron holds a fact, and attention is needed to bring the right information to the right token.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>The MLP</b> processes each token separately with the same weights; attention is where tokens exchange information.</p>
<p><b>SwiGLU</b>: <span class="m">h = SiLU(n · W_gate) ⊙ (n · W_up)</span>, then <span class="m">Δ_mlp = h · W_down</span>. SiLU(z) = z / (1 + e<sup>−z</sup>) acts as a soft gate.</p>
<p><b>Expand, then shrink</b>: 8 → 24 → 8 in the tiny model, 896 → 4,864 → 896 in Qwen2.5-0.5B. Weights per layer: 3 · d · f.</p>
<p><b>MLPs hold most weights</b>: about 65% of the tiny model, about 63.5% of Qwen2.5-0.5B. Research suggests many facts are stored there.</p>
<p>Next: 9.7 — the model has a score for every word. How does it actually pick one?</p>`,
    },
  ],
};
