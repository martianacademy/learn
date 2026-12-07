/* Lesson 3.2 — Matrix times vector: row and column views. Numbers checked with Python (see the Track 3A report). */
/* matrix as a small bracketed table (same look as the practice problems) */
const T = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td style="border:0">${v}</td>`).join('')}</tr>`).join('')}</table>`;
export default {
  id: 'la-3-2-matrix-vector',
  title: 'Matrix times vector: row and column views',
  minutes: 20,
  seo: {
    description: 'Learn matrix-vector multiplication two ways: rows dotted with x, and a mix of the columns. See why a neural network layer is y = W·x + b.',
    teaches: ['Matrix-vector multiplication', 'Row view: dot products of rows with x', 'Column view: linear combination of columns', 'Shape rule for A·x', 'A neural network layer as y = W·x + b'],
  },
  summary: 'Multiplying a matrix by a vector is the single most important operation in this course. There are two ways to see it — rows dotted with the vector, or a mix of the columns — and both give the same answer. A neural network layer does exactly this, millions of times.',
  objectives: [
    'multiply a matrix by a vector using dot products of the rows',
    'see the same product as a combination of the columns',
    'check whether the shapes of A and x fit, and predict the length of A·x',
    'compute one neural network layer y = W·x + b by hand',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Row view: one dot product per row</h2>
<p>You visit two shops with the same shopping list: 4 apples and 2 bread loaves. Each shop has its own price list. Your bill at a shop is the dot product of its price list with your shopping list. Put the two price lists as the rows of a table and you can work out both bills in one go — that is a matrix times a vector.</p>
<p>The idea works for any numbers, including negative ones, so take</p>
<div class="m" style="margin:12px 0">A = ${T([[2, 1], ['−1', 3]])} &nbsp;&nbsp; x = (4, 2)</div>
<p>The product <span class="m">A·x</span> is a new vector. Its first entry is <b>row 1 of A dotted with x</b>, its second entry is <b>row 2 of A dotted with x</b> (the dot product from lesson 2.4):</p>
<ul>
  <li>row 1: <span class="m">(2, 1)·(4, 2) = 2·4 + 1·2 = 10</span></li>
  <li>row 2: <span class="m">(−1, 3)·(4, 2) = (−1)·4 + 3·2 = 2</span></li>
</ul>
<p>So <span class="m">A·x = (10, 2)</span>. One row in, one number out.</p>`,
    },
    {
      type: 'math',
      formula: '(A·x)<sub>i</sub> = a<sub>i1</sub>x₁ + a<sub>i2</sub>x₂ + … + a<sub>in</sub>x<sub>n</sub>',
      caption: 'row view',
      explain: [
        ['(A·x)<sub>i</sub>', 'entry number i of the answer'],
        ['a<sub>i1</sub>, …, a<sub>in</sub>', 'the entries of row i of A'],
        ['x₁, …, x<sub>n</sub>', 'the entries of x'],
        ['right side', 'row i of A dotted with x'],
      ],
    },
    {
      type: 'text',
      html: `
<h3>The shapes must fit</h3>
<p>A row of A must have as many entries as x, otherwise the dot product is impossible. So an <b>m × n</b> matrix can only multiply a vector with <b>n</b> entries, and the answer has <b>m</b> entries — one per row.</p>
<p>Example with a 2 × 3 matrix: <span class="m">[1 0 2; −1 3 1]·(2, 1, 1)</span>. Row 1 gives 1·2 + 0·1 + 2·1 = 4; row 2 gives (−1)·2 + 3·1 + 1·1 = 2. The answer is <span class="m">(4, 2)</span>: 3 numbers went in, 2 came out. The same matrix times <span class="m">(2, 1)</span> is not defined.</p>`,
    },
    { type: 'practice', generator: 'matrix-vector-product', count: 4, intro: 'For each row: multiply position by position with x, then add. The answer has one entry per row.' },
    {
      type: 'text',
      html: `
<h2>Column view: a mix of the columns</h2>
<p>Now read the same product the other way. Instead of rows, look at the <b>columns</b> of A. The first entry of x says how much of column 1 to take, the second entry says how much of column 2:</p>
<p class="m">A·x = 4·(2, −1) + 2·(1, 3) = (8, −4) + (2, 6) = (10, 2)</p>
<p>Same answer as the row view, as it must be: both add up exactly the same products, just grouped differently. A sum of vectors with multipliers like this is a <b>linear combination</b> (lesson 2.6), and the column view says: <b>A·x is a linear combination of the columns of A, with the entries of x as the weights</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'A·x = x₁·(column 1) + x₂·(column 2) + … + x<sub>n</sub>·(column n)',
      caption: 'column view',
      explain: [
        ['x₁, x₂, …', 'the entries of x, used as weights'],
        ['column j', 'column j of A, a vector with m entries'],
        ['result', 'a vector with m entries — the same as in the row view'],
      ],
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['2', '1', '-1', '3'], v: [4, 2], show: { grid: false, square: false, eig: false, vec: true }, height: 440, alt: 'An interactive plane showing a 2 by 2 matrix A, its two column vectors and a draggable vector v together with the product A·v written as a combination of the columns.' },
      caption: 'A = [2 1; −1 3] and v = (4, 2). The panel shows A·v = 4·(2, −1) + 2·(1, 3) = (10, 2). Drag the tip of v and watch both weights change. Then type new numbers into A: each column is one arrow, and A·v is always “v₁ of the first arrow plus v₂ of the second”. (Ignore the det, eigenvalue and inverse lines for now; they come in lessons 3.6, 4.3 and 3.7.)',
    },
    {
      type: 'text',
      html: `
<p>The row view is the fastest way to compute by hand. The column view tells you what the answer <em>can</em> be: whatever x is, <span class="m">A·x</span> is always some mix of the columns of A. This idea returns many times, for example in lesson 3.9 on column space.</p>
<p>You can also let the calculator below do the arithmetic with exact fractions. A vector is entered as one column: one number per line.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 0 2\n-1 3 1', b: '2\n1\n1', op: 'mul', ops: ['mul'], height: 360, alt: 'A matrix calculator that multiplies matrix A by a column vector B and shows every row-times-column step with exact fractions.' },
      caption: 'This is the 2 × 3 example above: A·(2, 1, 1) = (4, 2). Press A × B, then change B to only two lines (2 and 1) and press again — the shapes no longer fit. Try a fraction like 1/2 in A as well.',
    },
    {
      type: 'ai',
      html: `
<p>A layer of a neural network is a matrix-vector product plus a vector:</p>
<p class="m">y = W·x + b</p>
<p>Here <span class="m">x</span> is the input (for example 3 numbers describing a house), <span class="m">W</span> is the <b>weight matrix</b>, and <span class="m">b</span> is the <b>bias</b> vector. Each row of W is one “neuron”: it takes a dot product with the input and adds its own bias. With toy numbers</p>
<div class="m" style="margin:12px 0">W = ${T([[1, '−2', 0], [3, 1, '−1']])} &nbsp; x = (2, 1, 4) &nbsp; b = (1, −1)</div>
<p>we get <span class="m">W·x = (2 − 2 + 0, 6 + 1 − 4) = (0, 3)</span> and <span class="m">y = (0, 3) + (1, −1) = (1, 2)</span>. A 2 × 3 matrix turned 3 input numbers into 2 output numbers. In a real network a simple non-linear function is applied to y next, and the result feeds the next layer. Training a network means adjusting the entries of W and b; using it means doing products like this one.</p>`,
    },
    { type: 'practice', generator: 'matrix-vector-product', level: 3, count: 2, title: 'One neural network layer', intro: 'First W·x (one dot product per row), then add b entry by entry.' },
    {
      type: 'code',
      title: 'Matrix times vector, by hand and with @',
      intro: `<p>In NumPy, <span class="m">A @ x</span> computes A·x. Here you write it yourself with the row view, so you know exactly what <span class="m">@</span> does.</p>
<p><b>Task:</b> finish <span class="m">matvec(A, x)</span>: for each row of A, put the dot product of that row with x into the result. Do not use <span class="m">@</span> or <span class="m">np.dot</span> on the whole matrix.</p>`,
      code: `import numpy as np

def matvec(A, x):
    m, n = A.shape
    y = np.zeros(m)
    for i in range(m):
        # TODO: y[i] = row i of A dotted with x
        pass
    return y

A = np.array([[2, 1],
              [-1, 3]])
x = np.array([4, 2])
print("mine: ", matvec(A, x))   # should be [10.  2.]
print("NumPy:", A @ x)
`,
      check: `import numpy as _np
_A = _np.array([[2, 1], [-1, 3]]); _x = _np.array([4, 2])
assert _np.allclose(matvec(_A, _x), [10, 2]), f"A = [2 1; -1 3], x = (4, 2) should give (10, 2), got {matvec(_A, _x)}. Each entry is one row of A dotted with x."
_W = _np.array([[1, -2, 0], [3, 1, -1]]); _v = _np.array([2, 1, 4])
assert _np.allclose(matvec(_W, _v), [0, 3]), "A 2 x 3 matrix times (2, 1, 4) should give (0, 3). Loop over all m rows."
_B = _np.array([[1.5, 0.0], [2.0, -1.0], [0.0, 4.0]]); _u = _np.array([2.0, 0.5])
assert _np.allclose(matvec(_B, _u), _B @ _u), "A 3 x 2 matrix should give 3 numbers. Make sure your loop works for any shape."
print("Correct: matvec() matches A @ x for all three shapes.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: '<span class="m">A</span> is a 3 × 4 matrix. Which vector can it multiply, and how long is the answer?',
          options: ['a vector with 3 entries; answer has 4', 'a vector with 4 entries; answer has 3', 'a vector with 4 entries; answer has 4', 'any vector; answer has 12'],
          answer: 1,
          why: 'Each row of A has 4 entries, so x needs 4 entries for the dot products. There are 3 rows, so the answer has 3 entries.',
        },
        {
          q: 'What is <span class="m">[2 0; 0 3]·(5, −1)</span>?',
          options: ['(10, −3)', '(7, 2)', '(10, 0, 0, −3)', '(−3, 10)'],
          answer: 0,
          why: 'Row 1: 2·5 + 0·(−1) = 10. Row 2: 0·5 + 3·(−1) = −3. Each row gives one number, so the answer has 2 entries.',
        },
        {
          q: 'The column view says that <span class="m">A·x</span> is…',
          options: ['the columns of A multiplied together', 'a list of the columns of A', 'x₁ times column 1 plus x₂ times column 2 (and so on)', 'the sum of all entries of A times x'],
          answer: 2,
          why: 'The entries of x are the weights for the columns: A·x = x₁·col₁ + x₂·col₂ + …. That is why A·x always lies in the set of mixes of A’s columns.',
        },
        {
          q: 'In a neural network layer <span class="m">y = W·x + b</span>, what does one row of W do?',
          options: ['It stores one training example', 'It holds the bias of the layer', 'It is the input to the layer', 'It takes a dot product with the input to give one output number'],
          answer: 3,
          why: 'Each row of W is one neuron: row i dotted with x, plus bᵢ, gives output yᵢ. The input is x; the training data is not stored in W.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Row view</b>: entry i of A·x is row i of A dotted with x. Fast to compute by hand.</p>
<p><b>Column view</b>: A·x = x₁·(column 1) + x₂·(column 2) + …. It shows that A·x is always a mix of A’s columns.</p>
<p><b>Shapes</b>: an m × n matrix needs a vector with n entries and gives a vector with m entries.</p>
<p>A neural network layer is <b>y = W·x + b</b>.</p>
<p>Next: what A·x does to the whole plane — a matrix as a transformation.</p>`,
    },
  ],
};
