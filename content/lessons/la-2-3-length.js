/* Lesson 2.3 — Length and distance. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-3-length',
  title: 'Length and distance',
  minutes: 15,
  seo: {
    description: 'Learn the length of a vector with Pythagoras, the distance between two points as |u − v|, unit vectors, and how AI uses distance for nearest-neighbour search.',
    teaches: ['Length (norm) of a vector', 'Distance between two points', 'Unit vectors and normalising', 'Nearest-neighbour search'],
  },
  summary: 'How long is an arrow, and how far apart are two points? Both answers come from one old rule — Pythagoras — and both work for any list of numbers. Distance is how an AI system finds the stored item closest to what you asked for.',
  objectives: [
    'compute the length of a vector in 2-D and 3-D',
    'compute the distance between two points as the length of their difference',
    'turn a vector into a unit vector (normalise it)',
    'find the nearest neighbour of a query point',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Length: Pythagoras</h2>
<p>The arrow <span class="m">u = (3, 4)</span> goes 3 across and 4 up. The across part and the up part meet at a right angle, so the arrow is the long side of a right triangle with sides 3 and 4.</p>
<p><b>Pythagoras' rule</b> says: in a right triangle, the long side squared equals the two short sides squared and added. So the length squared is 3² + 4² = 9 + 16 = 25, and the length is √25 = <b>5</b>.</p>
<p>The length of a vector is written with bars, <span class="m">|u|</span>, and is also called its <b>norm</b> or <b>magnitude</b>. The same rule works in 3-D with one more square: <span class="m">|(1, 2, 2)| = √(1 + 4 + 4) = √9 = 3</span>.</p>`,
    },
    {
      type: 'math',
      formula: '|u| = √(u₁² + u₂² + … + uₙ²)',
      caption: 'the length (norm) of a vector',
      explain: [
        ['|u|', 'the length of u — always 0 or positive'],
        ['u₁²', 'the first component squared (a negative number squared is positive)'],
        ['+ … +', 'one square for every component'],
        ['√', 'the square root, which undoes the squaring at the end'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Two facts follow straight from the formula. A length is never negative, and only the zero vector has length 0. Also, scaling a vector scales its length: <span class="m">|2u| = 2·|u|</span>, and <span class="m">|−u| = |u|</span> — flipping an arrow does not change how long it is.</p>`,
    },
    { type: 'practice', generator: 'vector-length', count: 4, intro: 'Square every component, add, then take the square root. If the root is not a whole number, √k or a decimal with 2 places is fine.' },
    {
      type: 'text',
      html: `
<h2>Distance: the length of the difference</h2>
<p>How far apart are the points P = (1, 2) and Q = (4, 6)? From lesson 2.2 you know the arrow from P to Q is <span class="m">Q − P = (3, 4)</span>. The distance is the length of that arrow: <span class="m">|(3, 4)| = 5</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'distance(u, v) = |u − v|',
      caption: 'the distance between two points',
      explain: [
        ['u − v', 'the arrow between the two points (subtract position by position)'],
        ['| … |', 'its length, by Pythagoras'],
        ['order', '|u − v| = |v − u|: the arrow is flipped, but its length is the same'],
      ],
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Points u = (4, 6) and v = (1, 2) as draggable arrows; d = u − v = (3, 4) has length 5, the distance between them.', defs: ['u = (4, 6)', 'v = (1, 2)', 'd = u - v'], pair: ['u', 'v'], show: { combo: false }, height: 420 },
      caption: 'd = u − v is drawn from the origin; its length (in the list) is the distance between the tips of u and v. Drag the tip of v to (4, 2): the distance becomes 4, because the points are straight above each other. Then drag u somewhere else and predict the length before you look.',
    },
    {
      type: 'text',
      html: `
<h2>Unit vectors: direction only</h2>
<p>Sometimes only the direction of a vector matters, not its length. A vector of length exactly 1 is called a <b>unit vector</b>. You can turn any non-zero vector into one by dividing it by its own length. This is called <b>normalising</b>.</p>
<p><b>Example.</b> <span class="m">u = (3, 4)</span> has length 5, so its unit vector is <span class="m">(3, 4) / 5 = (0.6, 0.8)</span>. Check: 0.6² + 0.8² = 0.36 + 0.64 = 1. It points exactly the same way as u.</p>
<p>The zero vector cannot be normalised: it has no direction, and dividing by its length 0 is not allowed.</p>`,
    },
    {
      type: 'math',
      formula: 'û = u / |u|',
      caption: 'normalising: the unit vector in the direction of u',
      explain: [
        ['û', 'read “u hat”: the unit vector pointing the same way as u'],
        ['u / |u|', 'every component of u divided by the length of u'],
        ['|û| = 1', 'the result always has length 1'],
      ],
    },
    { type: 'practice', generator: 'unit-vector', count: 3, intro: 'Length first, then divide every component by it. Fractions like 3/5 are fine.' },
    {
      type: 'ai',
      html: `
<p><b>Nearest-neighbour search.</b> Store every item — a product, a photo, a paragraph — as a vector. When a query arrives, turn it into a vector too and return the stored vectors with the smallest distance to it. These are its <b>nearest neighbours</b>.</p>
<p>A toy example with 2 numbers per item: the query is <span class="m">q = (2, 3)</span> and the stored items are A = (5, 7), B = (−1, 3) and C = (4, 1). The distances are |A − q| = |(3, 4)| = 5, |B − q| = |(−3, 0)| = 3 and |C − q| = |(2, −2)| = √8 ≈ 2.83. So C is the nearest, even though B shares the same second number as q.</p>
<p>The same idea gives a simple classifier, <b>k-nearest neighbours</b>: label a new example with the most common label among the k closest training examples. Search systems built on embeddings do this at scale, comparing a query with millions of stored vectors by distance, or by cosine similarity, which you will meet in the next lesson, 2.4. Normalising all vectors to length 1 first is common, because then the two measures rank items in the same order.</p>`,
    },
    { type: 'practice', generator: 'nearest-neighbour', count: 3, intro: 'Compare squared distances — the smallest squared distance is also the smallest distance.' },
    {
      type: 'code',
      title: 'Find the nearest neighbour',
      intro: `<p><span class="m">np.linalg.norm(v)</span> returns the length of v, so <span class="m">np.linalg.norm(p - q)</span> is the distance between p and q.</p>
<p><b>Task:</b> make <span class="m">nearest(q, points)</span> return the <b>position</b> (0, 1, 2, …) of the point closest to q. For the example from this lesson it should print 2 (point C).</p>`,
      code: `import numpy as np

def nearest(q, points):
    # TODO: return the index of the point with the smallest distance to q
    return 0

q = np.array([2, 3])
points = [np.array([5, 7]),    # A
          np.array([-1, 3]),   # B
          np.array([4, 1])]    # C

for name, p in zip("ABC", points):
    print(name, "distance", round(np.linalg.norm(p - q), 3))
print("nearest index:", nearest(q, points))
`,
      check: `import numpy as _np
_r = nearest(_np.array([2, 3]), [_np.array([5, 7]), _np.array([-1, 3]), _np.array([4, 1])])
assert _r == 2, f"For the lesson example the nearest point is C (index 2), but nearest() returned {_r}. Compute every distance and keep the index of the smallest."
assert nearest(_np.array([0, 0, 0]), [_np.array([3, 0, 0]), _np.array([1, 1, 1]), _np.array([0, 0, 2])]) == 1, "In 3-D, (1, 1, 1) has distance √3 ≈ 1.73 from the origin, the smallest of the three."
assert nearest(_np.array([10, 10]), [_np.array([0, 0]), _np.array([9, 12])]) == 1, "Check a case where the answer is the last point."
print("Correct: nearest() finds the closest point by distance.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is the length of <span class="m">(−6, 8)</span>?',
          options: ['2', '−10', '14', '10'],
          answer: 3,
          why: '(−6)² + 8² = 36 + 64 = 100, and √100 = 10. A length is never negative, because the squares remove the signs. Adding the components (−6 + 8 = 2) is not the length.',
        },
        {
          q: 'Why is the distance between points u and v equal to |u − v|?',
          options: ['Because u − v is the arrow from one point to the other, and distance is its length', 'Because subtracting always makes numbers smaller', 'It is only true when u and v have the same length', 'Because |u − v| = |u| − |v|'],
          answer: 0,
          why: 'u − v goes from the tip of v to the tip of u, so its length is how far apart they are. Note that |u − v| is usually not |u| − |v|: two arrows of equal length can still point to points far apart.',
        },
        {
          q: 'You normalise <span class="m">u = (0, 7)</span>. What do you get?',
          options: ['(0, 7)', '(0, 1)', '(0, 1/49)', '(1, 1)'],
          answer: 1,
          why: 'The length of (0, 7) is 7, so u / 7 = (0, 1): same direction, length 1. Dividing by 49 would divide by the squared length, which is too much.',
        },
        {
          q: 'A search engine uses nearest-neighbour search. What does it return for a query?',
          options: ['The longest stored vectors', 'The stored vectors with the largest components', 'The stored vectors closest to the query vector', 'A random sample of stored vectors'],
          answer: 2,
          why: 'Nearest neighbours are the items with the smallest distance to the query. The length of a stored vector on its own says nothing about how similar it is to the query.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Length</b>: <span class="m">|u| = √(u₁² + u₂² + …)</span>, Pythagoras with one square per component. <span class="m">|(3, 4)| = 5</span>.</p>
<p><b>Distance</b> between two points: the length of their difference, <span class="m">|u − v|</span>.</p>
<p><b>Unit vector</b>: <span class="m">u / |u|</span> has length 1 and keeps the direction. The zero vector cannot be normalised.</p>
<p><b>Nearest neighbours</b>: the stored vectors with the smallest distance to a query — the core of vector search.</p>
<p>Next: 2.4 — the dot product and cosine similarity, which compare directions.</p>`,
    },
  ],
};
