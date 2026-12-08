/* Lesson 3.9 — Rank, column space and null space. Every number checked with sympy/NumPy (see the Track 3 part-B report). */
const mat = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;

export default {
  id: 'la-3-9-rank',
  title: 'Rank, column space and null space',
  minutes: 25,
  seo: {
    description: 'Learn the rank of a matrix by counting pivots, the column space and null space, and rank + nullity = n, with examples and how low-rank matrices power LoRA.',
    teaches: ['Rank of a matrix as the number of pivots', 'Independent columns and rows', 'Column space of a matrix', 'Null space of a matrix', 'Rank–nullity: rank + nullity = n', 'Low-rank matrices and LoRA fine-tuning'],
  },
  summary: 'A matrix can look big and still carry little information. Its <b>rank</b> counts how much it really contains. The <b>column space</b> is everything the matrix can produce, and the <b>null space</b> is everything it squashes to zero. Together they explain every result of the last lesson.',
  objectives: [
    'find the rank of a matrix by counting pivots after elimination',
    'describe the column space as all vectors <span class="m">A·x</span>, and test whether b is in it',
    'find the null space of a matrix (all x with <span class="m">A·x = 0</span>)',
    'use <span class="m">rank + nullity = n</span> and explain why low-rank matrices save memory in AI',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>How much information is really there?</h2>
<p>Imagine a spreadsheet of houses with three columns: area in square meters, the same area in square feet, and the number of rooms. It has three columns, but only two independent pieces of information. The second column adds nothing: it is the first column times about 10.76.</p>
<p>Matrices have the same issue. Look at</p>
<p>A = ${mat([[1, 2, 3], [2, 4, 6], [1, 0, 1]])}</p>
<p>Row 2 is 2 times row 1. And column 3 is column 1 plus column 2: (1, 2, 1) + (2, 4, 0) = (3, 6, 1). So this 3×3 matrix holds less than it seems.</p>
<p>The <b>rank</b> of a matrix is the number of pivots you get after elimination (3.8). Let us count them for A:</p>
<p class="m">R2 → R2 − 2·R1: (0, 0, 0)<br>R3 → R3 − R1:&nbsp;&nbsp;(0, −2, −2)<br>R2 ↔ R3:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;staircase ${mat([[1, 2, 3], [0, '−2', '−2'], [0, 0, 0]])}</p>
<p>Two pivots (the 1 and the −2), so <span class="m">rank(A) = 2</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'rank(A) = number of pivots = number of independent columns = number of independent rows',
      caption: 'rank',
      explain: [
        ['pivots', 'the leading non-zero numbers of the staircase after elimination'],
        ['independent columns', 'columns that are not combinations of the others (independence: 2.6). The pivot columns of A are such a set'],
        ['independent rows', 'the same count works for rows. That the two counts always agree is a theorem; we use it here without proof'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Rank is at most the number of rows and at most the number of columns. A 3×5 matrix has rank 3 or less. A square n×n matrix with rank n is called <b>full rank</b>; for square matrices this is the same as det ≠ 0, which is the same as having an inverse (3.6, 3.7).</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 2 3\n2 4 6\n1 0 1', op: 'rank', ops: ['rank', 'solve'], height: 460,
        alt: 'Calculator that finds the rank of a matrix by elimination and lists the pivot columns.' },
      caption: 'Press rank(A): it reports rank 2 with pivot columns 1 and 2. Now change the 6 in row 2 to 7 and press rank(A) again: the rows are no longer dependent and the rank becomes 3.',
    },
    { type: 'practice', generator: 'matrix-rank', count: 3, intro: 'Eliminate to a staircase and count the pivots (the rows that are not all zero).' },
    {
      type: 'text',
      html: `
<h2>Column space: everything A can produce</h2>
<p>In 3.2 you saw the column view: <span class="m">A·x</span> is a combination of the columns of A, with the entries of x as the weights. So the set of all possible outputs <span class="m">A·x</span> is the span (2.6) of the columns. It is called the <b>column space</b> of A.</p>
<p>The column space answers a direct question: <em>does <span class="m">A·x = b</span> have a solution?</em> Yes exactly when b is in the column space.</p>
<p>For our A, the pivot columns (1, 2, 1) and (2, 4, 0) already span everything, because column 3 is their sum. Two independent directions in 3-D space span a <b>plane</b>, so the column space of A is a plane through the origin — not all of space. Every column has its second entry equal to 2 times its first, so every vector in the column space does too.</p>
<ul>
  <li>b = (3, 6, 1) is in the column space: x = (0, 0, 1) gives A·x = column 3 = (3, 6, 1).</li>
  <li>b = (0, 1, 0) is not: its second entry is not 2 times its first. Elimination on <span class="m">[A | b]</span> ends with the row 0 = 1, so A·x = b has no solution.</li>
</ul>
<p>The rank is the <b>dimension</b> of the column space: 1 means a line, 2 a plane, 3 all of 3-D space.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['1', '2', '2', '4'], v: [2, -1], show: { grid: true, square: true, eig: false, vec: true }, height: 400,
        alt: 'A rank-1 2×2 matrix squashing the whole plane onto the line y = 2x, its column space.' },
      caption: 'A = [1 2; 2 4] has rank 1. Press Play: the whole plane is squashed onto the line y = 2x — that line is the column space. The vector v = (2, −1) lands on (0, 0). Drag v and see that every output stays on the line.',
    },
    {
      type: 'text',
      html: `
<h2>Null space: everything A squashes to zero</h2>
<p>The <b>null space</b> of A is the set of all vectors x with <span class="m">A·x = 0</span>. It always contains x = 0. The question is whether it contains anything else.</p>
<p>For <span class="m">[1 2; 2 4]</span>, both rows say x + 2y = 0, so y is free: put y = t, then x = −2t. The null space is all multiples of (−2, 1), a line. (In the widget, v = (2, −1) is one of them, and it lands on 0.)</p>
<p>For our 3×3 matrix A, solve A·x = 0 by elimination. The RREF is ${mat([[1, 0, 1], [0, 1, 1], [0, 0, 0]])}, so x + z = 0 and y + z = 0. Column 3 has no pivot, so z = t is free:</p>
<p class="m">x = −t, &nbsp; y = −t, &nbsp; z = t &nbsp;→&nbsp; null space = all multiples of (−1, −1, 1)</p>
<p>Check: row 1 gives 1·(−1) + 2·(−1) + 3·1 = 0, row 2 gives 2·(−1) + 4·(−1) + 6·1 = 0, row 3 gives 1·(−1) + 0 + 1·1 = 0. It also matches what we saw before: column 3 = column 1 + column 2 means −(col 1) − (col 2) + (col 3) = 0.</p>
<h3>Why the null space explains “infinitely many”</h3>
<p>Suppose x₀ solves A·x = b and n is in the null space. Then A·(x₀ + n) = A·x₀ + A·n = b + 0 = b. So x₀ + n is a solution too. If the null space holds more than 0, a system that has one solution has infinitely many — exactly the free variables of 3.8.</p>`,
    },
    { type: 'practice', generator: 'null-column-space', count: 3, intro: 'Null space: check whether A·v = 0. Column space: eliminate [A | b] and look at the last row.' },
    {
      type: 'text',
      html: `
<h2>Rank + nullity = number of columns</h2>
<p>The dimension of the null space is called the <b>nullity</b>. It equals the number of free variables when you solve A·x = 0. Here is the counting fact that links everything:</p>`,
    },
    {
      type: 'math',
      formula: 'rank(A) + nullity(A) = n',
      caption: 'the rank–nullity theorem',
      explain: [
        ['n', 'the number of columns of A (the number of unknowns)'],
        ['rank(A)', 'the number of pivot columns'],
        ['nullity(A)', 'the number of free columns = the dimension of the null space'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Why it holds: after elimination, every column either has a pivot or it does not. Columns without a pivot are free variables, and each free variable gives one independent direction of the null space (set it to 1 and the other free variables to 0). So pivots + free columns = all columns. A complete proof needs a careful definition of dimension; the counting above is its heart.</p>
<p>Examples:</p>
<table>
  <thead><tr><th>matrix</th><th>n</th><th>rank</th><th>nullity</th></tr></thead>
  <tbody>
    <tr><td>[1 2; 2 4]</td><td>2</td><td>1</td><td>1 (a line)</td></tr>
    <tr><td>A = [1 2 3; 2 4 6; 1 0 1]</td><td>3</td><td>2</td><td>1 (a line)</td></tr>
    <tr><td>any invertible 3×3</td><td>3</td><td>3</td><td>0 (only the zero vector)</td></tr>
    <tr><td>a 2×5 matrix of rank 2</td><td>5</td><td>2</td><td>3</td></tr>
  </tbody>
</table>
<p>For a square n×n matrix, the last few lessons now fit together. These statements are all equivalent — if one holds, they all hold: det ≠ 0; the inverse exists; rank = n; the null space is only 0; A·x = b has exactly one solution for every b.</p>`,
    },
    {
      type: 'ai',
      title: 'Why this matters in AI: low rank',
      html: `
<p>A d×k matrix of rank r can be written as a product <span class="m">B·A</span>, where B is d×r and A is r×k. Here is the simple reason a product like this can never have rank more than r: each column of B·A is B times a column of A, so it is a combination of the r columns of B. All columns of B·A live inside the column space of B, which has dimension at most r.</p>
<p>When r is small, the product form needs far fewer numbers. For d = k = 4096 and r = 8, the full matrix has 4096 · 4096 = 16,777,216 entries, while B and A together have 2 · 4096 · 8 = 65,536 — 256 times fewer.</p>
<p>This is the idea behind <b>LoRA</b> (low-rank adaptation, Hu et al., 2021), a popular way to fine-tune large language models. Instead of changing a big weight matrix W directly, LoRA keeps W frozen and learns a low-rank change <span class="m">ΔW = B·A</span>, so the new weights are <span class="m">W + B·A</span>. Only B and A are trained, which saves a great deal of memory.</p>
<p>In 4.5 you will meet the singular value decomposition (SVD), which finds the best low-rank approximation of any matrix.</p>`,
    },
    {
      type: 'code',
      title: 'Rank and null space in NumPy',
      intro: `<p><span class="m">np.linalg.matrix_rank(A)</span> computes the rank. You will find a null-space vector yourself.</p>
<p><b>Task:</b> for A = [1 2 3; 2 4 6; 1 0 1], set <span class="m">r</span> to its rank, <span class="m">nullity</span> to n − r, and <span class="m">x</span> to a non-zero vector with <span class="m">A @ x = 0</span> (any non-zero multiple works). Run the cell to see your A @ x.</p>`,
      code: `import numpy as np

A = np.array([[1, 2, 3],
              [2, 4, 6],
              [1, 0, 1]])

r = 0                      # TODO: the rank of A
nullity = 0                # TODO: n - r, with n = number of columns
x = np.array([0, 0, 0])    # TODO: a non-zero vector with A @ x = 0

print("NumPy's rank:", np.linalg.matrix_rank(A))
print("A @ x =", A @ x)
`,
      check: `import numpy as _np
_A = _np.array([[1, 2, 3], [2, 4, 6], [1, 0, 1]])
assert r == _np.linalg.matrix_rank(_A), f"r = {r}, but the rank is the number of pivots after elimination. Compare with NumPy's rank above."
assert r + nullity == 3, f"rank + nullity must equal the number of columns, 3 (you have {r} + {nullity})."
_x = _np.asarray(x, dtype=float)
assert _x.shape == (3,) and _np.any(_np.abs(_x) > 1e-12), "x must be a non-zero vector with 3 entries."
assert _np.allclose(_A @ _x, 0), f"A @ x = {(_A @ _x).tolist()}, not zero. Hint: column 3 = column 1 + column 2."
print("Correct: rank 2, nullity 1, and your x spans the null space.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Every row of a 3×3 matrix is a multiple of the first row, and the first row is not zero. What is its rank?',
          options: ['3', '0', '1', '2'],
          answer: 2,
          why: 'Elimination turns rows 2 and 3 into zeros, leaving one pivot. Rank 1: all rows (and all columns) point along one direction.',
        },
        {
          q: 'A 3×5 matrix has rank 3. What is the dimension of its null space?',
          options: ['0', '2', '3', '5'],
          answer: 1,
          why: 'rank + nullity = n, the number of columns: 3 + nullity = 5, so nullity = 2. The 3 rows do not enter this formula; the 5 unknowns do.',
        },
        {
          q: 'What does it mean that b is <b>not</b> in the column space of A?',
          options: ['A·x = b has no solution', 'A·x = b has infinitely many solutions', 'b is the zero vector', 'A has no inverse, but A·x = b still has a solution'],
          answer: 0,
          why: 'The column space is the set of all outputs A·x. If b is not among them, no x produces it, so the system has no solution. (The zero vector is always in the column space: take x = 0.)',
        },
        {
          q: 'Why does LoRA learn the change to a weight matrix as a product B·A of two thin matrices?',
          options: ['Because B·A is always invertible', 'Because it has low rank, so it needs far fewer numbers than a full matrix', 'Because it makes the model use fewer layers', 'Because the product of two matrices has a larger rank'],
          answer: 1,
          why: 'With B of size d×r and A of size r×k, the product has rank at most r and is stored with r·(d + k) numbers instead of d·k. A product never has a larger rank than its factors, and it is not invertible in general.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Rank</b> = number of pivots = number of independent columns (or rows).</p>
<p><b>Column space</b> = all outputs A·x; A·x = b has a solution exactly when b is in it. Its dimension is the rank.</p>
<p><b>Null space</b> = all x with A·x = 0; any of them can be added to a solution. Its dimension is the nullity, and <span class="m">rank + nullity = n</span>.</p>
<p><b>Low rank</b> means a matrix can be stored as a product of thin matrices — the idea behind LoRA. Next: Track 4 — linear algebra for ML, starting with orthogonality.</p>`,
    },
  ],
};
