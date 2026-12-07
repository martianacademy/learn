/* Lesson 3.3 — A matrix as a transformation. Numbers checked with Python (see the Track 3A report). */
/* matrix as a small bracketed table (same look as the practice problems) */
const T = rows => `<table class="mat">${rows.map(r => `<tr>${r.map(v => `<td style="border:0">${v}</td>`).join('')}</tr>`).join('')}</table>`;
export default {
  id: 'la-3-3-transformations',
  title: 'A matrix as a transformation',
  minutes: 20,
  seo: {
    description: 'See a matrix as a linear transformation: its columns show where î and ĵ land. Rotation, scaling, shear, reflection and projection, animated step by step.',
    teaches: ['Matrix as a linear transformation', 'Columns of a matrix as images of the basis vectors', 'Rotation matrix', 'Scaling and shear matrices', 'Reflection and projection matrices'],
  },
  summary: 'A 2 × 2 matrix is a machine that moves every point of the plane. Its two columns tell you everything: they are where the arrows î and ĵ land. Once you can read that, rotations, stretches, shears, mirrors and projections are all just matrices.',
  objectives: [
    'read the columns of a matrix as the landing places of î and ĵ',
    'find where any point goes, using x·(column 1) + y·(column 2)',
    'recognise the matrices for rotation, scaling, shear, reflection and projection',
    'write the matrix of a transformation from a description',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The columns are where î and ĵ land</h2>
<p>Look at a photo on your phone and rotate it, stretch it or flip it. Every point of the picture moves to a new place, but the picture is still recognisable: straight edges stay straight. A matrix describes exactly this kind of move.</p>
<p>In lesson 3.2 you multiplied a matrix by a vector. Now think of it as a machine: a point <span class="m">(x, y)</span> goes in, the point <span class="m">A·(x, y)</span> comes out. Doing this to every point of the plane at once is called a <b>transformation</b>.</p>
<p>Two arrows are special. <span class="m">î = (1, 0)</span> points one step right and <span class="m">ĵ = (0, 1)</span> points one step up (read “i-hat” and “j-hat”). Watch what A does to them, with</p>
<div class="m" style="margin:12px 0">A = ${T([[2, '−1'], [1, 1]])}</div>
<p><span class="m">A·(1, 0) = (2, 1)</span> — exactly column 1 of A. <span class="m">A·(0, 1) = (−1, 1)</span> — exactly column 2. This is always true: <b>column 1 is where î lands, column 2 is where ĵ lands</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'A·(x, y) = x·(where î lands) + y·(where ĵ lands)',
      caption: 'the column view, read as a transformation',
      explain: [
        ['(x, y)', 'any point; it equals x·î + y·ĵ'],
        ['where î lands', 'column 1 of A'],
        ['where ĵ lands', 'column 2 of A'],
        ['result', 'the same recipe x, y, applied to the moved arrows'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> Where does the point <span class="m">(3, 2)</span> go? It is 3 steps of î plus 2 steps of ĵ. After the move it is 3 steps of the new î plus 2 steps of the new ĵ:</p>
<p class="m">A·(3, 2) = 3·(2, 1) + 2·(−1, 1) = (6, 3) + (−2, 2) = (4, 5)</p>
<p>Check with the row view: 2·3 + (−1)·2 = 4 and 1·3 + 1·2 = 5. The same.</p>
<h3>What stays the same</h3>
<p>A transformation made by a matrix is called <b>linear</b>. You can see it in the grid of the plane:</p>
<ul>
  <li>grid lines stay <b>straight</b> (no bending);</li>
  <li>parallel lines stay <b>parallel</b>;</li>
  <li>the lines stay <b>evenly spaced</b>;</li>
  <li>the origin <span class="m">(0, 0)</span> does not move, because <span class="m">A·(0, 0) = (0, 0)</span>.</li>
</ul>
<p>The squares of the grid may turn into slanted, stretched parallelograms, but all of them change in the same way.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['2', '-1', '1', '1'], t: 0, v: [3, 2], presets: true, show: { grid: true, square: true, eig: false, vec: true }, view: { cx: 1.5, cy: 2, scale: 45 }, height: 480, alt: 'An animated plane that morphs from the identity to a chosen 2 by 2 matrix, showing the moving grid, the basis arrows i-hat and j-hat, and a vector v, with preset rotation, scaling, shear, reflection and projection matrices.' },
      caption: 'The slider starts at t = 0 (nothing moved). Press ▶ Play to watch the plane morph into A = [2 −1; 1 1]: î (green) lands on (2, 1), ĵ (pink) on (−1, 1), and v = (3, 2) on (4, 5). Then click the preset buttons one by one, and drag the tips of î and ĵ yourself. (The det, inverse and eigenvalue lines in the panel come in lessons 3.6, 3.7 and 4.3.)',
    },
    { type: 'practice', generator: 'matrix-transform', level: 1, count: 3, title: 'Build the matrix from î and ĵ', intro: 'Column 1 = where î lands, column 2 = where ĵ lands.' },
    {
      type: 'text',
      html: `
<h2>A gallery of transformations</h2>
<p>To find the matrix of any transformation, ask only two questions: where does î go, and where does ĵ go? Write the answers as the columns.</p>
<table>
  <tr><th>transformation</th><th>î goes to</th><th>ĵ goes to</th><th>matrix</th></tr>
  <tr><td>rotate 90° counter-clockwise</td><td>(0, 1)</td><td>(−1, 0)</td><td class="m">[0 −1; 1 0]</td></tr>
  <tr><td>scale everything by 2</td><td>(2, 0)</td><td>(0, 2)</td><td class="m">[2 0; 0 2]</td></tr>
  <tr><td>stretch x by 2, squash y to half</td><td>(2, 0)</td><td>(0, 1/2)</td><td class="m">[2 0; 0 1/2]</td></tr>
  <tr><td>shear (slide rows sideways)</td><td>(1, 0)</td><td>(1, 1)</td><td class="m">[1 1; 0 1]</td></tr>
  <tr><td>reflect across the x-axis</td><td>(1, 0)</td><td>(0, −1)</td><td class="m">[1 0; 0 −1]</td></tr>
  <tr><td>project onto the x-axis</td><td>(1, 0)</td><td>(0, 0)</td><td class="m">[1 0; 0 0]</td></tr>
</table>
<p>A few notes:</p>
<ul>
  <li><b>Rotation</b> by any angle θ counter-clockwise has the matrix <span class="m">[cos θ  −sin θ; sin θ  cos θ]</span>. For θ = 90°, cos θ = 0 and sin θ = 1, which gives the first row of the table.</li>
  <li>A <b>shear</b> keeps the x-axis fixed and slides every horizontal line sideways by an amount that grows with its height: the point <span class="m">(0, 2)</span> goes to <span class="m">(2, 2)</span>.</li>
  <li>A <b>projection</b> flattens the whole plane onto a line. Every point <span class="m">(x, y)</span> becomes <span class="m">(x, 0)</span>, its shadow on the x-axis (lesson 2.5). Many points land on the same spot, so you can not undo it.</li>
</ul>`,
    },
    { type: 'practice', generator: 'matrix-transform', level: 2, count: 4, title: 'Where does the point go?', intro: 'Find where î and ĵ go first. That gives the matrix; then use x·(column 1) + y·(column 2).' },
    { type: 'practice', generator: 'matrix-transform', level: 3, count: 3, title: 'Read a transformation', intro: 'Columns = where î and ĵ land. Picture both arrows before you choose.' },
    {
      type: 'ai',
      html: `
<p>Every layer <span class="m">W·x</span> of a neural network is a linear transformation like the ones above, only in many more dimensions: the columns of W say where each input direction is sent. Training chooses those columns. Between layers the network applies a simple non-linear function, because a chain of purely linear steps would still be just one linear transformation (you will see why in lesson 3.4).</p>
<p>Transformations are also used directly on data. Image models are often trained with <b>data augmentation</b>: the training photos are randomly flipped, rotated or slightly stretched, so the model learns that a cat is still a cat when it is mirrored. A flip or a rotation of the pixel positions is one of the matrices in the gallery.</p>`,
    },
    {
      type: 'code',
      title: 'A rotation matrix in NumPy',
      intro: `<p><span class="m">np.cos</span> and <span class="m">np.sin</span> work in radians, so convert degrees first with <span class="m">np.radians(deg)</span>.</p>
<p><b>Task:</b> finish <span class="m">rotation(deg)</span> so it returns the 2 × 2 matrix that rotates the plane counter-clockwise by <span class="m">deg</span> degrees: <span class="m">[cos θ  −sin θ; sin θ  cos θ]</span>. Then run it: rotating (1, 0) by 90° should give about (0, 1).</p>`,
      code: `import numpy as np

def rotation(deg):
    t = np.radians(deg)
    # TODO: return the rotation matrix [[cos t, -sin t], [sin t, cos t]]
    return np.eye(2)

R = rotation(90)
print(np.round(R, 3))
print("R @ (1, 0) =", np.round(R @ np.array([1, 0]), 3))
print("R @ (3, 2) =", np.round(R @ np.array([3, 2]), 3))
`,
      check: `import numpy as _np
_R = _np.asarray(rotation(90), dtype=float)
assert _R.shape == (2, 2), "rotation() should return a 2 x 2 matrix."
assert _np.allclose(_R @ [1, 0], [0, 1]), f"Rotating i-hat = (1, 0) by 90 degrees should give (0, 1), got {_R @ [1, 0]}. Column 1 is (cos t, sin t)."
assert _np.allclose(_R @ [0, 1], [-1, 0]), "Rotating j-hat = (0, 1) by 90 degrees should give (-1, 0). Column 2 is (-sin t, cos t)."
assert _np.allclose(_np.asarray(rotation(180), dtype=float) @ [3, 2], [-3, -2]), "A 180 degree rotation should send (3, 2) to (-3, -2)."
_c = _np.sqrt(3) / 2
assert _np.allclose(_np.asarray(rotation(30), dtype=float), [[_c, -0.5], [0.5, _c]]), "rotation(30) should be [[cos 30, -sin 30], [sin 30, cos 30]]. Use t, not deg, inside cos and sin."
print("Correct: rotation() works for 90, 180 and 30 degrees.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A matrix has columns <span class="m">(3, 0)</span> and <span class="m">(0, 1)</span>. What does it do to the plane?',
          options: ['Rotates it', 'Stretches it 3 times left-right, nothing up-down', 'Stretches it 3 times in every direction', 'Moves every point 3 steps to the right'],
          answer: 1,
          why: 'î lands on (3, 0), three times as long, and ĵ stays (0, 1). So horizontal distances are tripled and vertical ones are unchanged. A shift by 3 steps is impossible for a matrix, because the origin never moves.',
        },
        {
          q: 'Which of these can a 2 × 2 matrix <b>not</b> do?',
          options: ['Mirror the plane across a line through the origin', 'Rotate the plane about the origin', 'Bend straight grid lines into curves', 'Squash the plane onto a line'],
          answer: 2,
          why: 'A matrix transformation is linear: grid lines stay straight, parallel and evenly spaced. Mirrors, rotations and projections all keep lines straight; bending does not.',
        },
        {
          q: 'What is the matrix that reflects across the y-axis (left and right swap)?',
          options: ['[1 0; 0 −1]', '[0 1; 1 0]', '[−1 0; 0 −1]', '[−1 0; 0 1]'],
          answer: 3,
          why: 'î = (1, 0) flips to (−1, 0) and ĵ = (0, 1) stays put, so the columns are (−1, 0) and (0, 1). [1 0; 0 −1] is the reflection across the x-axis; [−1 0; 0 −1] is a 180° rotation.',
        },
        {
          q: 'If you know where a matrix sends î and ĵ, what do you know?',
          options: ['Where it sends every point of the plane', 'Only where it sends points on the axes', 'Only the length of the result', 'Nothing about other points'],
          answer: 0,
          why: 'Every point is x·î + y·ĵ, and a linear map keeps that recipe: (x, y) goes to x·(new î) + y·(new ĵ). Two columns describe the whole transformation.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A 2 × 2 matrix moves every point of the plane. <b>Column 1 is where î lands, column 2 is where ĵ lands.</b></p>
<p>Any point goes to <span class="m">x·(column 1) + y·(column 2)</span>. Grid lines stay straight, parallel and evenly spaced; the origin stays put.</p>
<p>Rotation, scaling, shear, reflection and projection are all matrices — find them by asking where î and ĵ go.</p>
<p>Next: doing one transformation after another, which is matrix times matrix.</p>`,
    },
  ],
};
