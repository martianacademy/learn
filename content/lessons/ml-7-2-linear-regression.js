/* Lesson 7.2 — Linear regression: closed form and gradient descent. All numbers verified in Python (seeds 0, 1, 2). */
export default {
  id: 'ml-7-2-linear-regression',
  title: 'Linear regression: closed form and gradient descent',
  minutes: 30,
  seo: {
    description: 'Train linear regression two ways: closed-form normal equations and gradient descent. Derive MSE gradients, tune learning rate, and compare in NumPy.',
    teaches: ['Linear regression with MSE', 'Normal equations vs gradient descent', 'Deriving partial derivatives of MSE', 'Learning rate and convergence'],
  },
  summary: 'There are two ways to find the best-fitting line: solve a matrix equation in one shot, or walk downhill step by step with gradient descent. Both reach the same answer — and gradient descent scales to millions of parameters.',
  objectives: [
    'compare the closed-form least-squares solution with iterative gradient descent',
    'derive the two MSE gradients ∂L/∂w and ∂L/∂b',
    'perform one gradient descent update by hand for linear regression',
    'train a linear model in NumPy with a live loss curve and verify it against np.linalg.lstsq',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Method 1: Jump straight to the answer (closed form)</h2>
<p>In least squares (4.2), we packed every input <span class="m">xᵢ</span> and a column of <span class="m">1</span>s into a matrix <span class="m">X</span>, put the two parameters into a vector <span class="m">θ = (w, b)</span>, and minimized <span class="m">‖Xθ − y‖²</span>. Minimizing the sum of squared errors gives the exact same line as minimizing MSE (dividing by <span class="m">n</span> does not move the minimum).</p>
<p>Setting the slope of that error bowl to zero yields the <b>normal equations</b> (from 4.2): <span class="m">XᵀX θ = Xᵀy</span>. In NumPy, <span class="m">np.linalg.lstsq(X, y, rcond=None)</span> solves this directly without looping.</p>
<p>Why do we still need another method? Two reasons: solving a <span class="m">d × d</span> matrix system costs roughly <span class="m">d³</span> operations — fine for 10 features, impractical for 100,000 features — and most models in AI (logistic regression, neural networks) have <b>no closed-form formula at all</b>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Method 2: Walk downhill with gradient descent</h2>
<p><b>Gradient descent</b> (from 5.4) works on almost any smooth loss. Recall from 5.3 that a <b>partial derivative</b> <span class="m">∂L/∂w</span> measures how fast the loss <span class="m">L</span> rises if you nudge <span class="m">w</span> up slightly while holding <span class="m">b</span> fixed. Walking in the opposite direction — subtracting a small fraction of the gradient — moves downhill.</p>
<p>Let us derive both gradients of <span class="m">L(w, b) = (1/n) ∑ (w·xᵢ + b − yᵢ)²</span> using the power and chain rules (from 5.2). For one squared error <span class="m">eᵢ²</span> where <span class="m">eᵢ = w·xᵢ + b − yᵢ</span>:</p>
<ul>
  <li>The derivative of <span class="m">eᵢ²</span> with respect to <span class="m">eᵢ</span> is <span class="m">2·eᵢ</span>.</li>
  <li>The derivative of <span class="m">eᵢ = w·xᵢ + b − yᵢ</span> with respect to <span class="m">w</span> is <span class="m">xᵢ</span>; with respect to <span class="m">b</span> it is <span class="m">1</span>.</li>
  <li>Multiply the two (the chain rule) and average over all <span class="m">n</span> points:</li>
</ul>`,
    },
    {
      type: 'math',
      formula: '∂L/∂w = (2 / n) · ∑ (w·xᵢ + b − yᵢ)·xᵢ &nbsp;&nbsp;&nbsp; ∂L/∂b = (2 / n) · ∑ (w·xᵢ + b − yᵢ)',
      caption: 'gradients of MSE for linear regression',
      explain: [
        ['eᵢ = w·xᵢ + b − yᵢ', 'prediction minus true label on example i'],
        ['∂L/∂w', 'how much MSE changes when you nudge the slope w'],
        ['∂L/∂b', 'how much MSE changes when you nudge the intercept b'],
      ],
    },
    {
      type: 'math',
      formula: 'w ← w − η · (∂L/∂w) &nbsp;&nbsp;&nbsp; b ← b − η · (∂L/∂b)',
      caption: 'one gradient descent update step',
      explain: [
        ['η', 'the <b>learning rate</b> (Greek letter “eta”, step size): a small positive number such as 0.01; some books and practice problems write α'],
        ['−', 'minus sign moves <i>downhill</i>, opposite to the uphill gradient'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Worked example.</b> Take two points <span class="m">(1, 3)</span> and <span class="m">(2, 5)</span>, start at <span class="m">w = 0, b = 0</span>, and choose <span class="m">η = 0.1</span>:</p>
<ol>
  <li>Predictions are <span class="m">(0, 0)</span>, so errors are <span class="m">e = (0 − 3, 0 − 5) = (−3, −5)</span>. Starting MSE is <span class="m">(9 + 25) / 2 = <b>17</b></span>.</li>
  <li>Gradients: <span class="m">∂L/∂w = (2/2)·((−3)·1 + (−5)·2) = <b>−13</b></span>, and <span class="m">∂L/∂b = (2/2)·(−3 + (−5)) = <b>−8</b></span>.</li>
  <li>Update: <span class="m">w_new = 0 − 0.1·(−13) = <b>1.3</b></span>, <span class="m">b_new = 0 − 0.1·(−8) = <b>0.8</b></span>.</li>
  <li>New MSE drops in a single step from <b>17</b> down to <b>1.685</b>.</li>
</ol>`,
    },
    {
      type: 'practice',
      generator: 'mse-compute',
      level: 3,
      count: 3,
      title: 'MSE from a linear model',
      intro: 'First compute ŷ = wx + b for each point, then compute the MSE.',
    },
    {
      type: 'practice',
      generator: 'gd-step-linreg',
      count: 4,
      intro: 'Compute the errors eᵢ = (wxᵢ + b) − yᵢ, find ∂L/∂w and ∂L/∂b, then subtract the learning rate (written α in these problems, same as η) times each gradient.',
    },
    {
      type: 'text',
      html: `
<h2>Choosing the learning rate</h2>
<p>The learning rate <span class="m">η</span> controls how big each step is. If <span class="m">η</span> is tiny, the model creeps downhill slowly. If <span class="m">η</span> is too large, each step overshoots the bottom of the bowl and bounces higher and higher until the loss explodes.</p>
<p>Test both extremes below, and compare gradient descent with the <b>Exact fit</b> (normal equations) button.</p>`,
    },
    {
      type: 'widget',
      name: 'regression-trainer',
      config: {
        preset: 'noisy-line',
        lr: 0.05,
        allowDegree: false,
        allowTest: false,
        allowL2: false,
        allowExact: true,
        height: 460,
        alt: 'Interactive linear regression trainer on noisy data with gradient descent controls, learning rate slider, and an Exact fit closed-form button.',
      },
      caption: 'Press Run with lr = 0.05 and watch w, b and Train MSE settle. Then press Reset, raise lr to 0.4 or 0.8, and press Step a few times to see the loss overshoot and explode. Finally lower lr back and compare Run with Exact fit.',
    },
    {
      type: 'ai',
      html: `
<p>Linear regression is the only model in this track where an exact matrix shortcut exists. Once you move to logistic regression (7.4), neural networks (7.5–7.7) and transformers (Track 8), the loss landscape has no closed-form solution. Gradient descent — and its adaptive variants such as Adam — is the single engine that trains all of modern deep learning.</p>`,
    },
    {
      type: 'code',
      title: 'Linear regression by gradient descent vs lstsq',
      intro: `<p>Generate 40 noisy points from <span class="m">y = 3x + 4 + noise</span> (seed 0), train <span class="m">w</span> and <span class="m">b</span> for 2,000 steps of gradient descent, watch the live MSE chart, and compare with <span class="m">np.linalg.lstsq</span>.</p>
<p><b>Task:</b> replace the two <span class="m">0.0</span> lines for <span class="m">dw</span> and <span class="m">db</span> with the MSE gradients <span class="m">2 * np.mean(err * x)</span> and <span class="m">2 * np.mean(err)</span>. When fixed, gradient descent matches <span class="m">lstsq</span> to three decimal places (<span class="m">w ≈ 3.093, b ≈ 4.101, MSE ≈ 4.610</span>).</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
x = rng.uniform(0, 10, 40)
y = 3.0 * x + 4.0 + rng.normal(0, 2.0, 40)

w, b = 0.0, 0.0
lr = 0.01

for step in range(2000):
    err = w * x + b - y
    loss = float(np.mean(err ** 2))
    if step % 25 == 0:
        log_metric("mse", step, loss)
    # TODO: replace 0.0 with the real MSE gradients for w and b
    dw = 0.0
    db = 0.0
    w -= lr * dw
    b -= lr * db

X = np.column_stack([x, np.ones_like(x)])
w_exact, b_exact = np.linalg.lstsq(X, y, rcond=None)[0]

print(f"GD:    w = {w:.4f}, b = {b:.4f}, MSE = {np.mean((w*x + b - y)**2):.4f}")
print(f"lstsq: w = {w_exact:.4f}, b = {b_exact:.4f}, MSE = {np.mean((w_exact*x + b_exact - y)**2):.4f}")

scatter(x, y, label="data")
xs = np.linspace(0, 10, 40)
plot(xs, w * xs + b, label="GD line")
`,
      check: `import numpy as _np
assert abs(w - w_exact) < 1e-2 and abs(b - b_exact) < 1e-2, f"GD gave (w={w:.4f}, b={b:.4f}) but lstsq gave ({w_exact:.4f}, {b_exact:.4f}). Set dw = 2 * np.mean(err * x) and db = 2 * np.mean(err)."
assert np.mean((w * x + b - y) ** 2) < 4.7, "MSE should drop to about 4.61 once the gradients update w and b."
print(f"Correct: GD matches lstsq within {max(abs(w - w_exact), abs(b - b_exact)):.5f}.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'On the same linear regression dataset, how do the closed-form normal equations and converged gradient descent compare?',
          options: [
            'Gradient descent always reaches a lower MSE than normal equations',
            'They reach the same minimum line (up to tiny numerical tolerance)',
            'Normal equations only work when b = 0',
            'Gradient descent finds a curved line while normal equations find a straight line',
          ],
          answer: 1,
          why: 'MSE for linear regression is a single smooth bowl with one minimum (when features are independent). Normal equations jump straight to that minimum; gradient descent walks to the same point.',
        },
        {
          q: 'If <span class="m">∂L/∂w</span> is negative, which way should gradient descent move <span class="m">w</span>?',
          options: [
            'Decrease w, because the gradient is negative',
            'Leave w unchanged',
            'Increase w, because subtracting a negative number adds a positive step',
            'Set w = 0',
          ],
          answer: 2,
          why: 'A negative ∂L/∂w means increasing w lowers the loss. The rule w ← w − η·(∂L/∂w) subtracts a negative number, so w goes up.',
        },
        {
          q: 'During training, your MSE jumps from 4 → 18 → 95 → 600. What is the first thing to check?',
          options: [
            'The learning rate η is too large and is overshooting the minimum',
            'You need more data points',
            'The bias b should be removed',
            'MSE cannot be used with straight lines',
          ],
          answer: 0,
          why: 'Rapidly growing, oscillating loss is the classic sign of a learning rate that is too large. Lowering η (for example by a factor of 10) fixes it.',
        },
        {
          q: 'Why does deep learning rely on gradient descent instead of normal equations?',
          options: [
            'Normal equations are less accurate for straight lines',
            'Normal equations only apply to linear least squares and require solving a huge d×d matrix system',
            'Gradient descent uses no derivatives',
            'NumPy cannot solve linear systems',
          ],
          answer: 1,
          why: 'Normal equations need a linear model with squared loss and cost O(d³) to invert XᵀX. Neural networks are non-linear and have millions of weights, where only iterative gradient methods work.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Closed form (4.2):</b> <span class="m">XᵀX θ = Xᵀy</span> finds the exact least-squares line in one step (<span class="m">np.linalg.lstsq</span>).</p>
<p><b>MSE gradients:</b> <span class="m">∂L/∂w = (2/n) ∑ eᵢxᵢ</span> and <span class="m">∂L/∂b = (2/n) ∑ eᵢ</span>, where <span class="m">eᵢ = w·xᵢ + b − yᵢ</span>.</p>
<p><b>Gradient descent:</b> repeat <span class="m">w ← w − η·(∂L/∂w)</span>, <span class="m">b ← b − η·(∂L/∂b)</span>. Too small η is slow; too large η diverges.</p>
<p>Next: 7.3 — why fitting the training points too tightly can ruin predictions on new data, and how regularization prevents it.</p>`,
    },
  ],
};
