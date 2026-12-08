/* Lesson 4.6 — Principal component analysis (PCA). Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-6-pca',
  title: 'Principal component analysis (PCA)',
  minutes: 25,
  seo: {
    description: 'Learn principal component analysis (PCA) step by step: center the data, build the covariance matrix, find principal directions and project 2-D data to 1-D.',
    teaches: ['Centering data by subtracting the mean', 'The covariance matrix', 'Principal components as eigenvectors of the covariance matrix', 'Explained variance', 'Projecting data onto the first principal component', 'PCA in NumPy'],
  },
  summary: 'Data with many numbers per example often varies mainly along a few directions. PCA finds those directions — the eigenvectors of the data’s covariance matrix — and lets you describe each example with fewer numbers while keeping most of the variation.',
  objectives: [
    'center a dataset by subtracting its mean',
    'compute a 2 × 2 covariance matrix',
    'find the first principal direction and the variance along it',
    'project 2-D points to 1-D and say how much variance is kept',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Two numbers that move together</h2>
<p>Measure a group of people’s height and arm span. Tall people tend to have long arms, so the points on a height-vs-arm-span plot lie close to a slanted line. Two numbers per person, but most of the information is really one number: “how big is this person.”</p>
<p><b>Principal component analysis</b> (<b>PCA</b>) finds such directions automatically. The direction along which the data spreads out most is the <b>first principal component</b> (PC1); the next one, perpendicular to it, is PC2, and so on.</p>
<p>We will use four toy points: <span class="m">(1, 2), (2, 1), (4, 5), (5, 4)</span>.</p>
<h3>Step 1: center the data</h3>
<p>The <b>mean</b> (average) point is <span class="m">((1 + 2 + 4 + 5)/4, (2 + 1 + 5 + 4)/4) = (3, 3)</span>. Subtract it from every point, so the cloud sits around the origin:</p>
<p class="m">(−2, −1), (−1, −2), (1, 2), (2, 1)</p>
<p>From now on we only work with these <b>centered</b> points. Put them as the rows of a matrix X (4 rows, 2 columns).</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Step 2: the covariance matrix</h2>
<p>The <b>variance</b> of a list of centered numbers is the average of their squares: it measures spread. The <b>covariance</b> of two centered lists is the average of their products: positive when they tend to be big together, negative when one is big while the other is small, near 0 when there is no such pattern.</p>
<p>Both fit into one matrix, the <b>covariance matrix</b>:</p>`,
    },
    {
      type: 'math',
      formula: 'C = (1/n)·XᵀX = [var(x)  cov(x, y); cov(x, y)  var(y)]',
      caption: 'covariance matrix of centered data',
      explain: [
        ['X', 'the centered data: one row per point, one column per feature'],
        ['n', 'the number of points'],
        ['var(x)', 'average of x²: the spread along the x-axis'],
        ['cov(x, y)', 'average of x·y: do x and y move together?'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For our centered points:</p>
<ul>
  <li>var(x) = (4 + 1 + 1 + 4)/4 = 2.5</li>
  <li>var(y) = (1 + 4 + 4 + 1)/4 = 2.5</li>
  <li>cov(x, y) = ((−2)(−1) + (−1)(−2) + 1·2 + 2·1)/4 = 8/4 = 2</li>
</ul>
<p class="m">C = [2.5 2; 2 2.5]</p>
<p>The positive covariance says x and y rise together. (Many tools, including NumPy’s <span class="m">np.cov</span> by default, divide by n − 1 instead of n. That scales C by a constant and does not change the principal directions.)</p>`,
    },
    { type: 'practice', generator: 'covariance-2x2', count: 2, intro: 'Mean first, then subtract it. C holds the averages of x², x·y and y² of the centered points.' },
    {
      type: 'text',
      html: `
<h2>Step 3: principal directions are eigenvectors</h2>
<p>For a unit vector u, the variance of the data measured along u is <span class="m">uᵀ·C·u</span>. PCA wants the u that makes this as large as possible. A standard result says: it is the eigenvector of C with the largest eigenvalue (lesson 4.3), and the largest variance equals that eigenvalue. Because C is symmetric, its eigenvectors are perpendicular, so PC1, PC2, … form an orthonormal basis (lesson 4.1).</p>
<p>For <span class="m">C = [2.5 2; 2 2.5]</span>: trace 5, determinant 6.25 − 4 = 2.25, so <span class="m">λ² − 5λ + 2.25 = (λ − 4.5)(λ − 0.5) = 0</span>.</p>
<ul>
  <li><span class="m">λ₁ = 4.5</span>, eigenvector <span class="m">u₁ = (1, 1)/√2</span>: <b>PC1</b>, the diagonal direction.</li>
  <li><span class="m">λ₂ = 0.5</span>, eigenvector <span class="m">u₂ = (−1, 1)/√2</span>: <b>PC2</b>.</li>
</ul>
<p>The total variance is <span class="m">λ₁ + λ₂ = 5</span> (the same as var(x) + var(y) = 2.5 + 2.5, the trace). PC1 alone carries <span class="m">4.5 / 5 = 90%</span> of it. This share is called the <b>explained variance</b>.</p>`,
    },
    {
      type: 'widget', name: 'pca-cloud',
      config: { n: 40, angle: 30, ratio: 3, seed: 7, height: 460, alt: 'Interactive PCA diagram: a cloud of 2-D points with its mean, the principal axes PC1 and PC2, the covariance matrix and the projection of every point onto PC1.' },
      caption: 'A random cloud of 40 points. PC1 (yellow) follows the long direction and the side panel shows C, λ₁, λ₂ and the share PC1 keeps. Turn the angle slider: PC1 turns with the cloud. Set the shape slider to 1 (a round cloud): the share drops toward 50% and PC1 becomes unstable. Then drag one point far away from the rest and watch PC1 swing toward it — PCA is sensitive to outliers.',
    },
    { type: 'practice', generator: 'pca-direction', count: 3, intro: 'λ² − (trace)·λ + det = 0 gives the variances. The larger root is the variance along PC1; its eigenvector is the direction.' },
    {
      type: 'text',
      html: `
<h2>Step 4: project 2-D down to 1-D</h2>
<p>To describe each point with one number instead of two, take its coordinate along PC1: a dot product with the unit vector u₁ (lesson 4.1).</p>`,
    },
    {
      type: 'math',
      formula: 'zᵢ = (pᵢ − mean) · u₁',
      caption: 'the 1-D PCA coordinate of point pᵢ',
      explain: [
        ['pᵢ − mean', 'the centered point'],
        ['u₁', 'the first principal direction, a unit vector'],
        ['zᵢ', 'one number per point: its position along PC1'],
      ],
    },
    {
      type: 'text',
      html: `
<p>With <span class="m">u₁ = (1, 1)/√2 ≈ (0.707, 0.707)</span>:</p>
<ul>
  <li>(−2, −1) → (−2 − 1)/√2 = −3/√2 ≈ −2.121</li>
  <li>(−1, −2) → −3/√2 ≈ −2.121</li>
  <li>(1, 2) → 3/√2 ≈ 2.121</li>
  <li>(2, 1) → 3/√2 ≈ 2.121</li>
</ul>
<p>The variance of these four numbers is <span class="m">(4 · 4.5)/4 = 4.5 = λ₁</span>, as promised. What is lost is the PC2 coordinate, ±1/√2 ≈ ±0.707 for each point, with variance 0.5 = λ₂. In the widget, the small yellow dots on the PC1 line are exactly these projections.</p>
<p>With more features the recipe is the same: center, build the covariance matrix, take its top k eigenvectors, and keep k numbers per example. In practice PCA is usually computed with the SVD of the centered data matrix X (lesson 4.5): the right singular vectors of X are the principal directions, and <span class="m">σᵢ²/n</span> are the variances. This avoids forming C and is more accurate numerically.</p>`,
    },
    {
      type: 'ai',
      html: `
<ul>
  <li><b>Looking at embeddings.</b> Word and sentence embeddings (lesson 2.4) have hundreds of numbers each. To get a first look at them, a common step is to project them onto their top 2 principal components and draw the result as a 2-D scatter plot.</li>
  <li><b>Compression and pre-processing.</b> PCA can shrink many correlated features to a few before training a simpler model, and dropping the smallest components often removes some noise.</li>
  <li><b>Limits.</b> PCA only finds straight-line directions, it is sensitive to outliers (as the widget shows), and features measured in larger units get more weight, so data is often standardized first. The directions of largest variance are not automatically the ones that matter for your task.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'PCA in NumPy',
      intro: `<p>The code makes 200 toy 2-D points that spread mostly along the direction (2, 1). <span class="m">np.linalg.eigh(C)</span> returns the eigenvalues of a symmetric matrix in <em>increasing</em> order and the eigenvectors as columns.</p>
<p><b>Task:</b> finish <span class="m">pca(X)</span>: center X, build <span class="m">C = Xcᵀ·Xc / n</span>, and return the mean, the eigenvectors as columns ordered by <em>decreasing</em> eigenvalue, and the eigenvalues in decreasing order. PC1 should come out close to ±(0.894, 0.447), the unit vector along (2, 1).</p>`,
      code: `import numpy as np

def pca(X):
    mean = X.mean(axis=0)
    # TODO: centre X, build the covariance matrix C, and use np.linalg.eigh(C)
    components = np.eye(X.shape[1])          # columns = principal directions
    variances = np.ones(X.shape[1])          # largest first
    return mean, components, variances

rng = np.random.default_rng(1)
t = rng.normal(size=200)
noise = rng.normal(size=200)
X = np.column_stack([3 + 2 * t - 0.3 * noise, 1 + t + 0.6 * noise])   # toy data

mean, comps, var = pca(X)
print("mean:", np.round(mean, 3))
print("PC1:", np.round(comps[:, 0], 3), " variance:", np.round(var[0], 3))
print("share kept by PC1: %.1f%%" % (100 * var[0] / var.sum()))

z = (X - mean) @ comps[:, 0]                  # 1-D coordinates
print("first five 1-D values:", np.round(z[:5], 3))
scatter(X[:, 0], X[:, 1], label="data")
`,
      check: `import numpy as _np
_r = _np.random.default_rng(5)
for _X in (X, _r.normal(size=(50, 3)) @ _np.array([[3.0, 0, 0], [1.0, 1, 0], [0.5, 0.2, 0.3]])):
    _m, _c, _v = pca(_X)
    _c, _v = _np.asarray(_c, float), _np.asarray(_v, float)
    _Xc = _X - _X.mean(axis=0)
    _s = _np.linalg.svd(_Xc, compute_uv=False)
    _want = _s ** 2 / len(_X)
    assert _np.allclose(_m, _X.mean(axis=0)), "mean should be X.mean(axis=0)."
    assert _np.allclose(_v, _want, atol=1e-8), f"variances should be {_np.round(_want, 4).tolist()} (largest first), got {_np.round(_v, 4).tolist()}. Use eigh on C = Xc.T @ Xc / n and reverse the order."
    _Vt = _np.linalg.svd(_Xc)[2]
    for _i in range(_X.shape[1]):
        assert abs(abs(_c[:, _i] @ _Vt[_i]) - 1) < 1e-6, f"component {_i + 1} is not the right direction. Return the eigenvectors as columns, reordered by decreasing eigenvalue."
print("Correct: pca() matches the SVD of the centred data, for the 2-D toy data and a 3-D dataset.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why do we subtract the mean before PCA?',
          options: ['To make all numbers positive', 'So the covariance matrix measures spread around the center of the cloud, not distance from the origin', 'Because eigenvectors only exist for centered data', 'To make the dataset smaller'],
          answer: 1,
          why: 'Variance and covariance are about spread around the mean. Without centering, a cloud far from the origin would get a “principal direction” that just points from the origin to the cloud.',
        },
        {
          q: 'A covariance matrix has eigenvalues 9 and 1. What share of the total variance does PC1 keep?',
          options: ['9%', '50%', '90%', '100%'],
          answer: 2,
          why: 'Total variance = 9 + 1 = 10, and PC1 carries 9 of it: 9/10 = 90%.',
        },
        {
          q: 'What are the principal components of a dataset?',
          options: ['The rows of the data matrix', 'The eigenvectors of the covariance matrix, ordered by eigenvalue', 'The two features with the largest values', 'The columns of the identity matrix'],
          answer: 1,
          why: 'The direction of largest variance is the eigenvector of C with the largest eigenvalue; the next is the eigenvector with the next eigenvalue, and so on. They are perpendicular because C is symmetric.',
        },
        {
          q: 'You drag one point far away from an otherwise tight, slanted cloud. What happens to PC1?',
          options: ['Nothing; PCA ignores single points', 'It swings toward the outlier, because squared distances give that point a large weight', 'It becomes perpendicular to the cloud', 'It disappears'],
          answer: 1,
          why: 'Variance uses squared distances, so one far point adds a lot of variance in its own direction. PCA is sensitive to outliers; data is often cleaned or standardized first.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Center</b> the data: subtract the mean point.</p>
<p><b>Covariance matrix</b> <span class="m">C = (1/n)·XᵀX</span>: variances on the diagonal, covariances off it.</p>
<p><b>Principal components</b> are the eigenvectors of C, ordered by eigenvalue; each eigenvalue is the variance along its direction. <b>Explained variance</b> of PC1 = λ₁ / (λ₁ + λ₂ + …).</p>
<p><b>Projection</b>: the 1-D coordinate is <span class="m">(p − mean)·u₁</span>. In practice PCA is computed with the SVD of the centered data.</p>
<p>Next: tensors, shapes and broadcasting — how NumPy and deep-learning libraries handle data with many axes.</p>`,
    },
  ],
};
