/* Lesson 4.5 — Singular value decomposition (SVD). Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-5-svd',
  title: 'Singular value decomposition (SVD)',
  minutes: 25,
  seo: {
    description: 'Learn the singular value decomposition (SVD) visually: rotate, stretch, rotate, singular values, low-rank approximation, image compression and LoRA.',
    teaches: ['SVD as rotate, stretch, rotate: A = U·Σ·Vᵀ', 'Singular values from the eigenvalues of AᵀA', 'Low-rank approximation by keeping the largest singular values', 'Image compression with a truncated SVD', 'Low-rank updates (LoRA) for fine-tuning'],
  },
  summary: 'Eigenvectors only exist for some square matrices. The singular value decomposition works for every matrix: any matrix turns, stretches along perpendicular axes, and turns again. Keeping only the biggest stretches gives the best small approximation of a matrix — the idea behind image compression and cheap fine-tuning of large models.',
  objectives: [
    'describe A = U·Σ·Vᵀ as rotate, stretch, rotate',
    'compute the singular values of a 2 × 2 matrix from AᵀA',
    'build a rank-k approximation and count how many numbers it stores',
    'explain what a low-rank update (LoRA) is and why it saves memory',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Every matrix: rotate, stretch, rotate</h2>
<p>A digital photo is a grid of numbers, one brightness value per pixel: a matrix. A 1000 × 1000 photo holds a million numbers. Is there a way to keep most of the picture with far fewer? The tool for this is the <b>singular value decomposition</b>, or <b>SVD</b>.</p>
<p>In lesson 4.3 some matrices had no real eigenvectors (rotations), some had too few (shears), and non-square matrices cannot have eigenvectors at all, since A·v and v then have different sizes. The SVD avoids all of that. It says that <b>every</b> matrix A can be written as</p>`,
    },
    {
      type: 'math',
      formula: 'A = U · Σ · Vᵀ',
      caption: 'the singular value decomposition',
      explain: [
        ['Vᵀ', 'an orthogonal matrix (lesson 4.1): turns the input (possibly with a mirror flip), without stretching'],
        ['Σ', '“Sigma”: a diagonal matrix of <b>singular values</b> σ₁ ≥ σ₂ ≥ … ≥ 0 — stretches along the axes'],
        ['U', 'another orthogonal matrix: turns the result into place'],
        ['columns of V', 'v₁, v₂, …: perpendicular input directions (right singular vectors)'],
        ['columns of U', 'u₁, u₂, …: perpendicular output directions (left singular vectors), with A·vᵢ = σᵢ·uᵢ'],
      ],
    },
    {
      type: 'text',
      html: `<p>In pictures: A takes the unit circle to an <b>ellipse</b>. The ellipse’s longest half-axis has length σ₁ and points along u₁; the shortest has length σ₂ and points along u₂. The directions on the circle that land on those axes are v₁ and v₂. They are perpendicular before and after — that is what makes the SVD special.</p>`,
    },
    {
      type: 'widget', name: 'svd-ellipse',
      config: { m: ['3', '0', '4', '5'], s: 0, height: 440, alt: 'Interactive SVD diagram: the unit circle is turned by Vᵀ, stretched by Σ and turned by U into the ellipse A·circle, for the matrix [3 0; 4 5].' },
      caption: 'A = [3 0; 4 5]. Press Play (or drag the step slider from 0 to 3): the circle turns so v₁, v₂ lie on the axes, stretches by σ₁ ≈ 6.708 and σ₂ ≈ 2.236, then turns again into A·circle. Try a shear 1, 1, 0, 1 or a rank-1 matrix 1, 2, 2, 4 (σ₂ becomes 0 and the ellipse collapses to a segment).',
    },
    {
      type: 'text',
      html: `
<h2>Finding the singular values</h2>
<p>The trick is the matrix <span class="m">AᵀA</span>. It is always square and symmetric, its eigenvalues are never negative, and <b>the singular values are their square roots</b>. Its eigenvectors are v₁, v₂.</p>
<p>For <span class="m">A = [3 0; 4 5]</span>:</p>
<ul>
  <li><span class="m">AᵀA = [3·3 + 4·4  3·0 + 4·5; 0·3 + 5·4  0·0 + 5·5] = [25 20; 20 25]</span></li>
  <li>trace 50, determinant 625 − 400 = 225, so <span class="m">λ² − 50λ + 225 = (λ − 45)(λ − 5) = 0</span></li>
  <li><span class="m">σ₁ = √45 ≈ 6.708</span> and <span class="m">σ₂ = √5 ≈ 2.236</span></li>
  <li>eigenvectors of AᵀA: <span class="m">v₁ = (1, 1)/√2</span>, <span class="m">v₂ = (−1, 1)/√2</span></li>
  <li><span class="m">u₁ = A·v₁ / σ₁ = (1, 3)/√10</span> and <span class="m">u₂ = A·v₂ / σ₂ = (−3, 1)/√10</span></li>
</ul>
<p>A quick check: <span class="m">σ₁·σ₂ = √45·√5 = √225 = 15</span>, which is <span class="m">|det A| = |3·5 − 0·4| = 15</span>. Areas grow by the product of the stretches, as in lesson 4.3.</p>`,
    },
    {
      type: 'math',
      formula: 'σᵢ = √(eigenvalue i of AᵀA)',
      explain: [
        ['AᵀA', 'Aᵀ times A: square, symmetric, never negative eigenvalues'],
        ['σ₁ ≥ σ₂ ≥ …', 'singular values are listed from largest to smallest'],
        ['σ = 0', 'a direction A squashes completely; the number of non-zero σ is the rank of A (lesson 3.9)'],
      ],
    },
    { type: 'practice', generator: 'svd-singular-values-2x2', count: 3, intro: 'Compute AᵀA, find its eigenvalues with trace and determinant, then take square roots. You can type sqrt(45) or a decimal like 6.71.' },
    {
      type: 'text',
      html: `
<h2>Low-rank approximation</h2>
<p>Multiply out <span class="m">U·Σ·Vᵀ</span> and it becomes a sum of simple pieces, one per singular value:</p>
<p class="m">A = σ₁·u₁·v₁ᵀ + σ₂·u₂·v₂ᵀ + …</p>
<p>Each piece <span class="m">u·vᵀ</span> (a column times a row) is a <b>rank-1</b> matrix: every row is a multiple of the same row. The pieces are ordered from most to least important. Keeping only the first k pieces gives a <b>rank-k approximation</b> <span class="m">Aₖ</span>. A known theorem (Eckart–Young) says no other matrix of rank k is closer to A, measuring distance as the square root of the sum of squared entry differences.</p>
<p>For our example, the rank-1 piece is <span class="m">σ₁·u₁·v₁ᵀ = [1.5 1.5; 4.5 4.5]</span>. The leftover <span class="m">A − A₁ = [1.5 −1.5; −0.5 0.5]</span> has size <span class="m">√(2.25 + 2.25 + 0.25 + 0.25) = √5 = σ₂</span>: exactly the singular value we dropped. Turn on “rank-1 approximation” in the widget above to see the circle land on a single segment.</p>
<h3>Why it saves space</h3>
<p>A rank-k approximation of an m × n matrix is stored as k columns of U (k·m numbers), k rows of Vᵀ (k·n numbers) and k singular values: <span class="m">k·(m + n + 1)</span> numbers instead of <span class="m">m·n</span>. For a 1000 × 1000 image and k = 20 that is 40,020 numbers instead of 1,000,000 — about 4%. Photos of real scenes often keep most of their visible structure at small k, because neighbouring rows of pixels are similar.</p>`,
    },
    { type: 'practice', generator: 'low-rank-storage', count: 3, intro: 'Rows × columns for each thin matrix, then add. The last problem uses the shapes from the LoRA example below.' },
    {
      type: 'ai',
      html: `
<p><b>Low-rank fine-tuning (LoRA).</b> A large language model has weight matrices with millions of entries each. Adapting it to a new task by changing every entry needs a lot of memory. <b>LoRA</b> (Low-Rank Adaptation, Hu et al., 2021) keeps the original weight matrix W frozen and learns only a low-rank update:</p>
<p class="m">W + ΔW,   ΔW = B·A,   B is d × r,   A is r × k,   r small</p>
<p>For a 4096 × 4096 matrix and r = 8, the full matrix has 16,777,216 entries but B and A together have 8·(4096 + 4096) = 65,536 — 256 times fewer numbers to train. LoRA does not compute an SVD; it learns B and A directly. What it shares with this lesson is the bet that the <em>change</em> needed for a new task is close to low-rank. In the LoRA paper and in wide practice since, that bet has worked well for many tasks, though it is an empirical finding, not a guarantee.</p>
<p>The same low-rank idea is used to compress trained weight matrices and, as you will see next, to find the main directions in data (PCA).</p>`,
    },
    {
      type: 'code',
      title: 'Compress a small image with the SVD',
      intro: `<p>The code draws a small synthetic 24 × 48 “image” (a ring and a bar; made-up data) with text characters: darker characters mean brighter pixels. <span class="m">U, s, Vt = np.linalg.svd(img)</span> returns U, the singular values as a vector s (largest first), and Vᵀ.</p>
<p><b>Task:</b> make <span class="m">rank_k(A, k)</span> return the rank-k approximation <span class="m">U[:, :k] · diag(s[:k]) · Vt[:k, :]</span>. Then compare the pictures for k = 1, 3 and 8, and the error curve.</p>`,
      code: `import numpy as np

def rank_k(A, k):
    U, s, Vt = np.linalg.svd(A, full_matrices=False)
    # TODO: keep only the first k singular values and vectors
    return np.zeros_like(A)

# a made-up 24 x 48 image: a ring and a horizontal bar
yy, xx = np.mgrid[0:24, 0:48]
r = np.sqrt((xx - 16) ** 2 + ((yy - 12) * 2) ** 2)
img = ((r > 12) & (r < 18)).astype(float) + ((yy > 9) & (yy < 15) & (xx > 30)).astype(float)

def show(M):
    chars = " .:-=+*#%@"
    M = np.clip(M, 0, 1)
    for row in M[::2]:                       # every second row keeps the text picture's shape
        print("".join(chars[int(v * 9)] for v in row))

print("original:"); show(img)
for k in [1, 3, 8]:
    print(f"\\nrank {k}  (stores {k * (24 + 48 + 1)} numbers instead of {24 * 48}):")
    show(rank_k(img, k))

s = np.linalg.svd(img, compute_uv=False)
errors = [np.linalg.norm(img - rank_k(img, k)) / np.linalg.norm(img) for k in range(1, 13)]
plot(list(range(1, 13)), errors, label="relative error vs k")
print("\\nlargest singular values:", np.round(s[:6], 2))
`,
      check: `import numpy as _np
_rng = _np.random.default_rng(0)
for _shape in [(6, 9), (24, 48)]:
    _A = _rng.normal(size=_shape) if _shape[0] == 6 else img
    _s = _np.linalg.svd(_A, compute_uv=False)
    for _k in [1, 2, 4]:
        _Ak = _np.asarray(rank_k(_A, _k), float)
        assert _Ak.shape == _A.shape, f"rank_k should return a matrix of the same shape {_A.shape}."
        _err = _np.linalg.norm(_A - _Ak)
        _best = _np.sqrt((_s[_k:] ** 2).sum())
        assert abs(_err - _best) < 1e-8 * max(1, _best), f"rank {_k}: the error should be {_best:.4f} (the dropped singular values), but it is {_err:.4f}. Use U[:, :k] @ np.diag(s[:k]) @ Vt[:k, :]."
        assert _np.linalg.matrix_rank(_Ak, tol=1e-8) == min(_k, int((_s > 1e-10).sum())), f"rank_k(A, {_k}) should have rank {_k}."
print("Correct: rank_k() gives the best rank-k approximation for a random 6 x 9 matrix and for the image.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Which matrices have a singular value decomposition?',
          options: ['Only symmetric matrices', 'Only square matrices with non-zero determinant', 'Every matrix, of any shape', 'Only matrices with real eigenvalues'],
          answer: 2,
          why: 'The SVD exists for every real matrix, square or not, invertible or not. That is its big advantage over eigen-decomposition, which needs a square matrix with enough eigenvectors.',
        },
        {
          q: 'How do you get the singular values of A?',
          options: ['They are the diagonal entries of A', 'They are the square roots of the eigenvalues of AᵀA', 'They are the eigenvalues of A, always', 'They are the lengths of the rows of A'],
          answer: 1,
          why: 'σᵢ = √(eigenvalue of AᵀA). For a symmetric matrix they equal the absolute values of its eigenvalues, but in general they differ: a shear [1 1; 0 1] has eigenvalue 1 twice, yet σ₁ ≈ 1.618 and σ₂ ≈ 0.618.',
        },
        {
          q: 'A 2 × 2 matrix has σ₁ = 5 and σ₂ = 0. What does it do to the plane?',
          options: ['It rotates it without stretching', 'It squashes the whole plane onto a line (rank 1)', 'It doubles every area', 'It has no inverse because σ₁ is too large'],
          answer: 1,
          why: 'σ₂ = 0 means one direction is squashed to nothing, so every output lies on one line: the matrix has rank 1 and determinant 0 (|det| = σ₁·σ₂ = 0).',
        },
        {
          q: 'What does LoRA train when fine-tuning a big model?',
          options: ['A full copy of every weight matrix', 'The singular values of each weight matrix, computed with an SVD', 'Two thin matrices B (d × r) and A (r × k) whose product is added to the frozen weights', 'Only the bias vectors'],
          answer: 2,
          why: 'LoRA freezes W and learns ΔW = B·A with a small r, which has far fewer numbers than W. It does not compute an SVD; it uses the same low-rank idea.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>SVD</b>: every matrix is <span class="m">A = U·Σ·Vᵀ</span> — turn, stretch along perpendicular axes, turn. It maps the unit circle to an ellipse with half-axes σ₁·u₁ and σ₂·u₂.</p>
<p><b>Singular values</b> are the square roots of the eigenvalues of <span class="m">AᵀA</span>, listed largest first. The number of non-zero ones is the rank.</p>
<p><b>Low-rank approximation</b>: keep the first k pieces <span class="m">σᵢ·uᵢ·vᵢᵀ</span>; it is the closest rank-k matrix and needs only <span class="m">k·(m + n + 1)</span> numbers.</p>
<p><b>LoRA</b> fine-tunes big models with a learned low-rank update <span class="m">ΔW = B·A</span>.</p>
<p>Next: principal component analysis — the SVD and eigenvectors applied to a cloud of data points.</p>`,
    },
  ],
};
