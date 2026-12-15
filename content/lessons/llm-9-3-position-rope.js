/* Lesson 9.3 — Where is each word? Position and RoPE. Tiny-model numbers from js/llm/tiny-transformer.js (prompt
   "mars is a", layer 1, head 1, rope_inv_freq [1, 0.1]); Qwen2.5-0.5B RoPE from its config.json (rope_theta 1,000,000,
   no rope_scaling, head size 64, max 32,768 positions) with inv_freq = θ^(−2i/64). Every number was recomputed. */
export default {
  id: 'llm-9-3-position-rope',
  title: 'Where is each word? Position and RoPE',
  minutes: 20,
  seo: {
    description: 'Why attention needs word positions and how RoPE (rotary position embedding) adds them by rotating query and key pairs, shown with a real tiny transformer.',
    teaches: ['Why attention by itself ignores word order', 'Rotating a 2-D pair by an angle', 'RoPE: position-dependent rotation of queries and keys', 'Why rotated dot products depend on relative distance'],
  },
  summary: 'Attention compares words with dot products, and a dot product does not know where a word stands. <b>RoPE</b> (rotary position embedding) fixes this by turning the query and key vectors of each word, pair by pair, by an angle that grows with its position. After the rotation, the score between two words depends on how far apart they are.',
  objectives: [
    'explain why attention without position information cannot tell word order apart',
    'rotate a 2-D pair by an angle with the rotation formulas',
    'compute the RoPE angle of a pair from its position and frequency',
    'explain why rotating both query and key makes the score depend on the distance between words',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Same words, different order</h2>
<p>"The dog bit the man" and "the man bit the dog" use the same words. Only the order differs, and the order is the whole story. A model must know where each word stands.</p>
<p>The embedding table from 9.2 gives each token the same vector wherever it appears: "dog" at position 2 and "dog" at position 5 start identical. And attention (8.2) compares words with dot products of their query and key vectors, which carry no position either. So in the first layer, the last word of "mars is a" would compute exactly the same attention result as the last word of "is mars a": it sees the same set of words, just in a different order, and nothing tells it the order.</p>
<p>In 8.3 you saw one fix: add a position vector to each embedding. Most recent LLMs, including Llama and Qwen, use a different idea called <b>RoPE</b>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Rotating a pair of numbers</h2>
<p>RoPE is built from one operation you met in the matrix track: rotating a 2-D vector. A pair <span class="m">(x, y)</span> is an arrow; turning it counter-clockwise by an angle <span class="m">θ</span> gives:</p>`,
    },
    {
      type: 'math',
      formula: "x' = x·cos θ − y·sin θ &nbsp;&nbsp;&nbsp; y' = x·sin θ + y·cos θ",
      caption: 'rotation of the pair (x, y) by the angle θ',
      explain: [
        ['θ', 'the angle, in radians (π radians = 180°)'],
        ["(x', y')", 'the turned arrow; it has the same length as (x, y)'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> Turn <span class="m">(3, 4)</span> by 90°: cos 90° = 0 and sin 90° = 1, so <span class="m">x' = 3·0 − 4·1 = −4</span> and <span class="m">y' = 3·1 + 4·0 = 3</span>. The result <span class="m">(−4, 3)</span> still has length 5, like <span class="m">(3, 4)</span>.</p>`,
    },
    { type: 'practice', generator: 'llm-rope-rotate', level: 1, count: 3, title: 'Rotate by a right angle', intro: 'cos and sin of 0°, 90°, 180° and 270° are 0, 1 or −1, so the answers are whole numbers.' },
    {
      type: 'text',
      html: `
<h2>RoPE: turn by an angle that grows with position</h2>
<p>RoPE takes a word's query vector and key vector (from 9.4: the vectors attention compares) and splits each into pairs of numbers: (1st, 2nd), (3rd, 4th), and so on. Each pair is turned like a clock hand by an angle that depends on the word's <b>position</b> m (counting from 0) and the pair's own <b>frequency</b> f:</p>`,
    },
    {
      type: 'math',
      formula: 'θ = m · f',
      caption: 'RoPE angle of one pair',
      explain: [
        ['m', 'position of the word: 0 for the first token, 1 for the next, …'],
        ['f', 'how fast this pair turns per position; every pair has its own, from fast to slow'],
        ['θ', 'the angle the pair is turned by, in radians'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>The tiny X-ray model</b> has queries and keys of 4 numbers per head, so 2 pairs. Pair 1 turns fast (f = 1 radian per position, about 57.3°), pair 2 slowly (f = 0.1, about 5.7°). In "mars is a", the word "a" is at position 3 (after &lt;bos&gt;, mars, is), so pair 1 turns by 3 radians (171.9°) and pair 2 by 0.3 radians (17.2°).</p>
<p>For head 1 in layer 1, the first query pair of "a" is <span class="m">(−1.888, −0.686)</span>. Turned by 3 radians, with cos 3 ≈ −0.990 and sin 3 ≈ 0.141:</p>
<p class="m">x' = (−1.888)·(−0.990) − (−0.686)·0.141 ≈ 1.966 &nbsp;&nbsp; y' = (−1.888)·0.141 + (−0.686)·(−0.990) ≈ 0.413</p>
<p>The token at position 0 is not turned at all. Only queries and keys are rotated; the value vectors are left as they are.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'rope', focus: true, values: true, alt: 'RoPE stage of the LLM X-ray: a clock picture of each query pair before and after rotation for the chosen word, the angle of each pair, and the queries and keys before and after RoPE.' },
      caption: 'Pick each word with the buttons at the top. The clock shows the two query pairs before (grey) and after (blue) the turn: “&lt;bos&gt;” at position 0 does not move, later words turn further. Check the numbers for “a” against the worked example.',
    },
    { type: 'practice', generator: 'llm-rope-rotate', level: 3, count: 3, title: 'RoPE at position m', intro: 'First the angle: position times the pair’s frequency (written θ_d in the problems). Then the rotation formulas. Keep 4 decimals while you work.' },
    {
      type: 'text',
      html: `
<h2>Why this encodes distance</h2>
<p>Here is the reason RoPE works. Turning two arrows by the <b>same</b> angle does not change their dot product: both move together, so the angle between them stays the same. Now take a query at position m and a key at position n. The query pair is turned by m·f, the key pair by n·f. Only the <b>difference</b> (n − m)·f changes the angle between them.</p>`,
    },
    {
      type: 'math',
      formula: 'R(m·f) q · R(n·f) k = q · R((n − m)·f) k',
      caption: 'the score depends only on the distance n − m',
      explain: [
        ['R(θ)', 'rotation by θ, applied to every pair with that pair\'s own f'],
        ['q, k', 'the query of the word looking and the key of the word looked at, before rotation'],
        ['n − m', 'how far apart the two words are'],
      ],
    },
    {
      type: 'text',
      html: `
<p>So "the word 2 places back" gives the same rotation whether the pair sits at positions 3 and 1 or at positions 103 and 101. The model can learn patterns like "look at the previous word" once, and they work at every position. Fast pairs change a lot from one position to the next and can tell neighbours apart; slow pairs change little and carry the rough distance across long stretches.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>RoPE in Qwen2.5-0.5B</h2>
<p>Qwen2.5-0.5B's heads have 64 numbers, so each query and key has 32 pairs. The frequencies follow the usual RoPE rule <span class="m">f<sub>i</sub> = θ<sub>base</sub><sup>−2i/64</sup></span> for pair i = 0, 1, …, 31, with <span class="m">θ<sub>base</sub> = 1,000,000</span> (the "rope_theta" in its configuration):</p>
<ul>
  <li>the fastest pair turns 1 radian per position, a full turn about every 6.3 positions;</li>
  <li>the slowest turns only about 0.0000015 radians per position, so a full turn would take about 4 million positions, far more than the 32,768 positions the model works with.</li>
</ul>
<p>The tiny model follows the same rule with base 100 and 2 pairs: <span class="m">100<sup>0</sup> = 1</span> and <span class="m">100<sup>−2/4</sup> = 0.1</span>.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>RoPE is now the standard way to give LLMs a sense of position; Llama, Qwen and many other open models use it. It adds no learned weights: the angles come from a formula, and the rotation costs a few multiplications per pair.</p>
<p>Because scores depend on distances, it also matters for long texts. Models are trained up to some length, and positions far beyond it produce angle combinations the model never saw, which usually makes it worse. Methods that stretch the RoPE angles are one common way to extend a model's context window; how well they work is measured model by model.</p>`,
    },
    {
      type: 'code',
      title: 'RoPE in NumPy',
      intro: `<p>Write RoPE for one vector: rotate the pairs <span class="m">(x[0], x[1])</span>, <span class="m">(x[2], x[3])</span>, … by the angles <span class="m">pos * inv_freq[i]</span>. The query is the real head-1 query of “a” from the tiny model.</p>
<p><b>Task:</b> finish <span class="m">rope(x, pos, inv_freq)</span>. For each pair i: <span class="m">a = pos * inv_freq[i]</span>, then <span class="m">out[2i] = x[2i]·cos a − x[2i+1]·sin a</span> and <span class="m">out[2i+1] = x[2i]·sin a + x[2i+1]·cos a</span>. Expected: about <span class="m">[1.966 0.413 −0.809 −0.255]</span>, and the two scores printed at the end should be equal.</p>`,
      code: `import numpy as np

def rope(x, pos, inv_freq):
    out = x.copy()
    # TODO: rotate each pair (x[2i], x[2i+1]) by the angle pos * inv_freq[i]
    return out

inv_freq = np.array([1.0, 0.1])                     # the tiny X-ray model: 2 pairs
q = np.array([-1.888, -0.686, -0.848, -0.005])      # query of "a" (head 1, layer 1), before RoPE
print("q after RoPE at position 3:", np.round(rope(q, 3, inv_freq), 3))

k = np.array([1.0, 2.0, -1.0, 0.5])                 # some key
print("score, query at 3 and key at 1:  ", round(rope(q, 3, inv_freq) @ rope(k, 1, inv_freq), 4))
print("score, query at 13 and key at 11:", round(rope(q, 13, inv_freq) @ rope(k, 11, inv_freq), 4))
`,
      check: `import numpy as _np
def _rope(x, pos, f):
    o = x.astype(float).copy()
    for i, fi in enumerate(f):
        a = pos * fi
        o[2*i] = x[2*i] * _np.cos(a) - x[2*i+1] * _np.sin(a)
        o[2*i+1] = x[2*i] * _np.sin(a) + x[2*i+1] * _np.cos(a)
    return o
_r = rope(q, 3, inv_freq)
assert _np.allclose(_r, _rope(q, 3, inv_freq)), f"rope(q, 3) should be about {_np.round(_rope(q, 3, inv_freq), 3)}, got {_np.round(_r, 3)}. Rotate each pair by pos * inv_freq[i]."
assert _np.allclose(rope(q, 0, inv_freq), q), "At position 0 the angle is 0, so nothing should change."
_f = _np.array([1.0, 0.3, 0.05]); _x = _np.array([0.5, -1.0, 2.0, 0.25, -0.75, 1.5])
assert _np.allclose(rope(_x, 7, _f), _rope(_x, 7, _f)), "rope must work for any number of pairs (use len(inv_freq))."
assert _np.isclose(_np.linalg.norm(rope(_x, 7, _f)), _np.linalg.norm(_x)), "A rotation keeps the length of the vector."
assert _np.isclose(rope(q, 3, inv_freq) @ rope(k, 1, inv_freq), rope(q, 13, inv_freq) @ rope(k, 11, inv_freq)), "The two scores should be equal: both pairs of positions are 2 apart."
print("Correct: your RoPE matches, keeps lengths, and the score depends only on the distance (both are", round(float(rope(q, 3, inv_freq) @ rope(k, 1, inv_freq)), 4), ").")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why does a transformer need extra position information?',
          options: ['Embeddings and dot products carry no position, so without it attention cannot tell word order apart', 'Because the vocabulary is too small', 'Because softmax needs positive numbers', 'Because the MLP looks at all words at once'],
          answer: 0,
          why: 'The same token gets the same embedding at every position, and dot products compare only the vectors. In the first layer, reordering the earlier words would give the last word the same attention result.',
        },
        {
          q: 'What is <span class="m">(3, 4)</span> turned 90° counter-clockwise?',
          options: ['(4, 3)', '(−3, −4)', '(−4, 3)', '(4, −3)'],
          answer: 2,
          why: 'cos 90° = 0 and sin 90° = 1: x\' = 3·0 − 4·1 = −4, y\' = 3·1 + 4·0 = 3. (4, −3) would be a turn of 90° clockwise.',
        },
        {
          q: 'In RoPE, which vectors are rotated?',
          options: ['The embeddings, before the first layer', 'The value vectors', 'The final output vector', 'The queries and keys, pair by pair, by angles that grow with position'],
          answer: 3,
          why: 'RoPE turns only the query and key pairs, by m·f for a word at position m. Values are not rotated, and nothing is added to the embeddings.',
        },
        {
          q: 'A query at position 10 and a key at position 7 give some score. Move both 100 places later (110 and 107), same vectors. What happens to the score?',
          options: ['It grows, because the angles are bigger', 'It stays the same, because only the distance 3 matters', 'It becomes 0', 'It flips sign'],
          answer: 1,
          why: 'Turning both arrows by an extra 100·f changes nothing between them. The score depends only on the difference of the angles, which is (7 − 10)·f in both cases.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>Embeddings and dot products carry <b>no position</b>, so attention alone cannot tell word order apart.</p>
<p><b>RoPE</b> turns every query and key pair by <span class="m">θ = m · f</span>: position times the pair's frequency. Values are not turned.</p>
<p>Because both are turned, the score depends only on the <b>distance</b> between the words. Fast pairs separate neighbours; slow pairs track long distances.</p>
<p>Qwen2.5-0.5B: 32 pairs per head, base 1,000,000, frequencies from 1 down to about 0.0000015 radians per position.</p>
<p>Next: 9.4 — one full attention head with every number from the tiny model.</p>`,
    },
  ],
};
