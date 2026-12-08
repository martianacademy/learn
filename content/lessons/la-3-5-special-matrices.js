/* Lesson 3.5 — Transpose, identity and special matrices. Numbers checked with Python (see the Track 3A report). */
/* matrix as a small bracketed table (same look as the practice problems) */
const T = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td style="border:0">${v}</td>`).join('')}</tr>`).join('')}</table>`;
export default {
  id: 'la-3-5-special-matrices',
  title: 'Transpose, identity and special matrices',
  minutes: 15,
  seo: {
    description: 'Learn the transpose of a matrix, the identity matrix, diagonal, symmetric and zero matrices, and the rule (AB)ᵀ = BᵀAᵀ, with examples and practice.',
    teaches: ['Transpose of a matrix', 'Identity matrix', 'Diagonal matrix', 'Symmetric matrix', 'Zero matrix', 'Transpose of a product (AB)ᵀ = BᵀAᵀ'],
  },
  summary: 'A few matrices and one operation appear everywhere in AI formulas. The transpose flips a matrix across its diagonal; the identity matrix does nothing; diagonal, symmetric and zero matrices each have a simple shape you can spot at a glance.',
  objectives: [
    'write the transpose of a matrix of any shape',
    'use the identity matrix and explain why I·A = A',
    'recognize diagonal, symmetric and zero matrices',
    'use the rule (A·B)ᵀ = Bᵀ·Aᵀ',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The transpose: rows become columns</h2>
<p>A spreadsheet can be shown with people as rows and features as columns, or the other way round. The numbers are the same; only the layout is flipped. This flip is called the <b>transpose</b>, written with a small T: <span class="m">Aᵀ</span> (read “A transpose”).</p>
<p>Row 1 of A becomes column 1 of Aᵀ, row 2 becomes column 2, and so on:</p>
<div class="m" style="margin:12px 0">A = ${T([[1, 2, 3], [4, 5, 6]])} &nbsp;&nbsp;→&nbsp;&nbsp; Aᵀ = ${T([[1, 4], [2, 5], [3, 6]])}</div>
<p>A was 2 × 3, so Aᵀ is 3 × 2. Picture the <b>main diagonal</b> — the entries a₁₁, a₂₂, … running from the top-left corner downwards. The transpose mirrors the matrix across that line, so the diagonal entries stay where they are.</p>`,
    },
    {
      type: 'math',
      formula: '(Aᵀ)<sub>ij</sub> = a<sub>ji</sub>',
      caption: 'transpose',
      explain: [
        ['(Aᵀ)<sub>ij</sub>', 'the entry in row i, column j of the transpose'],
        ['a<sub>ji</sub>', 'the entry of A with the row and column numbers swapped'],
        ['shape', 'if A is m × n, then Aᵀ is n × m'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The transpose of a column vector is a row vector. This gives a neat way to write the dot product as a matrix product: for column vectors u and v, <span class="m">uᵀ·v</span> is (1 × n)·(n × 1) = 1 × 1, a single number — exactly <span class="m">u·v</span>.</p>`,
    },
    { type: 'practice', generator: 'matrix-transpose', level: 1, count: 3, title: 'Write the transpose', intro: 'Row 1 of A becomes column 1 of Aᵀ. Check the shape first: m × n becomes n × m.' },
    {
      type: 'text',
      html: `
<h2>Special matrices</h2>
<p>A matrix with as many rows as columns is called <b>square</b>. The following special matrices are all square except the zero matrix, which can have any shape.</p>
<ul>
  <li><b>Identity</b> <span class="m">I</span>: 1s on the main diagonal, 0 everywhere else, for example <span class="m">I = [1 0; 0 1]</span>. Its columns are î and ĵ themselves, so as a transformation it moves nothing: <span class="m">I·x = x</span>. It also leaves matrices alone: <span class="m">I·A = A</span> and <span class="m">A·I = A</span>. It plays the role that the number 1 plays for ordinary numbers.</li>
  <li><b>Diagonal</b>: only the main diagonal may be non-zero, for example <span class="m">D = [2 0; 0 3]</span>. It stretches each axis separately: <span class="m">D·(x, y) = (2x, 3y)</span>, so <span class="m">D·(1, 1) = (2, 3)</span>. The identity is the diagonal matrix with all 1s.</li>
  <li><b>Symmetric</b>: equal to its own transpose, <span class="m">Aᵀ = A</span>. The entries mirror each other across the diagonal: <span class="m">a<sub>ij</sub> = a<sub>ji</sub></span>. Example: <span class="m">[2 1; 1 3]</span>. Every diagonal matrix is symmetric.</li>
  <li><b>Zero matrix</b> <span class="m">O</span>: every entry is 0. Adding it changes nothing, <span class="m">A + O = A</span>, and multiplying by it gives zero, <span class="m">A·O = O</span>. As a transformation it squashes the whole plane into the origin.</li>
</ul>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['2', '0', '0', '3'], t: 0, v: [1, 1], presets: true, show: { grid: true, square: true, eig: false, vec: true }, height: 440, alt: 'An animated plane showing the diagonal matrix [2 0; 0 3] stretching the x-axis by 2 and the y-axis by 3, with preset buttons for the identity and other matrices.' },
      caption: 'This is the diagonal matrix D = [2 0; 0 3]. Press ▶ Play: the grid stretches 2× sideways and 3× upwards, and v = (1, 1) lands on (2, 3). Now click the “Identity” preset: nothing moves. Then try [2 1; 1 3], a symmetric matrix that is not diagonal: the grid now also slants. (The det, inverse and eigenvalue lines come in lessons 3.6, 3.7 and 4.3.)',
    },
    { type: 'practice', generator: 'matrix-transpose', level: 2, count: 4, title: 'Spot the special matrix', intro: 'Symmetric means each entry equals its mirror across the main diagonal.' },
    {
      type: 'text',
      html: `
<h2>The transpose of a product</h2>
<p>How do you transpose a product <span class="m">A·B</span>? You might guess <span class="m">Aᵀ·Bᵀ</span>, but the order flips:</p>`,
    },
    {
      type: 'math',
      formula: '(A·B)ᵀ = Bᵀ·Aᵀ',
      caption: 'the order reverses',
      explain: [
        ['(A·B)ᵀ', 'multiply first, then transpose the result'],
        ['Bᵀ·Aᵀ', 'transpose each matrix, then multiply in the opposite order'],
        ['why', 'shapes: if A is m × n and B is n × p, then (A·B)ᵀ is p × m, and only (p × n)·(n × m) = Bᵀ·Aᵀ gives that shape'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Check it with the matrices from lesson 3.4, <span class="m">A = [1 2; 3 4]</span> and <span class="m">B = [2 0; 1 3]</span>. There <span class="m">A·B = [4 6; 10 12]</span>, so <span class="m">(A·B)ᵀ = [4 10; 6 12]</span>.</p>
<p>Now <span class="m">Bᵀ = [2 1; 0 3]</span> and <span class="m">Aᵀ = [1 3; 2 4]</span>, and</p>
<p class="m">Bᵀ·Aᵀ = [2·1 + 1·2  2·3 + 1·4; 0·1 + 3·2  0·3 + 3·4] = [4 10; 6 12]</p>
<p>The same. The wrong order gives <span class="m">Aᵀ·Bᵀ = [2 10; 4 14]</span>, which is the transpose of B·A instead. Think of socks and shoes: you put on socks, then shoes; to undo it you take off shoes first, then socks.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 2\n3 4', b: '2 0\n1 3', op: 'mul', ops: ['mul', 'transpose'], height: 380, alt: 'A matrix calculator that multiplies two matrices and transposes a matrix, showing every step with exact fractions.' },
      caption: 'Press A × B to get [4 6; 10 12]. Then type that result into A and press Aᵀ to get (A·B)ᵀ. Finally put Bᵀ = 2 1 / 0 3 in A and Aᵀ = 1 3 / 2 4 in B and press A × B: the same matrix [4 10; 6 12].',
    },
    { type: 'practice', generator: 'matrix-transpose', level: 3, count: 2, title: 'Transpose of a product', intro: 'Multiply A·B first, then swap rows and columns. Or compute Bᵀ·Aᵀ — the answer is the same.' },
    {
      type: 'ai',
      html: `
<p>The transpose appears in the most famous formula of modern AI. In a transformer, every word gets a <b>query</b> vector and a <b>key</b> vector. Stack all queries as the rows of a matrix Q and all keys as the rows of K. Then <span class="m">Q·Kᵀ</span> is a table whose entry (i, j) is the dot product of query i with key j — how much word i should pay attention to word j. The transpose is what turns the rows of K into columns, so that one matrix product computes every query·key pair at once.</p>
<p>Symmetric matrices appear too. For any data matrix X, the product <span class="m">Xᵀ·X</span> is always symmetric, because <span class="m">(Xᵀ·X)ᵀ = Xᵀ·(Xᵀ)ᵀ = Xᵀ·X</span>. This matrix is at the heart of least squares (lesson 4.2) and principal component analysis (lesson 4.6).</p>`,
    },
    {
      type: 'code',
      title: 'Transpose and symmetry in NumPy',
      intro: `<p>In NumPy <span class="m">M.T</span> is the transpose and <span class="m">np.array_equal(P, Q)</span> tells whether two arrays have the same shape and entries.</p>
<p><b>Task:</b> finish <span class="m">is_symmetric(M)</span> so it returns <span class="m">True</span> exactly when M equals its transpose. Then run the cell: it checks that <span class="m">Xᵀ·X</span> is symmetric and that <span class="m">(A·B)ᵀ = Bᵀ·Aᵀ</span>.</p>`,
      code: `import numpy as np

def is_symmetric(M):
    # TODO: return True if M equals its transpose, else False
    return False

A = np.array([[1, 2], [3, 4]])
B = np.array([[2, 0], [1, 3]])
X = np.array([[1, 2], [0, 1], [3, -1]])

print("(AB)^T =", (A @ B).T.tolist())
print("B^T A^T =", (B.T @ A.T).tolist())
print("is X^T X symmetric?", is_symmetric(X.T @ X))
print("is A symmetric?", is_symmetric(A))
`,
      check: `import numpy as _np
assert is_symmetric(_np.array([[2, 1], [1, 3]])) == True, "[2 1; 1 3] equals its transpose, so is_symmetric should return True. Compare M with M.T."
assert is_symmetric(_np.array([[1, 2], [3, 4]])) == False, "[1 2; 3 4] is not symmetric: the 2 and the 3 are not mirror images."
_X = _np.array([[1, 2], [0, 1], [3, -1]])
assert is_symmetric(_X.T @ _X) == True, "X^T X is always symmetric."
assert is_symmetric(_X) == False, "A 3 x 2 matrix can never equal its 2 x 3 transpose. np.array_equal also checks the shape."
print("Correct: is_symmetric() works, and X^T X is symmetric.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A is a 4 × 2 matrix. What is the shape of Aᵀ?',
          options: ['4 × 2', '2 × 2', '2 × 4', '4 × 4'],
          answer: 2,
          why: 'The transpose swaps rows and columns, so m × n becomes n × m: 4 × 2 becomes 2 × 4.',
        },
        {
          q: 'What does the identity matrix do to a vector x?',
          options: ['Leaves it unchanged', 'Doubles it', 'Turns it into the zero vector', 'Flips its sign'],
          answer: 0,
          why: 'The columns of I are î and ĵ, so I·x = x·î + y·ĵ = x. It is the matrix version of multiplying by 1.',
        },
        {
          q: 'Which matrix is symmetric?',
          options: ['[1 2; 3 1]', '[0 5; 5 7]', '[1 2 3; 2 1 3]', '[4 −1; 1 4]'],
          answer: 1,
          why: '[0 5; 5 7] equals its transpose: the 5s mirror each other across the diagonal. [4 −1; 1 4] is close but −1 ≠ 1, and a 2 × 3 matrix cannot equal its 3 × 2 transpose.',
        },
        {
          q: 'Which expression equals <span class="m">(A·B)ᵀ</span>?',
          options: ['Aᵀ·Bᵀ', 'A·B', 'Bᵀ·Aᵀ', 'B·A'],
          answer: 2,
          why: 'Transposing a product reverses the order: (A·B)ᵀ = Bᵀ·Aᵀ. In the lesson Aᵀ·Bᵀ gave [2 10; 4 14], a different matrix.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Transpose</b> Aᵀ: rows become columns, (Aᵀ)<sub>ij</sub> = a<sub>ji</sub>, and m × n becomes n × m.</p>
<p><b>Identity</b> I: 1s on the diagonal; I·x = x and I·A = A·I = A.</p>
<p><b>Diagonal</b>: only the diagonal is non-zero; <b>symmetric</b>: Aᵀ = A; <b>zero</b>: every entry 0.</p>
<p><b>(A·B)ᵀ = Bᵀ·Aᵀ</b> — the order reverses.</p>
<p>Next: the determinant — one number that tells how much a matrix stretches area.</p>`,
    },
  ],
};
