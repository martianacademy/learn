/* Lesson 3.4 — Matrix times matrix and the shape rule. Numbers checked with Python (see the Track 3A report). */
/* matrix as a small bracketed table (same look as the practice problems) */
const T = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td style="border:0">${v}</td>`).join('')}</tr>`).join('')}</table>`;
export default {
  id: 'la-3-4-matrix-matrix',
  title: 'Matrix times matrix and the shape rule',
  minutes: 20,
  seo: {
    description: 'Learn matrix multiplication step by step: each entry is a row times a column, the (m×n)(n×p) shape rule, why AB ≠ BA, and how AI processes batches.',
    teaches: ['Matrix multiplication', 'Entry of a product as row times column', 'The shape rule (m×n)(n×p) = m×p', 'Matrix multiplication is not commutative', 'Composition of linear transformations', 'Batches in neural networks'],
  },
  summary: 'To multiply two matrices you take dot products of rows of the first with columns of the second. The shapes decide whether this is possible, the order matters, and the product means “do one transformation, then the other”. It is also how a neural network handles many inputs at once.',
  objectives: [
    'compute any entry of A·B as a row of A times a column of B',
    'use the shape rule (m × n)·(n × p) = m × p',
    'show with an example that A·B and B·A are usually different',
    'explain a product as two transformations done one after the other',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Each entry is a row times a column</h2>
<p>In lesson 3.2 you multiplied a matrix by one vector. Now put several vectors side by side as the columns of a second matrix B, and multiply A by each of them. The answers, side by side, form the matrix <span class="m">A·B</span>.</p>
<p>Take</p>
<div class="m" style="margin:12px 0">A = ${T([[1, 2], [3, 4]])} &nbsp;&nbsp; B = ${T([[2, 0], [1, 3]])}</div>
<p>The entry in row i, column j of <span class="m">A·B</span> is <b>row i of A dotted with column j of B</b>:</p>
<ul>
  <li>row 1, column 1: <span class="m">(1, 2)·(2, 1) = 2 + 2 = 4</span></li>
  <li>row 1, column 2: <span class="m">(1, 2)·(0, 3) = 0 + 6 = 6</span></li>
  <li>row 2, column 1: <span class="m">(3, 4)·(2, 1) = 6 + 4 = 10</span></li>
  <li>row 2, column 2: <span class="m">(3, 4)·(0, 3) = 0 + 12 = 12</span></li>
</ul>
<div class="m" style="margin:12px 0">A·B = ${T([[4, 6], [10, 12]])}</div>
<p>Notice that column 1 of the answer, <span class="m">(4, 10)</span>, is just <span class="m">A·(2, 1)</span>: A times column 1 of B.</p>`,
    },
    {
      type: 'math',
      formula: '(A·B)<sub>ij</sub> = a<sub>i1</sub>b<sub>1j</sub> + a<sub>i2</sub>b<sub>2j</sub> + … + a<sub>in</sub>b<sub>nj</sub>',
      caption: 'entry = row · column',
      explain: [
        ['(A·B)<sub>ij</sub>', 'the entry in row i, column j of the product'],
        ['a<sub>i1</sub>, …, a<sub>in</sub>', 'row i of A'],
        ['b<sub>1j</sub>, …, b<sub>nj</sub>', 'column j of B'],
        ['n', 'the length of a row of A, which must equal the length of a column of B'],
      ],
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 2\n3 4', b: '2 0\n1 3', op: 'mul', ops: ['mul'], height: 380, alt: 'A matrix calculator that multiplies two matrices A and B and shows each entry as a row of A times a column of B, with exact fractions.' },
      caption: 'Press A × B and compare each step with the list above. Then swap the two boxes (put 2 0 / 1 3 in A and 1 2 / 3 4 in B) and press again: you get B·A, and it is a different matrix.',
    },
    { type: 'practice', generator: 'matrix-multiply', level: 1, count: 3, title: 'Multiply 2 × 2 matrices', intro: 'Entry in row i, column j = row i of A · column j of B. Four dot products in total.' },
    {
      type: 'text',
      html: `
<h2>The shape rule</h2>
<p>A row of A must be as long as a column of B, or the dot product is impossible. A row of A has as many entries as A has columns; a column of B has as many entries as B has rows. So:</p>`,
    },
    {
      type: 'math',
      formula: '(m × <b>n</b>) · (<b>n</b> × p) = m × p',
      caption: 'the shape rule',
      explain: [
        ['m × n', 'the shape of A'],
        ['n × p', 'the shape of B — its number of rows must equal A’s number of columns'],
        ['m × p', 'the shape of A·B: the two inside numbers match and disappear, the outside numbers remain'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Examples: a 2 × 3 matrix times a 3 × 4 matrix gives a 2 × 4 matrix. A 3 × 2 matrix times another 3 × 2 matrix is <b>not defined</b>: the inside numbers 2 and 3 do not match. A matrix times a vector is the special case p = 1: (m × n)·(n × 1) = m × 1.</p>`,
    },
    { type: 'practice', generator: 'matrix-multiply', level: 2, count: 4, title: 'Shapes and single entries', intro: 'Inside numbers must match; outside numbers give the shape. For one entry you need only one row and one column.' },
    {
      type: 'text',
      html: `
<h2>Order matters: A·B ≠ B·A</h2>
<p>With ordinary numbers 3·5 = 5·3. With matrices this usually fails. Swap the order in the example:</p>
<div class="m" style="margin:12px 0">B·A = ${T([[2, 0], [1, 3]])} · ${T([[1, 2], [3, 4]])} = ${T([[2, 4], [10, 14]])}</div>
<p>That is not <span class="m">[4 6; 10 12]</span>. For non-square matrices it can be worse: if A is 2 × 3 and B is 3 × 4, then A·B exists but B·A does not even make sense.</p>
<h3>Why: one transformation after another</h3>
<p>In lesson 3.3 a matrix was a way to move the plane. Multiplying a point by B and then by A gives <span class="m">A·(B·x)</span>, and this equals <span class="m">(A·B)·x</span>. So <b>A·B means: first do B, then do A</b> — read from right to left, like a function f(g(x)). Combining two transformations into one is called <b>composition</b>.</p>
<p>Take <span class="m">R = [0 −1; 1 0]</span> (rotate 90° counter-clockwise) and <span class="m">S = [1 0; 0 −1]</span> (reflect across the x-axis).</p>
<ul>
  <li>Rotate first, then reflect: <span class="m">S·R = [0 −1; −1 0]</span>. Follow î: rotating sends (1, 0) to (0, 1), then reflecting sends it to (0, −1) — column 1 of S·R.</li>
  <li>Reflect first, then rotate: <span class="m">R·S = [0 1; 1 0]</span>. Now (1, 0) stays (1, 0) under the reflection and then rotates to (0, 1).</li>
</ul>
<p>Different orders, different results — a mirror across the line <span class="m">y = −x</span> in one case and across <span class="m">y = x</span> in the other.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['0', '-1', '-1', '0'], t: 0, v: [2, 1], show: { grid: true, square: true, eig: false, vec: true }, height: 440, alt: 'An animated plane showing the matrix S·R = [0 −1; −1 0], a rotation by 90 degrees followed by a reflection across the x-axis, which mirrors the plane across the line y = −x.' },
      caption: 'This is S·R = [0 −1; −1 0]. Press ▶ Play: î lands on (0, −1) and ĵ on (−1, 0), a mirror across the line y = −x. Now type R·S = [0 1; 1 0] into the boxes and play again — a mirror across y = x instead. (The det, inverse and eigenvalue lines come in lessons 3.6, 3.7 and 4.3.)',
    },
    { type: 'practice', generator: 'matrix-multiply', level: 3, count: 2, title: 'Multiply non-square matrices', intro: 'Find the shape first with the shape rule, then fill every entry with a row · column.' },
    {
      type: 'ai',
      html: `
<p>A neural network rarely sees one input at a time. It processes a <b>batch</b>: many inputs stacked as the rows of a matrix X (one row per example, as in lesson 3.1). Then one matrix product computes the layer for every example at once.</p>
<p>Many libraries store examples as rows and write the layer as <span class="m">X·W</span>, where W has one row per input feature and one column per output. Toy numbers: 3 examples with 2 features, and a layer with 3 outputs:</p>
<p class="m">X = [1 2; 0 1; 3 −1] (3 × 2) &nbsp; W = [1 −1 2; 0 1 1] (2 × 3)</p>
<p class="m">X·W = [1 1 4; 0 1 1; 3 −4 5] (3 × 3)</p>
<p>Row k of the answer is the output for example k. By the shape rule, (3 × 2)·(2 × 3) = 3 × 3: 3 examples, 3 outputs each. With 1000 examples it is one (1000 × 2)·(2 × 3) product. Graphics cards (GPUs) are built to do huge matrix products like this very fast, which is a main reason they are used to train AI.</p>`,
    },
    {
      type: 'code',
      title: 'Matrix multiplication with loops',
      intro: `<p>NumPy writes A·B as <span class="m">A @ B</span>. Here you build it yourself from the rule “entry = row · column”.</p>
<p><b>Task:</b> finish <span class="m">matmul(A, B)</span>: fill <span class="m">C[i, j]</span> with row i of A dotted with column j of B (<span class="m">A[i, :]</span> is row i, <span class="m">B[:, j]</span> is column j). It must work for any shapes that fit.</p>`,
      code: `import numpy as np

def matmul(A, B):
    m, n = A.shape
    n2, p = B.shape
    assert n == n2, "shapes do not fit"
    C = np.zeros((m, p))
    for i in range(m):
        for j in range(p):
            # TODO: C[i, j] = row i of A dotted with column j of B
            pass
    return C

A = np.array([[1, 2], [3, 4]])
B = np.array([[2, 0], [1, 3]])
print(matmul(A, B))   # should be [[ 4.  6.] [10. 12.]]
print(A @ B)
print(matmul(B, A))   # B·A is different
`,
      check: `import numpy as _np
_A = _np.array([[1, 2], [3, 4]]); _B = _np.array([[2, 0], [1, 3]])
assert _np.allclose(matmul(_A, _B), [[4, 6], [10, 12]]), f"A·B should be [[4, 6], [10, 12]], got {matmul(_A, _B).tolist()}. C[i, j] = A[i, :] dotted with B[:, j]."
assert _np.allclose(matmul(_B, _A), [[2, 4], [10, 14]]), "B·A should be [[2, 4], [10, 14]]."
_X = _np.array([[1, 2], [0, 1], [3, -1]]); _W = _np.array([[1, -1, 2], [0, 1, 1]])
assert _np.allclose(matmul(_X, _W), _X @ _W), "For a 3 x 2 times 2 x 3 product your answer differs from X @ W. Loop over all m rows and p columns."
_P = _np.array([[1.0, 0.5, -2.0]]); _Q = _np.array([[2.0], [4.0], [1.0]])
assert _np.allclose(matmul(_P, _Q), [[2.0]]), "A 1 x 3 times 3 x 1 product is a 1 x 1 matrix: 2 + 2 - 2 = 2."
print("Correct: matmul() matches A @ B for square and non-square shapes.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A is 4 × 2 and B is 2 × 5. What is the shape of A·B?',
          options: ['2 × 2', '4 × 5', '5 × 4', 'not defined'],
          answer: 1,
          why: '(4 × 2)·(2 × 5): the inside numbers 2 and 2 match and disappear, the outside numbers give 4 × 5.',
        },
        {
          q: 'A is 3 × 2 and B is 3 × 2. Which product is defined?',
          options: ['A·B only', 'both A·B and B·A', 'neither A·B nor B·A', 'B·A only'],
          answer: 2,
          why: 'A·B needs 2 = 3 (fails) and B·A needs 2 = 3 as well (fails). Same shapes do not mean the product works — the inside numbers must match.',
        },
        {
          q: 'What does <span class="m">A·B</span> do to a point x, seen as transformations?',
          options: ['First B, then A', 'First A, then B', 'A and B at the same time, averaged', 'Only A; B is ignored'],
          answer: 0,
          why: '(A·B)·x = A·(B·x): B acts on x first, then A acts on the result. Read from right to left, like f(g(x)).',
        },
        {
          q: 'For 2 × 2 matrices, is <span class="m">A·B = B·A</span> always true?',
          options: ['Yes, like ordinary numbers', 'Yes, but only for 2 × 2 matrices', 'No, it is never true', 'No, it is usually false, though it holds for some pairs'],
          answer: 3,
          why: 'In the lesson A·B = [4 6; 10 12] but B·A = [2 4; 10 14]. Some pairs do commute (for example any matrix with the identity, lesson 3.5), but in general the order matters.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>Entry (i, j) of <b>A·B</b> = row i of A · column j of B. Column j of A·B is A times column j of B.</p>
<p><b>Shape rule</b>: (m × n)·(n × p) = m × p. The inside numbers must match.</p>
<p><b>Order matters</b>: usually A·B ≠ B·A. A·B means “first B, then A”.</p>
<p>A batch of inputs is a matrix, so a layer for the whole batch is one matrix product.</p>
<p>Next: the transpose, the identity and other special matrices.</p>`,
    },
  ],
};
