/* Lesson 7.6 — Backpropagation from scratch. All numbers verified in Python (gradient check rel err < 1e-10). */
export default {
  id: 'ml-7-6-backprop',
  title: 'Backpropagation from scratch',
  minutes: 35,
  seo: {
    description: 'Derive backpropagation from scratch using the chain rule on a 2-layer neural network, implement the backward pass in NumPy, and run a numerical gradient check.',
    teaches: ['Backpropagation via the chain rule', 'Forward and backward pass for a 2-layer MLP', 'Gradient shapes and transposes', 'Numerical gradient checking'],
  },
  summary: 'Backpropagation is the chain rule run backwards through a network’s computation graph. One forward pass and one backward pass compute exact gradients for every single weight at once — and a numerical check catches bugs in your gradient code.',
  objectives: [
    'trace a forward pass and compute local gradients backwards on a tiny scalar network',
    'write the seven backward-pass equations for a 2-layer tanh + sigmoid network',
    'use parameter shapes to verify matrix transposes in backprop',
    'check analytical gradients against centered finite differences in NumPy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Why we need backpropagation</h2>
<p>To train a neural network with gradient descent, we need the partial derivative of the loss <span class="m">L</span> with respect to <i>every</i> weight and bias. We could nudge one weight by a tiny <span class="m">ε</span>, re-run the whole network, and measure how much <span class="m">L</span> changed — but for a network with 1,000,000 weights that would take 1,000,000 forward passes per training step.</p>
<p><b>Backpropagation</b> computes all 1,000,000 gradients in a <b>single</b> backward sweep by reusing intermediate values from the forward pass and applying the <b>chain rule</b> (from 5.2 and 5.5) layer by layer.</p>
<p>Recall the chain rule in one sentence: if changing <span class="m">a</span> changes <span class="m">b</span> at rate <span class="m">∂b/∂a</span>, and changing <span class="m">b</span> changes <span class="m">L</span> at rate <span class="m">∂L/∂b</span>, then changing <span class="m">a</span> changes <span class="m">L</span> at rate <span class="m">(∂L/∂b)·(∂b/∂a)</span>. Each node simply multiplies the <b>upstream gradient</b> coming from the right by its own <b>local slope</b>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Walk through a tiny scalar chain by hand</h2>
<p>Consider a 1-number-wide network: <span class="m">z₁ = w₁·x + b₁</span>, <span class="m">h = ReLU(z₁)</span>, <span class="m">ŷ = w₂·h</span>, <span class="m">L = (ŷ − y)²</span>. Plug in <span class="m">x = 2, w₁ = 1.5, b₁ = −1, w₂ = 2, y = 5</span>:</p>
<ol>
  <li><b>Forward pass (left → right, saving values):</b> <span class="m">z₁ = 1.5·2 − 1 = <b>2</b></span>, <span class="m">h = ReLU(2) = <b>2</b></span>, <span class="m">ŷ = 2·2 = <b>4</b></span>, <span class="m">L = (4 − 5)² = <b>1</b></span>.</li>
  <li><b>Backward pass (right → left):</b>
    <ul>
      <li>Loss node: <span class="m">∂L/∂ŷ = 2·(ŷ − y) = 2·(4 − 5) = <b>−2</b></span>.</li>
      <li>Second multiply (<span class="m">ŷ = w₂·h</span>): <span class="m">∂L/∂h = (∂L/∂ŷ)·w₂ = (−2)·2 = <b>−4</b></span>.</li>
      <li>ReLU node: since <span class="m">z₁ = 2 > 0</span>, the local slope is <span class="m">1</span>, so <span class="m">∂L/∂z₁ = (−4)·1 = <b>−4</b></span>. (If <span class="m">z₁ &lt; 0</span>, the slope would be <span class="m">0</span>, stopping the gradient completely.)</li>
      <li>First layer (<span class="m">z₁ = w₁·x + b₁</span>): <span class="m">∂L/∂w₁ = (∂L/∂z₁)·x = (−4)·2 = <b>−8</b></span>, and <span class="m">∂L/∂b₁ = <b>−4</b></span>.</li>
    </ul>
  </li>
</ol>
<p>Check that intuition: <span class="m">∂L/∂w₁ = −8</span> means nudging <span class="m">w₁</span> slightly <i>up</i> lowers the loss (raising <span class="m">ŷ</span> from 4 toward 5).</p>`,
    },
    {
      type: 'practice',
      generator: 'backprop-tiny',
      count: 4,
      intro: 'Run the forward pass first, then multiply gradients backwards from L to w₁. Watch the sign of z at ReLU.',
    },
    {
      type: 'text',
      html: `
<h2>Backprop for a 2-layer matrix network</h2>
<p>Now replace single numbers with batches and weight matrices (just like 7.5). Take a 2-layer binary classifier on a batch <span class="m">X</span> of <span class="m">n</span> examples with <span class="m">tanh</span> hidden activation and sigmoid + binary cross-entropy output:</p>
<p class="m">Forward: &nbsp; Z₁ = X·W₁ + b₁ &nbsp;→&nbsp; H = tanh(Z₁) &nbsp;→&nbsp; Z₂ = H·W₂ + b₂ &nbsp;→&nbsp; P = σ(Z₂) &nbsp;→&nbsp; L = BCE(P, y)</p>
<p>Remember two simple derivatives: for sigmoid + binary cross-entropy (from 7.4), <span class="m">∂L/∂Z₂ = (P − y) / n</span>; and for <span class="m">h = tanh(z)</span>, the local slope is <span class="m">1 − h²</span>. Running the chain rule backwards gives seven compact lines:</p>`,
    },
    {
      type: 'math',
      formula: 'dZ₂ = (P − y) / n &nbsp;&nbsp; dW₂ = Hᵀ·dZ₂ &nbsp;&nbsp; db₂ = ∑ dZ₂<br>dH = dZ₂·W₂ᵀ &nbsp;&nbsp; dZ₁ = dH ⊙ (1 − H²) &nbsp;&nbsp; dW₁ = Xᵀ·dZ₁ &nbsp;&nbsp; db₁ = ∑ dZ₁',
      caption: 'the complete backward pass for a 2-layer tanh MLP',
      explain: [
        ['dZ₂', 'shape (n, 1): error signal entering from the loss'],
        ['Hᵀ·dZ₂', 'shape (H, n)·(n, 1) = (H, 1) — matches W₂’s exact shape'],
        ['dZ₂·W₂ᵀ', 'shape (n, 1)·(1, H) = (n, H) — sends the error signal back to hidden layer H'],
        ['⊙ (1 − H²)', 'elementwise multiply by the local derivative of tanh(Z₁)'],
        ['Xᵀ·dZ₁', 'shape (d, n)·(n, H) = (d, H) — matches W₁’s exact shape'],
        ['∑ (over rows)', 'sums across the n examples in the batch to match b₁ and b₂'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Shape sanity rule:</b> the gradient <span class="m">dP</span> always has the <b>exact same shape</b> as the parameter <span class="m">P</span>. Whenever you are unsure which matrix to transpose (from 3.5), check the shapes — only one transpose order makes the dimensions match.</p>`,
    },
    {
      type: 'practice',
      generator: 'matrix-transpose',
      level: 1,
      count: 3,
      title: 'Quick transpose check',
      intro: 'Backprop uses Hᵀ, W₂ᵀ and Xᵀ at every layer. Practice flipping rows and columns cleanly.',
    },
    {
      type: 'text',
      html: `
<h2>Gradient checking: test your backprop for bugs</h2>
<p>Backprop bugs are sneaky — a missing factor of <span class="m">1/n</span> or wrong sign can still make the loss go down slowly while giving bad results. The gold-standard test is a <b>numerical gradient check</b>: nudge one entry <span class="m">θᵢ</span> up and down by <span class="m">ε = 10⁻⁵</span> and compute the centered slope:</p>`,
    },
    {
      type: 'math',
      formula: 'g_num = [ L(θᵢ + ε) − L(θᵢ − ε) ] / (2ε)',
      caption: 'centered finite difference (too slow for training, ideal for testing)',
      explain: [
        ['ε', 'tiny step size, typically 10⁻⁵'],
        ['relative error', 'compare |g_num − g_backprop| / (|g_num| + |g_backprop|): a correct implementation achieves < 10⁻⁷'],
      ],
    },
    {
      type: 'widget',
      name: 'classifier-playground',
      config: {
        dataset: 'circles',
        model: 'mlp',
        hidden: 8,
        activation: 'tanh',
        allowModel: false,
        allowDataset: true,
        lr: 0.4,
        height: 460,
        alt: 'Interactive 2-layer tanh MLP trained by backpropagation on concentric circles, showing the live curved decision boundary, loss curve and accuracy.',
      },
      caption: 'Every step of this Circles classifier executes the exact seven backward-pass equations above. Press Step a few times, then Run, and watch those gradients carve a closed loop around the blue inner circle (reaching 100% accuracy).',
    },
    {
      type: 'ai',
      html: `
<p>Frameworks like PyTorch (<span class="m">loss.backward()</span>) and JAX (<span class="m">jax.grad</span>) automate this exact algorithm — called <b>reverse-mode automatic differentiation</b>. Under the hood, they build the computation graph during the forward pass, cache activations, and multiply local derivatives backwards using the same transposes you are about to code.</p>`,
    },
    {
      type: 'code',
      title: 'Implement backprop and verify with a gradient check',
      intro: `<p>The forward pass and numerical gradient checker are already written for a 2 → 4 → 1 <span class="m">tanh</span> network on 8 points (seed 0).</p>
<p><b>Task:</b> complete the seven gradient lines inside <span class="m">backward(...)</span> using the formulas above. When your gradients are right, every parameter’s relative error drops below <span class="m">10⁻⁹</span> (about <span class="m">5 × 10⁻¹¹</span>).</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(8, 2))
y = (X[:, 0] * X[:, 1] > 0).astype(float).reshape(-1, 1)

W1 = rng.normal(0, 0.8, (2, 4))
b1 = np.zeros(4)
W2 = rng.normal(0, 0.8, (4, 1))
b2 = np.zeros(1)

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-z))

def forward(W1, b1, W2, b2):
    z1 = X @ W1 + b1
    h = np.tanh(z1)
    z2 = h @ W2 + b2
    p = sigmoid(z2)
    loss = float(-np.mean(y * np.log(p + 1e-12) + (1 - y) * np.log(1 - p + 1e-12)))
    return loss, (z1, h, z2, p)

def backward(cache, W2):
    z1, h, z2, p = cache
    n = len(X)
    # TODO: replace the zero placeholders with the 6 backprop formulas
    dz2 = np.zeros_like(p)
    dW2 = np.zeros_like(W2)
    db2 = np.zeros_like(b2)
    dh  = np.zeros_like(h)
    dz1 = np.zeros_like(z1)
    dW1 = np.zeros_like(W1)
    db1 = np.zeros_like(b1)
    return dW1, db1, dW2, db2

loss, cache = forward(W1, b1, W2, b2)
dW1, db1, dW2, db2 = backward(cache, W2)

def numerical_grad(param, eps=1e-5):
    G = np.zeros_like(param)
    for idx in np.ndindex(param.shape):
        old = param[idx]
        param[idx] = old + eps
        lp = forward(W1, b1, W2, b2)[0]
        param[idx] = old - eps
        lm = forward(W1, b1, W2, b2)[0]
        param[idx] = old
        G[idx] = (lp - lm) / (2 * eps)
    return G

print(f"Forward loss = {loss:.4f}")
max_rel = 0.0
for name, P, G in [("W1", W1, dW1), ("b1", b1, db1), ("W2", W2, dW2), ("b2", b2, db2)]:
    N = numerical_grad(P)
    rel = float(np.max(np.abs(N - G)) / max(1e-12, np.max(np.abs(N)) + np.max(np.abs(G))))
    max_rel = max(max_rel, rel)
    print(f"  {name}: max relative error = {rel:.2e}")

show_matrix(dW1, "Analytical dW1")
`,
      check: `import numpy as _np
assert dW1.shape == W1.shape and db1.shape == b1.shape and dW2.shape == W2.shape and db2.shape == b2.shape, "Every gradient must match its parameter shape."
assert max_rel < 1e-6, f"Max relative error is {max_rel:.2e} (needs < 1e-6). Check dz2=(p-y)/n, dW2=h.T@dz2, db2=dz2.sum(0), dh=dz2@W2.T, dz1=dh*(1-h**2), dW1=X.T@dz1, db1=dz1.sum(0)."
print(f"Correct: all four analytical gradients match numerical finite differences (max rel err {max_rel:.2e}).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why do we use backpropagation instead of finite differences <span class="m">(L(θ+ε) − L(θ−ε))/(2ε)</span> to train neural networks?',
          options: [
            'Finite differences are always wrong on neural networks',
            'Backprop computes every weight’s gradient in one backward pass, whereas finite differences need two forward passes per weight',
            'Backprop does not use the chain rule',
            'Finite differences only work for ReLU',
          ],
          answer: 1,
          why: 'For M weights, finite differences cost O(M) forward passes per step. Backprop computes all M gradients in O(1) backward pass — millions of times faster on real networks.',
        },
        {
          q: 'In <span class="m">h = ReLU(z)</span>, if a neuron has pre-activation <span class="m">z = −3</span> on a training example, what gradient passes backwards through that neuron?',
          options: [
            'The upstream gradient unchanged',
            'Minus the upstream gradient',
            '0 — ReLU is flat for negative inputs',
            '−3 times the upstream gradient',
          ],
          answer: 2,
          why: 'For z < 0, ReLU(z) = 0 is flat, so its derivative is 0. Multiplying the upstream gradient by 0 gives 0.',
        },
        {
          q: 'A layer computes <span class="m">Z = X @ W + b</span> where <span class="m">X</span> has shape <span class="m">(32, 10)</span> and <span class="m">W</span> has shape <span class="m">(10, 6)</span>. What must the shape of <span class="m">dW</span> be?',
          options: ['(32, 6)', '(6, 10)', '(10, 6)', '(32, 10)'],
          answer: 2,
          why: 'Every parameter’s gradient has the exact same shape as the parameter itself: dW = Xᵀ @ dZ has shape (10, 32) @ (32, 6) = (10, 6).',
        },
        {
          q: 'Your numerical gradient check prints a relative error of <span class="m">0.08</span> on <span class="m">W₁</span> and <span class="m">3 × 10⁻¹¹</span> on <span class="m">W₂</span>. What does this tell you?',
          options: [
            'Both layers are fine — 0.08 is small enough',
            'Layer 2’s gradients are right, and there is a bug in the backward step flowing into W₁ (for example the activation derivative)',
            'You should increase ε to 1.0',
            'The dataset is too small',
          ],
          answer: 1,
          why: 'A correct analytic gradient matches centered finite differences to ~10⁻⁷ or better. An error of 0.08 pinpoints a bug in the step between layer 2 and W₁.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Backpropagation</b> runs the chain rule backwards through the cached forward values to get every gradient in one sweep.</p>
<p><b>Shape rule:</b> <span class="m">dW</span> always matches <span class="m">W</span>’s shape (<span class="m">dW = inputᵀ · dZ</span>; <span class="m">dInput = dZ · Wᵀ</span>).</p>
<p><b>Gradient check:</b> centered finite differences <span class="m">(L(θ+ε) − L(θ−ε))/(2ε)</span> catch backprop bugs immediately (relative error <span class="m">&lt; 10⁻⁷</span>).</p>
<p>Next: 7.7 — plug your verified backward pass into a mini-batch training loop and train an MLP in the browser.</p>`,
    },
  ],
};
