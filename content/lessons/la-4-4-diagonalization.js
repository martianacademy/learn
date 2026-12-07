/* Lesson 4.4 — Diagonalization and matrix powers (Markov chains). Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-4-diagonalization',
  title: 'Diagonalization and matrix powers',
  minutes: 20,
  seo: {
    description: 'Learn diagonalization A = PDP⁻¹, fast matrix powers Aᵏ = PDᵏP⁻¹, and how a Markov chain settles into its steady state, the eigenvector for λ = 1.',
    teaches: ['Diagonalization A = P·D·P⁻¹', 'Matrix powers with Aᵏ = P·Dᵏ·P⁻¹', 'Two-state Markov chains', 'The steady state as the eigenvector for eigenvalue 1', 'The idea behind PageRank'],
  },
  summary: 'If a matrix has enough eigenvectors, you can switch to them as your coordinates. In those coordinates the matrix only stretches each axis, so applying it 100 times just means raising two numbers to the 100th power. This is how you see where a repeated process, like tomorrow’s weather, ends up.',
  objectives: [
    'write a 2 × 2 matrix as A = P·D·P⁻¹ from its eigenvalues and eigenvectors',
    'compute a matrix power with Aᵏ = P·Dᵏ·P⁻¹',
    'step a two-state Markov chain forward one day',
    'find a Markov chain’s steady state as the eigenvector for λ = 1',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A = P·D·P⁻¹</h2>
<p>Suppose you need <span class="m">A¹⁰⁰</span>: the matrix multiplied by itself 100 times. Doing 99 matrix multiplications is slow, and it hides what is going on. Eigenvectors give a shortcut.</p>
<p>Take the matrix from lesson 4.3, <span class="m">A = [4 1; 2 3]</span>, with eigenvalues 5 and 2 and eigenvectors <span class="m">(1, 1)</span> and <span class="m">(1, −2)</span>. Put the eigenvectors into the columns of a matrix P and the eigenvalues on the diagonal of a matrix D (a <b>diagonal matrix</b> has zeros everywhere off the diagonal):</p>
<p class="m">P = [1 1; 1 −2]    D = [5 0; 0 2]    P⁻¹ = [2/3 1/3; 1/3 −1/3]</p>
<p>Then <span class="m">A = P·D·P⁻¹</span>. Check: <span class="m">P·D = [5 2; 5 −4]</span>, and <span class="m">[5 2; 5 −4]·P⁻¹ = [10/3 + 2/3  5/3 − 2/3; 10/3 − 4/3  5/3 + 4/3] = [4 1; 2 3]</span>.</p>
<p>Writing a matrix this way is called <b>diagonalization</b>. Read the product from right to left:</p>
<ol>
  <li><span class="m">P⁻¹</span> rewrites a vector in eigenvector coordinates;</li>
  <li><span class="m">D</span> stretches each of those coordinates by its own eigenvalue;</li>
  <li><span class="m">P</span> turns the result back into ordinary coordinates.</li>
</ol>
<p>Not every matrix can be diagonalised. A shear such as <span class="m">[1 1; 0 1]</span> has only one eigenvector direction, so there are not enough columns to build an invertible P.</p>`,
    },
    {
      type: 'math',
      formula: 'A = P·D·P⁻¹   ⇒   Aᵏ = P·Dᵏ·P⁻¹',
      explain: [
        ['P', 'the eigenvectors of A, as columns'],
        ['D', 'the eigenvalues on the diagonal, in the same order as the columns of P'],
        ['Dᵏ', 'just each diagonal number to the power k: [5ᵏ 0; 0 2ᵏ]'],
        ['why', 'A·A = P·D·P⁻¹·P·D·P⁻¹ = P·D·D·P⁻¹, because P⁻¹·P = I in the middle; the same happens for every extra factor'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Matrix powers the easy way</h2>
<p>Compute <span class="m">A²</span> for <span class="m">A = [4 1; 2 3]</span>:</p>
<ul>
  <li><span class="m">D² = [25 0; 0 4]</span></li>
  <li><span class="m">P·D² = [25 4; 25 −8]</span></li>
  <li><span class="m">A² = [25 4; 25 −8]·P⁻¹ = [50/3 + 4/3  25/3 − 4/3; 50/3 − 8/3  25/3 + 8/3] = [18 7; 14 11]</span></li>
</ul>
<p>Direct multiplication agrees: <span class="m">[4 1; 2 3]·[4 1; 2 3] = [16 + 2  4 + 3; 8 + 6  2 + 9] = [18 7; 14 11]</span>.</p>
<p>For <span class="m">A¹⁰⁰</span> the work is the same size: only <span class="m">5¹⁰⁰</span> and <span class="m">2¹⁰⁰</span> change. It also shows the long-run behaviour at a glance: the eigenvalue with the largest size wins. After many steps, <span class="m">Aᵏ·v</span> points almost exactly along the eigenvector for λ = 5, because 5ᵏ grows much faster than 2ᵏ.</p>`,
    },
    { type: 'practice', generator: 'matrix-power-diag', count: 3, intro: 'Raise the two diagonal numbers of D to the power, then multiply P·Dᵏ·P⁻¹. Brackets matter for negative numbers: (−2)⁴ = 16.' },
    {
      type: 'text',
      html: `
<h2>A Markov chain: tomorrow’s weather</h2>
<p>A toy weather model (made-up probabilities). Each day is either sunny or rainy:</p>
<ul>
  <li>after a sunny day: sunny again with probability 0.9, rainy with 0.1;</li>
  <li>after a rainy day: sunny with probability 0.5, rainy again with 0.5.</li>
</ul>
<p>A process like this, where tomorrow depends only on today, is called a <b>Markov chain</b>. Put the probabilities in a <b>transition matrix</b>: column = today, row = tomorrow. Each column adds up to 1.</p>
<p class="m">M = [0.9 0.5; 0.1 0.5]</p>
<p>If today is sunny, today’s state is <span class="m">x₀ = (1, 0)</span> (chance of sunny, chance of rainy). Tomorrow is <span class="m">x₁ = M·x₀ = (0.9, 0.1)</span>, the day after is <span class="m">x₂ = M·x₁ = (0.86, 0.14)</span>, then <span class="m">x₃ = (0.844, 0.156)</span>. In general <span class="m">xₖ = Mᵏ·x₀</span>: a matrix power.</p>
<h3>Where does it settle?</h3>
<p>The trace of M is 1.4 and its determinant is 0.45 − 0.05 = 0.4, so its eigenvalues solve <span class="m">λ² − 1.4λ + 0.4 = (λ − 1)(λ − 0.4) = 0</span>: <b>λ = 1</b> and <b>λ = 0.4</b>.</p>
<ul>
  <li>For λ = 1: <span class="m">(M − I)·s = 0</span> gives <span class="m">−0.1·s₁ + 0.5·s₂ = 0</span>, so <span class="m">s ∝ (5, 1)</span>. Scaled so the entries add to 1: <span class="m">s = (5/6, 1/6) ≈ (0.833, 0.167)</span>.</li>
  <li>For λ = 0.4: the eigenvector is <span class="m">(1, −1)</span>. Each day, the part of the state along it is multiplied by 0.4, so it fades away.</li>
</ul>
<p>So whatever today’s weather, the probabilities approach the <b>steady state</b> <span class="m">s = (5/6, 1/6)</span>: in the long run, about 83% of days are sunny. Starting from sunny, the gap to s is <span class="m">(1/6, −1/6)</span> and it shrinks by a factor of 0.4 each day: <span class="m">x₁ = s + 0.4·(1/6, −1/6) = (0.9, 0.1)</span>, as computed above.</p>`,
    },
    {
      type: 'widget', name: 'matrix',
      config: { m: ['0.9', '0.5', '0.1', '0.5'], v: [1, 0], show: { eig: true, vec: true, grid: false }, height: 420 },
      caption: 'The weather matrix M. The dashed eigen-lines are the λ = 1 direction (5, 1) and the λ = 0.4 direction (1, −1). Drag v onto the λ = 1 line: M·v lands exactly on v — a steady state does not change. Drag it onto the other line: M·v shrinks to 0.4 of v.',
    },
    { type: 'practice', generator: 'markov-steady-state', count: 3, intro: 'First problem: one day forward (M times x). Then steady states: flow sunny→rainy equals flow rainy→sunny, and the entries add to 1.' },
    {
      type: 'ai',
      html: `
<p><b>PageRank.</b> In 1998 Google’s founders described PageRank, a way to rank web pages. It imagines a random surfer who keeps clicking links (and now and then jumps to a random page). That is a Markov chain on the web’s pages, and a page’s rank is its probability in the chain’s steady state: the eigenvector for eigenvalue 1 of a huge transition matrix. Because that matrix is far too big to diagonalise, the steady state is found by repeated multiplication, <span class="m">x ← M·x</span>, exactly the process you just watched converge.</p>
<p><b>Language.</b> The simplest text generators are Markov chains too: the next word is drawn using probabilities that depend only on the current word. Modern language models look at much more context than one word, but the idea of “a probability for what comes next” is the same.</p>`,
    },
    {
      type: 'code',
      title: 'Steady state from an eigenvector',
      intro: `<p><span class="m">np.linalg.eig(M)</span> returns the eigenvalues and a matrix whose <em>columns</em> are eigenvectors (each scaled to length 1, possibly with a minus sign). <span class="m">np.linalg.matrix_power(M, k)</span> computes <span class="m">Mᵏ</span>.</p>
<p><b>Task:</b> make <span class="m">steady_state(M)</span> pick the eigenvector whose eigenvalue is closest to 1 and scale it so its entries add up to 1. For the weather matrix it should print about (0.8333, 0.1667), matching day 50 of the simulation.</p>`,
      code: `import numpy as np

def steady_state(M):
    vals, vecs = np.linalg.eig(M)
    vals, vecs = vals.real, vecs.real   # the eigenvalues of a transition matrix like this are real
    # TODO: take the column of vecs whose eigenvalue is closest to 1,
    #       then divide it by its sum so the entries add up to 1
    return np.array([0.5, 0.5])

M = np.array([[0.9, 0.5],
              [0.1, 0.5]])
x0 = np.array([1.0, 0.0])          # today is sunny
for k in [1, 2, 3, 10, 50]:
    print("day", k, np.round(np.linalg.matrix_power(M, k) @ x0, 4))
print("steady state:", np.round(steady_state(M), 4))
`,
      check: `import numpy as _np
for _M in ([[0.9, 0.5], [0.1, 0.5]], [[0.7, 0.2], [0.3, 0.8]], [[0.5, 0.25, 0.1], [0.25, 0.5, 0.3], [0.25, 0.25, 0.6]]):
    _M = _np.array(_M)
    _s = _np.real(_np.asarray(steady_state(_M), dtype=complex))
    _want = _np.linalg.matrix_power(_M, 500)[:, 0]
    assert _s.shape == _want.shape, f"steady_state should return one number per state ({len(_want)} here)."
    assert _np.allclose(_s, _want, atol=1e-8), f"For M = {_M.tolist()} the steady state is {_np.round(_want, 4).tolist()}, but steady_state returned {_np.round(_s, 4).tolist()}. Use np.argmin(abs(vals - 1)) to pick the column, then divide by its sum."
print("Correct: steady_state() matches 500 days of simulation for three chains, including a 3-state one.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A = P·D·P⁻¹ with <span class="m">D = [3 0; 0 −1]</span>. What is the diagonal of <span class="m">D⁴</span>?',
          options: ['12 and −4', '81 and 1', '81 and −1', '3 and −1'],
          answer: 1,
          why: 'A diagonal matrix is raised to a power entry by entry: 3⁴ = 81 and (−1)⁴ = 1. Multiplying by 4 instead of raising to the 4th power gives 12 and −4.',
        },
        {
          q: 'Why is <span class="m">A³ = P·D³·P⁻¹</span>?',
          options: ['Because P and D commute', 'Because in P·D·P⁻¹·P·D·P⁻¹·P·D·P⁻¹ each inner P⁻¹·P equals I', 'Because P is always orthogonal', 'Because A is always diagonal'],
          answer: 1,
          why: 'The inner pairs P⁻¹·P cancel to the identity, leaving P·D·D·D·P⁻¹. P does not need to be orthogonal, only invertible.',
        },
        {
          q: 'A Markov chain’s transition matrix has eigenvalues 1 and 0.4. What happens to the part of the state along the λ = 0.4 eigenvector?',
          options: ['It doubles every step', 'It stays the same forever', 'It shrinks by a factor 0.4 each step and fades away', 'It flips sign every step'],
          answer: 2,
          why: 'Applying M multiplies that component by 0.4 each time, so after k steps it is 0.4ᵏ times as big, which goes to 0. Only the λ = 1 part, the steady state, remains.',
        },
        {
          q: 'What is the steady state of a Markov chain, in linear algebra terms?',
          options: ['The eigenvector for λ = 0, scaled to length 1', 'The eigenvector for λ = 1, scaled so its entries add up to 1', 'The first column of the transition matrix', 'The determinant of the transition matrix'],
          answer: 1,
          why: 'A steady state s does not change: M·s = s = 1·s. So it is an eigenvector for λ = 1, scaled to be a list of probabilities (entries add to 1).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Diagonalization</b>: <span class="m">A = P·D·P⁻¹</span>, with eigenvectors in P and eigenvalues in D. It needs enough independent eigenvectors (a shear fails).</p>
<p><b>Powers</b>: <span class="m">Aᵏ = P·Dᵏ·P⁻¹</span>, and Dᵏ is just each eigenvalue to the k-th power. The largest |λ| dominates in the long run.</p>
<p>A <b>Markov chain</b> steps forward with <span class="m">xₖ₊₁ = M·xₖ</span>. Its <b>steady state</b> is the eigenvector for λ = 1, scaled to add up to 1; the other parts shrink away.</p>
<p>Next: the singular value decomposition — a factorization that works for every matrix, even non-square ones.</p>`,
    },
  ],
};
