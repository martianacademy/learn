/* Lesson 4.3 — Eigenvalues and eigenvectors. Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-3-eigen',
  title: 'Eigenvalues and eigenvectors',
  minutes: 25,
  seo: {
    description: 'Learn eigenvalues and eigenvectors visually: directions a matrix only stretches, solving det(A − λI) = 0 for 2×2 matrices, and the trace and determinant checks.',
    teaches: ['Eigenvectors as directions that are only stretched', 'Eigenvalues and the equation A·v = λ·v', 'The characteristic equation det(A − λI) = 0', 'Trace and determinant as sum and product of eigenvalues'],
  },
  summary: 'Most vectors change direction when a matrix acts on them. A few special directions do not: the matrix only stretches, shrinks or flips them. These eigenvectors, and their stretch factors, the eigenvalues, describe what a matrix does more simply than its entries do.',
  objectives: [
    'check whether a vector is an eigenvector and read off its eigenvalue',
    'find the eigenvalues of a 2 × 2 matrix from det(A − λI) = 0',
    'find an eigenvector by solving (A − λI)·v = 0',
    'use trace = λ₁ + λ₂ and det = λ₁·λ₂ to check your answers',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Directions that only stretch</h2>
<p>Spin a globe. Every point on its surface moves, except the two poles: the axis direction stays where it is. A matrix often has directions like that too.</p>
<p>From lesson 3.3 you know a 2 × 2 matrix as a transformation of the plane. Take</p>
<p class="m">A = [2 1; 1 2]</p>
<p>and apply it to a few vectors:</p>
<ul>
  <li><span class="m">A·(1, 0) = (2, 1)</span> — a new direction.</li>
  <li><span class="m">A·(1, 1) = (3, 3) = 3·(1, 1)</span> — same direction, 3 times longer.</li>
  <li><span class="m">A·(1, −1) = (1, −1) = 1·(1, −1)</span> — not changed at all.</li>
</ul>
<p>A non-zero vector v whose direction survives is called an <b>eigenvector</b> of A, and the factor it is stretched by is its <b>eigenvalue</b>, written λ (the Greek letter “lambda”). Here <span class="m">(1, 1)</span> is an eigenvector with λ = 3 and <span class="m">(1, −1)</span> is one with λ = 1. (“Eigen” is German for “own”: these are the matrix’s own directions.)</p>`,
    },
    {
      type: 'math',
      formula: 'A·v = λ·v   (v ≠ 0)',
      explain: [
        ['A', 'a square matrix'],
        ['v', 'an eigenvector: a non-zero vector whose direction A does not change'],
        ['λ', 'its eigenvalue: the stretch factor. λ > 1 stretches, 0 < λ < 1 shrinks, λ < 0 also flips the arrow, λ = 0 squashes it to 0'],
      ],
    },
    {
      type: 'text',
      html: `<p>Every multiple of an eigenvector is also an eigenvector with the same λ: <span class="m">A·(2, 2) = (6, 6) = 3·(2, 2)</span>. So it is really a whole <em>line</em> of directions. We usually describe it by one simple vector on that line.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['2', '1', '1', '2'], v: [1, 0], show: { eig: true, vec: true }, height: 440 },
      caption: 'The dashed lines are the eigenvector directions of A = [2 1; 1 2]. Drag the white vector v onto a dashed line: A·v then lies on the same line (3 times longer on one, unchanged on the other). Off the lines, A·v points somewhere else. Then type the shear 1, 1, 0, 1 (only one eigen direction) and the rotation 0, −1, 1, 0 (none at all).',
    },
    {
      type: 'text',
      html: `
<h2>Finding eigenvalues: det(A − λI) = 0</h2>
<p>Move everything in <span class="m">A·v = λ·v</span> to one side. Since <span class="m">λ·v = λI·v</span> (I is the identity matrix):</p>
<p class="m">(A − λI)·v = 0</p>
<p>We want a <em>non-zero</em> v that the matrix <span class="m">A − λI</span> sends to 0. From lessons 3.6–3.7: that is possible only when the matrix squashes the plane, which means its determinant is 0. So the eigenvalues are exactly the numbers λ with</p>`,
    },
    {
      type: 'math',
      formula: 'det(A − λI) = 0   →   λ² − (a + d)·λ + (ad − bc) = 0',
      caption: 'the characteristic equation of A = [a b; c d]',
      explain: [
        ['A − λI', 'A with λ subtracted from each diagonal entry: [a − λ  b; c  d − λ]'],
        ['det(…) = 0', '(a − λ)(d − λ) − bc = 0, multiplied out on the right'],
        ['a + d', 'the <b>trace</b> of A: the sum of the diagonal entries'],
        ['ad − bc', 'the determinant of A'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> <span class="m">A = [4 1; 2 3]</span>. The trace is 4 + 3 = 7 and the determinant is 4·3 − 1·2 = 10, so</p>
<p class="m">λ² − 7λ + 10 = 0  →  (λ − 5)(λ − 2) = 0  →  λ₁ = 5, λ₂ = 2</p>
<p><b>Eigenvectors.</b> For each λ, solve <span class="m">(A − λI)·v = 0</span>:</p>
<ul>
  <li>λ = 5: <span class="m">A − 5I = [−1 1; 2 −2]</span>. The first row says <span class="m">−x + y = 0</span>, so <span class="m">v = (1, 1)</span>. Check: <span class="m">A·(1, 1) = (5, 5)</span>.</li>
  <li>λ = 2: <span class="m">A − 2I = [2 1; 2 1]</span>. The row says <span class="m">2x + y = 0</span>, so <span class="m">v = (1, −2)</span>. Check: <span class="m">A·(1, −2) = (2, −4) = 2·(1, −2)</span>.</li>
</ul>
<p>The two rows of <span class="m">A − λI</span> always say the same thing (one is a multiple of the other) — that is what determinant 0 means. So you only need one row.</p>`,
    },
    { type: 'practice', generator: 'eigenvalues-2x2', count: 3, intro: 'Write λ² − (trace)·λ + det = 0 and factor it. Triangular matrices are a shortcut: the eigenvalues are on the diagonal.' },
    { type: 'practice', generator: 'eigenvector-2x2', count: 3, intro: 'Subtract λ from the diagonal, take a row with a non-zero second entry, and solve for y.' },
    {
      type: 'text',
      html: `
<h2>Two quick checks, and when there are none</h2>
<p>The characteristic equation factors as <span class="m">(λ − λ₁)(λ − λ₂) = λ² − (λ₁ + λ₂)·λ + λ₁·λ₂</span>. Compare with <span class="m">λ² − (a + d)·λ + (ad − bc)</span>:</p>
<ul>
  <li><b>trace</b> = sum of the eigenvalues: <span class="m">a + d = λ₁ + λ₂</span>. For [4 1; 2 3]: 7 = 5 + 2.</li>
  <li><b>determinant</b> = product of the eigenvalues: <span class="m">ad − bc = λ₁·λ₂</span>. For [4 1; 2 3]: 10 = 5·2.</li>
</ul>
<p>The determinant rule matches lesson 3.6: det is how much areas grow, and stretching by λ₁ in one direction and λ₂ in the other grows areas by λ₁·λ₂.</p>
<p>Some matrices have <b>no real eigenvectors</b>. The rotation by 90°, <span class="m">[0 −1; 1 0]</span>, turns every arrow, so no direction survives. Its equation <span class="m">λ² + 1 = 0</span> has no real solution. (It has <em>complex</em> solutions ±i, which we will not need in this course.)</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Eigenvectors answer the question “what does this matrix do <em>in the long run</em>, or <em>along its main directions</em>?” Two places you will meet them:</p>
<ul>
  <li><b>PCA</b> (lesson 4.6) finds the directions in which a dataset varies most. They are the eigenvectors of the data’s covariance matrix, and the eigenvalues say how much variation each direction holds.</li>
  <li><b>Repeated multiplication.</b> If the same matrix is applied again and again, as in a recurrent neural network that reuses one weight matrix at every time step, components along directions with |λ| > 1 grow at every step and those with |λ| < 1 shrink. In this simplified, linear picture, that is one way to see why such networks can suffer from exploding or vanishing gradients. The next lesson shows how eigenvalues make matrix powers easy to compute.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Eigenvalues from trace and determinant',
      intro: `<p><span class="m">np.linalg.eigvals(A)</span> returns the eigenvalues of a square matrix. Here you compute them yourself for a 2 × 2 matrix with the quadratic formula: the roots of <span class="m">λ² − t·λ + d = 0</span> are <span class="m">(t ± √(t² − 4d)) / 2</span>, where t is the trace and d the determinant.</p>
<p><b>Task:</b> make <span class="m">eig2(A)</span> return the two eigenvalues, larger first. For [4 1; 2 3] it should print (5.0, 2.0).</p>`,
      code: `import numpy as np

def eig2(A):
    # TODO: use the trace t and determinant d of A; return (larger, smaller)
    t = 0.0
    d = 0.0
    return 0.0, 0.0

A = np.array([[4.0, 1.0], [2.0, 3.0]])
print("yours: ", eig2(A))
print("NumPy: ", np.sort(np.linalg.eigvals(A))[::-1])

# an eigenvector check: A·v should equal λ·v
v = np.array([1.0, -2.0])
print("A·v =", A @ v, "  2·v =", 2 * v)
`,
      check: `import numpy as _np
for _A in ([[4, 1], [2, 3]], [[2, 1], [1, 2]], [[0, 1], [-2, -3]], [[7, -4], [5, -2]]):
    _A = _np.array(_A, float)
    _got = eig2(_A)
    _want = sorted(_np.linalg.eigvals(_A).real, reverse=True)
    assert len(_got) == 2, "eig2 should return two numbers."
    assert abs(_got[0] - _want[0]) < 1e-9 and abs(_got[1] - _want[1]) < 1e-9, f"For A = {_A.tolist()} the eigenvalues are {_want[0]:g} and {_want[1]:g}, but eig2 returned {_got}. t = A[0,0] + A[1,1], d = A[0,0]*A[1,1] - A[0,1]*A[1,0]."
print("Correct: eig2() matches np.linalg.eigvals on four matrices.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'For <span class="m">A = [3 0; 0 −1]</span>, which statement is true?',
          options: ['(1, 1) is an eigenvector with λ = 2', '(0, 1) is an eigenvector with λ = −1', 'A has no eigenvectors because of the negative entry', '(1, 0) is an eigenvector with λ = 1'],
          answer: 1,
          why: 'A·(0, 1) = (0, −1) = −1·(0, 1): the arrow is flipped but stays on its line, so λ = −1. A·(1, 0) = (3, 0) gives λ = 3. A·(1, 1) = (3, −1) is not a multiple of (1, 1).',
        },
        {
          q: 'Why do we solve <span class="m">det(A − λI) = 0</span> to find eigenvalues?',
          options: ['Because A − λI must be the identity', 'Because (A − λI)·v = 0 can have a non-zero solution v only when A − λI squashes space, i.e. has determinant 0', 'Because eigenvalues are always 0', 'Because the determinant of A is always the largest eigenvalue'],
          answer: 1,
          why: 'If det(A − λI) ≠ 0 the matrix is invertible, and then (A − λI)·v = 0 forces v = 0. Eigenvectors must be non-zero, so we need det = 0.',
        },
        {
          q: 'A 2 × 2 matrix has trace 6 and determinant 8. What are its eigenvalues?',
          options: ['6 and 8', '2 and 4', '3 and 3', '−2 and −4'],
          answer: 1,
          why: 'λ₁ + λ₂ = 6 and λ₁·λ₂ = 8, so the eigenvalues are 2 and 4 (λ² − 6λ + 8 = (λ − 2)(λ − 4)).',
        },
        {
          q: 'Why does the 90° rotation <span class="m">[0 −1; 1 0]</span> have no real eigenvector?',
          options: ['Its determinant is 0', 'It turns every non-zero arrow by 90°, so no direction stays on its own line', 'Its trace is 1', 'All of its entries are 0 or ±1'],
          answer: 1,
          why: 'An eigenvector must stay on its line. A 90° turn moves every direction off itself. Algebraically, λ² + 1 = 0 has no real solution. Its determinant is 1, not 0.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>An <b>eigenvector</b> v of A keeps its direction: <span class="m">A·v = λ·v</span>; the <b>eigenvalue</b> λ is the stretch factor.</p>
<p>Eigenvalues solve <span class="m">det(A − λI) = 0</span>; for 2 × 2 that is <span class="m">λ² − (a + d)·λ + (ad − bc) = 0</span>.</p>
<p>Eigenvectors solve <span class="m">(A − λI)·v = 0</span>; one row is enough.</p>
<p>Checks: <b>trace</b> = λ₁ + λ₂ and <b>det</b> = λ₁·λ₂. Rotations can have no real eigenvectors.</p>
<p>Next: diagonalization — using eigenvectors to compute matrix powers and to see where a process settles in the long run.</p>`,
    },
  ],
};
