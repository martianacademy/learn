# Martian Academy Learn — Roadmap

Goal: one website where **any user, starting from zero**, learns linear algebra and then AI / machine learning, with
interactive visuals, auto-checked practice, and **live Python (NumPy) training code in the browser**.

## Decisions (2026-12-07)

| Topic | Decision |
|---|---|
| Live code | **Both**: JavaScript visual demos (no download, instant) + Python/NumPy code cells via **Pyodide**, loaded lazily only when the user runs the first cell (one-time ~15–25 MB, cached). PyTorch does not run in the browser; NumPy does. |
| Language | **English only** (UI and lessons). Plain, beginner-friendly English. |
| Hosting | GitHub Pages, public repo `martianacademy/learn` → https://martianacademy.github.io/learn/ (custom domain possibly later). |
| Origin | Grew out of an earlier Hinglish linear-algebra lab (kept locally in `reference/lab/`, not published). |

Defaults: static site, no npm; a zero-dependency Node script (`tools/build.mjs`) pre-renders every page for search
engines; ES modules hydrate the interactive parts; dark, uncluttered UI; progress in `localStorage` (no accounts); no KaTeX —
math as Unicode/HTML (`matHTML`) so there is no extra dependency. Pushing to `main` deploys via GitHub Actions.

## Curriculum

Every lesson = short explanation → interactive widget → "why this matters in AI" → practice (auto-checked, hints,
step-by-step solutions) → optional Python cell.

**Track 1 — Foundations (zero level)**
1.1 Numbers, negatives, fractions, the number line · 1.2 The coordinate plane: points (x, y) · 1.3 Functions and
graphs · 1.4 Linear equations and lines (slope, intercepts, forms) · 1.5 Systems of two equations (graph,
substitution, elimination, the reciprocal-substitution trick)

**Track 2 — Vectors**
2.1 What a vector is (arrow, list of numbers, data as vectors) · 2.2 Add, subtract, scale · 2.3 Length and distance ·
2.4 Dot product, angle, cosine similarity (→ embeddings, search) · 2.5 Projection · 2.6 Linear combination, span,
independence, basis · 2.7 Vectors in n dimensions (images, words)

**Track 3 — Matrices**
3.1 What a matrix is (dataset as a matrix, shape) · 3.2 Matrix × vector, row and column views (→ a neural layer
`Wx + b`) · 3.3 Matrix as a transformation · 3.4 Matrix × matrix = composition, shape rule (→ batches) ·
3.5 Transpose, identity, special matrices · 3.6 Determinant · 3.7 Inverse · 3.8 Gaussian elimination, RREF ·
3.9 Rank, column space, null space

**Track 4 — Linear algebra for ML**
4.1 Orthogonality, orthonormal bases, Gram–Schmidt · 4.2 Least squares → linear regression · 4.3 Eigenvalues and
eigenvectors · 4.4 Diagonalization and matrix powers (Markov chains) · 4.5 SVD · 4.6 PCA · 4.7 Tensors, shapes,
NumPy broadcasting

**Track 5 — Calculus for ML (just enough)**
5.1 Rate of change · 5.2 Derivative rules (power, chain) · 5.3 Partial derivatives and the gradient ·
5.4 Gradient descent (visual) · 5.5 Chain rule on computation graphs (backprop preview)

**Track 6 — Probability for ML (just enough)**
6.1 Mean, variance, standard deviation · 6.2 Probability and distributions · 6.3 Softmax · 6.4 Cross-entropy

**Track 7 — Machine learning**
7.1 What learning is (data, model, loss, training) · 7.2 Linear regression: closed form vs gradient descent (live) ·
7.3 Train/test split, overfitting, regularization · 7.4 Logistic regression and decision boundaries (live) ·
7.5 Neural networks: neurons, layers, activations · 7.6 Backpropagation from scratch (NumPy) · 7.7 Train an MLP in the
browser (live) · 7.8 Softmax classifier on tiny digits

**Track 8 — Modern AI**
8.1 Embeddings · 8.2 Attention = dot products + softmax · 8.3 A transformer block from scratch (NumPy) ·
8.4 A tiny character-level language model trained in the browser · 8.5 Next steps (PyTorch, Colab)

**Always available:** Practice hub (mixed review by skill, mastery), Playground (the four lab tools), Python sandbox,
glossary, progress dashboard.

## Phases (one at a time, each fully tested before the next)

| Phase | Scope | Done when | Rough time |
|---|---|---|---|
| P0 | Substitution feature in the original Lab (`10/(x+y) + 2/(x-y) = 4`) | parser + curve plot + u,v solving verified in browser | ~0.5 h |
| P1 | Foundation: shell, router, lesson renderer, practice engine, progress, Python runner, widgets port, 2 template lessons | all components work together, no console errors, generators self-verified | ~3–4 h (3 parallel sub-sessions) |
| P2 | Tracks 1–3 content (~21 lessons) + generators | every lesson renders, every cell runs, every generator passes its self-check | ~5–7 h |
| P3 | Track 4 | same | ~3–4 h |
| P4 | Tracks 5–6 | same | ~2–3 h |
| P5 | Tracks 7–8 with live training (JS visuals + NumPy) | training demos converge, numbers reported honestly | ~6–8 h |
| P6 | Polish, accessibility, mobile, deploy (needs user approval) | Lighthouse/a11y pass, deployed URL | ~2 h |

## Quality rules

- Never ship a lesson that was not opened in a browser and checked.
- Every practice generator has an automated self-check (generate many problems, verify the stored answer with an
  independent computation).
- Status of each phase is recorded below with what was verified and what was not.

## Status log

- 2026-12-07 — Project created; decisions recorded; P1 sub-sessions A (shell) and B (Python) spawned.
- 2026-12-07 — P0 done in the original Lab: non-linear equations drawn as curves; reciprocal substitution (u = 1/(x+y), v = 1/(x−y)) solves the board example to (3, 2); verified in node and browser. `reference/lab/` refreshed; P1 sub-session C (widgets) spawned.
- 2026-12-07 — P1-B (Python runner) done and re-verified: Pyodide 314.0.8, 9.17 MB one-time, warm ~5 s, GD demo ~1 s. P1-A (shell, lessons, practice, 9 generators: 8131 checks / 0 failures) done. Dev port → 8795 (`serve.sh`, no-cache).
- 2026-12-07 — P1-C (widgets: graph, vectors, matrix, elimination, playground; 14/14 maths checks) done. Integration verified in the browser (widgets, practice and code cells inside lessons). **P1 complete.** Not yet checked: mobile layout, Safari/Firefox.
- 2026-12-07 — SEO: hash SPA replaced by pre-rendered static pages (`tools/build.mjs`, 17 pages; `tools/check-seo.mjs` 0 errors), per-page title/description/canonical/OG/JSON-LD, sitemap; tracks without a ready lesson are noindex until they get one. GitHub Pages deploy workflow added.
- 2026-12-08 — **All 8 tracks / 50 lessons ready and live.** 82 practice generators (73,531 self-checks, 0 failures), 65 pages (63 indexable), widgets for every track (number line, PCA, SVD, broadcasting, derivative, gradient descent, histogram, softmax, computation graph, regression trainer, classifier playground, embedding map, attention). Final editorial review of all lessons (cross-references, course order, American spelling, claims). P6 polish: mobile/touch targets, contrast and keyboard/ARIA fixes, per-page widget loading, home start → 1.1, lesson outline. Not verified: Safari/Firefox, real phones, Lighthouse.
