/* Lesson 2.5 — Projection. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-5-projection',
  title: 'Projection',
  minutes: 20,
  seo: {
    description: 'Learn vector projection step by step: the shadow of one vector on another, the formula from the dot product, and the perpendicular component.',
    teaches: ['Vector projection', 'Scalar projection (length of the shadow)', 'Projection formula from the dot product', 'Perpendicular component', 'Closest point on a line'],
  },
  summary: 'Shine a light straight down onto a line and a vector casts a shadow on it. That shadow is the projection: the part of the vector that points along the line. It comes straight from the dot product, and it is the idea behind least squares and PCA.',
  objectives: [
    'describe the projection of u onto b as the shadow of u on the line of b',
    'compute the projection with the formula (u·b / b·b)·b',
    'split a vector into a part along b and a part perpendicular to b',
    'explain why the projection is the closest point on the line',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A shadow on a line</h2>
<p>You walk the move <span class="m">u = (3, 4)</span>: 3 east and 4 north. How much of that walk went east? Exactly 3. If the sun stood straight above and the ground were the x-axis, the shadow of your arrow would be <span class="m">(3, 0)</span>.</p>
<p>That shadow is the <b>projection</b> of u onto the direction east, <span class="m">b = (1, 0)</span>. It keeps the part of u that points along b and throws away the rest.</p>
<p>The same works for any direction b, not just the axes. Draw the line through the origin in the direction of b. From the tip of u, drop a line that meets it at a right angle. Where it lands is the tip of the projection.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Vector u = (2, 4) and its projection (3, 1) onto b = (3, 1), with the perpendicular drop line and the formula worked out.', defs: ['u = (2, 4)', 'b = (3, 1)'], pair: ['u', 'b'], show: { proj: true, combo: false }, height: 420 },
      caption: 'The faint arrow labelled “proj” is the shadow of u on the line of b; the dashed grey line drops from the tip of u to it at a right angle. At the start the shadow is exactly (3, 1), so it lies under the arrow of b; the side panel works out the formula. Drag the tip of u to (5, 5) and watch the shadow grow past b. Then drag u to (−1, 3): the shadow disappears, because u is now perpendicular to b. Then drag u to (−4, 1) and watch the shadow point the opposite way to b.',
    },
    {
      type: 'text',
      html: `
<h2>The formula from the dot product</h2>
<p>In 2.4 you learned that <span class="m">u·b = |u|·|b|·cos θ</span>, where θ is the angle between the arrows. In the right triangle formed by u and its shadow, the shadow's length is <span class="m">|u|·cos θ</span>. Divide the dot product by |b| and that is exactly what is left:</p>`,
    },
    {
      type: 'math',
      formula: 'shadow length = u·b / |b|',
      caption: 'scalar projection',
      explain: [
        ['u·b', 'the dot product of u and b (2.4)'],
        ['|b|', 'the length of b (2.3)'],
        ['sign', 'positive when the angle is under 90°; negative when the shadow points against b'],
      ],
    },
    {
      type: 'text',
      html: `
<p>To turn that length into an arrow, multiply it by the unit vector <span class="m">b / |b|</span> from 2.3. The two divisions by |b| combine into one division by <span class="m">|b|² = b·b</span>, which gives the formula you will use:</p>`,
    },
    {
      type: 'math',
      formula: 'proj of u onto b = (u·b / b·b) · b',
      caption: 'vector projection',
      explain: [
        ['u·b', 'how much u and b point the same way'],
        ['b·b', 'the length of b squared — no square roots needed'],
        ['u·b / b·b', 'one number: how many copies of b the shadow is'],
        ['· b', 'that many copies of b: the shadow as an arrow'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example 1.</b> u = (2, 4) and b = (3, 1), as in the widget.</p>
<ol>
  <li><span class="m">u·b = 2·3 + 4·1 = 10</span></li>
  <li><span class="m">b·b = 3² + 1² = 10</span></li>
  <li><span class="m">proj = (10 / 10)·(3, 1) = (3, 1)</span>. The shadow is exactly one copy of b.</li>
</ol>
<p><b>Example 2.</b> The pair from 2.4, u = (3, 1) and v = (1, 2): <span class="m">u·v = 5</span>, <span class="m">v·v = 5</span>, so the projection of u onto v is <span class="m">(5 / 5)·(1, 2) = (1, 2)</span>.</p>
<p>Notice that the length of b does not matter. Project onto <span class="m">2b = (6, 2)</span> instead: u·(2b) = 20 and (2b)·(2b) = 40, so you get (20 / 40)·(6, 2) = (3, 1) again. Projection depends only on the <b>line</b> b lies on.</p>`,
    },
    { type: 'practice', generator: 'vector-projection', count: 4, intro: 'Two dot products, one division, then multiply b by the result. Fractions are fine.' },
    {
      type: 'text',
      html: `
<h2>The perpendicular part</h2>
<p>What is left after you remove the shadow? Subtract: <span class="m">u − proj = (2, 4) − (3, 1) = (−1, 3)</span>. Check it with the dot product: <span class="m">(−1, 3)·(3, 1) = −3 + 3 = 0</span>. The leftover is <b>perpendicular</b> to b.</p>
<p>So every vector splits into two pieces, one along b and one at a right angle to it:</p>`,
    },
    {
      type: 'math',
      formula: 'u = proj + (u − proj)',
      explain: [
        ['proj', 'the part of u along b'],
        ['u − proj', 'the part of u perpendicular to b: its dot product with b is 0'],
      ],
    },
    {
      type: 'text',
      html: `
<p>This split has one more meaning. The projection is the point on the line of b that is <b>closest</b> to the tip of u, and the perpendicular part is the shortest path from u to the line. In the example, the distance from (2, 4) to the line of b is <span class="m">|(−1, 3)| = √10 ≈ 3.16</span>. Any other point on the line is further away, because a slanted path is the long side of a right triangle.</p>`,
    },
    { type: 'practice', generator: 'vector-projection', level: 3, count: 3, title: 'The perpendicular part', intro: 'Find the projection first, then subtract it from u. Check that your answer has dot product 0 with b.' },
    {
      type: 'ai',
      html: `
<p>“Find the closest point on a line (or a flat surface)” comes up all over machine learning, and the answer is always a projection.</p>
<ul>
  <li><b>Least squares</b> (4.2): when no line passes through all your data points, linear regression finds the best possible fit by projecting the vector of true answers onto the set of answers the model can produce. The leftover perpendicular part is the error that cannot be removed.</li>
  <li><b>PCA</b> (4.6): to compress data, each data point is replaced by its projections onto a few well-chosen directions.</li>
  <li><b>Gram–Schmidt</b> (4.1): to build directions that are all at right angles to each other, you take vectors one by one and subtract their projections onto the earlier ones — exactly the “u − proj” step above.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Projection in NumPy',
      intro: `<p><span class="m">np.dot(u, b)</span> gives the dot product u·b.</p>
<p><b>Task:</b> make <span class="m">proj(u, b)</span> return the projection of u onto b, using the formula from this lesson. For the widget example it should print <span class="m">[3. 1.]</span>, and the leftover part should have dot product 0 with b.</p>`,
      code: `import numpy as np

def proj(u, b):
    # TODO: return (u·b / b·b) · b
    return np.zeros_like(b, dtype=float)

u = np.array([2.0, 4.0])
b = np.array([3.0, 1.0])
p = proj(u, b)
print("projection:", p)
print("leftover u - p:", u - p)
print("leftover · b:", np.dot(u - p, b))
`,
      check: `import numpy as _np
_r = _np.asarray(proj(_np.array([2.0, 4.0]), _np.array([3.0, 1.0])), dtype=float)
assert _np.allclose(_r, [3, 1]), f"For u = (2, 4) and b = (3, 1) the projection is (3, 1), but proj() returned {_r}. Divide u·b by b·b, then multiply b by that number."
assert _np.allclose(proj(_np.array([3.0, 1.0]), _np.array([1.0, 2.0])), [1, 2]), "For u = (3, 1) and b = (1, 2) the projection is (1, 2)."
assert _np.allclose(proj(_np.array([1.0, 2.0, 3.0]), _np.array([0.0, 0.0, 2.0])), [0, 0, 3]), "In 3-D, the shadow of (1, 2, 3) on the z-axis is (0, 0, 3)."
print("Correct: proj() works in 2-D and 3-D.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'u is perpendicular to b. What is the projection of u onto b?',
          options: ['u itself', 'b itself', 'The zero vector', 'It is not defined'],
          answer: 2,
          why: 'Perpendicular means u·b = 0, so the formula gives (0 / b·b)·b = (0, 0). In the picture, an arrow standing at a right angle to the line casts no shadow on it.',
        },
        {
          q: 'Why does the projection formula divide by b·b and not just by |b|?',
          options: ['To make the answer an integer', 'One |b| turns the dot product into a length, the other turns b into a unit vector', 'Because b·b is always 1', 'It is a convention; dividing by |b| gives the same answer'],
          answer: 1,
          why: 'Shadow length = u·b / |b|, and the direction is b / |b|. Multiplying them divides by |b| twice, which is b·b. Dividing only once would make the answer change when you make b longer.',
        },
        {
          q: 'After you subtract the projection from u, what is true of the leftover <span class="m">u − proj</span>?',
          options: ['It is perpendicular to b', 'It points the same way as b', 'It is always shorter than b', 'It is the zero vector'],
          answer: 0,
          why: 'The leftover has dot product 0 with b: it is the part of u at a right angle to the line. It is the zero vector only when u already lies on the line of b.',
        },
        {
          q: 'Which statement about the projection of u onto the line of b is true?',
          options: ['It is the point on the line furthest from u', 'It depends on how long b is', 'It always has the same length as u', 'It is the point on the line closest to the tip of u'],
          answer: 3,
          why: 'The path from u to its projection meets the line at a right angle, and that is the shortest path. Replacing b by 2b gives the same line and the same projection, and the shadow is usually shorter than u.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Projection</b> = the shadow of u on the line of b: <span class="m">(u·b / b·b)·b</span>. Example: (2, 4) onto (3, 1) gives (3, 1).</p>
<p>The <b>shadow length</b> is <span class="m">u·b / |b|</span>; it is negative when the shadow points against b.</p>
<p><b>Split</b>: u = proj + (u − proj), where the second part is perpendicular to b. The projection is the closest point on the line.</p>
<p>Next: 2.6 — combining vectors to reach any point, and what span and basis mean.</p>`,
    },
  ],
};
