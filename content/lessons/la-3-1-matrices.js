/* Lesson 3.1 — What a matrix is. Numbers checked with Python (see the Track 3A report). */
/* matrix as a small bracketed table (same look as the practice problems) */
const T = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td style="border:0">${v}</td>`).join('')}</tr>`).join('')}</table>`;
export default {
  id: 'la-3-1-matrices',
  title: 'What a matrix is',
  minutes: 12,
  seo: {
    description: 'What is a matrix? Learn rows, columns, shape and entries a_ij, and see how datasets and images are stored as matrices in machine learning.',
    teaches: ['What a matrix is', 'Rows, columns and the shape of a matrix', 'Matrix entries a_ij', 'A dataset as a matrix', 'An image as a matrix', 'Adding and scaling matrices'],
  },
  summary: 'A matrix is a rectangular table of numbers. It is how computers store a whole dataset, a photo, or the weights of a neural network layer — so it is the main object of everything that follows.',
  objectives: [
    'read the shape of a matrix (rows × columns)',
    'find an entry a<sub>ij</sub> from its row and column number',
    'store a dataset as a matrix with one row per example and one column per feature',
    'add two matrices of the same shape and multiply a matrix by a number',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A table of numbers</h2>
<p>Think of a school mark sheet: one line per student, one column per subject. Every cell holds one number. If you remove the names and the headings and keep only the numbers, you have a <b>matrix</b>.</p>
<p>A matrix is a rectangle of numbers arranged in <b>rows</b> (horizontal lines, read left to right) and <b>columns</b> (vertical lines, read top to bottom). We write it between square brackets and give it a capital letter:</p>
<div class="m" style="margin:12px 0">A = ${T([[2, '−1', 0], [3, 4, 5]])}</div>
<p>This matrix has 2 rows and 3 columns. We say its <b>shape</b> (or size) is <b>2 × 3</b>, read “2 by 3”. The rule never changes: <b>rows first, columns second</b>.</p>
<p>In Track 2 you met vectors. A vector is just a matrix with one column: <span class="m">(4, 1, 7)</span> written as a column is a 3 × 1 matrix. Written as a row it is 1 × 3.</p>`,
    },
    {
      type: 'math',
      formula: 'A is m × n &nbsp;⇔&nbsp; A has m rows and n columns',
      caption: 'the shape of a matrix',
      explain: [
        ['m', 'the number of rows (count the horizontal lines)'],
        ['n', 'the number of columns (count the vertical lines)'],
        ['m · n', 'the total number of entries: a 2 × 3 matrix holds 6 numbers'],
      ],
    },
    {
      type: 'text',
      html: `
<h3>Naming one entry: a<sub>ij</sub></h3>
<p>Each number inside a matrix is called an <b>entry</b>. To point at one entry we give its row number and its column number, in that order, as small numbers under the letter. For the matrix <span class="m">A</span> above:</p>
<ul>
  <li><span class="m">a₁₂ = −1</span> — row 1, column 2;</li>
  <li><span class="m">a₂₁ = 3</span> — row 2, column 1;</li>
  <li><span class="m">a₂₃ = 5</span> — row 2, column 3.</li>
</ul>
<p>Notice that <span class="m">a₁₂</span> and <span class="m">a₂₁</span> are different entries. In general <span class="m">a<sub>ij</sub></span> means “the entry in row <i>i</i>, column <i>j</i>”. The letter is lowercase because an entry is a single number; the whole matrix gets the capital letter.</p>`,
    },
    { type: 'practice', generator: 'matrix-shape-entry', level: 1, count: 3, title: 'Shape of a matrix', intro: 'Count the rows (across) first, then the columns (down).' },
    { type: 'practice', generator: 'matrix-shape-entry', level: 2, count: 3, title: 'Read an entry', intro: 'a with small numbers i j means row i, column j. Count rows from the top and columns from the left.' },
    {
      type: 'text',
      html: `
<h2>Data and images are matrices</h2>
<p>Almost every dataset in machine learning is stored as a matrix. The convention is simple: <b>one row per example, one column per feature</b>. An <b>example</b> is one thing you measured (a person, a house, an email). A <b>feature</b> is one number you measured about it.</p>
<p>Here are toy numbers for 4 houses with 3 features each:</p>
<table class="mat" style="margin:6px 0 10px">
  <tr><td><b>size (m²)</b></td><td><b>bedrooms</b></td><td><b>age (years)</b></td></tr>
  <tr><td>80</td><td>2</td><td>15</td></tr>
  <tr><td>120</td><td>3</td><td>4</td></tr>
  <tr><td>60</td><td>1</td><td>30</td></tr>
  <tr><td>150</td><td>4</td><td>8</td></tr>
</table>
<p>Without the headings this is a <b>4 × 3</b> matrix. Row 2 is the second house, <span class="m">(120, 3, 4)</span>: a feature vector. Column 3 is the age of every house. The entry <span class="m">a₄₁ = 150</span> is the size of house 4.</p>
<p>A black-and-white photo is a matrix too. The picture is cut into tiny squares called <b>pixels</b>, and each pixel stores one brightness number, often from 0 (black) to 255 (white). A 28 × 28 pixel image of a handwritten digit is a 28 × 28 matrix: 784 numbers. A colour photo uses three such matrices, one each for red, green and blue.</p>`,
    },
    { type: 'practice', generator: 'matrix-shape-entry', level: 3, count: 3, title: 'Datasets as matrices', intro: 'Rows are examples (people), columns are features. The header line is not a row of data.' },
    {
      type: 'text',
      html: `
<h2>Adding and scaling matrices</h2>
<p>Two matrices with the <b>same shape</b> can be added: add the entries in the same position, exactly like adding vectors in lesson 2.2.</p>
<div class="m" style="margin:12px 0">${T([[1, 2], [3, 4]])} + ${T([[5, 0], ['−1', 2]])} = ${T([[6, 2], [2, 6]])}</div>
<p>Multiplying a matrix by a number (a <b>scalar</b>) multiplies every entry: <span class="m">3 · [1 2; 3 4] = [3 6; 9 12]</span>. Here the semicolon means “next row”, a short way to write a matrix on one line.</p>
<p>Matrices of different shapes cannot be added, because some entries would have no partner. Try it in the calculator below.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '1 2\n3 4', b: '5 0\n-1 2', op: 'add', ops: ['add', 'sub'], height: 380, alt: 'A matrix calculator that adds or subtracts two matrices A and B entry by entry and shows each step with exact fractions.' },
      caption: 'Press A + B and check the answer above. Then change B to a 2 × 3 matrix (for example 1 0 2 on the first line and 0 1 1 on the second) and press A + B again: the shapes do not match, so there is no answer.',
    },
    {
      type: 'ai',
      html: `
<p>Before a model can learn anything, the data must become a matrix. A spreadsheet of customers becomes a matrix with one row per customer. A batch of 64 grayscale images of 28 × 28 pixels is usually flattened into a 64 × 784 matrix: each image is unrolled into one row of 784 numbers.</p>
<p>The model itself is stored the same way. The weights of one neural network layer form a matrix, and in the next lesson you will see that running the layer means multiplying that matrix by a vector. When people say a model has “7 billion parameters”, they mean the total number of entries in all of its weight matrices (plus a few vectors).</p>`,
    },
    {
      type: 'code',
      title: 'Shapes and entries in NumPy',
      intro: `<p>In NumPy a matrix is a 2-D array. <span class="m">M.shape</span> gives <span class="m">(rows, columns)</span>, and <span class="m">M[r, c]</span> reads one entry. One catch: NumPy counts from <b>0</b>, so the math entry <span class="m">a₁₂</span> is <span class="m">M[0, 1]</span>.</p>
<p><b>Task:</b> finish <span class="m">info(M, i, j)</span> so it returns the number of rows, the number of columns, and the math entry <span class="m">a<sub>ij</sub></span> (with i and j counted from 1, as in the lesson).</p>`,
      code: `import numpy as np

A = np.array([[2, -1, 0],
              [3,  4, 5]])

def info(M, i, j):
    # TODO: rows and columns from M.shape; the entry a_ij (i, j start at 1!)
    rows = 0
    cols = 0
    entry = 0
    return rows, cols, entry

print(info(A, 2, 3))   # should print (2, 3, 5)
print(info(A, 1, 2))   # should print (2, 3, -1)
`,
      check: `import numpy as _np
_A = _np.array([[2, -1, 0], [3, 4, 5]])
_r = info(_A, 2, 3)
assert tuple(int(x) for x in _r[:2]) == (2, 3), f"For the 2 x 3 matrix A the shape should be (2, 3), but info() gave {_r[:2]}. Use M.shape."
assert int(_r[2]) == 5, f"a23 of A is 5, but info() gave {_r[2]}. Remember NumPy starts counting at 0: use M[i - 1, j - 1]."
assert int(info(_A, 1, 2)[2]) == -1, "a12 of A is -1. Use M[i - 1, j - 1]."
_H = _np.array([[80, 2, 15], [120, 3, 4], [60, 1, 30], [150, 4, 8]])
_h = info(_H, 4, 1)
assert tuple(int(x) for x in _h) == (4, 3, 150), f"For the 4 x 3 house matrix, info(H, 4, 1) should be (4, 3, 150), got {_h}."
print("Correct: info() reads the shape and the entry a_ij for both matrices.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A matrix has 3 rows and 5 columns. What is its shape?',
          options: ['5 × 3', '3 × 5', '15', '8'],
          answer: 1,
          why: 'Shape is always written rows × columns, so 3 × 5. It holds 3·5 = 15 entries, but 15 is the count of entries, not the shape.',
        },
        {
          q: 'In a matrix <span class="m">A</span>, what does <span class="m">a₃₁</span> mean?',
          options: ['The entry in row 1, column 3', 'The entry in row 3, column 1', 'Row 3 multiplied by column 1', 'The third entry counted from the end'],
          answer: 1,
          why: 'The first small number is the row and the second is the column: a₃₁ is in row 3, column 1. a₁₃ would be a different entry.',
        },
        {
          q: 'A dataset stores 1000 emails, each described by 50 numbers. With one row per example, what is the shape of the data matrix?',
          options: ['50 × 1000', '1000 × 1000', '1000 × 50', '1050 × 1'],
          answer: 2,
          why: 'One row per example gives 1000 rows; one column per feature gives 50 columns. So 1000 × 50.',
        },
        {
          q: 'Can you add a 2 × 3 matrix and a 3 × 2 matrix?',
          options: ['Yes, the result is 2 × 2', 'Yes, the result is 3 × 3', 'Yes, because both have 6 entries', 'No, addition needs the same shape'],
          answer: 3,
          why: 'Addition pairs up entries in the same position. A 2 × 3 and a 3 × 2 matrix do not line up position by position, even though both hold 6 numbers.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A <b>matrix</b> is a rectangle of numbers. Its <b>shape</b> m × n means m rows and n columns — rows first.</p>
<p><b>a<sub>ij</sub></b> is the entry in row i, column j. A vector is a matrix with one column.</p>
<p>Data is stored with <b>one row per example, one column per feature</b>; a grayscale image is a matrix of pixel brightnesses.</p>
<p>Same-shape matrices add entry by entry; a scalar multiplies every entry.</p>
<p>Next: multiplying a matrix by a vector — the operation every neural network layer performs.</p>`,
    },
  ],
};
