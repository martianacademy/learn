/* Lesson 7.3 — Train/test split, overfitting and regularization. All numbers verified in Python (seeds 0, 1, 2). */
export default {
  id: 'ml-7-3-overfitting',
  title: 'Train/test split, overfitting and regularization',
  minutes: 25,
  seo: {
    description: 'Learn why low training error can mislead you: train/validation/test splits, polynomial overfitting, and L2 (ridge) regularization with interactive demos.',
    teaches: ['Train, validation and test splits', 'Underfitting vs overfitting', 'Polynomial regression features', 'L2 regularization (ridge regression)'],
  },
  summary: 'A model that memorizes the training dots can score almost zero training error and still fail badly on fresh data. Splitting your data and adding an L2 weight penalty keeps the curve smooth so it generalizes.',
  objectives: [
    'explain the roles of training, validation and test sets',
    'spot underfitting and overfitting from train vs test MSE',
    'compute an L2 (ridge) regularized loss and explain why bias is not penalized',
    'use ridge regression in NumPy to tame an overfitting degree-9 polynomial',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Memorizing is not learning</h2>
<p>Imagine studying for a math test by memorizing the exact answers to last year’s 12 questions without understanding the method. You would score 100% on last year’s sheet and fail the real exam. Machine learning models have the exact same trap.</p>
<p>To measure real performance — called <b>generalization</b> — we split the dataset before training:</p>
<ul>
  <li><b>Training set:</b> the examples the model actually learns its parameters from.</li>
  <li><b>Validation set:</b> held-out examples used to pick design choices (called <b>hyperparameters</b>), such as polynomial degree or penalty strength.</li>
  <li><b>Test set:</b> untouched data kept locked away until the very end to report one honest final score.</li>
</ul>
<p>Never tune settings by peeking at the test set — if you do, the test set stops measuring performance on unseen data.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Polynomial features: underfitting vs overfitting</h2>
<p>Real relationships are often curved, not straight. We can fit a curve with linear regression by feeding in powers of <span class="m">x</span> as extra features: <span class="m">[1, x, x², …, xᵈ]</span>. The output <span class="m">ŷ = w₀ + w₁x + w₂x² + … + wᵈxᵈ</span> is curved in <span class="m">x</span>, yet still linear in the weights <span class="m">w</span>.</p>
<p>Look at what happens on 12 noisy training points sampled from <span class="m">y = sin(πx) + noise</span> (with 100 held-out test points, seed 0):</p>
<ul>
  <li><b>Degree 1 (underfitting):</b> train MSE <b>0.2016</b>, test MSE <b>0.2932</b>. A straight line is too rigid to bend with the wave, so both errors stay high.</li>
  <li><b>Degree 3 (good fit):</b> train MSE <b>0.0215</b>, test MSE <b>0.0718</b>. Smooth enough to capture the wave without chasing random noise.</li>
  <li><b>Degree 9 (overfitting):</b> train MSE collapses to <b>0.0041</b>, but test MSE jumps to <b>0.7814</b> — and the largest weight shoots up to <b>90.8</b>. (On another random seed, seed 2, degree-9 test MSE explodes past 18,000.) The curve twists wildly between training points just to touch every noisy dot.</li>
</ul>`,
    },
    {
      type: 'practice',
      generator: 'mse-compute',
      level: 2,
      count: 3,
      title: 'Check train or test MSE',
      intro: 'Compute MSE accurately on small sets of predictions and targets.',
    },
    {
      type: 'text',
      html: `
<h2>Regularization: penalizing huge weights (L2 / ridge)</h2>
<p>Notice a telling clue in the overfitting example above: to wiggle wildly through 12 noisy dots, the degree-9 polynomial needed enormous opposing weights (up to <span class="m">±91</span>). If we discourage huge weights, the curve is forced to stay smooth.</p>
<p><b>L2 regularization</b> (also called <b>ridge regression</b>) adds the sum of squared weights to the loss:</p>`,
    },
    {
      type: 'math',
      formula: 'L_reg = MSE + λ · (w₁² + w₂² + … + wᵈ²)',
      caption: 'MSE with an L2 weight penalty',
      explain: [
        ['MSE', 'the usual mean squared error on the training set'],
        ['λ', 'regularization strength (Greek letter “lambda”, ≥ 0): 0 means no penalty, larger λ forces smaller weights'],
        ['w₁² + … + wᵈ²', 'squared Euclidean length ‖w‖² of the feature weights'],
        ['b (or w₀)', 'the bias/intercept is <b>not</b> penalized — shifting a curve up or down does not make it wiggly'],
      ],
    },
    {
      type: 'text',
      html: `
<p>On the exact same degree-9 polynomial (seed 0), adding a gentle penalty <span class="m">λ = 0.001</span> shrinks the maximum weight from <b>90.8</b> down to <b>2.78</b> and slashes test MSE from <b>0.7814</b> down to <b>0.0630</b> — even better than the unregularized degree-3 fit. Push <span class="m">λ</span> too high (say <span class="m">λ = 0.1</span>) and the weights shrink too far, pulling the curve flat again (test MSE rises to <b>0.2483</b>).</p>
<p>Try this yourself in the interactive curve trainer below.</p>`,
    },
    {
      type: 'widget',
      name: 'regression-trainer',
      config: {
        preset: 'curve',
        degree: 9,
        allowDegree: true,
        allowTest: true,
        showTest: true,
        allowL2: true,
        allowExact: true,
        lr: 0.05,
        height: 490,
        alt: 'Interactive polynomial regression trainer with degree slider (1 to 9), train/test points toggle, L2 regularization slider, and Exact fit button.',
      },
      caption: 'Click Exact fit at degree 9 with λ = 0: Train MSE is tiny while Test MSE (hollow amber dots) shoots up. Now try deg = 1 and deg = 3 with Exact fit. Finally set deg = 9, slide λ to 0.001 or 0.01, and click Exact fit again to watch L2 smooth the curve and cut Test MSE.',
    },
    {
      type: 'practice',
      generator: 'l2-loss',
      count: 4,
      intro: 'Add MSE and λ·‖w‖². Remember to leave the bias b out of the penalty.',
    },
    {
      type: 'ai',
      html: `
<p>Modern neural networks and language models routinely have far more parameters than training examples — the exact regime where overfitting threatens. Almost every training run uses <b>weight decay</b> (the gradient-descent form of L2 regularization inside optimizers like AdamW) together with strict train/validation/test splits so researchers can trust that improvements are real and not memorization.</p>`,
    },
    {
      type: 'code',
      title: 'Tame a degree-9 polynomial with ridge regression',
      intro: `<p>The closed-form solution for ridge regression minimizes <span class="m">MSE + λ‖w‖²</span> by solving <span class="m">(XᵀX + n·λ·R)·w = Xᵀy</span>, where <span class="m">R</span> is the identity matrix with <span class="m">R[0, 0] = 0</span> (so the bias is not penalized).</p>
<p><b>Task:</b> in <span class="m">ridge_fit(X, y, lam)</span>, add the penalty matrix <span class="m">len(y) * lam * R</span> to <span class="m">X.T @ X</span>. Run it to compare unregularized degree-9 (test MSE ≈ 0.78, max|w| ≈ 91) with ridge <span class="m">λ = 0.001</span> (test MSE ≈ 0.063, max|w| ≈ 2.8).</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
x_train = np.sort(rng.uniform(-1, 1, 12))
y_train = np.sin(np.pi * x_train) + rng.normal(0, 0.2, 12)
x_test  = rng.uniform(-1, 1, 100)
y_test  = np.sin(np.pi * x_test) + rng.normal(0, 0.2, 100)

def poly_features(x, deg):
    return np.column_stack([x ** k for k in range(deg + 1)])

def ridge_fit(X, y, lam):
    R = np.eye(X.shape[1])
    R[0, 0] = 0.0  # do not penalize the bias term
    # TODO: add len(y) * lam * R to X.T @ X before solving
    A = X.T @ X
    return np.linalg.solve(A, X.T @ y)

X_tr = poly_features(x_train, 9)
X_te = poly_features(x_test, 9)

w_plain = np.linalg.lstsq(X_tr, y_train, rcond=None)[0]
w_ridge = ridge_fit(X_tr, y_train, lam=0.001)

mse = lambda X, w, y: float(np.mean((X @ w - y) ** 2))
print(f"Plain deg-9: train MSE = {mse(X_tr, w_plain, y_train):.4f}, test MSE = {mse(X_te, w_plain, y_test):.4f}, max|w| = {np.max(np.abs(w_plain)):.1f}")
print(f"Ridge deg-9: train MSE = {mse(X_tr, w_ridge, y_train):.4f}, test MSE = {mse(X_te, w_ridge, y_test):.4f}, max|w| = {np.max(np.abs(w_ridge)):.2f}")

xs = np.linspace(-1, 1, 120)
scatter(x_train, y_train, label="train data")
plot(xs, np.clip(poly_features(xs, 9) @ w_plain, -2, 2), label="plain deg-9")
plot(xs, poly_features(xs, 9) @ w_ridge, label="ridge (lam=0.001)")
`,
      check: `import numpy as _np
_te = float(_np.mean((X_te @ w_ridge - y_test) ** 2))
_mw = float(_np.max(_np.abs(w_ridge)))
assert _te < 0.12, f"Ridge test MSE is {_te:.4f} (still overfitting). Add len(y) * lam * R to A = X.T @ X inside ridge_fit()."
assert _mw < 5.0, f"max|w| is {_mw:.2f}; ridge should keep weights small (< 5)."
# check bias is not penalized on a shifted constant target
_X1 = _np.column_stack([_np.ones(4), _np.array([-1., 0., 1., 2.])])
_y1 = _np.full(4, 10.0)
_w1 = ridge_fit(_X1, _y1, lam=10.0)
assert abs(_w1[0] - 10.0) < 1e-6, "Do not penalize the bias term: keep R[0, 0] = 0.0."
print(f"Correct: ridge cut test MSE to {_te:.4f} and max|w| to {_mw:.2f}.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Your model gets Train MSE = 0.002 and Test MSE = 1.95. What is happening?',
          options: [
            'Underfitting — the model is too simple',
            'Overfitting — it memorized training noise and generalizes poorly',
            'The learning rate is zero',
            'The model has achieved perfect generalization',
          ],
          answer: 1,
          why: 'A tiny training error paired with a large test error is the hallmark of overfitting.',
        },
        {
          q: 'You want to compare five choices of <span class="m">λ</span> (0, 0.001, 0.01, 0.1, 1). Which split should you use to pick the best <span class="m">λ</span>?',
          options: [
            'The training set',
            'The final test set',
            'A separate validation set',
            'Whichever split has the smallest number of rows',
          ],
          answer: 2,
          why: 'Training loss always favors λ = 0, and choosing λ on the test set leaks test information into model selection. A validation set picks hyperparameters while keeping the test set honest.',
        },
        {
          q: 'Why is the bias term <span class="m">b</span> usually excluded from the L2 penalty <span class="m">λ·‖w‖²</span>?',
          options: [
            'Because b is always equal to 0',
            'Because shifting all predictions up or down by a constant does not make the curve wiggle',
            'Because b cannot be squared',
            'Because gradient descent cannot update b',
          ],
          answer: 1,
          why: 'Wild wiggles come from large slope/polynomial weights, not from the vertical offset b. Penalizing b would simply drag every prediction toward zero.',
        },
        {
          q: 'What happens if you make the L2 penalty <span class="m">λ</span> extremely large (say <span class="m">λ = 1000</span>)?',
          options: [
            'The model overfits even harder',
            'All feature weights shrink close to 0, causing underfitting',
            'Test MSE is guaranteed to become 0',
            'The polynomial degree increases automatically',
          ],
          answer: 1,
          why: 'A huge λ makes weight size dominate the loss, pushing feature weights near 0 so the model collapses toward a flat horizontal line (underfitting).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Splits:</b> fit parameters on <b>train</b>, pick hyperparameters on <b>validation</b>, report one honest score on <b>test</b>.</p>
<p><b>Underfitting</b> = high train and test error; <b>overfitting</b> = tiny train error but high test error.</p>
<p><b>L2 regularization (ridge):</b> <span class="m">L = MSE + λ·‖w‖²</span> shrinks large weights (excluding bias) to keep models smooth.</p>
<p>Next: 7.4 — switching from predicting numbers to predicting categories with logistic regression.</p>`,
    },
  ],
};
