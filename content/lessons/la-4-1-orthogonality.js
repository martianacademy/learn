/* Lesson 4.1 — Orthogonality, orthonormal bases and Gram–Schmidt. Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-1-orthogonality',
  title: 'Orthogonality, orthonormal bases and Gram–Schmidt',
  minutes: 25,
  seo: {
    description: 'Learn orthogonality step by step: perpendicular vectors, orthonormal bases, Gram–Schmidt and orthogonal matrices (QᵀQ = I), with interactive practice.',
    teaches: ['Orthogonal (perpendicular) vectors', 'Orthonormal bases and coordinates by dot products', 'The Gram–Schmidt process', 'Orthogonal matrices and rotations (QᵀQ = I)'],
  },
  summary: 'Perpendicular directions do not get in each other’s way. A basis made of perpendicular unit vectors makes coordinates as easy as one dot product each, Gram–Schmidt builds such a basis from any vectors, and matrices built from it turn space without stretching it.',
  objectives: [
    'recognize orthogonal vectors and orthonormal bases',
    'find coordinates in an orthonormal basis with dot products',
    'carry out a Gram–Schmidt step by subtracting a projection',
    'check whether a matrix is orthogonal with QᵀQ = I',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Why perpendicular directions are convenient</h2>
<p>Give a friend directions in a city laid out on a grid: “walk 3 blocks east, then 4 blocks north.” The two instructions do not interfere. Walking north does not change how far east you are. That is because east and north are <b>perpendicular</b>.</p>
<p>Now imagine one street ran north-east instead. Walking along it changes both your east and your north position at once, so working out your directions becomes a small puzzle. This lesson is about keeping things like the first city.</p>
<p>In linear algebra, perpendicular vectors are called <b>orthogonal</b> (from the Greek for “right angle”). From lesson 2.4 you know the test: two vectors are orthogonal when their dot product is 0.</p>
<ul>
  <li><span class="m">(1, 2)·(−2, 1) = −2 + 2 = 0</span> → orthogonal.</li>
  <li><span class="m">(1, 1, 0)·(1, −1, 0) = 1 − 1 + 0 = 0</span> → orthogonal, in 3-D.</li>
  <li><span class="m">(1, 2)·(2, 1) = 2 + 2 = 4</span> → not orthogonal.</li>
</ul>
<p>A set of vectors where <em>every pair</em> is orthogonal is called an <b>orthogonal set</b>. For example <span class="m">(1, 1, 0)</span>, <span class="m">(1, −1, 0)</span> and <span class="m">(0, 0, 1)</span>: all three dot products are 0.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Orthonormal bases: coordinates by dot products</h2>
<p>A vector of length 1 is called a <b>unit vector</b>. An <b>orthonormal basis</b> is a basis whose vectors are all unit vectors and all orthogonal to each other: “ortho” (perpendicular) + “normal” (length 1).</p>
<p>The standard basis <span class="m">(1, 0), (0, 1)</span> is orthonormal. So is this turned one:</p>
<p class="m">q₁ = (3/5, 4/5) = (0.6, 0.8)    q₂ = (−4/5, 3/5) = (−0.8, 0.6)</p>
<p>Check: <span class="m">|q₁| = √(0.36 + 0.64) = 1</span>, <span class="m">|q₂| = 1</span>, and <span class="m">q₁·q₂ = −0.48 + 0.48 = 0</span>.</p>
<p>In lesson 2.6 you wrote vectors in a basis; finding the coordinates in a general basis means solving a system of equations (lesson 3.8). With an orthonormal basis there is nothing to solve: <b>each coordinate is one dot product</b>. Take <span class="m">x = (2, 1)</span>:</p>
<ul>
  <li><span class="m">c₁ = q₁·x = 0.6·2 + 0.8·1 = 2</span></li>
  <li><span class="m">c₂ = q₂·x = −0.8·2 + 0.6·1 = −1</span></li>
</ul>
<p>Check that it rebuilds x: <span class="m">2·(0.6, 0.8) + (−1)·(−0.8, 0.6) = (1.2 + 0.8, 1.6 − 0.6) = (2, 1)</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'x = (q₁·x)·q₁ + (q₂·x)·q₂ + … + (qₙ·x)·qₙ',
      caption: 'coordinates in an orthonormal basis',
      explain: [
        ['q₁, …, qₙ', 'an orthonormal basis: unit vectors, all perpendicular to each other'],
        ['qᵢ·x', 'the i-th coordinate of x: just a dot product'],
        ['(qᵢ·x)·qᵢ', 'the projection of x onto qᵢ — its “shadow” along that direction (lesson 2.5)'],
      ],
    },
    {
      type: 'text',
      html: `<p>Why does it work? Dot both sides of <span class="m">x = c₁q₁ + c₂q₂</span> with <span class="m">q₁</span>. Because <span class="m">q₁·q₁ = 1</span> and <span class="m">q₂·q₁ = 0</span>, everything except <span class="m">c₁</span> disappears: <span class="m">q₁·x = c₁</span>.</p>`,
    },
    { type: 'practice', generator: 'orthonormal-coords', count: 3, intro: 'One dot product per coordinate. Keep the factor in front of each q (like 1/5) until the end.' },
    {
      type: 'text',
      html: `
<h2>Gram–Schmidt: making vectors perpendicular</h2>
<p>Most bases you meet are not orthonormal. The <b>Gram–Schmidt process</b> turns any set of independent vectors into an orthonormal set that spans the same space. The idea is one move, repeated: <em>remove the part that points along the directions you already have</em>.</p>
<p>Start with <span class="m">a = (3, 1)</span> and <span class="m">b = (2, 2)</span>. Keep <span class="m">a</span>. The part of <span class="m">b</span> along <span class="m">a</span> is its projection:</p>
<p class="m">proj<sub>a</sub>(b) = (a·b / a·a)·a = (8 / 10)·(3, 1) = (2.4, 0.8)</p>
<p>Subtract it: <span class="m">w = b − proj<sub>a</sub>(b) = (2, 2) − (2.4, 0.8) = (−0.4, 1.2)</span>. Check: <span class="m">a·w = −1.2 + 1.2 = 0</span>. Perpendicular.</p>
<p>Finally divide each vector by its length to make it a unit vector. <span class="m">|a| = √10</span> and <span class="m">|w| = √(0.16 + 1.44) = √1.6</span>, which gives</p>
<p class="m">q₁ = (3, 1)/√10 ≈ (0.949, 0.316)    q₂ = (−1, 3)/√10 ≈ (−0.316, 0.949)</p>`,
    },
    {
      type: 'math',
      formula: 'w = b − (a·b / a·a)·a',
      caption: 'one Gram–Schmidt step',
      explain: [
        ['a', 'the direction you keep'],
        ['(a·b / a·a)·a', 'the projection of b onto a: the part of b that points along a'],
        ['w', 'what is left of b; it is perpendicular to a'],
      ],
    },
    {
      type: 'widget', name: 'vectors',
      config: { defs: ['a = (3, 1)', 'b = (2, 2)', 'p = proj(b, a)', 'w = b - p'], pair: ['a', 'w'], height: 420 },
      caption: 'p is the projection of b onto a, and w = b − p. Drag the tips of a and b anywhere: w changes, but the panel always shows a·w = 0 — the angle between a and w stays 90°.',
    },
    {
      type: 'text',
      html: `<p>In 3-D you do the same thing one more time. With orthonormal <span class="m">q₁, q₂</span> already found, take the third vector <span class="m">c</span>, subtract its projections onto both, and normalize:</p>
<p class="m">w₃ = c − (q₁·c)·q₁ − (q₂·c)·q₂,   q₃ = w₃ / |w₃|</p>
<p>Each new vector loses its parts along all the earlier directions. If what is left is the zero vector, the new vector was not independent of the earlier ones (it was in their span), so it adds no new direction.</p>`,
    },
    { type: 'practice', generator: 'gram-schmidt-2d', count: 3, intro: 'Compute a·b and a·a, scale a by their ratio, and subtract from b. The last problems are in 3-D: same steps, three entries.' },
    {
      type: 'text',
      html: `
<h2>Orthogonal matrices: turning without stretching</h2>
<p>Put an orthonormal basis into the columns of a square matrix <span class="m">Q</span>. Such a matrix is called an <b>orthogonal matrix</b>. Entry (i, j) of <span class="m">QᵀQ</span> is “column i · column j”, which is 1 when i = j and 0 otherwise. So</p>`,
    },
    {
      type: 'math',
      formula: 'QᵀQ = I   so   Q⁻¹ = Qᵀ',
      explain: [
        ['Q', 'a square matrix whose columns are orthonormal'],
        ['Qᵀ', 'the transpose: rows and columns swapped'],
        ['Q⁻¹ = Qᵀ', 'the inverse costs nothing: just transpose'],
      ],
    },
    {
      type: 'text',
      html: `<p>Every rotation is an orthogonal matrix. The rotation by an angle θ is</p>
<p class="m">R = [cos θ  −sin θ; sin θ  cos θ]</p>
<p>Its columns <span class="m">(cos θ, sin θ)</span> and <span class="m">(−sin θ, cos θ)</span> have length 1 (because cos²θ + sin²θ = 1) and dot product 0. Orthogonal matrices keep every length and every angle the same: <span class="m">|Qx| = |x|</span>. Their determinant is 1 (a rotation) or −1 (a rotation combined with a mirror flip).</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['cos(30)', '-sin(30)', 'sin(30)', 'cos(30)'], show: { eig: false, vec: true }, height: 420 },
      caption: 'A rotation by 30°. The unit square stays a square and det = 1. Now type the shear 1, 1, 0, 1 into the matrix: the square becomes a slanted parallelogram — a shear is not orthogonal. Then try 0, 1, 1, 0 (a mirror): orthogonal again, with det = −1.',
    },
    { type: 'practice', generator: 'orthogonal-check', count: 3, intro: 'Columns must have length 1 and be perpendicular. Watch for matrices that pass only one of the two tests.' },
    {
      type: 'ai',
      html: `
<p>Orthogonality shows up in machine learning in a few concrete places:</p>
<ul>
  <li><b>Cheap coordinates.</b> In an orthonormal basis, a coordinate is one dot product. PCA (lesson 4.6) builds exactly such a basis for a dataset, and each point’s new coordinates are dot products with it.</li>
  <li><b>Stable signals.</b> Multiplying by an orthogonal matrix keeps lengths unchanged. Some neural networks start their weight matrices as random orthogonal matrices for this reason (PyTorch has <span class="m">torch.nn.init.orthogonal_</span>). In a purely linear stack of such layers, signals neither blow up nor fade away as they pass through.</li>
  <li><b>Solving least squares.</b> Gram–Schmidt written in matrix form is the <b>QR decomposition</b> (<span class="m">np.linalg.qr</span>). It is a standard, numerically stable way to fit the regression lines of the next lesson.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Gram–Schmidt in NumPy',
      intro: `<p>Write one Gram–Schmidt step and normalize. <span class="m">np.dot(a, b)</span> is the dot product and <span class="m">np.linalg.norm(v)</span> is the length.</p>
<p><b>Task:</b> make <span class="m">gram_schmidt(a, b)</span> return <span class="m">q1, q2</span>: <span class="m">q1</span> is <span class="m">a</span> divided by its length; <span class="m">q2</span> is <span class="m">b</span> minus its projection onto <span class="m">a</span>, divided by its length. For a = (3, 1), b = (2, 2) you should get about (0.9487, 0.3162) and (−0.3162, 0.9487).</p>`,
      code: `import numpy as np

def gram_schmidt(a, b):
    # TODO: return two orthonormal vectors q1, q2 (q1 along a)
    q1 = a
    q2 = b
    return q1, q2

a = np.array([3.0, 1.0])
b = np.array([2.0, 2.0])
q1, q2 = gram_schmidt(a, b)
print("q1 =", np.round(q1, 4), " q2 =", np.round(q2, 4))
print("q1·q2 =", round(float(np.dot(q1, q2)), 6))
Q = np.column_stack([q1, q2])
print("QᵀQ =")
print(np.round(Q.T @ Q, 6))
`,
      check: `import numpy as _np
for _a, _b in [((3.0, 1.0), (2.0, 2.0)), ((1.0, 2.0, 2.0), (1.0, 0.0, 1.0)), ((0.0, 2.0), (5.0, 1.0))]:
    _a, _b = _np.array(_a), _np.array(_b)
    _q1, _q2 = gram_schmidt(_a, _b)
    _q1, _q2 = _np.asarray(_q1, float), _np.asarray(_q2, float)
    assert abs(_np.linalg.norm(_q1) - 1) < 1e-9 and abs(_np.linalg.norm(_q2) - 1) < 1e-9, f"For a = {_a}, b = {_b}: both vectors must have length 1. Divide each by np.linalg.norm(...)."
    assert abs(_np.dot(_q1, _q2)) < 1e-9, f"For a = {_a}, b = {_b}: q1·q2 should be 0. Subtract the projection (a·b / a·a)·a from b before normalising."
    assert _np.allclose(_q1, _a / _np.linalg.norm(_a)), "q1 should point along a (a divided by its length)."
    assert _np.dot(_q2, _b) > 0, "q2 should be b minus its projection, normalised (not its negative)."
print("Correct: gram_schmidt() gives orthonormal vectors for all three test pairs, in 2-D and 3-D.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Vectors <span class="m">q₁, q₂</span> are an orthonormal basis of the plane. How do you find the coordinate <span class="m">c₁</span> of a vector x?',
          options: ['Solve a 2 × 2 system with elimination', 'Compute the dot product q₁·x', 'Divide the first entry of x by the first entry of q₁', 'Compute |x| · |q₁|'],
          answer: 1,
          why: 'Dot x = c₁q₁ + c₂q₂ with q₁: q₁·q₁ = 1 and q₂·q₁ = 0, so q₁·x = c₁. Elimination also works, but it is unnecessary for an orthonormal basis.',
        },
        {
          q: 'The columns of <span class="m">[2 0; 0 2]</span> are perpendicular. Is it an orthogonal matrix?',
          options: ['Yes, perpendicular columns are enough', 'Yes, because its determinant is positive', 'No, its columns have length 2, not 1', 'No, because it is diagonal'],
          answer: 2,
          why: 'An orthogonal matrix needs orthonormal columns: perpendicular and of length 1. Here QᵀQ = 4I, not I. It doubles every length, which an orthogonal matrix never does.',
        },
        {
          q: 'In a Gram–Schmidt step you compute <span class="m">w = b − proj<sub>a</sub>(b)</span> and get the zero vector. What does that tell you?',
          options: ['b was already perpendicular to a', 'b points along a (it is a multiple of a), so it adds no new direction', 'You made an arithmetic mistake, w is never zero', 'a has length 1'],
          answer: 1,
          why: 'w = 0 means b equals its own projection onto a, so b lies on the line of a. If b were perpendicular to a, the projection would be 0 and w would equal b.',
        },
        {
          q: 'Why is the inverse of an orthogonal matrix easy to find?',
          options: ['Its determinant is 0', 'It is always the identity', 'Q⁻¹ = Qᵀ, so you only transpose it', 'Every entry is 0 or 1'],
          answer: 2,
          why: 'QᵀQ = I says exactly that Qᵀ undoes Q. Transposing costs no arithmetic at all, while a general inverse needs elimination (lessons 3.7–3.8).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Orthogonal</b> vectors have dot product 0. An <b>orthonormal basis</b> has unit vectors that are all orthogonal.</p>
<p>In an orthonormal basis each coordinate is one dot product: <span class="m">cᵢ = qᵢ·x</span>.</p>
<p><b>Gram–Schmidt</b> makes vectors perpendicular by subtracting projections: <span class="m">w = b − (a·b / a·a)·a</span>, then normalizing.</p>
<p>An <b>orthogonal matrix</b> has orthonormal columns: <span class="m">QᵀQ = I</span>, <span class="m">Q⁻¹ = Qᵀ</span>. Rotations and mirror flips are examples; they keep lengths and angles.</p>
<p>Next: least squares — what to do when a system has more equations than unknowns and no exact solution.</p>`,
    },
  ],
};
