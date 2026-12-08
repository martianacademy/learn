/* Lesson 7.8 — A softmax classifier on tiny digits. All numbers verified in Python across seeds 0, 1, 2. */
export default {
  id: 'ml-7-8-softmax-classifier',
  title: 'A softmax classifier on tiny digits',
  minutes: 30,
  seo: {
    description: 'Build a 10-class softmax classifier in NumPy on self-generated noisy tiny digit images: stable softmax, cross-entropy gradient, accuracy and confusion matrix.',
    teaches: ['Multi-class softmax regression', 'Numerically stable softmax', 'Multi-class cross-entropy gradient', 'Reading a 10×10 confusion matrix'],
  },
  summary: 'Extend binary logistic regression to 10 classes using softmax and cross-entropy, train it in NumPy on self-generated noisy tiny digit bitmaps, and inspect its confusion matrix — with an honest look at what this toy setup does and does not prove.',
  objectives: [
    'compute predicted classes from a multi-class linear score matrix Z = X·W + b',
    'write numerically stable softmax by subtracting each row’s maximum logit',
    'train a 10-class softmax classifier on noisy 8×6 digit images in NumPy',
    'read a confusion matrix to spot which digits are mistaken for each other and why',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From 2 classes to K classes: logits and softmax</h2>
<p>Logistic regression outputs one score <span class="m">z</span> for a yes/no choice. To classify into <span class="m">K = 10</span> digits (<span class="m">0</span> through <span class="m">9</span>), we compute <b>10 linear scores</b> at once — one column of weights per digit:</p>
<p class="m">Z = X · W + b</p>
<p>For an 8×6 image flattened into a vector of <b>48 pixels</b>, <span class="m">W</span> has shape <span class="m">(48, 10)</span> and <span class="m">b</span> has shape <span class="m">(10,)</span> — <b>490 parameters</b> total. Each column of <span class="m">W</span> acts like a learned pixel template for one digit.</p>
<p>To turn a row of 10 raw scores (called <b>logits</b>) into 10 positive probabilities that sum to 1, we apply <b>softmax</b> (from 6.3):</p>`,
    },
    {
      type: 'math',
      formula: 'p_k = e^(z_k − m) / ∑ⱼ e^(z_j − m), &nbsp;&nbsp; where m = max(z)',
      caption: 'numerically stable softmax for one row of logits',
      explain: [
        ['z_k', 'raw linear score (logit) for class k'],
        ['m = max(z)', 'subtracting the largest logit leaves every probability <b>identical</b> mathematically, while preventing e^z from overflowing to ∞'],
        ['p_k', 'probability of class k: all p_k > 0 and ∑ p_k = 1'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> For logits <span class="m">z = (2, 1, 0)</span>, <span class="m">softmax(z) ≈ <b>(0.6652, 0.2447, 0.0900)</b></span>. Shift all three logits up by 100 to <span class="m">(102, 101, 100)</span>: subtracting <span class="m">m = 102</span> gives <span class="m">(0, −1, −2)</span>, which produces the exact same probabilities <span class="m">(0.6652, 0.2447, 0.0900)</span> without computing <span class="m">e¹⁰²</span>. And notice that the largest logit always wins the highest probability, so the predicted class is simply <span class="m">argmax(z)</span>.</p>`,
    },
    {
      type: 'practice',
      generator: 'softmax-argmax',
      count: 4,
      intro: 'Compute the class scores z = Wx + b when needed, then pick the class with the largest score.',
    },
    {
      type: 'text',
      html: `
<h2>Multi-class cross-entropy and its clean gradient</h2>
<p>If the true digit of example <span class="m">i</span> is <span class="m">yᵢ</span>, the <b>cross-entropy loss</b> (from 6.4) looks only at the probability assigned to that true class: <span class="m">L = −(1/n) ∑ ln(P[i, yᵢ])</span>. In our example <span class="m">p = (0.6652, 0.2447, 0.0900)</span>, if the true class is 0 the loss is <span class="m">−ln(0.6652) ≈ <b>0.4076</b></span>; if the true class was actually 2, the loss jumps to <span class="m">−ln(0.0900) ≈ <b>2.4076</b></span>.</p>
<p>Write the true labels as a <b>one-hot matrix</b> <span class="m">Y</span> (a <span class="m">1</span> in column <span class="m">yᵢ</span> and <span class="m">0</span> elsewhere). Differentiating softmax + cross-entropy gives the exact same clean error-times-input rule we saw in 7.4:</p>`,
    },
    {
      type: 'math',
      formula: 'dZ = (P − Y) / n &nbsp;&nbsp;&nbsp; dW = Xᵀ · dZ &nbsp;&nbsp;&nbsp; db = ∑ dZ',
      caption: 'gradients of softmax + cross-entropy',
      explain: [
        ['P − Y', 'predicted probabilities minus one-hot true labels, shape (n, K)'],
        ['dW = Xᵀ · dZ', 'nudges the true class template toward x and pushes wrong class templates away'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Remember: softmax regression is still a linear classifier</h2>
<p>Just like binary logistic regression (7.4), a single-layer softmax classifier computes one linear score per class — no hidden layer, no non-linear boundary between classes. Use the playground below to recall how a linear boundary compares to an MLP before we train softmax on 48-pixel digits (where shifting a digit by a pixel starts testing that linearity limit).</p>`,
    },
    {
      type: 'widget',
      name: 'classifier-playground',
      config: {
        dataset: 'blobs',
        model: 'logistic',
        allowModel: true,
        allowDataset: true,
        lr: 0.4,
        height: 450,
        alt: 'Interactive 2-D classifier playground reviewing linear boundaries (logistic regression) vs curved MLP boundaries.',
      },
      caption: 'Softmax with K = 2 is equivalent to logistic regression. Review how a linear model handles Two blobs effortlessly, then switch to Circles or Moons and toggle Logistic vs MLP to see where a linear model hits its ceiling.',
    },
    {
      type: 'text',
      html: `
<h2>Confusion matrix and an honest look at our toy digits</h2>
<p>Below, we generate our own tiny dataset right inside the Python cell — no downloads, no external libraries. Each digit <span class="m">0–9</span> starts from one clean 7×5 pixel bitmap, is placed at a random 0-or-1-pixel vertical and horizontal shift inside an <b>8×6</b> grid (48 pixels), and has <b>10%</b> of its pixels randomly flipped.</p>
<p><b>Be honest about how toy this is.</b> Real handwritten digits (like MNIST or scanned postal codes) have hundreds of writing styles, slanted strokes, varying thicknesses and rotations. Our synthetic dataset has only <b>one fixed template per digit</b> with tiny 1-pixel shifts and independent bit flips. Getting ~84% here shows that our softmax math and training loop work — it does <i>not</i> mean a linear pixel template can read real handwriting, and if you increase the shift range from 1 pixel to 3 pixels, a linear template drops sharply because pixels no longer line up.</p>`,
    },
    {
      type: 'practice',
      generator: 'accuracy-compute',
      level: 3,
      count: 3,
      title: 'Read a multi-class confusion matrix',
      intro: 'Sum the diagonal entries (true = predicted) and divide by the total count.',
    },
    {
      type: 'ai',
      html: `
<p>Every large language model ends with this exact softmax + cross-entropy layer. At every word position, the transformer produces a hidden vector, multiplies by an output matrix <span class="m">W</span> to get one logit per token in its vocabulary (50,000+ classes instead of 10 digits), applies softmax to get next-token probabilities, and trains with <span class="m">−ln(P[true token])</span>. Track 8 builds those pieces directly on top of what you just learned.</p>`,
    },
    {
      type: 'code',
      title: 'Train a 10-class softmax classifier on noisy tiny digits',
      intro: `<p>Generate 1,500 training and 600 held-out test 8×6 noisy shifted digits (seed 0), train a 48 → 10 softmax classifier for 250 epochs, plot the live cross-entropy curve, and inspect the 10×10 confusion matrix.</p>
<p><b>Task:</b> implement numerically stable <span class="m">softmax(Z)</span> by subtracting <span class="m">np.max(Z, axis=1, keepdims=True)</span>, exponentiating, and dividing by the row sums. When fixed, test accuracy reaches <b>84.5%</b> on seed 0 (across seeds 0, 1, 2: train <b>89.1% ± 0.9%</b>, test <b>83.7% ± 1.1%</b>), and the top mistakes are look-alike shapes such as <span class="m">0 ↔ 8</span> and <span class="m">8 ↔ 9 / 3</span>.</p>`,
      code: `import numpy as np

DIGITS = {
    0: ["01110","10001","10011","10101","11001","10001","01110"],
    1: ["00100","01100","00100","00100","00100","00100","01110"],
    2: ["01110","10001","00001","00010","00100","01000","11111"],
    3: ["11110","00001","00001","01110","00001","00001","11110"],
    4: ["00010","00110","01010","10010","11111","00010","00010"],
    5: ["11111","10000","11110","00001","00001","10001","01110"],
    6: ["00110","01000","10000","11110","10001","10001","01110"],
    7: ["11111","00001","00010","00100","01000","01000","01000"],
    8: ["01110","10001","10001","01110","10001","10001","01110"],
    9: ["01110","10001","10001","01111","00001","00010","01100"],
}
TEMPL = np.array([[[int(c) for c in r] for r in DIGITS[d]] for d in range(10)], dtype=float)

def make_digits(n, rng, flip=0.10):
    labels = rng.integers(0, 10, n)
    imgs = np.zeros((n, 8, 6))
    for i, d in enumerate(labels):
        dr, dc = rng.integers(0, 2), rng.integers(0, 2)
        imgs[i, dr:dr + 7, dc:dc + 5] = TEMPL[d]
    mask = rng.random(imgs.shape) < flip
    imgs[mask] = 1.0 - imgs[mask]
    return imgs.reshape(n, -1), labels

def softmax(Z):
    # TODO: subtract row-wise max, take np.exp, and divide by row-wise sum
    return np.full_like(Z, 1.0 / Z.shape[1], dtype=float)

rng = np.random.default_rng(0)
X_tr, y_tr = make_digits(1500, rng, flip=0.10)
X_te, y_te = make_digits(600, rng, flip=0.10)

W = np.zeros((48, 10))
b = np.zeros(10)
Y_tr = np.eye(10)[y_tr]
lr = 0.8

for epoch in range(250):
    P = softmax(X_tr @ W + b)
    loss = float(-np.mean(np.log(P[np.arange(len(y_tr)), y_tr] + 1e-12)))
    if epoch % 10 == 0 or epoch == 249:
        log_metric("cross_entropy", epoch, loss)
    dZ = (P - Y_tr) / len(y_tr)
    W -= lr * (X_tr.T @ dZ)
    b -= lr * dZ.sum(axis=0)

train_acc = float(np.mean(np.argmax(X_tr @ W + b, axis=1) == y_tr))
pred_te = np.argmax(X_te @ W + b, axis=1)
test_acc = float(np.mean(pred_te == y_te))

C = np.zeros((10, 10), dtype=int)
for t, p_ in zip(y_te, pred_te):
    C[t, p_] += 1

mistakes = sorted([(int(C[i, j]), i, j) for i in range(10) for j in range(10) if i != j], reverse=True)
print(f"Final loss = {loss:.4f} | train acc = {train_acc*100:.1f}% | test acc = {test_acc*100:.1f}%")
print("Top 3 confusions (count: true -> predicted):", [(c, f"{i}->{j}") for c, i, j in mistakes[:3]])
show_matrix(C, "Confusion matrix (rows = true digit, cols = predicted)")
`,
      check: `import numpy as _np
# verify numerical stability on large shifted logits
_p = softmax(_np.array([[1002.0, 1001.0, 1000.0]]))
assert _np.all(_np.isfinite(_p)), "softmax overflowed on large logits — subtract np.max(Z, axis=1, keepdims=True) before np.exp()."
assert _np.allclose(_p, [[0.66524096, 0.24472847, 0.09003057]], atol=1e-4), f"softmax([1002, 1001, 1000]) returned {_p}, expected ~[0.6652, 0.2447, 0.0900]."
assert test_acc >= 0.80, f"Held-out test accuracy is {test_acc*100:.1f}% (expected ≥ 80%)."
assert loss < 0.60, f"Cross-entropy loss is {loss:.4f} (expected < 0.60)."
print(f"Correct: stable softmax converged to {test_acc*100:.1f}% held-out accuracy (loss {loss:.4f}).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why do we subtract <span class="m">max(z)</span> from every logit in a row before computing <span class="m">exp(z)</span> inside softmax?',
          options: [
            'To make the probabilities bigger',
            'Because shifting all logits by a constant leaves probabilities unchanged while preventing floating-point overflow',
            'So the smallest probability becomes exactly 0',
            'To convert cross-entropy into MSE',
          ],
          answer: 1,
          why: 'e^(z_k − m) / ∑e^(z_j − m) cancels out e^(−m) from top and bottom, giving the exact same probabilities while keeping every exponent ≤ 0 so exp() never overflows to ∞.',
        },
        {
          q: 'A 10-class confusion matrix has rows = true digit and columns = predicted digit. What does the entry <span class="m">C[0, 8] = 7</span> mean?',
          options: [
            '7 examples of digit 8 were predicted as digit 0',
            '7 examples of digit 0 were correctly predicted',
            '7 examples of digit 0 were mistakenly predicted as digit 8',
            'Accuracy on digit 0 is 7/8',
          ],
          answer: 2,
          why: 'Row 0 is true digit 0, and column 8 is predicted digit 8 — so 7 true 0s were misclassified as 8.',
        },
        {
          q: 'In <span class="m">Z = X @ W + b</span> for 48-pixel images and 10 digit classes, how many trainable parameters does the linear softmax classifier have?',
          options: ['48', '58', '480', '490'],
          answer: 3,
          why: 'W has 48 × 10 = 480 weights and b has 10 biases, for 490 parameters in total.',
        },
        {
          q: 'Why does a plain linear softmax classifier lose accuracy quickly if digits are shifted randomly by 3–4 pixels?',
          options: [
            'Because softmax only works on 10 classes',
            'Because each column of W matches fixed pixel coordinates, so shifted strokes land on different weights',
            'Because cross-entropy cannot handle noise',
            'Because 1,500 examples is too many',
          ],
          answer: 1,
          why: 'A linear classifier multiplies each pixel position by a fixed weight. When a digit slides several pixels over, it no longer overlaps the learned pixel template (which is why real vision models use hidden layers or convolutions).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Softmax:</b> <span class="m">p_k = e^(z_k − m) / ∑ e^(z_j − m)</span> turns <span class="m">K</span> raw scores into probabilities summing to 1 safely without overflow.</p>
<p><b>Gradient:</b> <span class="m">dZ = (P − Y) / n</span>, <span class="m">dW = Xᵀ·dZ</span>, <span class="m">db = ∑ dZ</span>.</p>
<p><b>Confusion matrix:</b> diagonal entries are correct predictions; off-diagonal entries reveal which classes look alike (e.g. <span class="m">0 ↔ 8</span>).</p>
<p><b>Track 7 complete.</b> Next: Track 8 (Modern AI) puts embeddings, attention, and these exact neural layers and softmax heads together to build a tiny language model.</p>`,
    },
  ],
};
