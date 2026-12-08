/* Lesson 8.3 — A transformer block from scratch. Every number checked independently with Python (verify_all.py). */
export default {
  id: 'ai-8-3-transformer-block',
  title: 'A transformer block from scratch',
  minutes: 35,
  seo: {
    description: 'Build a transformer block from scratch in NumPy: positional embeddings, multi-head attention, residuals, layer norm, MLP, and tensor shapes.',
    teaches: ['Positional embeddings', 'Multi-head self-attention', 'Residual connections and layer normalization', 'Feed-forward MLP and transformer block forward pass'],
  },
  summary: 'A transformer block combines five simple ingredients — positional information, multi-head attention, residual connections, layer normalization, and a two-layer MLP — keeping the exact same shape (T, d) from input to output so blocks can be stacked.',
  objectives: [
    'explain why self-attention needs positional information',
    'describe how multi-head attention splits width d into h parallel heads',
    'compute layer normalization on a small vector and explain residual connections',
    'trace the tensor shapes and parameter count of one complete transformer block in NumPy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>1. Embeddings + positional information</h2>
<p>Look back at the attention formula from lesson 8.2: <span class="m">softmax(Q·Kᵀ / √d) · V</span>. If you shuffle the rows of <span class="m">X</span>, every output row simply shuffles in the same way — attention has no built-in sense of word order. Without order, <em>“dog bites cat”</em> and <em>“cat bites dog”</em> would look identical to an unmasked layer.</p>
<p>To give tokens a sense of position, transformers add a <b>positional vector</b> <span class="m">P[pos]</span> (also of length <span class="m">d</span>) to each token's embedding before the first block: <span class="m">X = E[tokens] + P[0 : T]</span>. Some models learn the positional table <span class="m">P</span> during training; others use fixed sine/cosine waves or relative rotations (such as RoPE). Either way, the input entering block 1 is a matrix <span class="m">X</span> of shape <span class="m">(T, d)</span>.</p>
<h2>2. Multi-head self-attention</h2>
<p>One attention matrix has only one set of weights per token, so it can only focus on one kind of relationship at a time. In <b>multi-head attention</b>, we split the <span class="m">d</span> numbers of <span class="m">Q, K, V</span> into <span class="m">h</span> equal chunks (“heads”), each of width <span class="m">d<sub>head</sub> = d / h</span>.</p>
<p>For example, if <span class="m">d = 8</span> and <span class="m">h = 2</span>, then each head works on vectors of length <span class="m">d<sub>head</sub> = 4</span>. Every head runs its own scaled dot-product attention in parallel (shape <span class="m">(h, T, T)</span> weights and <span class="m">(h, T, d<sub>head</sub>)</span> outputs), so one head can track grammar while another tracks topic or pronouns. Afterwards we glue the heads back side by side into shape <span class="m">(T, d)</span> and multiply by a final square matrix <span class="m">W<sub>O</sub></span> of shape <span class="m">(d, d)</span> so the heads can mix.</p>`,
    },
    {
      type: 'widget',
      name: 'attention-demo',
      config: {
        preset: 'pronoun',
        scale: true,
        causal: true,
        selectedRow: 2,
        alt: 'Interactive causal self-attention view on the sentence "Maya saw her cat", showing one head inside a transformer block with future tokens masked out.',
      },
      caption: 'One causal attention head inside a transformer block on "Maya saw her cat". Click "her" (row 3): it can attend to "Maya", "saw", and "her", but "cat" is masked out. Multi-head attention runs h copies of this side by side on separate slices of width d / h.',
    },
    {
      type: 'text',
      html: `
<h2>3. Residual connections and layer normalization</h2>
<p>Real transformers stack dozens of identical blocks on top of each other. Two simple tricks keep training stable when a network is deep:</p>
<ul>
  <li><b>Residual connection</b> (<span class="m">x + sublayer(x)</span>): instead of replacing <span class="m">x</span> with the sublayer's output, we <em>add</em> the sublayer's output back to <span class="m">x</span>. During backpropagation (lesson 7.6), addition splits the gradient cleanly so a copy flows straight back to earlier layers without shrinking to zero.</li>
  <li><b>Layer normalization (LayerNorm)</b>: for each token vector <span class="m">x</span> independently, subtract its mean <span class="m">μ</span> and divide by its standard deviation <span class="m">σ</span> (from lesson 6.1), then multiply by a learned scale <span class="m">γ</span> and add a learned shift <span class="m">β</span>. That keeps activations from drifting too large or too small.</li>
</ul>`,
    },
    {
      type: 'math',
      formula: 'LN(x) = γ · (x − μ) / √(σ² + ε) + β',
      caption: 'layer normalization for one token vector x of length d',
      explain: [
        ['μ', 'mean of the d entries inside this one token vector'],
        ['σ²', 'variance of those d entries: mean of (xᵢ − μ)²'],
        ['ε', 'a tiny positive constant (such as 10⁻⁵) to prevent dividing by zero'],
        ['γ, β', 'learned vectors of length d (starting at 1 and 0) so the model can rescale after normalizing'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Worked example (taking <span class="m">ε = 0</span>, <span class="m">γ = 1</span>, <span class="m">β = 0</span>).</b> Let <span class="m">x = (2, 8, 8, 10)</span>.</p>
<ol>
  <li>Mean: <span class="m">μ = (2 + 8 + 8 + 10) / 4 = 28 / 4 = 7</span>.</li>
  <li>Centered vector: <span class="m">x − μ = (−5, 1, 1, 3)</span>.</li>
  <li>Variance: <span class="m">((−5)² + 1² + 1² + 3²) / 4 = (25 + 1 + 1 + 9) / 4 = 36 / 4 = 9</span>, so <span class="m">σ = √9 = 3</span>.</li>
  <li>Normalized vector: <span class="m">(−5/3, 1/3, 1/3, 1) ≈ (−1.67, 0.33, 0.33, 1)</span>, which now has mean 0 and variance 1.</li>
</ol>`,
    },
    {
      type: 'practice',
      generator: 'layer-norm-1d',
      count: 3,
      intro: 'Compute the mean and standard deviation of the 4 entries, then normalize (at level 3, also apply γ and β).',
    },
    {
      type: 'text',
      html: `
<h2>4. Feed-forward MLP and the full block</h2>
<p>Self-attention lets tokens <b>communicate</b> with each other, but every token also needs space to <b>process</b> what it gathered. Right after attention, every token vector passes independently through a small two-layer neural network (MLP, lesson 7.5): expand from width <span class="m">d</span> to a wider hidden size <span class="m">d<sub>ff</sub></span> (often <span class="m">4d</span>), apply a non-linearity such as ReLU or GELU, and project back to width <span class="m">d</span>.</p>
<p>Modern transformers usually apply LayerNorm <em>before</em> each sublayer (called <b>Pre-Norm</b>). The entire transformer block is just two lines:</p>`,
    },
    {
      type: 'math',
      formula: 'H = X + MHA(LN₁(X)) &nbsp;&nbsp;→&nbsp;&nbsp; Y = H + MLP(LN₂(H))',
      caption: 'one Pre-Norm transformer block: input (T, d) → output (T, d)',
      explain: [
        ['X', 'input sequence matrix of shape (T, d)'],
        ['LN₁, LN₂', 'two separate layer normalizations (each has γ and β of length d)'],
        ['MHA(…)', 'multi-head self-attention: mixes information across tokens, outputs shape (T, d)'],
        ['MLP(…)', 'two-layer feed-forward network (d → d_ff → d) applied to each token row'],
        ['Y', 'block output, shape (T, d) — ready to feed into the next identical block'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Notice the parameter count of our small demo block below (<span class="m">d = 8, d<sub>ff</sub> = 16</span>):</p>
<ul>
  <li>4 attention matrices (<span class="m">W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>, W<sub>O</sub></span>, each <span class="m">8 × 8</span>, no bias): <span class="m">4 × 64 = 256</span>;</li>
  <li>MLP (<span class="m">8 → 16</span> with 16 biases, plus <span class="m">16 → 8</span> with 8 biases): <span class="m">(128 + 16) + (128 + 8) = 280</span>;</li>
  <li>2 layer norms (each has <span class="m">γ</span> and <span class="m">β</span> of length 8): <span class="m">2 × 16 = 32</span>;</li>
  <li>Total for one tiny block: <span class="m">256 + 280 + 32 = <b>568</b></span> learnable numbers.</li>
</ul>`,
    },
    {
      type: 'practice',
      generator: 'layer-param-count',
      count: 4,
      intro: 'Count the weights and biases in linear layers, embeddings, MLPs, and attention projections.',
    },
    {
      type: 'ai',
      html: `
<p>A decoder-only LLM (like GPT-style models) is literally: token embeddings + positional info → a stack of <span class="m">L</span> identical causal transformer blocks (from 6 in small models to 80+ in huge ones) → one final LayerNorm → a linear projection from <span class="m">d</span> back to vocabulary size <span class="m">V</span> that outputs the next-token logits.</p>
<p>Because every block outputs the exact same shape <span class="m">(T, d)</span> as its input, scaling a model deeper means repeating the exact same block code in a loop.</p>`,
    },
    {
      type: 'code',
      title: 'Forward pass of a transformer block in NumPy',
      intro: `<p>This cell builds one complete causal Pre-Norm transformer block (<span class="m">T = 4, d = 8, h = 2, d<sub>ff</sub> = 16</span>) with fixed random weights (no training) and prints the shape at every step.</p>
<p><b>Task:</b> finish <span class="m">transformer_block(X)</span> using the Pre-Norm equations <span class="m">H = X + multihead_attn(layernorm(X, g1, bt1))</span> and <span class="m">Y = H + mlp(layernorm(H, g2, bt2))</span>. Right now the starter skips the residual connections and layer norms, so the check fails.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(7)
T, d, h, d_ff = 4, 8, 2, 16
d_head = d // h

# Random input sequence X of shape (T, d) and block weights (no training)
X   = rng.normal(0, 1.0, (T, d))
W_Q = rng.normal(0, 0.5, (d, d))
W_K = rng.normal(0, 0.5, (d, d))
W_V = rng.normal(0, 0.5, (d, d))
W_O = rng.normal(0, 0.5, (d, d))
W_1 = rng.normal(0, 0.5, (d, d_ff)); b_1 = np.zeros(d_ff)
W_2 = rng.normal(0, 0.5, (d_ff, d)); b_2 = np.zeros(d)
g1, bt1 = np.ones(d), np.zeros(d)
g2, bt2 = np.ones(d), np.zeros(d)

def layernorm(x, g, b, eps=1e-5):
    mu = x.mean(axis=-1, keepdims=True)
    var = x.var(axis=-1, keepdims=True)
    return g * (x - mu) / np.sqrt(var + eps) + b

def multihead_attn(x):
    # Project and split into h heads: (T, d) -> (h, T, d_head)
    Q = (x @ W_Q).reshape(T, h, d_head).transpose(1, 0, 2)
    K = (x @ W_K).reshape(T, h, d_head).transpose(1, 0, 2)
    V = (x @ W_V).reshape(T, h, d_head).transpose(1, 0, 2)
    print("  Q, K, V per head:", Q.shape)
    scores = (Q @ K.transpose(0, 2, 1)) / np.sqrt(d_head)
    mask = np.triu(np.ones((T, T), dtype=bool), k=1)
    scores = np.where(mask, -np.inf, scores)
    scores = scores - scores.max(axis=-1, keepdims=True)
    weights = np.exp(scores)
    weights = weights / weights.sum(axis=-1, keepdims=True)
    print("  attention weights:", weights.shape)
    merged = (weights @ V).transpose(1, 0, 2).reshape(T, d)
    print("  merged heads:     ", merged.shape)
    return merged @ W_O

def mlp(x):
    hidden = np.maximum(0.0, x @ W_1 + b_1)  # ReLU
    print("  MLP hidden:       ", hidden.shape)
    return hidden @ W_2 + b_2

def transformer_block(x):
    print("input X:            ", x.shape)
    # TODO: apply Pre-Norm + residual for attention, then Pre-Norm + residual for MLP
    h1 = multihead_attn(x)
    y  = mlp(h1)
    print("output Y:           ", y.shape)
    return y

Y = transformer_block(X)
print("Y[0, :4] =", np.round(Y[0, :4], 4))
`,
      check: `import numpy as _np
assert Y.shape == (4, 8), f"Block output Y must keep shape (4, 8), got {Y.shape}."
_want0 = _np.array([-0.330573, -0.823309, 5.578308, -2.667806])
assert _np.allclose(Y[0, :4], _want0, atol=1e-4), (
    f"Y[0, :4] should be about {_want0.round(4)}, got {Y[0, :4].round(4)}. "
    "Use h1 = x + multihead_attn(layernorm(x, g1, bt1)) and y = h1 + mlp(layernorm(h1, g2, bt2))."
)
assert abs(float(Y.sum()) - 3.041533) < 1e-3, "Sum of Y does not match the Pre-Norm + residual block output."
assert abs(float(Y[-1, -1]) - 2.366269) < 1e-4, "Last entry Y[-1, -1] does not match."
print("Correct: your transformer block preserves shape (4, 8) and matches the Pre-Norm forward pass.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why do transformers add positional vectors to token embeddings?',
          options: ['To increase the vocabulary size', 'Because self-attention treats inputs as an unordered set unless position is encoded', 'To make all vectors have unit length', 'Because ReLU cannot handle negative numbers'],
          answer: 1,
          why: 'Dot products between queries and keys do not depend on row indices, so without positional information the model could not tell word order apart.',
        },
        {
          q: 'A transformer has width <span class="m">d = 512</span> and <span class="m">h = 8</span> attention heads. What is the width <span class="m">d<sub>head</sub></span> of each head?',
          options: ['512', '64', '4,096', '8'],
          answer: 1,
          why: 'Multi-head attention splits the d = 512 channels evenly across h = 8 heads, so each head has width 512 / 8 = 64.',
        },
        {
          q: 'What is the main reason residual connections (<span class="m">x + sublayer(x)</span>) are used around attention and the MLP?',
          options: ['They cut the number of parameters in half', 'They let gradients flow cleanly through deep stacks of blocks during backpropagation', 'They replace the need for softmax', 'They guarantee every output entry is positive'],
          answer: 1,
          why: 'Adding the input back creates a direct path for gradients during backpropagation, making deep stacks of blocks far easier to train.',
        },
        {
          q: 'In a transformer block, what does the feed-forward MLP do that self-attention does not?',
          options: ['It compares every token with every other token in the sequence', 'It applies a non-linear two-layer transformation to each token vector independently', 'It masks out future tokens', 'It turns integer IDs into vectors'],
          answer: 1,
          why: 'Self-attention mixes information across tokens (linearly in V), while the MLP processes each token vector separately through a wider hidden layer and a non-linear activation.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Positional information</b> gives self-attention a sense of word order.</p>
<p><b>Multi-head attention</b> splits width <span class="m">d</span> into <span class="m">h</span> parallel heads of width <span class="m">d / h</span>, then merges them with <span class="m">W<sub>O</sub></span>.</p>
<p><b>LayerNorm</b> stabilizes each token vector; <b>residual connections</b> (<span class="m">x + f(x)</span>) keep gradients flowing; the <b>MLP</b> processes each token non-linearly.</p>
<p>Next: lesson 8.4 — leave frozen weights behind and <b>train a real tiny character-level language model</b> right here in your browser.</p>`,
    },
  ],
};
