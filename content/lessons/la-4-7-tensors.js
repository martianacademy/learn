/* Lesson 4.7 — Tensors, shapes and NumPy broadcasting. Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-7-tensors',
  title: 'Tensors, shapes and NumPy broadcasting',
  minutes: 20,
  seo: {
    description: 'Learn tensors and NumPy broadcasting with worked examples: shapes like (batch, height, width, channels), reshape, axis sums, broadcasting and batched matmul.',
    teaches: ['Scalars, vectors, matrices and tensors', 'Array shapes, ndim and size', 'reshape and sums over an axis', 'NumPy broadcasting rules', 'Batched matrix multiplication with @'],
  },
  summary: 'Machine learning code rarely works with one vector at a time. It stacks many examples into arrays with several axes, called tensors, and relies on a few rules about shapes. Knowing those rules lets you read and debug almost any model code.',
  objectives: [
    'read the shape of a tensor and count its entries',
    'predict shapes after reshape and after a sum over an axis',
    'apply the broadcasting rules to predict the shape of a + b, or an error',
    'predict the shape of a batched matrix product',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From numbers to tensors</h2>
<p>A colour photo is a grid of pixels, and each pixel has three numbers (red, green, blue). A 28 × 28 colour image is therefore 28 · 28 · 3 = 2,352 numbers arranged along three <b>axes</b>: height, width and colour channel. A batch of 32 such photos adds a fourth axis.</p>
<p>The general name for “numbers arranged along some axes” is a <b>tensor</b>. You already know the first few:</p>
<table>
  <thead><tr><th>name</th><th>axes (ndim)</th><th>example shape</th><th>example</th></tr></thead>
  <tbody>
    <tr><td>scalar</td><td>0</td><td><span class="m">()</span></td><td>a temperature, 21.5</td></tr>
    <tr><td>vector</td><td>1</td><td><span class="m">(3,)</span></td><td>one RGB pixel</td></tr>
    <tr><td>matrix</td><td>2</td><td><span class="m">(28, 28)</span></td><td>a greyscale image</td></tr>
    <tr><td>3-D tensor</td><td>3</td><td><span class="m">(28, 28, 3)</span></td><td>a colour image</td></tr>
    <tr><td>4-D tensor</td><td>4</td><td><span class="m">(32, 28, 28, 3)</span></td><td>a batch of 32 colour images</td></tr>
  </tbody>
</table>
<p>The <b>shape</b> lists the size of each axis; <b>ndim</b> is how many axes there are; <b>size</b> is the total number of entries, the product of the shape. The batch of images has <span class="m">32 · 28 · 28 · 3 = 75,264</span> numbers. (In NumPy a 1-axis shape is written with a comma, <span class="m">(3,)</span>, so Python does not read it as just the number 3.)</p>
<p>The order of axes is a convention. <span class="m">(batch, height, width, channels)</span> is the default in TensorFlow; PyTorch usually puts channels second: <span class="m">(batch, channels, height, width)</span>. Always check which one your code uses.</p>`,
    },
    {
      type: 'code',
      title: 'Shapes, reshape and axis sums',
      intro: `<p><span class="m">x.shape</span>, <span class="m">x.ndim</span> and <span class="m">x.size</span> describe an array. <span class="m">x.reshape(...)</span> rearranges the same numbers into a new shape (a <span class="m">-1</span> means “work this size out”). <span class="m">x.sum(axis=k)</span> adds along axis k, and that axis disappears.</p>
<p><b>Task:</b> the array <span class="m">scores</span> holds 3 students × 4 tests. Set <span class="m">per_student</span> to each student’s total (shape (3,)) and <span class="m">per_test</span> to each test’s total (shape (4,)), using <span class="m">.sum(axis=…)</span>.</p>`,
      code: `import numpy as np

x = np.arange(24)               # 0, 1, ..., 23
print(x.shape, x.ndim, x.size)
y = x.reshape(2, 3, 4)
print(y.shape, y.ndim, y.size)
print(x.reshape(4, -1).shape)   # NumPy works out the -1: 24 / 4 = 6

scores = np.array([[7, 9, 6, 8],
                   [5, 6, 9, 10],
                   [8, 8, 7, 9]])
# TODO: totals per student (add along the tests) and per test (add along the students)
per_student = scores
per_test = scores
print("per student:", per_student)
print("per test:   ", per_test)
`,
      check: `import numpy as _np
assert _np.shape(per_student) == (3,), f"per_student should have shape (3,), one total per student; it has shape {_np.shape(per_student)}. Sum along axis 1 (the tests)."
assert _np.shape(per_test) == (4,), f"per_test should have shape (4,), one total per test; it has shape {_np.shape(per_test)}. Sum along axis 0 (the students)."
assert list(per_student) == [30, 30, 32], "per_student should be [30, 30, 32]."
assert list(per_test) == [20, 23, 22, 27], "per_test should be [20, 23, 22, 27]."
print("Correct: axis=1 adds across a row (per student), axis=0 adds down a column (per test).")`,
    },
    { type: 'practice', generator: 'tensor-shape', count: 3, level: 1, intro: 'The size is the product of the shape. reshape never changes the size.' },
    { type: 'practice', generator: 'tensor-shape', count: 2, level: 2, title: 'Sums over an axis', intro: 'Axes are counted from 0. The axis you sum over disappears from the shape.' },
    {
      type: 'text',
      html: `
<h2>Broadcasting</h2>
<p>Adding two arrays of the same shape works entry by entry. But often you want to combine arrays of <em>different</em> shapes: subtract one mean per column from a whole data matrix, or add one bias number per output to every example in a batch. NumPy (and PyTorch and TensorFlow) do this with <b>broadcasting</b>: a size-1 axis, or a missing axis, is stretched (copied) to match the other array, without actually copying any memory.</p>
<p><b>The rules</b>, for two shapes:</p>
<ol>
  <li>Line the shapes up from the <b>right</b>.</li>
  <li>If one shape is shorter, pad it with 1s on the <b>left</b>.</li>
  <li>Compare each position: the sizes must be <b>equal</b>, or one of them must be <b>1</b>. Otherwise NumPy raises an error.</li>
  <li>The result takes the larger size at each position.</li>
</ol>
<p><b>Worked examples:</b></p>
<ul>
  <li><span class="m">(4, 3) + (3,)</span>: pad to (1, 3); compare 4 vs 1 (stretch) and 3 vs 3 (equal) → <span class="m">(4, 3)</span>. The vector is added to every row.</li>
  <li><span class="m">(4, 1) + (1, 3)</span>: 4 vs 1 and 1 vs 3, both stretch → <span class="m">(4, 3)</span>. Every pair is added: a little addition table.</li>
  <li><span class="m">(4, 3) + (4,)</span>: pad to (1, 4); compare 3 vs 4 → <b>error</b>. To add one number per <em>row</em>, give the vector shape (4, 1) with <span class="m">v[:, None]</span> or <span class="m">v.reshape(4, 1)</span>.</li>
  <li><span class="m">(32, 28, 28, 3) * (3,)</span>: the (3,) lines up with the channel axis → <span class="m">(32, 28, 28, 3)</span>. One scale factor per colour channel, applied to every pixel of every image.</li>
</ul>`,
    },
    {
      type: 'widget', name: 'broadcast-shapes',
      config: { a: '4, 3', b: '3', height: 300, alt: 'Interactive broadcasting table: type two NumPy shapes and see them aligned from the right, padded with 1s, compared axis by axis, with the result shape or the error.' },
      caption: 'Type two shapes or click an example. The table lines them up from the right; italic 1s are padding, yellow means a size-1 axis is stretched, red means a mismatch. Try (4, 3) + (4,) and then fix it by changing the second shape to 4, 1.',
    },
    { type: 'practice', generator: 'broadcast-shape', count: 4, intro: 'Align from the right, pad with 1s on the left, then check each position: equal, or one of them is 1.' },
    {
      type: 'code',
      title: 'Standardise columns with broadcasting',
      intro: `<p>A common first step before training: make every feature (column) have mean 0 and standard deviation 1. With broadcasting this needs no loop: <span class="m">X.mean(axis=0)</span> has shape (n_features,), and subtracting it from X of shape (n_examples, n_features) subtracts each column’s own mean.</p>
<p><b>Task:</b> make <span class="m">standardise(X)</span> return <span class="m">(X − column means) / column standard deviations</span>, using <span class="m">.mean(axis=0)</span> and <span class="m">.std(axis=0)</span>.</p>`,
      code: `import numpy as np

def standardise(X):
    # TODO: subtract each column's mean and divide by each column's std (broadcasting)
    return X

X = np.array([[170.0, 65.0],
              [160.0, 55.0],
              [180.0, 80.0],
              [175.0, 72.0]])     # toy data: height (cm), weight (kg)
Z = standardise(X)
print("shape:", Z.shape)
print("column means:", np.round(Z.mean(axis=0), 6))
print("column stds: ", np.round(Z.std(axis=0), 6))
`,
      check: `import numpy as _np
for _X in (X, _np.arange(12.0).reshape(4, 3) ** 1.5):
    _Z = _np.asarray(standardise(_X), float)
    assert _Z.shape == _X.shape, f"standardise should keep the shape {_X.shape}."
    assert _np.allclose(_Z.mean(axis=0), 0), "Every column should have mean 0 after standardising: subtract X.mean(axis=0)."
    assert _np.allclose(_Z.std(axis=0), 1), "Every column should have standard deviation 1: divide by X.std(axis=0)."
    assert _np.allclose(_Z, (_X - _X.mean(0)) / _X.std(0)), "Use the column statistics (axis=0), not the row statistics."
print("Correct: (4, 2) minus (2,) broadcasts each column's mean down its column.")`,
    },
    {
      type: 'text',
      html: `
<h2>Batches of matrix products</h2>
<p>The <span class="m">@</span> operator multiplies matrices (lesson 3.4): <span class="m">(n, k) @ (k, p) → (n, p)</span>, and the inner sizes k must match. With more than two axes, <span class="m">@</span> treats the <b>last two</b> axes as matrices and all earlier axes as a batch, which is broadcast like above:</p>
<ul>
  <li><span class="m">(B, n, k) @ (B, k, p) → (B, n, p)</span>: B separate matrix products at once.</li>
  <li><span class="m">(B, n, k) @ (k, p) → (B, n, p)</span>: the same weight matrix is used for every item of the batch.</li>
  <li><span class="m">(B, n, k) @ (B, m, p)</span> with m ≠ k: error, the inner sizes do not match.</li>
</ul>`,
    },
    { type: 'practice', generator: 'tensor-shape', count: 3, level: 3, title: 'Batched matrix products', intro: 'The batch axis stays; the last two axes multiply like matrices; inner sizes must match.' },
    {
      type: 'ai',
      html: `
<p>Inside a transformer language model, the activations for a batch of texts usually have the shape <span class="m">(batch, sequence length, model width)</span>, for example <span class="m">(32, 128, 512)</span>: 32 texts, 128 tokens each, 512 numbers per token. A linear layer is <span class="m">x @ W + b</span> with W of shape (512, 2048) and b of shape (2048,). The <span class="m">@</span> applies the same W to every token of every text, giving (32, 128, 2048), and broadcasting adds the same bias to all of them. Many “shape mismatch” errors in real model code come down to the rules in this lesson.</p>`,
    },
    {
      type: 'code',
      title: 'A linear layer on a batch',
      intro: `<p>Toy sizes: a batch of 2 sequences, 3 tokens each, 4 numbers per token, mapped to 5 numbers per token.</p>
<p><b>Task:</b> make <span class="m">linear(x, W, b)</span> return <span class="m">x @ W + b</span>. The printed shape should be (2, 3, 5), and token [1, 2] of the output should equal the single-vector product <span class="m">x[1, 2] @ W + b</span>.</p>`,
      code: `import numpy as np

def linear(x, W, b):
    # TODO: one line, using @ and broadcasting
    return x

rng = np.random.default_rng(0)
x = rng.normal(size=(2, 3, 4))   # (batch, tokens, features)
W = rng.normal(size=(4, 5))
b = np.arange(5.0)
y = linear(x, W, b)
print("output shape:", np.shape(y))
print("token [1, 2]:", np.round(np.asarray(y)[1, 2], 3))
print("one vector:  ", np.round(x[1, 2] @ W + b, 3))
`,
      check: `import numpy as _np
_r = _np.random.default_rng(3)
for _shape in [(2, 3, 4), (5, 4)]:
    _x = _r.normal(size=_shape)
    _W = _r.normal(size=(4, 6))
    _b = _r.normal(size=6)
    _y = _np.asarray(linear(_x, _W, _b))
    _want = _x @ _W + _b
    assert _y.shape == _want.shape, f"For x of shape {_shape} and W of shape (4, 6) the output shape should be {_want.shape}, not {_y.shape}. Use x @ W + b."
    assert _np.allclose(_y, _want), "The values are not x @ W + b."
print("Correct: (…, 4) @ (4, 6) + (6,) works for a batch of sequences and for a plain batch.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A tensor has shape <span class="m">(10, 3, 32, 32)</span>. How many axes does it have, and how many numbers?',
          options: ['4 axes, 30,720 numbers', '4 axes, 77 numbers', '32 axes, 30,720 numbers', '3 axes, 3,072 numbers'],
          answer: 0,
          why: 'ndim is the length of the shape: 4. The size is the product: 10 · 3 · 32 · 32 = 30,720. Adding the sizes (77) is a common slip.',
        },
        {
          q: 'What is the shape of <span class="m">a + b</span> when <span class="m">a.shape = (5, 1)</span> and <span class="m">b.shape = (4,)</span>?',
          options: ['Error', '(5, 4)', '(5, 1)', '(4, 5)'],
          answer: 1,
          why: 'Pad b to (1, 4). Compare 5 vs 1 (stretch) and 1 vs 4 (stretch): the result is (5, 4), every entry of a added to every entry of b.',
        },
        {
          q: 'X has shape (100, 3): 100 examples, 3 features. What does <span class="m">X − X.mean(axis=0)</span> do?',
          options: ['Subtracts each row’s mean from that row', 'Subtracts each column’s mean from that column, for all 100 rows', 'Raises an error, because (100, 3) and (3,) do not match', 'Subtracts one overall mean from everything'],
          answer: 1,
          why: 'X.mean(axis=0) averages down the rows, giving shape (3,): one mean per feature. Broadcasting stretches it to (100, 3), so each column has its own mean removed. This is exactly the centring step of PCA.',
        },
        {
          q: 'What is the shape of <span class="m">a @ b</span> for <span class="m">a.shape = (8, 10, 4)</span> and <span class="m">b.shape = (4, 6)</span>?',
          options: ['(8, 10, 6)', '(8, 4, 6)', 'Error', '(10, 6)'],
          answer: 0,
          why: 'The last two axes multiply like matrices: (10, 4) @ (4, 6) → (10, 6). The batch axis 8 is kept, and the same b is used for every item: (8, 10, 6).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A <b>tensor</b> is an array with any number of axes; its <b>shape</b> lists the axis sizes, and its <b>size</b> is their product.</p>
<p><b>reshape</b> rearranges without changing the size; <b>sum(axis=k)</b> removes axis k.</p>
<p><b>Broadcasting</b>: align shapes from the right, pad with 1s on the left; each pair must be equal or contain a 1; size-1 axes are stretched.</p>
<p><b>Batched @</b>: the last two axes multiply as matrices, earlier axes are a batch: <span class="m">(B, n, k) @ (k, p) → (B, n, p)</span>.</p>
<p>This completes the linear algebra tracks. Next: calculus for ML — how models use these tools to learn.</p>`,
    },
  ],
};
