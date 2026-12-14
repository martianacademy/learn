/* Lesson 9.3 — RoPE: rotary position embeddings. Numbers checked independently with Python. */
export default {
  id: 'llm-9-3-position-rope',
  title: 'Where is each word? Position and RoPE',
  minutes: 20,
  seo: {
    description: 'Learn why attention needs position information, how RoPE (rotary position embeddings) rotates 2-D vector pairs by position and frequency, and how relative positions emerge from rotated dot products.',
    teaches: ['Why attention alone ignores position', '2-D rotation matrices', 'RoPE: rotating query and key vectors', 'Relative position from rotated dot products'],
  },
  summary: 'Attention compares every token to every other token using dot products. But dot products treat "cat sat dog" the same as "dog sat cat" — position does not matter. RoPE solves this by rotating each query and key vector by an angle that depends on its position and frequency. The result: relative positions fall out of the dot product automatically.',
  objectives: [
    'explain why bare dot-product attention ignores word order',
    'compute a 2-D rotation by an angle θ',
    'apply RoPE rotation to 2-D pairs of a query or key vector',
    'show how relative position emerges from rotated dot products',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The position problem</h2>
<p>From lesson 8.2, attention scores are dot products of query and key vectors. Here is the trap: a dot product is symmetric in its inputs. If two sentences are:</p>
<ul>
  <li><span class="m">"the cat sat on the mat"</span></li>
  <li><span class="m">"on the mat the cat sat"</span></li>
</ul>
<p>and we represent each word with the same embedding vector, the attention scores between any two tokens will be <b>identical</b> in both sentences. The model cannot tell the difference in word order.</p>
<p>Even worse, the embeddings themselves (from lesson 9.2) contain no information about position. We need to add <b>position information</b> so that the model knows "the first 'the' is at position 0, the second 'the' is at position 4."</p>`,
    },
    {
      type: 'text',
      html: `
<h2>RoPE: rotary position embeddings</h2>
<p>Modern models use <b>RoPE (Rotary Position Embeddings)</b>, which is elegant and simple: before computing attention, rotate each query and key vector by an angle that depends on its position and embedding dimension.</p>
<p>Specifically, pair up the dimensions of the query/key vector (dimension 0 with 1, 2 with 3, etc.). For each 2-D pair at position <span class="m">m</span>, rotate it by an angle <span class="m">m·θ<sub>d</sub></span>, where <span class="m">θ<sub>d</sub></span> depends on the pair index <span class="m">d</span>.</p>
<p>A 2-D rotation by angle <span class="m">θ</span> is:</p>`,
    },
    {
      type: 'math',
      formula: `[cos(θ) &nbsp;−sin(θ) ]
[sin(θ) &nbsp;cos(θ) ]`,
      caption: '2-D rotation matrix by angle θ',
      explain: [
        ['θ', 'the rotation angle in radians'],
        ['(x, y)', 'a 2-D point (or pair of vector entries)'],
        ['(x·cos(θ) − y·sin(θ), x·sin(θ) + y·cos(θ))', 'the rotated point'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Worked example.</b> Suppose position <span class="m">m = 2</span>, dimension pair <span class="m">d = 0</span>, and the rotation angle is <span class="m">θ = m · θ<sub>d</sub> = 2 · π/2 = π</span> (180 degrees). A vector pair <span class="m">(q₀, q₁) = (1, 0)</span> rotates to:</p>`,
    },
    {
      type: 'math',
      formula: `x' = 1 · cos(π) − 0 · sin(π) = 1 · (−1) − 0 = −1
y' = 1 · sin(π) + 0 · cos(π) = 0 + 0 = 0`,
      caption: 'rotate (1, 0) by 180 degrees',
      explain: [
        ['cos(π)', '−1'],
        ['sin(π)', '0'],
        ['result', '(−1, 0) — the vector points in the opposite direction'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Different positions get different rotation angles:</p>
<ul>
  <li>Position 0: angle 0 (no rotation, identity).</li>
  <li>Position 1: angle θ<sub>d</sub> (small rotation, say 2 degrees).</li>
  <li>Position 2: angle 2 · θ<sub>d</sub> (4 degrees).</li>
  <li>Position 1,000: angle 1,000 · θ<sub>d</sub> (thousands of degrees, many full rotations).</li>
</ul>
<p>By spacing out the base angles <span class="m">θ<sub>d</sub></span> (using values like <span class="m">1, 10, 100, 1000, …</span>), different dimension pairs encode position at different frequencies — high frequency for small distance differences, low frequency for large distances.</p>`,
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'rope',
        focus: true,
        values: true,
        height: 400,
        alt: 'Interactive RoPE rotation: each 2-D pair of query or key vector dimensions is rotated by angle position × frequency. The widget shows the rotated values for the prompt "mars is a".',
      },
      caption: 'Here is RoPE applied to the tiny model (d = 8, so 4 pairs). Each pair at each position is rotated. Notice how position 0 (first token) has small changes (angle ≈ 0), while later positions are rotated more. The base angles are spaced exponentially: inv_freq = [1, 0.1] (not shown here are the generated full frequencies).',
    },
    {
      type: 'text',
      html: `
<h2>Why RoPE works: relative position from dot products</h2>
<p>Suppose query and key vectors at positions <span class="m">m</span> and <span class="m">n</span> are both rotated by their respective position angles, then we compute their dot product <span class="m">q(m) · k(n)</span>. The remarkable fact:</p>
<ul>
  <li>the dot product depends <b>only on the relative distance</b> <span class="m">m − n</span>, not on the absolute values of <span class="m">m</span> and <span class="m">n</span>;</li>
  <li>a rotation pair at position <span class="m">m</span> and another at position <span class="m">n</span> produces a final dot product equivalent to the unrotated vectors at their relative distance.</li>
</ul>
<p>This is a consequence of the mathematics of rotation: <span class="m">R(θ₁)u · R(θ₂)v</span> simplifies to <span class="m">u · v</span> rotated by <span class="m">θ₁ − θ₂</span> (the difference). So the attention mechanism automatically learns what relative distances mean — close tokens pay more attention, far tokens pay less, and the model can even extrapolate to longer sequences than it saw during training.</p>`,
    },
    {
      type: 'practice',
      generator: 'llm-rope-rotate',
      count: 3,
      intro: 'Rotate a 2-D vector pair by an angle. Apply cos(θ) and sin(θ). Position and frequency are given.',
    },
    {
      type: 'text',
      html: `
<h2>Real models: Qwen2.5</h2>
<p>Qwen2.5-0.5B has:</p>
<ul>
  <li>embedding dimension: 896 (448 pairs);</li>
  <li>RoPE theta (base angle): 1,000,000;</li>
  <li>max positions: 32,768 tokens.</li>
</ul>
<p>The base angle of 1,000,000 is very large. It means the smallest rotation angle θ<sub>max_dim</sub> at the highest frequency is roughly <span class="m">log(1,000,000) ≈ 13.8</span> radians per position step. Such a large base makes position encoding stable even for very long sequences.</p>`,
    },
    {
      type: 'ai',
      html: `
<p><b>Why this matters in AI:</b> RoPE is one of the most elegant ideas in modern transformers:</p>
<ul>
  <li><b>Implicit relative positions:</b> the model does not explicitly learn a table of position embeddings (the old way). Instead, positions are encoded into the angles of the query/key vectors, and relative positions emerge automatically from the dot product math.</li>
  <li><b>Extrapolation:</b> RoPE allows models to generalize to sequences much longer than the training data. If trained on 2,048-token sequences but asked to handle 8,192 tokens, RoPE's relative-position design means longer sequences can still compute meaningful attention scores.</li>
  <li><b>No position ceiling:</b> old methods (like absolute position embeddings) need a fixed maximum length known during training. RoPE is theoretically unbounded — in practice, the model just runs slower for very long sequences because it must attend to and cache more tokens.</li>
  <li><b>Efficiency:</b> RoPE is applied on-the-fly (a rotation, 2–3 operations per pair) rather than stored as a matrix, saving memory.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'RoPE rotation in NumPy',
      intro: `<p>This cell shows the core RoPE operation: rotate 2-D vector pairs by an angle based on position and frequency.</p>
<p><b>Task:</b> given a 2-D pair <span class="m">(x, y)</span>, a position <span class="m">m</span>, and a base angle <span class="m">θ_d</span>, compute the rotated pair using the 2-D rotation formula:</p>
<p class="m">x' = x·cos(m·θ_d) − y·sin(m·θ_d)</p>
<p class="m">y' = x·sin(m·θ_d) + y·cos(m·θ_d)</p>`,
      code: `import numpy as np

# 2-D vector pair from a query or key vector
x, y = 2.0, 1.0

# Position in the sequence
m = 3  # 4th token (0-indexed)

# Base angle (frequency for this dimension pair)
theta_d = 0.1  # radians per position

# TODO: compute the angle for this position
# angle = m * theta_d
angle = None  # TODO: replace with m * theta_d

# TODO: compute cos and sin
# cos_a = np.cos(angle)
# sin_a = np.sin(angle)
cos_a = None
sin_a = None

# TODO: apply the 2-D rotation matrix
# x_rot = x * cos_a - y * sin_a
# y_rot = x * sin_a + y * cos_a
x_rot = None
y_rot = None

print(f"input pair: ({x}, {y})")
print(f"position: {m}, base angle: {theta_d} rad")
print(f"rotation angle: {angle} rad = {np.degrees(angle):.1f} degrees")
print(f"rotated pair: ({x_rot:.4f}, {y_rot:.4f})")
`,
      check: `import numpy as _np
assert angle is not None and abs(angle - m * theta_d) < 1e-10, f"angle should be m * theta_d = {m} * {theta_d} = {m * theta_d}"
_cos_a = _np.cos(angle)
_sin_a = _np.sin(angle)
assert cos_a is not None and _np.isclose(cos_a, _cos_a), f"cos_a incorrect"
assert sin_a is not None and _np.isclose(sin_a, _sin_a), f"sin_a incorrect"
_x_rot_expected = x * _cos_a - y * _sin_a
_y_rot_expected = x * _sin_a + y * _cos_a
assert x_rot is not None and _np.isclose(x_rot, _x_rot_expected), f"x_rot should be x*cos(angle) - y*sin(angle)"
assert y_rot is not None and _np.isclose(y_rot, _y_rot_expected), f"y_rot should be x*sin(angle) + y*cos(angle)"
# Check the rotation magnitude (should be preserved)
_mag_before = _np.sqrt(x**2 + y**2)
_mag_after = _np.sqrt(x_rot**2 + y_rot**2)
assert _np.isclose(_mag_before, _mag_after), f"Rotation should preserve magnitude. Before: {_mag_before:.4f}, after: {_mag_after:.4f}"
print(f"Correct: you rotated the vector by {_np.degrees(angle):.1f}° and preserved its magnitude.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why does attention need position information?',
          options: ['Dot products ignore word order', 'Transformers have no memory of sequence position', 'The embedding table does not encode position', 'All of the above'],
          answer: 3,
          why: 'All three are correct. Dot products are symmetric (order does not affect the result), embeddings are static lookup tables, and without position encoding the model treats "cat sat dog" and "dog sat cat" as the same.',
        },
        {
          q: 'If you rotate a 2-D vector (3, 4) by 90 degrees counterclockwise, what is the result?',
          options: ['(3, 4) (no change)', '(−4, 3)', '(4, 3)', '(−3, −4)'],
          answer: 1,
          why: `A 90-degree rotation: cos(90°) = 0, sin(90°) = 1. So x' = 3·0 − 4·1 = −4, y' = 3·1 + 4·0 = 3. Result: (−4, 3).`,
        },
        {
          q: 'In RoPE, what determines the rotation angle for a 2-D pair at position m?',
          options: ['Only the position m', 'Only the embedding dimension', 'Position m and a base angle θ_d that depends on the dimension pair', 'A learned parameter that the model trains'],
          answer: 2,
          why: 'The angle is m · θ_d, where m is the position and θ_d is a fixed base angle for that dimension pair. Different pairs have different θ_d to encode position at different frequencies.',
        },
        {
          q: 'Why can RoPE help models handle sequences longer than training?',
          options: ['RoPE learns absolute positions', 'RoPE encodes only relative distances, not absolute positions', 'RoPE uses learnable parameters that adapt to any length', 'RoPE is not relevant to sequence length'],
          answer: 1,
          why: 'RoPE encodes relative position (the difference m − n) rather than absolute position. So a token that is 10 positions away has the same attention pattern whether it is at positions (100, 110) or (5000, 5010). This allows the model to generalize to longer sequences.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>RoPE adds position to attention.</b> Before computing attention scores, rotate query and key vectors by an angle based on their position and embedding dimension pair. Each pair gets a different base frequency.</p>
<p><b>Relative position is implicit.</b> The math of rotation makes dot products depend only on relative distance (m − n), not absolute position. This lets models generalize to longer sequences.</p>
<p><b>RoPE is elegant and efficient.</b> No learnable position parameters, just rotations applied on-the-fly. Modern transformers almost always use it.</p>
<p><b>Next: in lesson 9.4 we compute one full attention head step by step, using real numbers from the tiny model.</b></p>`,
    },
  ],
};
