/* Lesson 6.4 — Cross-entropy. Numbers checked with Python (−ln p table; softmax (2, 1, 0) loss 0.408 and gradient p − y). */
export default {
  id: 'prob-6-4-cross-entropy',
  title: 'Cross-entropy',
  minutes: 20,
  seo: {
    description: 'Learn cross-entropy loss from zero: minus the log of the correct class probability, why classifiers train with it, and a stable version from logits in NumPy.',
    teaches: ['Cross-entropy loss', 'Negative log probability', 'Cross-entropy with one-hot labels', 'Softmax plus cross-entropy from logits', 'The gradient p − y'],
  },
  summary: 'A classifier outputs probabilities. To train it we need one number that says how good those probabilities were. <b>Cross-entropy</b> is that number: minus the logarithm of the probability the model gave to the correct answer. Confident and right costs almost nothing; confident and wrong costs a lot.',
  objectives: [
    'compute the cross-entropy loss of one prediction',
    'explain why the loss uses a logarithm',
    'compute the loss directly from scores (logits) in a stable way',
    'state the gradient of softmax plus cross-entropy, p − y',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Grading a forecaster</h2>
<p>Two weather forecasters. Tomorrow it rains. Forecaster A said “90% rain”, forecaster B said “50% rain”, forecaster C said “10% rain”. A should get the best grade and C the worst. And C should be punished hard: C was confident and wrong.</p>
<p>Cross-entropy grades with the probability given to what actually happened, <span class="m">p</span>, and charges <span class="m">−ln p</span>. Here <span class="m">ln</span> is the <b>natural logarithm</b>: the inverse of <span class="m">eˣ</span>, so <span class="m">ln(eˣ) = x</span>, ln 1 = 0, and ln of a number between 0 and 1 is negative (so −ln p is positive).</p>
<table>
  <thead><tr><th>probability given to the right answer, p</th><th>loss −ln p</th></tr></thead>
  <tbody>
    <tr><td>1 (certain and right)</td><td>0</td></tr>
    <tr><td>0.9 (forecaster A)</td><td>0.105</td></tr>
    <tr><td>0.5 (forecaster B)</td><td>0.693</td></tr>
    <tr><td>0.1 (forecaster C)</td><td>2.303</td></tr>
    <tr><td>0.01</td><td>4.605</td></tr>
    <tr><td>close to 0</td><td>grows without limit</td></tr>
  </tbody>
</table>
<p>The loss is 0 only for a perfect, certain answer, and it grows quickly as the probability of the truth shrinks.</p>`,
    },
    {
      type: 'math',
      formula: 'L = −ln p(correct class)',
      caption: 'cross-entropy loss for one example',
      explain: [
        ['p(correct class)', 'the probability the model gave to the class that is actually right'],
        ['ln', 'the natural logarithm (base e ≈ 2.718)'],
        ['−', 'ln p is negative for p &lt; 1, so the minus sign makes the loss positive'],
        ['other classes', 'do not appear directly; but since all probabilities add up to 1, giving them more always leaves less for the correct class'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> A classifier outputs cat 0.7, dog 0.2, bird 0.1, and the photo shows a dog. The loss is −ln 0.2 ≈ <b>1.61</b>. If the photo shows a cat, the loss is −ln 0.7 ≈ <b>0.36</b>.</p>
<p><b>Where the name comes from.</b> Write the true answer as a <b>one-hot</b> vector y: 1 for the correct class, 0 for the others (a dog: y = (0, 1, 0)). The general cross-entropy formula is <span class="m">−(y₁ ln p₁ + y₂ ln p₂ + y₃ ln p₃)</span>. With a one-hot y every term but one is 0, which leaves exactly −ln p(correct).</p>
<p><b>A batch.</b> For many examples, the loss is the <b>average</b> of the losses of the single examples.</p>`,
    },
    { type: 'practice', generator: 'cross-entropy-compute', count: 3, level: 1, title: 'Cross-entropy from probabilities', intro: 'Only the probability of the correct class matters: loss = −ln p. Use a calculator for ln.' },
    {
      type: 'text',
      html: `
<h2>Why the logarithm?</h2>
<p>Training wants the model to give high probability to the right answer on <em>all</em> training examples together. For independent examples that combined probability is a <b>product</b>, like the “and” rule in 6.2: p₁ · p₂ · p₃ · … With thousands of examples this product becomes a tiny number that is awkward to work with.</p>
<p>The logarithm turns the product into a sum: <span class="m">ln(p₁ · p₂) = ln p₁ + ln p₂</span>. So making the product as large as possible is the same as making the sum of the −ln pᵢ as small as possible, and that sum (divided by the number of examples) is exactly the average cross-entropy. Minimising cross-entropy means maximising the probability the model gives to the correct answers.</p>`,
    },
    {
      type: 'widget', name: 'softmax',
      config: { labels: ['cat', 'dog', 'bird'], logits: [2, 1, 0], T: 1, temperature: false, table: false, ce: true, target: 0, height: 420,
        alt: 'Softmax widget with a chosen correct class, showing the probabilities and the cross-entropy loss −ln p of the correct class as the scores change.' },
      caption: 'The correct class is cat. With scores (2, 1, 0), p(cat) ≈ 0.665 and the loss ≈ 0.408. Raise the cat score: the loss falls towards 0. Now raise the dog score far above cat: the model is confidently wrong and the loss climbs. Change the correct class to bird and watch the loss jump.',
    },
    {
      type: 'text',
      html: `
<h2>From scores directly, and the gradient</h2>
<p>A classifier produces scores z and applies softmax. Put the softmax formula into −ln p and simplify (ln and e cancel):</p>`,
    },
    {
      type: 'math',
      formula: 'L = ln(e^(z₁) + … + e^(zₖ)) − z(correct)',
      caption: 'cross-entropy from logits',
      explain: [
        ['ln(e^(z₁) + … + e^(zₖ))', 'the “log-sum-exp” of the scores; compute it stably by first subtracting the largest score, as in 6.3, and adding it back afterwards'],
        ['z(correct)', 'the score of the correct class'],
        ['example', 'scores (2, 1, 0), correct = cat: ln(e² + e¹ + e⁰) − 2 ≈ 2.408 − 2 = 0.408, the same as −ln 0.665'],
      ],
    },
    {
      type: 'text',
      html: `
<p>This combination has a remarkably simple gradient with respect to the scores (worked out with the chain rule from Track 5):</p>
<p class="m">∂L/∂z = p − y</p>
<p>the predicted probabilities minus the one-hot truth. For scores (2, 1, 0) with cat correct: p − y ≈ (0.665 − 1, 0.245, 0.090) = (−0.335, 0.245, 0.090). Gradient descent subtracts a multiple of this, so it <b>raises</b> the cat score and <b>lowers</b> the others, exactly what we want. The more wrong a probability is, the bigger its push.</p>
<p><b>Why not squared error?</b> You could compare p and y with a squared error, but when softmax (or the sigmoid in lesson 7.4) is confidently wrong, the squared-error gradient becomes very small, so learning nearly stops exactly when the model is most wrong. With cross-entropy the gradient p − y stays large in that case.</p>`,
    },
    { type: 'practice', generator: 'cross-entropy-compute', count: 2, level: 2, title: 'Cross-entropy from scores', intro: 'Softmax first to get p(correct), then −ln p. Keep all the digits until the end.' },
    { type: 'practice', generator: 'cross-entropy-compute', count: 2, level: 3, title: 'Average over a batch', intro: 'Loss of each example, then the average.' },
    {
      type: 'ai',
      html: `
<p>Cross-entropy is the standard loss for classification. Logistic regression (lesson 7.4) uses its two-class form, <b>binary cross-entropy</b>. The softmax classifier on tiny digits (lesson 7.8) uses exactly the formula from this lesson, with the gradient p − y.</p>
<p>Language models are trained the same way: at every position the correct “class” is the actual next token, and the loss is −ln of the probability the model gave it, averaged over all positions. The number reported as a language model’s training loss is usually this average cross-entropy.</p>`,
    },
    {
      type: 'code',
      title: 'Stable cross-entropy from logits',
      intro: `<p>Compute the loss straight from the scores with the log-sum-exp form. The plot shows −ln p for p from 0.01 to 1.</p>
<p><b>Task:</b> complete <span class="m">cross_entropy(z, y)</span>, where y is the index of the correct class. Subtract the largest score <span class="m">m</span> first: <span class="m">ln Σ e^(zᵢ) = m + ln Σ e^(zᵢ − m)</span>. Run it: scores (2, 1, 0) with y = 0 should give about 0.4076.</p>`,
      code: `import numpy as np

def cross_entropy(z, y):
    z = np.array(z, dtype=float)
    m = np.max(z)
    # TODO: return log-sum-exp of z (computed stably with m) minus z[y]
    return 0.0

print("loss, cat correct: ", round(cross_entropy([2, 1, 0], 0), 4))
print("loss, bird correct:", round(cross_entropy([2, 1, 0], 2), 4))

p = np.linspace(0.01, 1, 100)
plot(p, -np.log(p), label="-ln p")
`,
      check: `import numpy as _np
assert abs(cross_entropy([2, 1, 0], 0) - 0.40760596444) < 1e-6, f"Scores (2, 1, 0) with class 0 correct should give about 0.4076, got {cross_entropy([2, 1, 0], 0)}."
assert abs(cross_entropy([0, 0, 0, 0], 2) - _np.log(4)) < 1e-9, "Four equal scores give p = 1/4 for every class, so the loss should be ln 4 ≈ 1.386."
_L = cross_entropy([1000, 0, 0], 1)
assert _np.isfinite(_L) and abs(_L - 1000) < 1e-6, f"Scores (1000, 0, 0) with class 1 correct should give about 1000 (finite), got {_L}. Use the max trick."
print("Correct: your cross-entropy is right and stable.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'The model gives the correct class probability 1. What is the cross-entropy loss?',
          options: ['1', '0', '−1', 'It is undefined'],
          answer: 1,
          why: '−ln 1 = 0. A certain, correct prediction costs nothing.',
        },
        {
          q: 'Prediction A gives the correct class 0.5, prediction B gives it 0.05. How do their losses compare?',
          options: ['B’s loss is 10 times A’s', 'B’s loss is larger: about 3.00 versus 0.69', 'They are equal', 'A’s loss is larger'],
          answer: 1,
          why: '−ln 0.5 ≈ 0.69 and −ln 0.05 ≈ 3.00. The loss grows quickly as the probability of the truth gets small, but it is not proportional to 1/p.',
        },
        {
          q: 'For softmax followed by cross-entropy, what is the gradient of the loss with respect to the scores?',
          options: ['y − p', 'p − y', '−ln p', 'p · y'],
          answer: 1,
          why: 'It is p − y: predicted probabilities minus the one-hot truth. Gradient descent subtracts it, raising the correct score and lowering the others.',
        },
        {
          q: 'Why do classifiers train with cross-entropy instead of squared error on the probabilities?',
          options: ['Cross-entropy is always smaller', 'With softmax or sigmoid outputs, squared error gives tiny gradients when the model is confidently wrong, while cross-entropy keeps pushing hard', 'Squared error cannot be computed for probabilities', 'Cross-entropy does not need a gradient'],
          answer: 1,
          why: 'Cross-entropy punishes confident mistakes heavily, and combined with softmax its gradient p − y stays large exactly when the model is very wrong, so learning does not stall.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Cross-entropy</b> for one example: L = −ln p(correct). 0.9 → 0.105, 0.5 → 0.693, 0.1 → 2.303. For a batch: the average.</p>
<p><b>Why ln</b>: it turns the product of probabilities over all examples into a sum; minimising cross-entropy maximises the probability of the correct answers.</p>
<p><b>From logits</b>: L = log-sum-exp(z) − z(correct), computed stably with the max trick. Gradient: p − y.</p>
<p>Next: Track 7, machine learning, where these pieces come together to train real models.</p>`,
    },
  ],
};
