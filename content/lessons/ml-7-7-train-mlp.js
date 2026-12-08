/* Lesson 7.7 — Train an MLP in the browser. All numbers verified in Python across seeds 0, 1, 2. */
export default {
  id: 'ml-7-7-train-mlp',
  title: 'Train an MLP in the browser',
  minutes: 30,
  seo: {
    description: 'Build a complete mini-batch neural network training loop in NumPy: epochs, symmetry-breaking initialization, live loss curves, and test accuracy on circles.',
    teaches: ['Mini-batch gradient descent and epochs', 'Why random initialization breaks symmetry', 'Training a 2-layer MLP from scratch in NumPy', 'Measuring train vs test accuracy'],
  },
  summary: 'Put forward pass, backpropagation, mini-batches and random initialization together into one clean training loop — and train a real neural network from scratch in NumPy right in your browser.',
  objectives: [
    'explain epochs, mini-batches and why shuffling training data helps',
    'explain why initializing all neural network weights to zero fails',
    'compute classification accuracy from predictions or a confusion table',
    'train a 2-layer MLP on concentric circles in NumPy and compare tanh vs linear accuracy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Epochs, mini-batches and shuffling</h2>
<p>In 7.2 and 7.4 we fed the entire dataset into every gradient step (called <b>full-batch gradient descent</b>). On 200 points that is instant, but on 1,000,000 examples waiting to process every single example before taking one step is painfully slow.</p>
<p>Instead, real training uses <b>mini-batch gradient descent</b>:</p>
<ol>
  <li><b>Shuffle</b> the training examples at the start of each full pass — one full pass is called an <b>epoch</b>.</li>
  <li>Slice the shuffled data into small chunks (<b>mini-batches</b>, e.g. 32 examples each).</li>
  <li>For each mini-batch: run forward → compute loss → run backprop → update every weight and bias.</li>
</ol>
<p>With 400 training examples and batch size 32, a single epoch performs <b>13 weight updates</b> instead of 1 — converging much faster while keeping gradient estimates smooth enough to follow downhill.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Why you cannot initialize an MLP to all zeros</h2>
<p>In linear and logistic regression, starting at <span class="m">w = 0, b = 0</span> worked fine. In a multi-layer neural network, starting with <span class="m">W₁ = 0</span> and <span class="m">W₂ = 0</span> causes a hidden disaster called <b>symmetry</b>.</p>
<p>If every hidden neuron starts with the exact same zero weights, every hidden neuron computes the exact same output, receives the exact same gradient, and makes the exact same update forever — 16 hidden neurons act like 1 neuron. Starting with <b>small random weights</b> (for example Gaussian with standard deviation <span class="m">1 / √n_in</span>) breaks symmetry so each neuron specializes on a different piece of the boundary.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Experiment before coding</h2>
<p>Explore how hidden width, activation (<span class="m">ReLU</span> vs <span class="m">tanh</span>) and learning rate affect convergence on non-linear 2-D datasets below.</p>`,
    },
    {
      type: 'widget',
      name: 'classifier-playground',
      config: {
        dataset: 'moons',
        model: 'mlp',
        hidden: 8,
        activation: 'relu',
        allowModel: true,
        allowDataset: true,
        lr: 0.4,
        height: 480,
        alt: 'Interactive MLP classifier playground on Moons, Circles, XOR and Two blobs with live training, ReLU/tanh switch, hidden width buttons, accuracy and loss.',
      },
      caption: 'Press Run on Moons with 8 ReLU neurons (reaches ~96% accuracy with piecewise-linear bends). Switch Activation to tanh to compare smooth curves vs sharp hinges, and try Circles and XOR too.',
    },
    {
      type: 'text',
      html: `
<h2>Measuring success: classification accuracy</h2>
<p>Loss guides training because it is smooth, but humans also want to know what fraction of held-out examples the model classified correctly: <b>accuracy = (correct predictions) / (total examples)</b>. For binary classification, we can also group all predictions into a 2×2 <b>confusion matrix</b> (true class as rows, predicted class as columns): correct answers sit on the main diagonal.</p>`,
    },
    {
      type: 'practice',
      generator: 'accuracy-compute',
      count: 4,
      intro: 'Divide the number of matches (or the diagonal sum of a confusion matrix) by the total number of examples.',
    },
    {
      type: 'practice',
      generator: 'layer-param-count',
      level: 2,
      count: 3,
      title: 'Count MLP parameters',
      intro: 'Check how many weights and biases a 2-layer MLP has before training one.',
    },
    {
      type: 'ai',
      html: `
<p>Whether you train a 65-parameter MLP on 2-D circles or a multi-billion-parameter language model on trillions of tokens, the outer training loop has the exact same five steps: <b>sample mini-batch → forward → loss → backward → parameter update</b>. Modern optimizers like AdamW still plug into the exact same gradients you are computing here.</p>`,
    },
    {
      type: 'code',
      title: 'Train a 2-layer MLP on concentric circles in NumPy',
      intro: `<p>Generate 600 points on two concentric circles (400 train, 200 test, seed 0) and train a <span class="m">2 → 16 → 1</span> <span class="m">tanh</span> MLP with mini-batches of 32 for 100 epochs.</p>
<p><b>Task:</b> fill in the four gradient descent update lines inside the mini-batch loop (<span class="m">W1 -= lr * dW1</span>, <span class="m">b1 -= lr * db1</span>, <span class="m">W2 -= lr * dW2</span>, <span class="m">b2 -= lr * db2</span>). Across seeds 0, 1 and 2, this reaches <b>99.0% ± 0.0%</b> test accuracy — try changing <span class="m">np.tanh(z1)</span> to linear <span class="m">z1</span> afterward to watch test accuracy collapse to ~51–58%.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)

def make_circles(n, noise=0.10):
    y = rng.integers(0, 2, n)
    r = np.where(y == 1, 0.5, 1.0) + rng.normal(0, noise, n)
    a = rng.uniform(0, 2 * np.pi, n)
    return np.column_stack([r * np.cos(a), r * np.sin(a)]), y.astype(float)

X, y = make_circles(600)
X_tr, y_tr = X[:400], y[:400]
X_te, y_te = X[400:], y[400:]

H = 16
W1 = rng.normal(0, 1.0, (2, H))
b1 = np.zeros(H)
W2 = rng.normal(0, 1.0 / np.sqrt(H), (H, 1))
b2 = np.zeros(1)

sigmoid = lambda z: 1.0 / (1.0 + np.exp(-z))
lr, batch_size = 0.5, 32

for epoch in range(100):
    perm = rng.permutation(len(X_tr))
    for s in range(0, len(X_tr), batch_size):
        j = perm[s:s + batch_size]
        xb, yb = X_tr[j], y_tr[j].reshape(-1, 1)
        # Forward
        z1 = xb @ W1 + b1
        h = np.tanh(z1)
        p = sigmoid(h @ W2 + b2)
        # Backward
        dz2 = (p - yb) / len(xb)
        dW2 = h.T @ dz2
        db2 = dz2.sum(axis=0)
        dz1 = (dz2 @ W2.T) * (1.0 - h ** 2)
        dW1 = xb.T @ dz1
        db1 = dz1.sum(axis=0)
        # TODO: update W1, b1, W2, b2 using lr and the four gradients above
        pass

    if epoch % 5 == 0 or epoch == 99:
        p_tr = sigmoid(np.tanh(X_tr @ W1 + b1) @ W2 + b2).ravel()
        loss = float(-np.mean(y_tr * np.log(p_tr + 1e-12) + (1 - y_tr) * np.log(1 - p_tr + 1e-12)))
        log_metric("train_loss", epoch, loss)

p_tr = sigmoid(np.tanh(X_tr @ W1 + b1) @ W2 + b2).ravel()
p_te = sigmoid(np.tanh(X_te @ W1 + b1) @ W2 + b2).ravel()
train_acc = float(np.mean((p_tr >= 0.5) == y_tr))
test_acc = float(np.mean((p_te >= 0.5) == y_te))
print(f"Final loss = {loss:.4f} | train acc = {train_acc*100:.1f}% | test acc = {test_acc*100:.1f}%")

scatter(X_te[y_te == 0, 0], X_te[y_te == 0, 1], label="outer (class 0)")
scatter(X_te[y_te == 1, 0], X_te[y_te == 1, 1], label="inner (class 1)")
`,
      check: `import numpy as _np
assert test_acc >= 0.90, f"Test accuracy is {test_acc*100:.1f}% (expected ≥ 90%). Replace pass with W1 -= lr * dW1; b1 -= lr * db1; W2 -= lr * dW2; b2 -= lr * db2."
assert loss < 0.15, f"Training loss is {loss:.4f} (expected < 0.15)."
print(f"Correct: your MLP trained from scratch reached {test_acc*100:.1f}% held-out test accuracy (loss {loss:.4f}).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'You have 400 training examples and use a mini-batch size of 40 for 25 epochs. How many weight updates happen in total?',
          options: ['25', '40', '250', '10,000'],
          answer: 2,
          why: '400 / 40 = 10 mini-batches per epoch, and 10 × 25 epochs = 250 updates.',
        },
        {
          q: 'What goes wrong if you initialize all weights <span class="m">W₁</span> and <span class="m">W₂</span> of an MLP to exact zeros?',
          options: [
            'NumPy raises a divide-by-zero error',
            'Every hidden neuron computes the same value and gets the same gradient, so symmetry is never broken',
            'The network overfits immediately on step 1',
            'ReLU outputs negative numbers',
          ],
          answer: 1,
          why: 'Identical weights make every hidden neuron behave identically forever. Random initialization breaks symmetry so different neurons learn different features.',
        },
        {
          q: 'Why do we shuffle the training set before slicing mini-batches at the start of each epoch?',
          options: [
            'To make the dataset larger',
            'So mini-batches contain a mix of classes instead of long runs of only Class 0 followed by only Class 1',
            'Because matrix multiplication requires sorted rows',
            'To change the test labels',
          ],
          answer: 1,
          why: 'If data is ordered by class, a mini-batch of all Class 0 pushes the weights wildly toward predicting 0, then the next batch pushes wildly back. Shuffling keeps each batch representative.',
        },
        {
          q: 'When we replaced <span class="m">np.tanh(z₁)</span> with linear <span class="m">z₁</span> on concentric circles, test accuracy dropped from ~99% to ~54%. Why?',
          options: [
            'Because 100 epochs is not enough for a linear model',
            'Because without a non-linear activation, the 2-layer MLP collapses to a single straight boundary that cannot separate rings',
            'Because mini-batches only work with tanh',
            'Because 16 hidden neurons is too many',
          ],
          answer: 1,
          why: 'No matter how many hidden neurons or epochs you give a linear network, W₁W₂ is still one linear layer, which can only cut the plane with a straight line.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Mini-batch training:</b> each <b>epoch</b> shuffles the training set and runs forward → loss → backprop → update on small batches.</p>
<p><b>Random initialization</b> breaks symmetry so hidden neurons learn distinct features.</p>
<p><b>Measured result (3 seeds):</b> our 65-parameter <span class="m">tanh</span> MLP hits <b>99.0%</b> test accuracy on concentric circles, while removing the activation collapses to <b>54.2% ± 2.9%</b>.</p>
<p>Next: 7.8 — scaling from 2 classes to 10 classes with a softmax classifier on noisy tiny digit images.</p>`,
    },
  ],
};
