/* Lesson 2.1 — What a vector is. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-1-vectors',
  title: 'What a vector is',
  minutes: 12,
  seo: {
    description: 'What is a vector? Learn it from zero: an arrow and a list of numbers, its components, the zero vector, and how AI stores houses and colours as vectors.',
    teaches: ['What a vector is', 'Vector components', 'A vector as an arrow from tail to tip', 'Data as vectors', 'The zero vector'],
  },
  summary: 'A vector is two things at once: an arrow that says “move this far, in this direction”, and a short list of numbers. The list view is how computers store everything — a house, a colour, a word — so this is the first idea of AI.',
  objectives: [
    'read the components of a vector from an arrow on a grid',
    'find the vector from one point to another (tip minus tail)',
    'write a piece of data, like a house, as a vector',
    'recognise the zero vector',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>An arrow: a move</h2>
<p>Someone gives you directions: “walk 3 blocks east, then 1 block north.” That instruction does not say where you start. It only describes a <b>move</b>: how far, and in which direction.</p>
<p>A <b>vector</b> is exactly such a move. On a grid we draw it as an <b>arrow</b>. The arrow for “3 right, 1 up” is written</p>
<p class="m">u = (3, 1)</p>
<p>The two numbers are the <b>components</b> of the vector. The first component says how far to go across (right is positive, left is negative). The second says how far to go up (up is positive, down is negative).</p>
<p>The start of the arrow is called its <b>tail</b>, the pointed end its <b>tip</b>. Order matters: <span class="m">(3, 1)</span> means 3 right and 1 up, while <span class="m">(1, 3)</span> means 1 right and 3 up — a different arrow.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Two draggable arrows from the origin, u = (3, 1) and v = (−2, 3), with their components, lengths and angles listed beside the graph.', defs: ['u = (3, 1)', 'v = (-2, 3)'], pair: ['u', 'v'], show: { combo: false }, height: 400 },
      caption: 'Two vectors drawn from the origin. Drag the tip of u to the point (−2, 4) and read its new components in the list. Then type your own vector in the box, for example w = (0, −3).',
    },
    {
      type: 'text',
      html: `
<h2>A list of numbers: the components</h2>
<p>We usually draw a vector with its tail at the <b>origin</b> (0, 0). Then the tip lands on the point with the same numbers: the arrow <span class="m">(3, 1)</span> ends at the point (3, 1). That is why a vector and a point look the same when written down.</p>
<p>But a vector does not have to start at the origin. The arrow from (1, 1) to (4, 2) also goes 3 right and 1 up, so it is the same vector <span class="m">(3, 1)</span>. To find the vector from a point A to a point B, subtract: <b>tip minus tail</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'AB = B − A = (b₁ − a₁, b₂ − a₂)',
      caption: 'the vector from point A to point B',
      explain: [
        ['A = (a₁, a₂)', 'the start point (the tail)'],
        ['B = (b₁, b₂)', 'the end point (the tip)'],
        ['b₁ − a₁', 'how far across you move (negative = to the left)'],
        ['b₂ − a₂', 'how far up you move (negative = down)'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> From A = (1, 1) to B = (4, 2): <span class="m">(4 − 1, 2 − 1) = (3, 1)</span>. From A = (2, 5) to B = (−1, 3): <span class="m">(−1 − 2, 3 − 5) = (−3, −2)</span>, which means 3 left and 2 down.</p>
<p>One special vector is the <b>zero vector</b> <span class="m">0 = (0, 0)</span>: no move at all. It has no direction and is drawn as a single dot. It is what you get from a point to itself.</p>`,
    },
    { type: 'practice', generator: 'vector-components', count: 4, intro: 'Count across first, then up. Right and up are positive; left and down are negative.' },
    {
      type: 'text',
      html: `
<h2>Data as vectors</h2>
<p>The list view is the important one for AI. Any object we can describe by a fixed list of numbers is a vector. Each position in the list has a fixed meaning that everyone agrees on in advance.</p>
<ul>
  <li><b>A house</b> described by (size in m², number of rooms, age in years): <span class="m">(120, 3, 15)</span> is a 120 m² house with 3 rooms, built 15 years ago. These are toy numbers.</li>
  <li><b>A colour on a screen</b> is (red, green, blue), each from 0 to 255: <span class="m">(255, 165, 0)</span> is orange and <span class="m">(0, 0, 0)</span> is black.</li>
  <li><b>A point on a map</b> is (x, y), like the arrows above.</li>
</ul>
<p>The number of components is the <b>dimension</b> of the vector. The house and the colour are 3-dimensional vectors; the arrows on the grid are 2-dimensional. You cannot draw an arrow for a house, but the list works just the same — lesson 2.7 shows that every rule you learn here still holds with hundreds of components.</p>
<p>Because the positions have meanings, the order is part of the data. <span class="m">(120, 3, 15)</span> and <span class="m">(15, 3, 120)</span> are very different houses.</p>`,
    },
    { type: 'practice', generator: 'data-vector', count: 3, intro: 'Each position has a fixed meaning. Put every number where the stated order asks for it.' },
    {
      type: 'ai',
      html: `
<p>A machine learning model never sees a house, a photo or a sentence. It only sees vectors. Before any learning starts, each example is turned into a list of numbers, called a <b>feature vector</b>.</p>
<ul>
  <li>A table of houses becomes one vector per row: (size, rooms, age, …).</li>
  <li>A small grey-scale image of 28 × 28 pixels becomes a vector of 784 numbers, one brightness value per pixel.</li>
  <li>A word becomes a learned list of numbers called an <b>embedding</b> — you met these in 2.4 and will build them in 8.1.</li>
</ul>
<p>Everything the model does later — adding, scaling, measuring distances and angles — is done to these lists. That is why vectors come first in this course.</p>`,
    },
    {
      type: 'code',
      title: 'A house as a NumPy vector',
      intro: `<p>In Python, <span class="m">np.array([120, 3, 15])</span> makes a vector. You read one component with square brackets. Careful: Python counts positions from <b>0</b>, so <span class="m">h[0]</span> is the first component, <span class="m">h[1]</span> the second.</p>
<p><b>Task:</b> fix <span class="m">rooms(h)</span> so it returns the number of rooms — the second component. Run it: house a should have 3 rooms and house b 2.</p>`,
      code: `import numpy as np

# each house is a vector: (size in m², rooms, age in years) — toy numbers
house_a = np.array([120, 3, 15])
house_b = np.array([80, 2, 40])

def rooms(h):
    # TODO: return the number of rooms (the second component)
    return h[0]

print("house a has", rooms(house_a), "rooms")
print("house b has", rooms(house_b), "rooms")
print("components in house_a:", len(house_a))
`,
      check: `import numpy as _np
_r = rooms(_np.array([95, 4, 10]))
assert _r == 4, f"For the house (95, 4, 10) rooms() returned {_r}, but the number of rooms is 4. Remember: Python counts from 0."
assert rooms(_np.array([60, 1, 2])) == 1, "For the house (60, 1, 2) the answer should be 1."
print("Correct: rooms() reads the second component, h[1].")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'An arrow starts at (2, 1) and ends at (5, −1). Which vector is it?',
          options: ['(5, −1)', '(7, 0)', '(3, −2)', '(−3, 2)'],
          answer: 2,
          why: 'Tip minus tail: (5 − 2, −1 − 1) = (3, −2). (5, −1) is only the end point, and (−3, 2) is the arrow going the other way, from the end back to the start.',
        },
        {
          q: 'Are the arrow from (0, 0) to (2, 3) and the arrow from (4, 4) to (6, 7) the same vector?',
          options: ['Yes — both move 2 right and 3 up', 'No — they start at different points', 'No — the second one is longer', 'Only if they are drawn on top of each other'],
          answer: 0,
          why: 'A vector records only the move, not where it starts. Both arrows are (2, 3), so they are the same vector drawn in two places.',
        },
        {
          q: 'Houses are stored as (size, rooms, age). What does the vector (90, 2, 30) describe?',
          options: ['A house that is 2 m², with 90 rooms', 'A 90 m² house with 2 rooms, 30 years old', 'A 30 m² house with 2 rooms, 90 years old', 'Three different houses'],
          answer: 1,
          why: 'Each position has a fixed meaning: first the size, then the rooms, then the age. Swapping the positions describes a different house.',
        },
        {
          q: 'What is special about the zero vector (0, 0)?',
          options: ['It points along the x-axis', 'It has length 1', 'It is the vector from (1, 1) to (0, 0)', 'It is no move at all, so it has no direction'],
          answer: 3,
          why: 'Both components are 0, so you do not move. It is the vector from any point to itself. The vector from (1, 1) to (0, 0) is (−1, −1), not the zero vector.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A <b>vector</b> is a move: an arrow with a length and a direction, written as a list of numbers like <span class="m">(3, 1)</span>.</p>
<p>The numbers are its <b>components</b>. The vector from A to B is <b>B − A</b> (tip minus tail); the same vector can be drawn anywhere.</p>
<p><b>Data as vectors</b>: a house, a colour or a word becomes a list of numbers with a fixed meaning for each position. The number of components is the dimension.</p>
<p>The <b>zero vector</b> (0, 0) is no move at all.</p>
<p>Next: 2.2 — adding, subtracting and scaling vectors.</p>`,
    },
  ],
};
