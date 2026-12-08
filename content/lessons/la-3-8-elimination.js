/* Lesson 3.8 — Gaussian elimination and RREF. Every number checked with sympy/NumPy (see the Track 3 part-B report). */
const mat = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
const aug = rows => mat(rows.map(r => [...r.slice(0, -1), '│', r[r.length - 1]]));

export default {
  id: 'la-3-8-elimination',
  title: 'Gaussian elimination and RREF',
  minutes: 25,
  seo: {
    description: 'Learn Gaussian elimination step by step: the three row operations, pivots, row echelon form and RREF, and how to tell one, none or infinitely many solutions.',
    teaches: ['Augmented matrix of a linear system', 'The three elementary row operations', 'Pivots and row echelon form', 'Reduced row echelon form (RREF)', 'Back substitution', 'Unique, no or infinitely many solutions and free variables'],
  },
  summary: 'Gaussian elimination is the standard way to solve a system of linear equations. Three simple row moves turn any system into a staircase that you can read from the bottom up — and the staircase also tells you whether there is one solution, none, or infinitely many.',
  objectives: [
    'write a system as an augmented matrix <span class="m">[A | b]</span>',
    'use the three row operations to reach row echelon form and RREF',
    'solve a 3×3 system by elimination and back substitution',
    'tell from the final matrix whether there is one solution, none, or infinitely many, and describe the free variables',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Three unknowns</h2>
<p>A café sells tea, cake and sandwiches. You know three receipts (toy numbers):</p>
<ul>
  <li>1 tea, 1 cake and 1 sandwich cost 6;</li>
  <li>2 teas, 3 cakes and 1 sandwich cost 11;</li>
  <li>1 tea, 2 cakes and 3 sandwiches cost 14.</li>
</ul>
<p>Call the prices x, y and z. Each receipt is one linear equation:</p>
<div class="sys"><div>x + y + z = 6</div><div>2x + 3y + z = 11</div><div>x + 2y + 3z = 14</div></div>
<p>In 1.5 you solved two equations by removing one unknown and then the other. Elimination does the same, in an organized way that works for any number of equations.</p>
<p>First, drop the letters and keep only the numbers. The coefficients form the matrix A (as in 3.2), and the right-hand sides form the vector b. Written side by side with a bar, they make the <b>augmented matrix</b> <span class="m">[A | b]</span>:</p>
<p>${aug([[1, 1, 1, 6], [2, 3, 1, 11], [1, 2, 3, 14]])}</p>
<p>Each row is one equation; each column left of the bar belongs to one unknown.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Three row moves</h2>
<p>You may change the rows in only three ways. None of them changes the solutions, because each one can be undone and each one turns true equations into true equations:</p>
<ol>
  <li><b>Swap</b> two rows (write the equations in a different order).</li>
  <li><b>Scale</b>: multiply a row by a number that is not 0.</li>
  <li><b>Replace</b>: add a multiple of one row to another row.</li>
</ol>
<p>We write them as <span class="m">R1 ↔ R2</span>, <span class="m">R3 → R3 ÷ 3</span> and <span class="m">R2 → R2 − 2·R1</span>. (Multiplying a row by 0 is not allowed: it wipes out an equation and cannot be undone.)</p>
<p>The goal is a <b>staircase</b>. The first non-zero number in a row is called its <b>pivot</b>. Work column by column: pick a pivot, then use the replace move to make every number below it 0.</p>
<p class="m">Column 1, pivot = 1 (row 1):<br>R2 → R2 − 2·R1: (2, 3, 1 | 11) − (2, 2, 2 | 12) = (0, 1, −1 | −1)<br>R3 → R3 − R1:&nbsp;&nbsp;&nbsp;(1, 2, 3 | 14) − (1, 1, 1 | 6) = (0, 1, 2 | 8)</p>
<p class="m">Column 2, pivot = 1 (row 2):<br>R3 → R3 − R2:&nbsp;&nbsp;&nbsp;(0, 1, 2 | 8) − (0, 1, −1 | −1) = (0, 0, 3 | 9)</p>
<p>Now the matrix is ${aug([[1, 1, 1, 6], [0, 1, -1, -1], [0, 0, 3, 9]].map(r => r.map(v => String(v).replace('-', '−'))))}</p>
<p>This shape — each pivot to the right of the one above it, zeros below every pivot, any all-zero rows at the bottom — is called <b>row echelon form</b>.</p>
<h3>Back substitution</h3>
<p>Read it from the bottom up. Each row has one new unknown:</p>
<p class="m">row 3: 3z = 9 → z = 3<br>row 2: y − z = −1 → y = −1 + 3 = 2<br>row 1: x + y + z = 6 → x = 6 − 2 − 3 = 1</p>
<p>Tea costs 1, cake 2, sandwich 3. Check in the third receipt: 1 + 2·2 + 3·3 = 1 + 4 + 9 = 14. Correct.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>RREF: go all the way</h2>
<p>Instead of back substitution you can keep using row moves until the answer can be read off directly. The result is the <b>reduced row echelon form</b> (<b>RREF</b>): row echelon form where, in addition, every pivot is 1 and every pivot is the only non-zero number in its column.</p>
<p class="m">R3 → R3 ÷ 3:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(0, 0, 1 | 3)<br>R2 → R2 + R3:&nbsp;&nbsp;&nbsp;&nbsp;(0, 1, 0 | 2)<br>R1 → R1 − R2 − R3: (1, 0, 0 | 1)</p>
<p>${aug([[1, 0, 0, 1], [0, 1, 0, 2], [0, 0, 1, 3]])} &nbsp; which says x = 1, y = 2, z = 3.</p>
<p>Every matrix has exactly one RREF, whatever order of moves you use. That is why computer programs and the widget below can take a different route and still land on the same final matrix.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 1 1 | 6\n2 3 1 | 11\n1 2 3 | 14', op: 'solve', ops: ['solve'], height: 520,
        alt: 'Gauss–Jordan elimination calculator that shows every row operation on an augmented matrix with exact fractions and classifies the solution.' },
      caption: 'The café system. Press Solve to see every step with exact fractions. The widget also clears the numbers above each pivot as it goes (Gauss–Jordan), so its steps differ from ours, but the final RREF is the same. Then edit the last row to 3 4 2 | 17 and solve again, and after that 3 4 2 | 20.',
    },
    { type: 'practice', generator: 'solve-3x3', level: 1, count: 3, title: 'Solve three equations', intro: 'Clear x from rows 2 and 3, then y from row 3, then back-substitute. Fractions are allowed in the answer.' },
    {
      type: 'text',
      html: `
<h2>One, none or infinitely many</h2>
<p>Each equation in three unknowns is a flat <b>plane</b> in 3-D space, and a solution is a point that lies on all three planes. Three planes can meet in a single point, have no common point at all, or share a whole line. Elimination tells you which case you are in.</p>
<h3>No solution</h3>
<p>Change the last receipt to 3x + 4y + 2z = 20. The same moves give</p>
<p class="m">R2 → R2 − 2·R1: (0, 1, −1 | −1)<br>R3 → R3 − 3·R1: (0, 1, −1 | 2)<br>R3 → R3 − R2:&nbsp;&nbsp;(0, 0, 0 | 3)</p>
<p>The last row says <span class="m">0x + 0y + 0z = 3</span>, that is 0 = 3. That is never true, so <b>no</b> prices fit all three receipts. The receipts contradict each other.</p>
<h3>Infinitely many solutions</h3>
<p>Now make it 3x + 4y + 2z = 17. This third equation is just the first two added together, so it brings no new information. Elimination shows that:</p>
<p class="m">R3 → R3 − 3·R1: (0, 1, −1 | −1)<br>R3 → R3 − R2:&nbsp;&nbsp;(0, 0, 0 | 0)</p>
<p>The row 0 = 0 is always true, so it can be dropped. Only two pivots are left for three unknowns. Column 3 (z) has no pivot, so z is a <b>free variable</b>: it can be any number t, and the other unknowns follow from it. The RREF is ${aug([[1, 0, 2, 7], [0, 1, '−1', '−1'], [0, 0, 0, 0]])}, so</p>
<p class="m">x = 7 − 2t, &nbsp; y = −1 + t, &nbsp; z = t &nbsp;&nbsp; (t any number)</p>
<p>For t = 0 that is (7, −1, 0); for t = 1 it is (5, 0, 1). Both fit all three equations: for example 3·5 + 4·0 + 2·1 = 17. Each value of t gives a different solution, so there are infinitely many. Together they form a line in space.</p>`,
    },
    {
      type: 'math',
      formula: 'pivots = number of unknowns → one solution',
      caption: 'reading the final matrix',
      explain: [
        ['row 0 … 0 | c with c ≠ 0', '<b>no solution</b>: the equations contradict each other'],
        ['a pivot in every unknown’s column', '<b>exactly one</b> solution'],
        ['a column with no pivot (and no contradiction)', 'that unknown is <b>free</b> → <b>infinitely many</b> solutions'],
      ],
    },
    { type: 'practice', generator: 'solve-3x3', level: 2, count: 3, title: 'One, none or infinitely many?', intro: 'Eliminate, then look at the last row.' },
    {
      type: 'ai',
      html: `
<p>When you call <span class="m">np.linalg.solve(A, b)</span>, NumPy hands the job to LAPACK, a long-established library of linear-algebra routines. For a general square matrix it uses an <b>LU factorization</b>, which is Gaussian elimination with the row moves recorded so they can be reused (with row swaps chosen to keep rounding errors small). The work grows like n³: doubling the number of unknowns makes it about 8 times slower.</p>
<p>The three outcomes also matter for learning from data. Fitting a linear model means finding weights that satisfy one equation per training example. If the model has more weights than there are examples, there are more unknowns than equations, so at least one column has no pivot. If the equations do not contradict each other, there are then infinitely many weight settings that fit the training data exactly — and the data alone cannot say which one is best. Choosing among them needs an extra preference, such as “keep the weights small”.</p>`,
    },
    {
      type: 'code',
      title: 'Elimination in NumPy',
      intro: `<p>Below is a small solver: forward elimination to row echelon form, then back substitution. It assumes no zero pivot turns up, so it never swaps rows (real solvers do).</p>
<p><b>Task:</b> finish the replace move. In the loop, row r must become <span class="m">row r − factor · row c</span>. Change the line <span class="m">M[r] = M[r]</span>. The café system should then give (1, 2, 3).</p>`,
      code: `import numpy as np

def solve3(M):
    """M is a 3x4 augmented matrix [A | b]. Returns the solution x."""
    M = M.astype(float).copy()
    n = 3
    # forward elimination: zeros below each pivot
    for c in range(n):
        for r in range(c + 1, n):
            factor = M[r, c] / M[c, c]
            # TODO: subtract factor times the pivot row (row c) from row r
            M[r] = M[r]
    # back substitution: from the last row up
    x = np.zeros(n)
    for r in range(n - 1, -1, -1):
        x[r] = (M[r, n] - M[r, r + 1:n] @ x[r + 1:n]) / M[r, r]
    return x

cafe = np.array([[1, 1, 1, 6],
                 [2, 3, 1, 11],
                 [1, 2, 3, 14]])
print("solution:", solve3(cafe))
`,
      check: `import numpy as _np
_cases = [([[1, 1, 1, 6], [2, 3, 1, 11], [1, 2, 3, 14]], [1, 2, 3]),
          ([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]], [2, 3, -1])]
for _M, _want in _cases:
    _got = solve3(_np.array(_M))
    assert _np.allclose(_got, _want), f"For {_M} the solution should be {_want}, but solve3 gave {_np.round(_got, 4).tolist()}. The replace move is: M[r] = M[r] - factor * M[c]"
print("Correct: your elimination solves both systems.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Which of these is <b>not</b> an allowed row move in Gaussian elimination?',
          options: ['Swap row 1 and row 3', 'Multiply row 2 by 0', 'Add 5 times row 1 to row 2', 'Divide row 3 by −2'],
          answer: 1,
          why: 'Multiplying by 0 erases an equation and cannot be undone, so it can change the set of solutions. Dividing by −2 is the same as multiplying by −1/2, which is allowed.',
        },
        {
          q: 'After elimination the last row of <span class="m">[A | b]</span> is <span class="m">0 0 0 | 4</span>. What does that mean?',
          options: ['z = 4', 'There is no solution', 'There are infinitely many solutions', 'You made a mistake: this can never happen'],
          answer: 1,
          why: 'The row reads 0x + 0y + 0z = 4, i.e. 0 = 4, which is never true. So no values of x, y, z satisfy all the equations. It happens whenever the equations contradict each other.',
        },
        {
          q: 'A system with 3 unknowns ends with only 2 pivots and no contradiction. How many solutions does it have?',
          options: ['Exactly one', 'Exactly two', 'None', 'Infinitely many'],
          answer: 3,
          why: 'One column has no pivot, so that unknown is free: every value of it gives a solution. “Two solutions” is impossible for a linear system — it is always 0, 1 or infinitely many.',
        },
        {
          q: 'What makes a matrix be in <b>RREF</b> rather than just row echelon form?',
          options: ['Every pivot is 1 and is the only non-zero entry in its column', 'It has no zero rows', 'All entries are whole numbers', 'It is the identity matrix'],
          answer: 0,
          why: 'Row echelon form only needs zeros below the pivots. RREF also scales each pivot to 1 and clears the entries above it. RREF can still have zero rows, and it is the identity only for an invertible square matrix.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Augmented matrix</b> <span class="m">[A | b]</span>: one row per equation, one column per unknown, b after the bar.</p>
<p><b>Three row moves</b> (swap, scale by a non-zero number, add a multiple of another row) never change the solutions. Use them to reach a <b>staircase</b> (row echelon form), then back-substitute — or continue to <b>RREF</b> and read the answer.</p>
<p><b>Outcomes</b>: a row 0 = c (c ≠ 0) → no solution; a pivot for every unknown → one solution; a column without a pivot → a free variable → infinitely many.</p>
<p>Next: rank, column space and null space — what the number of pivots says about a matrix.</p>`,
    },
  ],
};
