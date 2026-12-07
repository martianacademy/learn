/* Lesson 3.6 — Determinant. Every number checked with sympy/NumPy (see the Track 3 part-B report). */
const mat = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;

export default {
  id: 'la-3-6-determinant',
  title: 'Determinant',
  minutes: 20,
  seo: {
    description: 'Learn the determinant step by step: the area scale factor of a matrix, what a negative or zero determinant means, ad − bc, and 3×3 by cofactors and elimination.',
    teaches: ['Determinant as an area and volume scale factor', 'Sign of the determinant and flips', 'Determinant zero and squashed space', '2×2 determinant formula ad − bc', '3×3 determinant by cofactor expansion', 'Determinant by Gaussian elimination'],
  },
  summary: 'Every 2×2 matrix stretches or shrinks areas by the same factor everywhere. That factor, with a sign that says whether the plane was flipped, is the <b>determinant</b>. It tells you at a glance whether a transformation can be undone.',
  objectives: [
    'explain the determinant as the factor by which a matrix scales area (or volume)',
    'read the sign of the determinant (flip or no flip) and what det = 0 means',
    'compute a 2×2 determinant with <span class="m">ad − bc</span>',
    'compute a 3×3 determinant by cofactor expansion and by elimination',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>How much does a matrix stretch area?</h2>
<p>Resize a photo to 2 times its width and 3 times its height. Its area grows 2 · 3 = 6 times. Every shape in the photo — a face, a window, a single pixel — grows by the same factor 6.</p>
<p>A matrix does the same kind of thing to the whole plane. In 3.3 you saw that the columns of a 2×2 matrix tell you where the basis arrows <span class="m">î = (1, 0)</span> and <span class="m">ĵ = (0, 1)</span> land. The <b>unit square</b> — the 1-by-1 square with corners (0, 0), (1, 0), (1, 1), (0, 1) — lands on the parallelogram built from those two columns.</p>
<p>The photo example is the matrix ${mat([[2, 0], [0, 3]])}. It sends î to (2, 0) and ĵ to (0, 3), so the unit square (area 1) becomes a 2-by-3 rectangle (area 6).</p>
<p>The <b>determinant</b> of a square matrix A, written <span class="m">det(A)</span>, is this area factor: the area of the shape the unit square lands on. Because the transformation is linear, every other shape is scaled by the same factor. So here <span class="m">det(A) = 6</span>.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['3', '1', '1', '2'], show: { grid: true, square: true, eig: false, vec: false }, height: 420,
        alt: 'Interactive 2×2 matrix transformation showing the unit square turning into a parallelogram whose area is the determinant.' },
      caption: 'A = [3 1; 1 2]. Press Play: the unit square becomes a parallelogram of area 5, so det = 5. Now type 1 1 0 1 (a shear): the shape tilts but the area stays 1. Try 2 4 1 2: the square is squashed flat (area 0). Try 0 1 1 0: area 1, but the plane is flipped. (The panel also lists eigenvalues; you will meet them in 4.3.)',
    },
    {
      type: 'text',
      html: `
<h2>The 2×2 formula</h2>
<p>You do not need to measure the parallelogram. For a 2×2 matrix there is a short formula:</p>`,
    },
    {
      type: 'math',
      formula: 'det [a b; c d] = a·d − b·c',
      caption: 'determinant of a 2×2 matrix',
      explain: [
        ['a, b', 'the first row of the matrix'],
        ['c, d', 'the second row'],
        ['a·d', 'product along the main diagonal (top-left to bottom-right)'],
        ['b·c', 'product along the other diagonal (top-right to bottom-left)'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> For ${mat([[3, 1], [1, 2]])} the determinant is 3·2 − 1·1 = 6 − 1 = <b>5</b> — the same 5 the widget showed for the parallelogram.</p>
<p>For the photo matrix ${mat([[2, 0], [0, 3]])}: 2·3 − 0·0 = <b>6</b>. For the shear ${mat([[1, 1], [0, 1]])}: 1·1 − 1·0 = <b>1</b>. A shear tilts the square into a slanted parallelogram, but its base and height stay 1, so the area does not change.</p>`,
    },
    { type: 'practice', generator: 'det-2x2', count: 4, intro: 'Main diagonal product minus the other diagonal product. Put brackets around negative numbers.' },
    {
      type: 'text',
      html: `
<h2>The sign and the zero</h2>
<p>An area cannot be negative, but a determinant can. The sign carries extra information:</p>
<ul>
  <li><b>det &gt; 0</b>: areas are scaled by det and the plane keeps its orientation. Going from î to ĵ is still a turn to the left (counterclockwise).</li>
  <li><b>det &lt; 0</b>: areas are scaled by the size of det (ignore the minus), and the plane is <b>flipped</b>, like a mirror image. Example: ${mat([[0, 1], [1, 0]])} swaps î and ĵ. Its determinant is 0·0 − 1·1 = <b>−1</b>: same area, flipped.</li>
  <li><b>det = 0</b>: the unit square is squashed into a line segment (or a single point). Its area is 0.</li>
</ul>
<p>The last case matters most. Take ${mat([[2, 4], [1, 2]])}: det = 2·2 − 4·1 = <b>0</b>. Its columns (2, 1) and (4, 2) point along the same line, because (4, 2) = 2·(2, 1). Every output lands on that one line, so the whole plane is flattened onto it.</p>
<p>When space is flattened, information is lost. This matrix sends both (1, 0) and (3, −1) to the same point (2, 1). Given only the output (2, 1), nobody can tell which input it came from. So a matrix with det = 0 cannot be undone: it has <b>no inverse</b>. You will build inverses in the next lesson.</p>
<p>One more useful fact, stated without proof: doing one transformation after another multiplies the area factors, <span class="m">det(A·B) = det(A) · det(B)</span>. For example ${mat([[2, 0], [0, 3]])}·${mat([[1, 1], [0, 1]])} = ${mat([[2, 2], [0, 3]])}, and indeed 2·3 − 2·0 = 6 = 6 · 1.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>3×3: volume and cofactors</h2>
<p>A 3×3 matrix transforms 3-D space. Its determinant is the factor by which it scales <b>volume</b>: the unit cube (1 × 1 × 1) lands on a slanted box whose volume is |det|. The sign again says whether space was mirrored, and det = 0 means space was flattened onto a plane, a line or a point.</p>
<p>One way to compute it is <b>cofactor expansion</b> along the first row. Each entry of the first row is multiplied by the 2×2 determinant you get by deleting that entry’s row and column (its <b>minor</b>). The three terms get the signs + − +.</p>`,
    },
    {
      type: 'math',
      formula: 'det [a b c; d e f; g h i] = a·(ei − fh) − b·(di − fg) + c·(dh − eg)',
      caption: 'cofactor expansion along the first row',
      explain: [
        ['a, b, c', 'the entries of the first row'],
        ['ei − fh', 'the minor of a: delete row 1 and column 1, take the 2×2 determinant of what is left'],
        ['di − fg', 'the minor of b: delete row 1 and column 2'],
        ['dh − eg', 'the minor of c: delete row 1 and column 3'],
        ['+ − +', 'the signs alternate along the row'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> A = ${mat([[2, 0, 1], [1, 3, 2], [1, 1, 2]])}</p>
<p class="m">det = 2·(3·2 − 2·1) − 0·(1·2 − 2·1) + 1·(1·1 − 3·1)<br>&nbsp;&nbsp;&nbsp;&nbsp;= 2·4 − 0·0 + 1·(−2) = 8 − 0 − 2 = <b>6</b></p>
<p>A 0 in the first row saves work: its whole term is 0.</p>
<h3>The same determinant by elimination</h3>
<p>For bigger matrices, cofactors get slow (a 20×20 matrix would need about 2.4 · 10¹⁸ terms). The practical way uses the row moves of elimination, which you will study fully in 3.8. Each move changes the determinant in a known way:</p>
<ul>
  <li>adding a multiple of one row to another row: det does <b>not</b> change;</li>
  <li>swapping two rows: det changes <b>sign</b>;</li>
  <li>multiplying a row by k: det is multiplied by <b>k</b>.</li>
</ul>
<p>Use only the first move to create zeros below the diagonal. When everything below the diagonal is 0 (a <b>triangular</b> matrix), the determinant is just the product of the diagonal.</p>
<p class="m">R2 → R2 − (1/2)·R1: (1, 3, 2) − (1, 0, 1/2) = (0, 3, 3/2)<br>R3 → R3 − (1/2)·R1: (1, 1, 2) − (1, 0, 1/2) = (0, 1, 3/2)<br>R3 → R3 − (1/3)·R2: (0, 1, 3/2) − (0, 1, 1/2) = (0, 0, 1)</p>
<p>The result is ${mat([[2, 0, 1], [0, 3, '3/2'], [0, 0, 1]])}, and det = 2 · 3 · 1 = <b>6</b>. Same answer, no swaps, so no sign change.</p>`,
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '2 0 1\n1 3 2\n1 1 2', op: 'det', ops: ['det'], height: 460,
        alt: 'Step-by-step determinant calculator that shows the cofactor formula and the elimination steps with exact fractions.' },
      caption: 'Press det(A) to see both methods for the example above. Then change the last row to 3 3 3 (the sum of the first two rows) and press det(A) again: the determinant becomes 0.',
    },
    { type: 'practice', generator: 'det-3x3', count: 3, intro: 'Expand along the first row with signs + − +. If the matrix is triangular, multiply the diagonal.' },
    {
      type: 'ai',
      html: `
<p>A layer of a neural network multiplies its input by a weight matrix. If that matrix is square and has determinant 0, different inputs are sent to the same output, and the information that told them apart is gone for good. A non-zero determinant says the layer, on its own, loses nothing.</p>
<p>Some generative models, called <b>normalizing flows</b>, are built entirely from invertible transformations so that they can compute exact probabilities. When a transformation stretches a region of space, the probability spread over it gets thinner by the same factor — and that factor is the size of a determinant. These models are designed so their determinants are cheap to compute, for example by using triangular matrices, whose determinant is just the product of the diagonal.</p>
<p>And when a library computes a determinant, it does not use cofactors. It uses elimination, exactly the second method above.</p>`,
    },
    {
      type: 'code',
      title: 'A 2×2 determinant in NumPy',
      intro: `<p>NumPy has <span class="m">np.linalg.det(A)</span>. It uses elimination with decimals, so it can print a tiny rounding error such as <span class="m">5.000000000000001</span> instead of 5.</p>
<p><b>Task:</b> write <span class="m">det2(A)</span> with the formula <span class="m">a·d − b·c</span> so it returns the exact determinant of a 2×2 matrix. Replace <span class="m">return 0</span>.</p>`,
      code: `import numpy as np

def det2(A):
    a, b = A[0]
    c, d = A[1]
    # TODO: return the determinant a·d − b·c
    return 0

A = np.array([[3, 1],
              [1, 2]])
print("det2(A)          =", det2(A))
print("np.linalg.det(A) =", np.linalg.det(A))
`,
      check: `import numpy as _np
_cases = [([[3, 1], [1, 2]], 5), ([[2, 4], [1, 2]], 0), ([[0, 1], [1, 0]], -1), ([[-2, 5], [3, 4]], -23)]
for _M, _want in _cases:
    _got = det2(_np.array(_M))
    assert _got == _want, f"det2({_M}) should be {_want}, but returned {_got}. Use a*d - b*c."
print("Correct: det2 matches all four test matrices (including a flip and a squash).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A 2×2 matrix has determinant 3. A triangle with area 2 is transformed by it. What is the area of the new triangle?',
          options: ['5', '6', '3', '2'],
          answer: 1,
          why: 'The determinant is the area factor for every shape: 3 · 2 = 6. It is not added (5), and the shape does not keep its old area.',
        },
        {
          q: 'What does <span class="m">det(A) = −2</span> tell you about a 2×2 matrix A?',
          options: ['Areas shrink to half', 'Areas double and the plane is flipped', 'The plane is squashed onto a line', 'Areas double and nothing is flipped'],
          answer: 1,
          why: 'The size 2 is the area factor; the minus sign means the orientation is reversed (a mirror image). A negative determinant never means shrinking.',
        },
        {
          q: 'Which matrix has determinant 0?',
          options: ['[1 2; 3 4]', '[2 0; 0 2]', '[3 6; 1 2]', '[0 1; 1 0]'],
          answer: 2,
          why: '3·2 − 6·1 = 0: the second column (6, 2) is 2 times the first (3, 1), so both columns lie on one line. The others give −2, 4 and −1.',
        },
        {
          q: 'A 3×3 matrix has determinant 6. You swap its first two rows. What is the new determinant?',
          options: ['6', '0', '12', '−6'],
          answer: 3,
          why: 'A row swap flips the sign of the determinant and changes nothing else, so 6 becomes −6.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Determinant</b> = the factor by which a square matrix scales area (2-D) or volume (3-D).</p>
<p><b>Sign</b>: negative means the space is flipped. <b>det = 0</b> means space is squashed flat, information is lost and there is no inverse.</p>
<p><b>2×2</b>: <span class="m">ad − bc</span>. <b>3×3</b>: cofactor expansion with signs + − +, or eliminate to a triangle and multiply the diagonal (a swap flips the sign).</p>
<p>Next: the inverse — the matrix that undoes a transformation, when det ≠ 0.</p>`,
    },
  ],
};
