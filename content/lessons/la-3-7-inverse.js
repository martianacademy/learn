/* Lesson 3.7 — Inverse. Every number checked with sympy/NumPy (see the Track 3 part-B report). */
const mat = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;

export default {
  id: 'la-3-7-inverse',
  title: 'Inverse',
  minutes: 20,
  seo: {
    description: 'Learn the inverse of a matrix: undoing a transformation, A·A⁻¹ = I, the 2×2 formula, [A | I] elimination, when no inverse exists, and solving Ax = b.',
    teaches: ['Inverse of a matrix', 'Identity A·A⁻¹ = I', '2×2 inverse formula', 'Inverse by Gauss–Jordan elimination on [A | I]', 'When a matrix has no inverse', 'Solving Ax = b with the inverse and why elimination is preferred'],
  },
  summary: 'If a matrix moves every point somewhere, its <b>inverse</b> moves every point back. In this lesson you learn when such an undo exists, how to compute it, and why in practice you usually solve equations without it.',
  objectives: [
    'explain the inverse as the transformation that undoes A, with <span class="m">A·A⁻¹ = A⁻¹·A = I</span>',
    'compute the inverse of a 2×2 matrix with the formula',
    'find an inverse by elimination on <span class="m">[A | I]</span>',
    'decide whether an inverse exists, and solve <span class="m">A·x = b</span> with it',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Undoing a transformation</h2>
<p>Most editing apps have an Undo button. You stretch a picture, then press Undo, and it is back to the original. For matrices, the Undo is called the <b>inverse</b>.</p>
<p>Take the photo matrix from the last lesson, ${mat([[2, 0], [0, 3]])}. It doubles every width and triples every height. To undo it, halve the widths and divide the heights by 3. That is the matrix ${mat([['1/2', 0], [0, '1/3']])}.</p>
<p>Doing one and then the other changes nothing. In 3.5 you met the matrix that changes nothing: the <b>identity</b> I, with 1s on the diagonal and 0s elsewhere. So the inverse is defined by this rule:</p>`,
    },
    {
      type: 'math',
      formula: 'A·A⁻¹ = A⁻¹·A = I',
      caption: 'definition of the inverse',
      explain: [
        ['A', 'a square matrix (same number of rows and columns)'],
        ['A⁻¹', 'its inverse, read “A inverse”. The −1 is a name, not a power of a number: A⁻¹ is not 1/A entry by entry'],
        ['I', 'the identity matrix of the same size'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Check it for our example: ${mat([[2, 0], [0, 3]])}·${mat([['1/2', 0], [0, '1/3']])} = ${mat([['2·(1/2)', 0], [0, '3·(1/3)']])} = ${mat([[1, 0], [0, 1]])}.</p>
<p>Only square matrices can have an inverse, and, as you will see, not even all of those.</p>
<h2>The 2×2 formula</h2>
<p>For a 2×2 matrix there is a ready formula. It uses the determinant from 3.6:</p>`,
    },
    {
      type: 'math',
      formula: '[a b; c d]⁻¹ = (1 / (ad − bc)) · [d −b; −c a]',
      caption: 'inverse of a 2×2 matrix (only when ad − bc ≠ 0)',
      explain: [
        ['ad − bc', 'the determinant; you divide by it, so it must not be 0'],
        ['d … a', 'swap the two entries on the main diagonal'],
        ['−b, −c', 'keep the other two in place but change their signs'],
        ['1 / (ad − bc) ·', 'divide every entry by the determinant'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> A = ${mat([[4, 7], [2, 6]])}. The determinant is 4·6 − 7·2 = 24 − 14 = 10. Swap 4 and 6, change the signs of 7 and 2, divide by 10:</p>
<p>A⁻¹ = (1/10)·${mat([[6, '−7'], ['−2', 4]])} = ${mat([['3/5', '−7/10'], ['−1/5', '2/5']])}</p>
<p>Check one entry of A·A⁻¹: row 1 of A times column 1 of A⁻¹ is 4·(3/5) + 7·(−1/5) = 12/5 − 7/5 = 1. Row 1 times column 2: 4·(−7/10) + 7·(2/5) = −28/10 + 28/10 = 0. The other two entries come out 0 and 1 the same way, so A·A⁻¹ = I.</p>
<p>See the undo happen. The first widget below is <span class="m">B = [2 1; 1 1]</span> (det = 2·1 − 1·1 = 1), and it sends the vector v = (1, 1) to (3, 2). The formula gives <span class="m">B⁻¹ = [1 −1; −1 2]</span>. The second widget applies B⁻¹ to (3, 2), and the result is (1, 1) again.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['2', '1', '1', '1'], v: [1, 1], show: { grid: true, square: true, eig: false, vec: true }, height: 380,
        alt: 'Matrix B = [2 1; 1 1] sending the vector (1, 1) to (3, 2).' },
      caption: 'B sends v = (1, 1) to B·v = (3, 2). Read A·v in the panel.',
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['1', '-1', '-1', '2'], v: [3, 2], show: { grid: true, square: true, eig: false, vec: true }, height: 380,
        alt: 'The inverse matrix [1 −1; −1 2] sending (3, 2) back to (1, 1).' },
      caption: 'B⁻¹ sends (3, 2) back to (1, 1): it undoes B. Try another pair: in the first widget drag v to (0, 1) and it lands at (1, 1); here, drag v to (1, 1) and it lands at (0, 1).',
    },
    { type: 'practice', generator: 'inverse-2x2', count: 3, intro: 'det first; then swap a and d, change the signs of b and c, and divide every entry by det. Fractions like −7/10 are fine.' },
    {
      type: 'text',
      html: `
<h2>When there is no inverse</h2>
<p>The formula divides by the determinant, so it breaks when det = 0. This is not a weakness of the formula. In 3.6 you saw that ${mat([[2, 4], [1, 2]])} (det = 0) sends both (1, 0) and (3, −1) to the same point (2, 1). An undo would have to send (2, 1) back to two different points at once, which is impossible.</p>
<p>So for a square matrix:</p>
<ul>
  <li><b>det ≠ 0</b> → the inverse exists (such a matrix is called <b>invertible</b>);</li>
  <li><b>det = 0</b> → no inverse (the matrix is called <b>singular</b>).</li>
</ul>`,
    },
    { type: 'practice', generator: 'inverse-exists', count: 3, intro: 'Compute det. Zero means no inverse.' },
    {
      type: 'text',
      html: `
<h2>Finding the inverse by elimination</h2>
<p>For 3×3 and larger matrices there is no short formula worth remembering. Instead, write A and I side by side as <span class="m">[A | I]</span>, then use row moves (add a multiple of one row to another, swap rows, multiply a row by a non-zero number) until the left half becomes I. The right half is then A⁻¹. You will learn these moves in detail in 3.8; here is a small example with B = [2 1; 1 1].</p>
<p class="m">[2 1 | 1 0; 1 1 | 0 1]<br>R1 → R1 ÷ 2: [1 1/2 | 1/2 0; 1 1 | 0 1]<br>R2 → R2 − R1: [1 1/2 | 1/2 0; 0 1/2 | −1/2 1]<br>R2 → R2 · 2: [1 1/2 | 1/2 0; 0 1 | −1 2]<br>R1 → R1 − (1/2)·R2: [1 0 | 1 −1; 0 1 | −1 2]</p>
<p>The left half is I, and the right half is <span class="m">[1 −1; −1 2]</span> — the same B⁻¹ the formula gave. If A has no inverse, one row of the left half turns into all zeros and can never become a row of I. The method tells you so by itself.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '2 1\n1 1', op: 'inverse', ops: ['inverse', 'det'], height: 460,
        alt: 'Calculator that finds a matrix inverse by Gauss–Jordan elimination on [A | I] with exact fractions and checks A·A⁻¹ = I.' },
      caption: 'Press A⁻¹ to see the [A | I] steps for B. Then try the 3×3 matrix 1 2 3 / 0 1 4 / 5 6 0 (det = 1, so its inverse has whole numbers), and 2 4 / 1 2 (no inverse).',
    },
    {
      type: 'text',
      html: `
<h2>Solving A·x = b with the inverse</h2>
<p>A system of equations can be written as one matrix equation <span class="m">A·x = b</span> (see 3.2). Multiply both sides on the left by A⁻¹. Since A⁻¹·A = I and I·x = x:</p>
<p class="m">x = A⁻¹·b</p>
<p><b>Example.</b> Solve 2x + y = 5, x + y = 3. Here A = B = [2 1; 1 1] and b = (5, 3), so</p>
<p class="m">x = [1 −1; −1 2]·(5, 3) = (1·5 − 1·3, −1·5 + 2·3) = (2, 1)</p>
<p>Check: 2·2 + 1 = 5 and 2 + 1 = 3. Correct.</p>
<p>This is neat on paper, but computers rarely do it. To solve one system, elimination (3.8) is better:</p>
<ul>
  <li><b>Less work.</b> For a large n×n matrix, computing A⁻¹ takes roughly three times as much arithmetic as solving A·x = b directly by elimination.</li>
  <li><b>Less rounding error.</b> Computers store decimals with limited precision. The extra steps of building A⁻¹ add extra rounding, so the answer is usually a little less accurate.</li>
</ul>
<p>So in NumPy you write <span class="m">np.linalg.solve(A, b)</span>, not <span class="m">np.linalg.inv(A) @ b</span>. The inverse is still the right <em>idea</em>: it is how you think about undoing a transformation and how formulas are written.</p>
<p>One rule for products, like socks and shoes: you put socks on first and shoes second, but to undo you take shoes off first. In the same way <span class="m">(A·B)⁻¹ = B⁻¹·A⁻¹</span> — the order flips.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Linear regression (4.2) has a famous formula for the best weights: <span class="m">w = (XᵀX)⁻¹ Xᵀ y</span>, where X holds the data and y the targets. It is written with an inverse, but libraries do not compute that inverse. They use matrix factorizations such as QR or the SVD (4.5), which avoid forming the inverse, for the reasons above.</p>
<p>The formula also shows when training breaks. If two columns of X carry the same information — say, a house’s area in square metres and the same area in square feet — the columns are multiples of each other, <span class="m">XᵀX</span> has determinant 0, and the inverse does not exist. There is then no single best answer: many weight settings fit the data equally well. Removing duplicate features, or adding a small penalty on large weights (called regularization), fixes this.</p>`,
    },
    {
      type: 'code',
      title: 'Your own 2×2 inverse',
      intro: `<p>Write the 2×2 formula as a function, then use it to solve <span class="m">A·x = b</span>.</p>
<p><b>Task:</b> in <span class="m">inv2(A)</span>, return <span class="m">None</span> when det is 0; otherwise return <span class="m">np.array([[d, -b], [-c, a]]) / det</span>. Replace <span class="m">return np.eye(2)</span>. For A = [4 7; 2 6] and b = (18, 14), x should come out as (1, 2).</p>`,
      code: `import numpy as np

def inv2(A):
    a, b = A[0]
    c, d = A[1]
    det = a * d - b * c
    # TODO: return None if det == 0, else the inverse
    return np.eye(2)

A = np.array([[4.0, 7.0],
              [2.0, 6.0]])
b = np.array([18.0, 14.0])

A_inv = inv2(A)
print("A_inv =\\n", A_inv)
print("A @ A_inv =\\n", A @ A_inv)
print("x = A_inv @ b =", A_inv @ b)
print("np.linalg.solve(A, b) =", np.linalg.solve(A, b))
`,
      check: `import numpy as _np
for _M in ([[4.0, 7.0], [2.0, 6.0]], [[2.0, 1.0], [1.0, 1.0]], [[-3.0, 4.0], [-4.0, 4.0]]):
    _M = _np.array(_M)
    _r = inv2(_M)
    assert _r is not None, f"inv2 returned None for {_M.tolist()}, but its det is not 0."
    assert _np.allclose(_M @ _r, _np.eye(2)), f"For {_M.tolist()}, A @ inv2(A) is {_np.round(_M @ _r, 3).tolist()}, not the identity. Swap a and d, negate b and c, divide by det."
assert inv2(_np.array([[2.0, 4.0], [1.0, 2.0]])) is None, "[2 4; 1 2] has det 0, so inv2 should return None."
print("Correct: inv2 inverts three matrices and refuses the singular one.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is <span class="m">A⁻¹·A</span> for an invertible matrix A?',
          options: ['The identity matrix I', 'The zero matrix', 'A²', '1/A'],
          answer: 0,
          why: 'The inverse undoes A, so doing A and then A⁻¹ changes nothing: that is the identity I. “1/A” has no meaning for matrices; A⁻¹ is a name.',
        },
        {
          q: 'Which matrix has no inverse?',
          options: ['[1 0; 0 5]', '[2 3; 1 2]', '[0 1; 1 0]', '[4 2; 6 3]'],
          answer: 3,
          why: 'det = 4·3 − 2·6 = 0, so it squashes the plane onto a line. The others have det 5, 1 and −1, all non-zero (a negative determinant is fine).',
        },
        {
          q: 'What is <span class="m">(A·B)⁻¹</span>?',
          options: ['A⁻¹·B⁻¹', 'B⁻¹·A⁻¹', 'A·B', 'It never exists'],
          answer: 1,
          why: 'A·B means “first B, then A”. To undo, undo the last step first: A⁻¹, and then B⁻¹. Written as a product that is B⁻¹·A⁻¹. Matrix products are not commutative, so A⁻¹·B⁻¹ is usually different.',
        },
        {
          q: 'Why does NumPy code usually call <span class="m">np.linalg.solve(A, b)</span> instead of <span class="m">np.linalg.inv(A) @ b</span>?',
          options: ['inv only works for 2×2 matrices', 'solve also works when det = 0', 'solve needs less arithmetic and usually gives a more accurate answer', 'They give exactly the same result at the same cost'],
          answer: 2,
          why: 'Elimination solves the system directly. Building the whole inverse first costs more work and adds rounding. Neither works when det = 0, because then there is no unique solution.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Inverse</b>: the matrix that undoes A, with <span class="m">A·A⁻¹ = A⁻¹·A = I</span>. Only square matrices with det ≠ 0 have one.</p>
<p><b>2×2</b>: swap a and d, negate b and c, divide by ad − bc. <b>Any size</b>: eliminate <span class="m">[A | I]</span> to <span class="m">[I | A⁻¹]</span>.</p>
<p><b>Solving</b>: <span class="m">x = A⁻¹·b</span> is the idea, but in practice you solve by elimination.</p>
<p>Next: Gaussian elimination and RREF — the method behind solving, inverses and rank.</p>`,
    },
  ],
};
