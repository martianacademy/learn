/* Lesson 2.7 — Vectors in n dimensions. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-7-n-dimensions',
  title: 'Vectors in n dimensions',
  minutes: 15,
  seo: {
    description: 'Vectors in n dimensions: the same add, length, dot product and cosine rules in 3, 100 or 768 dimensions — images, word embeddings and user ratings in NumPy.',
    teaches: ['Vectors with n components', 'Length, distance and dot product in n dimensions', 'Cosine similarity in high dimensions', 'Images, embeddings and ratings as vectors', 'Vector operations in NumPy'],
  },
  summary: 'Real data has far more than two numbers: a small image has 784, a word embedding often 768. You cannot draw such vectors, but you do not need to — every rule from this track works the same with n components, and NumPy does the arithmetic.',
  objectives: [
    'add, scale and subtract vectors with any number of components',
    'compute length, distance and dot product in 3, 4 or more dimensions',
    'use cosine similarity to compare high-dimensional data such as ratings',
    'explain why a 2-D picture can mislead about high-dimensional data',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>More than two numbers</h2>
<p>A film website asks you to rate five films from 1 to 5 stars. Asha's ratings are</p>
<p class="m">asha = (5, 4, 1, 1, 5)</p>
<p>That is a vector with 5 components — a <b>5-dimensional</b> vector. A vector with n components is called <b>n-dimensional</b>, and the set of all such vectors is written <span class="m">ℝⁿ</span> (read “R n”; ℝ stands for the real numbers).</p>
<p>You cannot draw an arrow in 5 dimensions. Nobody can. But look back at the rules of this track: every one of them was “do something at each position, then maybe add up”. None of them needed a drawing. So they all work, unchanged, for any n.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>The same rules, with n terms</h2>
<table>
  <thead><tr><th>operation</th><th>rule for n components</th><th>example in 3-D or 4-D</th></tr></thead>
  <tbody>
    <tr><td>add (2.2)</td><td>add position by position</td><td>(1, 2, 3) + (4, −1, 2) = (5, 1, 5)</td></tr>
    <tr><td>scale (2.2)</td><td>multiply every component</td><td>2·(1, 0, −3, 2) = (2, 0, −6, 4)</td></tr>
    <tr><td>length (2.3)</td><td>√(u₁² + u₂² + … + uₙ²)</td><td>|(1, 2, 2, 4)| = √(1 + 4 + 4 + 16) = √25 = 5</td></tr>
    <tr><td>distance (2.3)</td><td>|u − v|</td><td>|(1, 1, 1, 1) − (0, 0, 0, 0)| = √4 = 2</td></tr>
    <tr><td>dot product (2.4)</td><td>u₁v₁ + u₂v₂ + … + uₙvₙ</td><td>(1, 2, 3)·(4, −1, 2) = 4 − 2 + 6 = 8</td></tr>
    <tr><td>cosine (2.4)</td><td>u·v / (|u|·|v|)</td><td>between −1 and 1, in any dimension</td></tr>
  </tbody>
</table>
<p>The only condition is the one from 2.2: two vectors must have the <b>same number</b> of components to be added, subtracted or dotted together.</p>`,
    },
    {
      type: 'math',
      formula: 'u = (u₁, u₂, …, uₙ)',
      caption: 'an n-dimensional vector',
      explain: [
        ['n', 'the number of components — the dimension'],
        ['uᵢ', 'the i-th component (i is any position from 1 to n)'],
        ['…', 'all the components in between'],
      ],
    },
    { type: 'practice', generator: 'vector-nd', count: 4, intro: 'Exactly the 2-D rules, just with more positions. Go through them in order so that you do not skip one.' },
    {
      type: 'text',
      html: `
<h2>Where the big vectors come from</h2>
<ul>
  <li><b>Images.</b> A grey-scale image of 28 × 28 pixels has 784 brightness values. Read them row by row and you get one vector in 784 dimensions. A colour image has three numbers per pixel (red, green, blue), so three times as many.</li>
  <li><b>Words.</b> A language model gives every word piece (token) an embedding: a learned vector. In BERT-base and in the smallest GPT-2 model each embedding has 768 components.</li>
  <li><b>People.</b> Your ratings, your purchases, the time you spent on each page — one component per item.</li>
</ul>
<p>The length of the vector of 768 ones, for example, is <span class="m">√(1 + 1 + … + 1) = √768 ≈ 27.71</span> — the same Pythagoras rule with 768 squares.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Comparing people by their ratings</h2>
<p>Three users rated the same five films (toy numbers):</p>
<table>
  <thead><tr><th>user</th><th>ratings</th><th>cosine with Asha</th><th>distance from Asha</th></tr></thead>
  <tbody>
    <tr><td>Asha</td><td>(5, 4, 1, 1, 5)</td><td>—</td><td>—</td></tr>
    <tr><td>Ben</td><td>(4, 5, 1, 2, 4)</td><td>63 / √(68·62) ≈ 0.97</td><td>√4 = 2</td></tr>
    <tr><td>Chen</td><td>(1, 1, 5, 4, 2)</td><td>28 / √(68·47) ≈ 0.50</td><td>√59 ≈ 7.68</td></tr>
  </tbody>
</table>
<p>Ben's taste points almost the same way as Asha's; Chen's does not. A recommender would suggest to Asha the films Ben liked that she has not seen yet.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Ratings of two films as arrows: Asha (5, 4), Ben (4, 5) and Chen (1, 1), with the angle and cosine between any two.', defs: ['asha = (5, 4)', 'ben = (4, 5)', 'chen = (1, 1)'], pair: ['asha', 'ben'], show: { combo: false }, height: 420 },
      caption: 'Only films 1 and 2 are drawn here — a 2-D slice of the 5-D ratings. Switch B from ben to chen in the panel: in this slice Chen looks even more similar to Asha (about 6° apart) than Ben does (about 13°). The three films you cannot see say the opposite.',
    },
    {
      type: 'text',
      html: `
<p>That is the danger of drawing high-dimensional data in 2-D: a picture keeps only some of the information, and it can point you the wrong way. The calculation uses every component, so trust the numbers.</p>
<p>One piece of the picture does survive. Any <b>two</b> vectors, in any dimension, lie in one flat plane through the origin. So the angle between two vectors is always an ordinary 2-D angle, and “cosine 0.97 means nearly the same direction” is just as true in 768 dimensions as on paper.</p>`,
    },
    { type: 'practice', generator: 'cosine-similarity', level: 3, count: 3, title: 'Cosine similarity in 3-D', intro: 'Dot product first, then both lengths, then divide. Round to 2 decimal places.' },
    {
      type: 'ai',
      html: `
<p>Almost everything inside a modern AI model is an operation on long vectors. A transformer turns each token into an embedding with hundreds or thousands of components, compares tokens with dot products (8.2), and mixes them with linear combinations (2.6). A vector search system stores millions of such vectors and finds the nearest ones by distance or cosine similarity (2.3, 2.4).</p>
<p>None of that needs new maths. It is exactly what you did in this track, with a larger n and a computer doing the sums. Libraries like NumPy are built for this: <span class="m">a + b</span>, <span class="m">np.dot(a, b)</span> and <span class="m">np.linalg.norm(a)</span> work the same for 2 components or 768.</p>`,
    },
    {
      type: 'code',
      title: 'Find the most similar user',
      intro: `<p>The ratings are 5-dimensional NumPy arrays. <span class="m">cosine(a, b)</span> is already written for you.</p>
<p><b>Task:</b> make <span class="m">most_similar(target, others)</span> return the <b>position</b> of the vector in <span class="m">others</span> with the highest cosine similarity to <span class="m">target</span>. For Asha it should print 1 (Ben). The last lines show that the same functions run unchanged in 768 dimensions.</p>`,
      code: `import numpy as np

def cosine(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def most_similar(target, others):
    # TODO: return the index of the vector in others with the highest cosine(target, ·)
    return 0

asha = np.array([5, 4, 1, 1, 5])
others = [np.array([1, 1, 5, 4, 2]),   # Chen
          np.array([4, 5, 1, 2, 4]),   # Ben
          np.array([2, 2, 3, 5, 1])]   # Dev
for name, v in zip(["Chen", "Ben", "Dev"], others):
    print(name, round(cosine(asha, v), 3))
print("most similar to Asha:", most_similar(asha, others))

rng = np.random.default_rng(0)
x, y = rng.normal(size=768), rng.normal(size=768)
print("768-D: length of x =", round(np.linalg.norm(x), 2), " cosine(x, y) =", round(cosine(x, y), 3))
`,
      check: `import numpy as _np
_a = _np.array([5, 4, 1, 1, 5])
_r = most_similar(_a, [_np.array([1, 1, 5, 4, 2]), _np.array([4, 5, 1, 2, 4]), _np.array([2, 2, 3, 5, 1])])
assert _r == 1, f"For Asha the most similar user is Ben (index 1), but most_similar() returned {_r}. Compute cosine(target, v) for every v and keep the index of the largest."
assert most_similar(_np.array([1, 1, 0]), [_np.array([10, 0, 0]), _np.array([2, 2, 1])]) == 1, "Use cosine, not the plain dot product: (10, 0, 0) has the bigger dot product with (1, 1, 0) only because it is long."
assert most_similar(_np.array([1, 0, 0, 0]), [_np.array([0, 1, 0, 0]), _np.array([3, 0, 0, 1]), _np.array([1, 1, 1, 1])]) == 1, "In this 4-D case (3, 0, 0, 1) is the closest direction (cosine ≈ 0.95)."
print("Correct: most_similar() picks the highest cosine similarity in any dimension.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'How do you compute the length of a 768-dimensional vector?',
          options: ['It cannot be done, because it cannot be drawn', 'Add the 768 components', 'Square all 768 components, add them, take the square root', 'Use only the first two components'],
          answer: 2,
          why: 'It is the same Pythagoras rule as in 2-D, with 768 squares instead of 2. Drawing is never needed. Using only two components would ignore almost all of the vector.',
        },
        {
          q: 'Can you compute the dot product of a 4-D vector and a 5-D vector?',
          options: ['No — the components must pair up position by position', 'Yes, ignore the extra component', 'Yes, it is always 0', 'Only if both have length 1'],
          answer: 0,
          why: 'The dot product multiplies matching positions. The fifth component has no partner, so the dot product is not defined. Dropping it would silently throw away data.',
        },
        {
          q: 'In a 2-D picture of only two films, Chen looks closer to Asha than Ben. With all five films the cosine says Ben is far closer. What should you trust?',
          options: ['The picture, because you can see it', 'The calculation with all five components', 'Neither — similarity does not exist above 3-D', 'Whichever number is larger'],
          answer: 1,
          why: 'The picture keeps only 2 of the 5 ratings. The cosine uses all of them, and on the three hidden films Chen and Asha disagree strongly.',
        },
        {
          q: 'Why does “angle between two vectors” still make sense in 768 dimensions?',
          options: ['It does not; angles exist only in 2-D and 3-D', 'Because 768 is divisible by 2', 'Because all embeddings have length 1', 'Because any two vectors lie in one flat plane through the origin, so their angle is an ordinary angle'],
          answer: 3,
          why: 'Two vectors always span at most a plane (2.6), and inside that plane the angle is a normal 2-D angle. The formula cos θ = u·v / (|u|·|v|) computes it without drawing anything.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>An <b>n-dimensional vector</b> is a list of n numbers. Images (784 numbers for 28 × 28 pixels), embeddings (768 in BERT-base) and ratings are all vectors.</p>
<p><b>Same rules</b>: add, scale, length, distance, dot product and cosine all work with n terms instead of 2.</p>
<p><b>Do not trust 2-D slices</b> of high-dimensional data; trust the calculation over every component.</p>
<p>This completes Track 2. Next: Track 3 — matrices, starting with 3.1, what a matrix is.</p>`,
    },
  ],
};
