/* Lesson 7.4 — Logistic regression and decision boundaries. All numbers verified in Python (seeds 0, 1, 2). */
export default {
  id: 'ml-7-4-logistic-regression',
  title: 'Logistic regression and decision boundaries',
  minutes: 30,
  seo: {
    description: 'Learn logistic regression from scratch: sigmoid probabilities, binary cross-entropy loss, its gradient, linear decision boundaries and where lines fail.',
    teaches: ['Sigmoid function', 'Binary cross-entropy (log loss)', 'Logistic regression gradient', 'Linear decision boundaries and XOR failure'],
  },
  summary: 'Logistic regression predicts yes/no probabilities by squashing a linear score through the sigmoid curve. It draws a straight decision boundary — which separates clean clusters effortlessly, but fails on curved shapes like circles and XOR.',
  objectives: [
    'compute probabilities using the sigmoid function σ(z)',
    'decide which side of a linear decision boundary w·x + b = 0 a point falls on',
    'explain binary cross-entropy (log loss) and why its gradient matches the error-times-input pattern',
    'train logistic regression in NumPy and recognize datasets a straight line cannot separate',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From numbers to probabilities: the sigmoid</h2>
<p>In classification, each label is a category — here <span class="m">y = 0</span> or <span class="m">y = 1</span> (not spam vs spam, healthy vs sick). A plain linear score <span class="m">z = w·x + b</span> can be any number from <span class="m">−∞</span> to <span class="m">+∞</span>, so it is not a probability.</p>
<p><b>Logistic regression</b> passes the score <span class="m">z</span> through the <b>sigmoid</b> function <span class="m">σ(z)</span>, which smoothly squashes every real number into the range <span class="m">(0, 1)</span>:</p>`,
    },
    {
      type: 'math',
      formula: 'p = σ(z) = 1 / (1 + e^(−z)), &nbsp;&nbsp; where z = w·x + b',
      caption: 'the logistic regression model',
      explain: [
        ['z = w·x + b', 'the raw linear score (also called the <b>logit</b>)'],
        ['e^(−z)', 'exponential function (e ≈ 2.7183)'],
        ['σ(z)', 'probability that y = 1: always strictly between 0 and 1'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Check a few concrete values: <span class="m">σ(0) = 1 / (1 + 1) = <b>0.5</b></span>. When <span class="m">z = 2</span>, <span class="m">σ(2) ≈ <b>0.8808</b></span>; when <span class="m">z = 4</span>, <span class="m">σ(4) ≈ <b>0.9820</b></span>. Flip the sign and the probability flips around 0.5: <span class="m">σ(−2) ≈ <b>0.1192</b></span> and <span class="m">σ(−4) ≈ <b>0.0180</b></span>.</p>`,
    },
    {
      type: 'practice',
      generator: 'sigmoid-value',
      count: 4,
      intro: 'Plug e^(−z) into 1 / (1 + e^(−z)). Positive z always gives p > 0.5; negative z gives p < 0.5.',
    },
    {
      type: 'text',
      html: `
<h2>The linear decision boundary</h2>
<p>To turn a probability into a hard class prediction, we predict <b>Class 1</b> whenever <span class="m">p > 0.5</span> and <b>Class 0</b> whenever <span class="m">p &lt; 0.5</span>. Because <span class="m">σ(z) = 0.5</span> happens at <span class="m">z = 0</span>, the dividing line between the two classes is simply:</p>
<p class="m">w₁x₁ + w₂x₂ + b = 0</p>
<p>That is the equation of a straight line (from 1.4). In 3 dimensions it is a flat plane; in <span class="m">n</span> dimensions a flat hyperplane. Logistic regression can tilt and slide that line anywhere, but it can <b>never bend it</b>.</p>`,
    },
    {
      type: 'practice',
      generator: 'logistic-predict',
      count: 4,
      intro: 'Compute z = w·x + b. You do not even need e^(−z) to know which side of p = 0.5 a point lies on.',
    },
    {
      type: 'text',
      html: `
<h2>Binary cross-entropy (log loss) and its gradient</h2>
<p>Instead of MSE, classifiers use <b>binary cross-entropy</b> (also called <b>log loss</b>, from 6.4). For one example with true label <span class="m">y ∈ {0, 1}</span> and predicted probability <span class="m">p</span>:</p>
<ul>
  <li>If <span class="m">y = 1</span>, the loss is <span class="m">−ln(p)</span>. Predict <span class="m">p = 0.9</span> and the loss is tiny (<b>0.1054</b>). Predict <span class="m">p = 0.5</span> (coin flip) and it is <b>0.6931</b>. Predict confidently wrong (<span class="m">p = 0.01</span>) and the loss spikes to <b>4.6052</b>.</li>
  <li>If <span class="m">y = 0</span>, the loss is <span class="m">−ln(1 − p)</span> — the exact mirror image.</li>
</ul>
<p>Both cases fit into one formula averaged over all <span class="m">n</span> examples:</p>`,
    },
    {
      type: 'math',
      formula: 'L = −(1 / n) · ∑ [ yᵢ ln(pᵢ) + (1 − yᵢ) ln(1 − pᵢ) ]',
      caption: 'binary cross-entropy (log loss)',
      explain: [
        ['yᵢ', 'true label, either 0 or 1 (so only one of the two terms is active per example)'],
        ['pᵢ = σ(w·xᵢ + b)', 'predicted probability for Class 1'],
        ['ln', 'natural logarithm'],
      ],
    },
    {
      type: 'math',
      formula: '∂L/∂w = (1 / n) · Xᵀ(p − y) &nbsp;&nbsp;&nbsp; ∂L/∂b = (1 / n) · ∑ (pᵢ − yᵢ)',
      caption: 'gradients of binary cross-entropy',
      explain: [
        ['p − y', 'vector of prediction errors (between −1 and +1)'],
        ['Xᵀ(p − y)', 'exact same error-times-input shape as linear regression — the sigmoid derivative cancels the log denominator'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Watch a straight boundary succeed — and fail</h2>
<p>Train logistic regression live below. On <b>Two blobs</b>, a single straight line reaches <b>100%</b> accuracy quickly. Now switch the dataset to <b>Circles</b> or <b>XOR</b> and run again: the log loss stays stuck near <b>0.69</b> (coin-flip <span class="m">ln 2</span>) and accuracy hovers around <b>50–56%</b>. No straight line in the universe can put the inner ring or opposite corners on one side.</p>`,
    },
    {
      type: 'widget',
      name: 'classifier-playground',
      config: {
        dataset: 'blobs',
        model: 'logistic',
        allowModel: false,
        allowDataset: true,
        lr: 0.4,
        height: 470,
        alt: 'Interactive 2-D logistic regression playground showing data points, a live probability heatmap, a straight p = 0.5 decision boundary, log loss, and accuracy.',
      },
      caption: 'Press Run on Two blobs to watch the white boundary line rotate into place (100% accuracy). Then switch Dataset to Circles and XOR and press Run: watch the straight boundary struggle near 50–56% accuracy.',
    },
    {
      type: 'ai',
      html: `
<p>Logistic regression is literally a <b>single artificial neuron</b> with a sigmoid activation. It is still widely used for click prediction, fraud scoring and medical risk models because it is fast and calibrated — and inside large neural networks, the exact same sigmoid head sits at the end of binary classifiers and reward models.</p>`,
    },
    {
      type: 'code',
      title: 'Train logistic regression in NumPy',
      intro: `<p>Train logistic regression on 200 points from two 2-D clusters (seed 0) and watch the log loss drop live.</p>
<p><b>Task:</b> complete <span class="m">dw</span> and <span class="m">db</span> inside the loop using <span class="m">diff = p - y</span> (<span class="m">dw = X.T @ diff / len(y)</span> and <span class="m">db = np.mean(diff)</span>). Run it: log loss should drop from 0.693 to about <b>0.111</b> and accuracy should reach <b>96.0%</b>.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
n = 100
X0 = rng.normal([-1.5, -1.0], 1.0, size=(n, 2))
X1 = rng.normal([1.5, 1.0], 1.0, size=(n, 2))
X = np.vstack([X0, X1])
y = np.concatenate([np.zeros(n), np.ones(n)])

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-z))

w = np.zeros(2)
b = 0.0
lr = 0.1

for step in range(800):
    p = sigmoid(X @ w + b)
    loss = float(-np.mean(y * np.log(p + 1e-12) + (1 - y) * np.log(1 - p + 1e-12)))
    if step % 20 == 0:
        log_metric("log_loss", step, loss)
    diff = p - y
    # TODO: replace zeros with the real cross-entropy gradients
    dw = np.zeros_like(w)
    db = 0.0
    w -= lr * dw
    b -= lr * db

preds = (sigmoid(X @ w + b) >= 0.5).astype(float)
acc = float(np.mean(preds == y))
print(f"w = ({w[0]:.3f}, {w[1]:.3f}), b = {b:.3f}")
print(f"final log loss = {loss:.4f}, accuracy = {acc * 100:.1f}%")

scatter(X0[:, 0], X0[:, 1], label="class 0")
scatter(X1[:, 0], X1[:, 1], label="class 1")
xs = np.linspace(-4, 4, 40)
if abs(w[1]) > 1e-6:
    plot(xs, -(w[0] * xs + b) / w[1], label="boundary")
`,
      check: `import numpy as _np
assert acc >= 0.94, f"Accuracy is {acc*100:.1f}% (expected ≥ 94%). Set dw = X.T @ diff / len(y) and db = np.mean(diff)."
assert loss < 0.15, f"Log loss is {loss:.4f} (expected < 0.15)."
assert abs(w[0] - 2.593) < 0.05 and abs(w[1] - 1.489) < 0.05, "Weights do not match the expected gradient descent solution."
print(f"Correct: logistic regression converged to {acc*100:.1f}% accuracy (loss {loss:.4f}).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'If a logistic regression model computes score <span class="m">z = w·x + b = 0</span>, what probability <span class="m">p = σ(z)</span> does it output?',
          options: ['0', '0.5', '1', 'It depends on the weights w'],
          answer: 1,
          why: 'σ(0) = 1 / (1 + e⁰) = 1 / 2 = 0.5, which is exactly the decision boundary between Class 0 and Class 1.',
        },
        {
          q: 'A binary classifier predicts <span class="m">p = 0.01</span> when the true label is <span class="m">y = 1</span>. Compared to predicting <span class="m">p = 0.5</span>, how does log loss treat this?',
          options: [
            'Log loss is smaller because 0.01 is close to 0',
            'Both get the same loss because both are wrong',
            'Log loss is much larger (4.61 vs 0.69) because being confidently wrong is penalized steeply',
            'Log loss becomes negative',
          ],
          answer: 2,
          why: '−ln(0.01) ≈ 4.605 whereas −ln(0.5) ≈ 0.693. Cross-entropy punishes confident mistakes sharply.',
        },
        {
          q: 'What shape is the decision boundary of logistic regression on 2-D inputs <span class="m">(x₁, x₂)</span>?',
          options: [
            'A circle',
            'A parabola',
            'Always a straight line (w₁x₁ + w₂x₂ + b = 0)',
            'Any curved shape',
          ],
          answer: 2,
          why: 'The boundary is where σ(w₁x₁ + w₂x₂ + b) = 0.5, which is the linear equation w₁x₁ + w₂x₂ + b = 0.',
        },
        {
          q: 'Why does logistic regression fail on the XOR and concentric-circles datasets?',
          options: [
            'Because the sigmoid function cannot output numbers near 0 or 1',
            'Because no single straight line can separate the two classes',
            'Because gradient descent does not work on log loss',
            'Because 2-D datasets need at least 10 classes',
          ],
          answer: 1,
          why: 'Logistic regression only cuts the plane with one straight line. Separating an inner ring from an outer ring, or opposite corners of XOR, requires a non-linear boundary.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Sigmoid:</b> <span class="m">σ(z) = 1 / (1 + e^(−z))</span> maps any linear score <span class="m">z = w·x + b</span> into a probability in <span class="m">(0, 1)</span>.</p>
<p><b>Decision boundary:</b> <span class="m">w·x + b = 0</span> is always a straight line (or flat hyperplane).</p>
<p><b>Log loss &amp; gradient:</b> <span class="m">∂L/∂w = (1/n) Xᵀ(p − y)</span> and <span class="m">∂L/∂b = (1/n) ∑(pᵢ − yᵢ)</span>.</p>
<p>Next: 7.5 — stacking neurons with non-linear activations so a network can bend boundaries and solve XOR and circles.</p>`,
    },
  ],
};
