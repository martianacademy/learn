/* Lesson 2.4 — template lesson that uses every block type (see docs/CONTENT_GUIDE.md). Numbers checked by hand and with Python. */
export default {
  id: 'la-2-4-dot-product',
  title: 'Dot product and cosine similarity',
  minutes: 25,
  /* search engines: <meta name="description"> (120–160 chars, plain text) and JSON-LD "teaches" */
  seo: {
    description: 'Learn the dot product and cosine similarity step by step: multiply and add, the angle between vectors, and why AI compares embeddings with cosine.',
    teaches: ['Dot product of two vectors', 'Angle between vectors', 'Cosine similarity', 'Comparing embeddings with cosine similarity'],
  },
  summary: 'The dot product turns two vectors into one number that says how much they point the same way. Divide out the lengths and you get cosine similarity — the measure search engines and AI models use to decide which things are alike.',
  objectives: [
    'compute the dot product of two vectors',
    'tell from the sign of the dot product whether the angle is sharp, square or wide',
    'compute the cosine similarity of two vectors',
    'explain why AI uses cosine similarity to compare embeddings',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Multiply, then add</h2>
<p>Take two vectors with the same number of entries, for example <span class="m">u = (3, 1)</span> and <span class="m">v = (1, 2)</span>. Their <b>dot product</b>, written <span class="m">u·v</span>, takes two steps:</p>
<ol>
  <li>multiply the entries in the same position: 3·1 = 3 and 1·2 = 2;</li>
  <li>add the results: 3 + 2 = <b>5</b>.</li>
</ol>
<p>So <span class="m">u·v = 5</span>. The answer is a single number, not a vector.</p>
<p>It works the same way in any number of dimensions. For <span class="m">(1, 2, 3)</span> and <span class="m">(4, −1, 2)</span>: 1·4 + 2·(−1) + 3·2 = 4 − 2 + 6 = <b>8</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'u·v = u₁v₁ + u₂v₂ + … + uₙvₙ',
      explain: [
        ['u, v', 'two vectors with the same number of entries n'],
        ['u₁, u₂, …', 'the entries of u: u₁ is the first number, u₂ the second, …'],
        ['u₁v₁', 'first entry of u times first entry of v'],
        ['+ … +', 'keep going for every position, then add everything up'],
      ],
    },
    { type: 'practice', generator: 'dot-product', count: 4, intro: 'Multiply position by position, then add. Watch the minus signs.' },
    {
      type: 'text',
      html: `
<h2>What the number means: the angle</h2>
<p>The dot product has a picture behind it. It measures how much the two arrows point in the same direction:</p>`,
    },
    {
      type: 'math',
      formula: 'u·v = |u| · |v| · cos θ',
      explain: [
        ['|u|', 'the length of u: √(u₁² + u₂² + …)'],
        ['|v|', 'the length of v'],
        ['θ', 'the angle between the two arrows (the Greek letter “theta”)'],
        ['cos θ', 'the cosine of that angle: 1 when the angle is 0°, 0 at 90°, −1 at 180°'],
      ],
    },
    {
      type: 'widget', name: 'vectors',
      config: { defs: ['u = (3, 1)', 'v = (1, 2)'], pair: ['u', 'v'], show: { proj: true }, height: 420 },
      caption: 'u = (3, 1) and v = (1, 2). Drag the arrow tips and watch the dot product and the angle change. When the arrows are at a right angle the dot product is 0.',
    },
    {
      type: 'text',
      html: `
<p>Check it with our example. The lengths are <span class="m">|u| = √(3² + 1²) = √10</span> and <span class="m">|v| = √(1² + 2²) = √5</span>. So</p>
<p class="m">cos θ = 5 / (√10 · √5) = 5 / √50 ≈ 0.7071</p>
<p>and the angle whose cosine is 0.7071 is <b>45°</b>. The two arrows are 45° apart.</p>
<p>You rarely need the angle itself. The <b>sign</b> of the dot product already tells you a lot, because lengths are never negative:</p>
<ul>
  <li><b>positive</b> → the angle is less than 90°: the arrows point roughly the same way;</li>
  <li><b>zero</b> → exactly 90°: the arrows are <b>perpendicular</b>. Example: (2, 1)·(−1, 2) = −2 + 2 = 0;</li>
  <li><b>negative</b> → more than 90°: they point roughly opposite ways. Example: (1, 0)·(−1, 1) = −1.</li>
</ul>`,
    },
    {
      type: 'text',
      html: `
<h2>Cosine similarity</h2>
<p>The dot product grows when the vectors get longer. Double <span class="m">u</span> and the dot product doubles too, even though the direction did not change. Often we only care about the direction. So we divide the lengths out:</p>`,
    },
    {
      type: 'math',
      formula: 'cos θ = (u·v) / (|u| · |v|)',
      caption: 'cosine similarity',
      explain: [
        ['u·v', 'the dot product'],
        ['|u| · |v|', 'the two lengths multiplied'],
        ['result', 'always between −1 and 1: <b>1</b> same direction, <b>0</b> perpendicular, <b>−1</b> opposite'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> <span class="m">a = (1, 2)</span> and <span class="m">b = (2, 4)</span>. The dot product is 1·2 + 2·4 = 10. The lengths are √5 and √20, and √5 · √20 = √100 = 10. So the cosine similarity is 10 / 10 = <b>1</b>: b is just a longer copy of a, pointing the same way.</p>`,
    },
    { type: 'practice', generator: 'cosine-similarity', count: 3, intro: 'Dot product first, then both lengths, then divide. When the answer is not a neat fraction, round to 2 decimal places.' },
    {
      type: 'ai',
      html: `
<p>AI models store meaning as vectors called <b>embeddings</b>. Every word, sentence or image becomes a list of numbers — often hundreds of them — and things with similar meaning get vectors that point in similar directions.</p>
<p>Here is a toy example with only 3 numbers per word (the numbers are made up to show the idea; real embeddings are learned from data):</p>
<p class="m">cat = (0.9, 0.8, 0.1) &nbsp; kitten = (0.85, 0.75, 0.2) &nbsp; car = (0.1, 0.2, 0.9)</p>
<p>The cosine similarity of <i>cat</i> and <i>kitten</i> is about <b>0.996</b>; for <i>cat</i> and <i>car</i> it is only about <b>0.30</b>. A search engine does exactly this: it turns your query into a vector, computes its cosine similarity with millions of stored vectors, and shows the closest ones first. The attention step inside every transformer is built from the same dot products.</p>`,
    },
    {
      type: 'code',
      title: 'Cosine similarity in NumPy',
      intro: `<p>Write the function yourself. <span class="m">np.dot(a, b)</span> gives the dot product and <span class="m">np.linalg.norm(a)</span> gives the length of a.</p>
<p><b>Task:</b> replace <span class="m">return 0.0</span> so that <span class="m">cosine(a, b)</span> returns the cosine similarity. Run it: cat vs kitten should print about 0.9958.</p>`,
      code: `import numpy as np

def cosine(a, b):
    # TODO: return the cosine similarity of a and b
    return 0.0

cat    = np.array([0.9, 0.8, 0.1])
kitten = np.array([0.85, 0.75, 0.2])
car    = np.array([0.1, 0.2, 0.9])

print("cat vs kitten:", round(cosine(cat, kitten), 4))
print("cat vs car:   ", round(cosine(cat, car), 4))
`,
      check: `import numpy as _np
_r = cosine(_np.array([3.0, 1.0]), _np.array([1.0, 2.0]))
assert abs(_r - 0.7071067811865476) < 1e-6, f"For u = (3, 1) and v = (1, 2) the answer should be about 0.7071, but cosine() returned {_r}. Divide the dot product by both lengths."
assert abs(cosine(_np.array([2.0, 1.0]), _np.array([-1.0, 2.0]))) < 1e-9, "Perpendicular vectors should give 0."
assert abs(cosine(_np.array([1.0, 2.0]), _np.array([2.0, 4.0])) - 1) < 1e-9, "Vectors pointing the same way should give 1."
print("Correct: your cosine() matches all three test cases.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is <span class="m">(2, 3)·(4, −1)</span>?',
          options: ['11', '5', '(8, −3)', '−5'],
          answer: 1,
          why: '2·4 + 3·(−1) = 8 − 3 = 5. The dot product is a single number, not a vector.',
        },
        {
          q: 'The dot product of two (non-zero) vectors is 0. What does that tell you?',
          options: ['One of them is longer', 'They point the same way', 'They are perpendicular (90°)', 'They are equal'],
          answer: 2,
          why: 'u·v = |u|·|v|·cos θ. With non-zero lengths this is 0 only when cos θ = 0, which means θ = 90°.',
        },
        {
          q: 'What is the cosine similarity of <span class="m">(1, 0)</span> and <span class="m">(−1, 0)</span>?',
          options: ['1', '0', '−1', '2'],
          answer: 2,
          why: 'The dot product is −1 and both lengths are 1, so −1 / (1·1) = −1: exactly opposite directions.',
        },
        {
          q: 'Why do search engines compare embeddings with cosine similarity instead of the plain dot product?',
          options: ['It is faster to compute', 'It ignores the lengths and compares only the directions', 'It always gives a whole number', 'The dot product only works in 2 dimensions'],
          answer: 1,
          why: 'Dividing by |u|·|v| removes the effect of length, so a long vector does not win just because it is long. What is left is how similar the directions — the meanings — are.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Dot product</b>: multiply position by position, then add. <span class="m">(3, 1)·(1, 2) = 5</span>.</p>
<p><b>Sign</b>: positive → less than 90°, zero → perpendicular, negative → more than 90°.</p>
<p><b>Cosine similarity</b> = (u·v) / (|u|·|v|), always between −1 and 1. It compares directions only, which is why AI uses it to compare embeddings.</p>
<p>Next: projection — using the dot product to find the shadow of one vector on another.</p>`,
    },
  ],
};
