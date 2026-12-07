/* Lesson 2.6 — Linear combination, span, independence and basis. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-6-span',
  title: 'Linear combination, span, independence and basis',
  minutes: 25,
  seo: {
    description: 'Learn linear combinations, span, linear independence and basis with an interactive graph: reach a target point, test dependence with det = 0, use coordinates.',
    teaches: ['Linear combination of vectors', 'Solving s·u + t·v = w', 'Span of vectors', 'Linear independence and dependence', 'Determinant test for two vectors', 'Basis and coordinates in a basis'],
  },
  summary: 'Scale two vectors and add them, and you get a linear combination. Which points can you reach that way? Either the whole plane or only one line — and a single number, the determinant, tells you which. Two vectors that reach everything form a basis: a new set of coordinates.',
  objectives: [
    'compute a linear combination s·u + t·v',
    'find s and t that reach a target point',
    'decide whether the span of two vectors is a line or the whole plane',
    'test two vectors for independence with the determinant',
    'write a point in coordinates of a basis',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Linear combinations: scale, then add</h2>
<p>A robot can only move in two fixed directions: <span class="m">u = (2, 1)</span> and <span class="m">v = (1, 3)</span>. It may use each one as many times as it likes, including fractions of a move and backwards moves. Where can it get to?</p>
<p>Using u once and v twice takes it to</p>
<p class="m">1·(2, 1) + 2·(1, 3) = (2, 1) + (2, 6) = (4, 7)</p>
<p>A sum like this — scale each vector by a number, then add — is called a <b>linear combination</b> of u and v. The numbers s and t are its <b>weights</b> (or coefficients). It uses only the two operations from lesson 2.2.</p>`,
    },
    {
      type: 'math',
      formula: 's·u + t·v',
      caption: 'a linear combination of u and v',
      explain: [
        ['u, v', 'the vectors you are allowed to use'],
        ['s, t', 'any two numbers: how much of u and how much of v (negative = backwards)'],
        ['s·u + t·v', 'the point you reach'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Reaching a target</h2>
<p>Now turn the question around. The target is <span class="m">w = (4, 7)</span>. Which s and t reach it? Write the combination one component at a time:</p>
<ul>
  <li>first components: <span class="m">2s + 1t = 4</span></li>
  <li>second components: <span class="m">1s + 3t = 7</span></li>
</ul>
<p>Two equations, two unknowns — a system like the ones in lesson 1.5. From the first, t = 4 − 2s. Put that into the second: s + 3(4 − 2s) = 7, so s + 12 − 6s = 7, so −5s = −5 and <b>s = 1</b>. Then t = 4 − 2 = <b>2</b>. That matches what we started with.</p>
<p>For two vectors there is also a ready-made formula. It uses one number built from u and v, the <b>determinant</b>:</p>`,
    },
    {
      type: 'math',
      formula: 'det(u, v) = u₁v₂ − u₂v₁ &nbsp;&nbsp; s = (w₁v₂ − w₂v₁) / det &nbsp;&nbsp; t = (u₁w₂ − u₂w₁) / det',
      caption: 'solving s·u + t·v = w when det ≠ 0',
      explain: [
        ['det(u, v)', 'cross-multiply: first of u times second of v, minus second of u times first of v'],
        ['s', 'like det, but with w in place of u'],
        ['t', 'like det, but with w in place of v'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Check with our numbers: det = 2·3 − 1·1 = 5, s = (4·3 − 7·1) / 5 = 5 / 5 = 1, and t = (2·7 − 1·4) / 5 = 10 / 5 = 2. You will see in 3.6 where this formula comes from; for now, it is a fast way to check your answers.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Linear combination s·u + t·v of u = (2, 1) and v = (1, 3) with sliders for s and t, a span grid and the target (4, 7).', defs: ['u = (2, 1)', 'v = (1, 3)'], pair: ['u', 'v'], show: { combo: true, span: true }, target: '(4, 7)', s: 1, t: 1, height: 460 },
      caption: 'The sliders set s and t; the faint arrows show the path, s·u first and then t·v, and the bright arrow is where you end. Move only the t slider until you hit the target P = (4, 7). Then drag P to a new place, for example (−3, 4), and try to reach it with the sliders before pressing “Set s and t”.',
    },
    { type: 'practice', generator: 'linear-combination', count: 4, intro: 'One equation for the first components, one for the second. Solve, then check by plugging s and t back in.' },
    {
      type: 'text',
      html: `
<h2>Span: everything you can reach</h2>
<p>The set of <b>all</b> linear combinations of some vectors is called their <b>span</b>. In the widget above the grid of thin lines shows it: whole-number steps of u and v, and everything in between. With u = (2, 1) and v = (1, 3) the grid covers the entire plane, so every target can be reached.</p>
<p>That is not always the case. Take <span class="m">u = (2, 1)</span> and <span class="m">v = (4, 2)</span>. Here v = 2u: both point along the same line. Every combination s·u + t·v = (s + 2t)·u is just some multiple of u, so the span is <b>only that line</b>. A target off the line, like (3, 3), can never be reached.</p>
<p>The determinant spots this at once: det = 2·2 − 1·4 = 0. In general:</p>
<ul>
  <li><b>det ≠ 0</b> → the two vectors point in truly different directions → their span is the whole plane;</li>
  <li><b>det = 0</b> → they lie on one line → their span is only that line (or a single point, if both are zero).</li>
</ul>
<p>The size of det also has a meaning: |det| is the area of the parallelogram the two arrows make. Arrows on one line make a flat parallelogram with area 0.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Dependent vectors u = (2, 1) and v = (4, 2): det = 0, the span is one line and the target (3, 3) cannot be reached.', defs: ['u = (2, 1)', 'v = (4, 2)'], pair: ['u', 'v'], show: { combo: true, span: true, para: true }, target: '(3, 3)', s: 1, t: 1, height: 440 },
      caption: 'Here v = 2u, so det = 0 and the panel says the target (3, 3) cannot be reached. Drag P onto the line, for example to (6, 3): now many different (s, t) work. Then drag the tip of v off the line and watch det, the parallelogram and the span grid come back.',
    },
    {
      type: 'text',
      html: `
<h2>Independence and basis</h2>
<p>Vectors are <b>linearly dependent</b> when one of them can be built from the others — like v = 2u above. Then that vector adds nothing new to the span. If none of them can be built from the others, they are <b>linearly independent</b>. For two vectors in the plane the test is simple: independent exactly when det ≠ 0.</p>
<p>A <b>basis</b> of the plane is a set of independent vectors whose span is the whole plane. In 2-D every basis has exactly <b>two</b> vectors: one vector only spans a line, and a third vector would always be dependent on the other two.</p>
<p>The most familiar basis is <span class="m">e₁ = (1, 0)</span> and <span class="m">e₂ = (0, 1)</span>. The point (4, 7) means 4·e₁ + 7·e₂ — the ordinary coordinates are the weights in this basis.</p>
<p>But u = (2, 1) and v = (1, 3) are a basis too, and in that basis the same point is <span class="m">1·u + 2·v</span>. So its <b>coordinates in the basis {u, v}</b> are (1, 2). Same point, a different ruler. Because u and v are independent, these weights are unique: no other (s, t) reaches (4, 7).</p>
<p>All of this extends to more dimensions. In 3-D a basis has three independent vectors, and in n dimensions it has n.</p>`,
    },
    { type: 'practice', generator: 'vector-independence', count: 4, intro: 'Compute det = u₁v₂ − u₂v₁. Zero means dependent.' },
    {
      type: 'ai',
      html: `
<ul>
  <li><b>A neural layer is a linear combination.</b> A layer multiplies its input x by a matrix W. In 3.2 you will see that W·x is a linear combination of the columns of W, with the numbers in x as the weights. So the span of those columns is everything the layer can produce (before the bias and the activation are added).</li>
  <li><b>Dependent features cause trouble.</b> Suppose a dataset stores a price twice, once in rupees and once in paise. The second column is 100 times the first: the two are dependent. In linear regression (4.2) the model's weights then have no single best value, because a change in one weight can be cancelled exactly by a change in the other. Spotting dependent columns is part of preparing data.</li>
  <li><b>Coordinates are a choice.</b> The same data can be described in a different basis. PCA (4.6) is exactly that: it picks a new basis in which the first few coordinates carry most of the information.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Coordinates in a basis',
      intro: `<p>Use the determinant formula from this lesson.</p>
<p><b>Task:</b> make <span class="m">coords(w, u, v)</span> return the pair <span class="m">(s, t)</span> with s·u + t·v = w. For the lesson example it should print <span class="m">s = 1.0  t = 2.0</span>. The last line checks your answer by rebuilding w.</p>`,
      code: `import numpy as np

def coords(w, u, v):
    det = u[0] * v[1] - u[1] * v[0]
    # TODO: compute s and t with the determinant formula
    s = 0.0
    t = 0.0
    return s, t

u = np.array([2.0, 1.0])
v = np.array([1.0, 3.0])
w = np.array([4.0, 7.0])
s, t = coords(w, u, v)
print("s =", float(s), " t =", float(t))
print("s*u + t*v =", s * u + t * v)
`,
      check: `import numpy as _np
_s, _t = coords(_np.array([4.0, 7.0]), _np.array([2.0, 1.0]), _np.array([1.0, 3.0]))
assert abs(_s - 1) < 1e-9 and abs(_t - 2) < 1e-9, f"For w = (4, 7), u = (2, 1), v = (1, 3) the answer is s = 1, t = 2, but coords() returned ({_s}, {_t}). s = (w₁v₂ − w₂v₁) / det, t = (u₁w₂ − u₂w₁) / det."
_s, _t = coords(_np.array([-8.0, -2.0]), _np.array([2.0, 2.0]), _np.array([-2.0, 4.0]))
assert abs(_s + 3) < 1e-9 and abs(_t - 1) < 1e-9, "For w = (−8, −2), u = (2, 2), v = (−2, 4) the answer is s = −3, t = 1."
_s, _t = coords(_np.array([3.0, 5.0]), _np.array([1.0, 0.0]), _np.array([0.0, 1.0]))
assert abs(_s - 3) < 1e-9 and abs(_t - 5) < 1e-9, "In the standard basis e₁ = (1, 0), e₂ = (0, 1) the coordinates of (3, 5) are just (3, 5)."
print("Correct: coords() finds the weights s and t.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is the span of <span class="m">(1, 2)</span> and <span class="m">(−2, −4)</span>?',
          options: ['The whole plane', 'Only the point (0, 0)', 'A line through the origin', 'Only the two arrows themselves'],
          answer: 2,
          why: '(−2, −4) = −2·(1, 2), so both lie on one line and det = 1·(−4) − 2·(−2) = 0. Every combination is a multiple of (1, 2): a whole line, not just the two arrows. The span includes all combinations, not only the vectors you started with.',
        },
        {
          q: 'For two vectors in the plane, det(u, v) = 0 means …',
          options: ['they are perpendicular', 'they are dependent: both lie on one line through the origin', 'they both have length 0', 'every target can be reached in exactly one way'],
          answer: 1,
          why: 'det = 0 means the parallelogram they make is flat, so they point along the same line. Perpendicular vectors have dot product 0, which is a different test — their det is not 0.',
        },
        {
          q: 'How many vectors does a basis of the plane (2-D) have?',
          options: ['Exactly 2', 'At least 3', 'Any number, as long as they span the plane', 'Exactly 1'],
          answer: 0,
          why: 'One vector spans only a line. Three vectors in the plane are always dependent, so the third adds nothing. A basis must be independent and span the plane, which in 2-D always means exactly two vectors.',
        },
        {
          q: 'A point has coordinates (1, 2) in the basis {u, v}. What does that mean?',
          options: ['The point is (1, 2) on the ordinary grid', 'u = 1 and v = 2', 'The point is 2·u + 1·v', 'The point is 1·u + 2·v'],
          answer: 3,
          why: 'Coordinates in a basis are the weights of the linear combination: 1 of u plus 2 of v. With u = (2, 1) and v = (1, 3) this is the ordinary point (4, 7), not (1, 2). The order of the weights matches the order of the basis vectors.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A <b>linear combination</b> is s·u + t·v. Reaching a target w means solving two equations for s and t.</p>
<p>The <b>span</b> is everything you can reach: the whole plane if det(u, v) = u₁v₂ − u₂v₁ ≠ 0, only a line if det = 0.</p>
<p><b>Independent</b>: no vector can be built from the others. A <b>basis</b> is an independent set that spans everything — 2 vectors in 2-D, n in n-D.</p>
<p><b>Coordinates in a basis</b> are the weights: (4, 7) has coordinates (1, 2) in the basis u = (2, 1), v = (1, 3).</p>
<p>Next: 2.7 — the same ideas with hundreds of components.</p>`,
    },
  ],
};
