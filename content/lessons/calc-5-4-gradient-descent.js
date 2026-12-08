/* Lesson 5.4 — Gradient descent. Numbers checked with Python (steps on (w − 3)², learning-rate thresholds, the code cell run). */
export default {
  id: 'calc-5-4-gradient-descent',
  title: 'Gradient descent',
  minutes: 20,
  seo: {
    description: 'See gradient descent step by step: follow minus the gradient downhill, choose a learning rate, and watch too-small, good and too-large steps on a loss surface.',
    teaches: ['Gradient descent update rule', 'Learning rate', 'Divergence when the learning rate is too large', 'Stretched loss surfaces and zigzag', 'Gradient descent in NumPy'],
  },
  summary: '<b>Gradient descent</b> finds the bottom of a loss by taking small steps downhill, again and again. It is how almost every machine learning model is trained. The one setting you must choose is the step size, the <b>learning rate</b>, and this lesson shows what happens when it is too small, right, or too large.',
  objectives: [
    'apply the update rule w ← w − η·∇L by hand',
    'explain what the learning rate does',
    'recognise a learning rate that is too small, good, or too large (divergence)',
    'run gradient descent in NumPy and watch the loss fall',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Walking downhill in fog</h2>
<p>You stand on a hillside in thick fog and want to reach the bottom of the valley. You cannot see it. But you can feel which way the ground slopes under your feet. So you take a small step in the steepest downhill direction, feel again, take another step, and so on.</p>
<p>That is <b>gradient descent</b>. From lesson 5.3, the steepest downhill direction is <span class="m">−∇L</span>, minus the gradient of the loss L. Each step moves the weights a little that way:</p>`,
    },
    {
      type: 'math',
      formula: 'w ← w − η · ∇L(w)',
      caption: 'the gradient descent update',
      explain: [
        ['w', 'the weights: the numbers we adjust (one or many)'],
        ['∇L(w)', 'the gradient of the loss at the current weights (for one weight: just dL/dw)'],
        ['η', 'the <b>learning rate</b> (Greek letter “eta”): a small positive number that sets the step size'],
        ['←', '“becomes”: compute the right side, then store it as the new w'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>One weight, by hand</h2>
<p>Take the loss <span class="m">L(w) = (w − 3)²</span>. Its lowest point is at w = 3, where the loss is 0. Its derivative (chain rule, 5.2) is <span class="m">dL/dw = 2(w − 3)</span>. Start at w = 0 with η = 0.1:</p>
<table>
  <thead><tr><th>step</th><th>w</th><th>loss (w − 3)²</th><th>slope 2(w − 3)</th><th>new w = w − 0.1·slope</th></tr></thead>
  <tbody>
    <tr><td>0</td><td>0</td><td>9</td><td>−6</td><td>0 + 0.6 = 0.6</td></tr>
    <tr><td>1</td><td>0.6</td><td>5.76</td><td>−4.8</td><td>0.6 + 0.48 = 1.08</td></tr>
    <tr><td>2</td><td>1.08</td><td>3.6864</td><td>−3.84</td><td>1.08 + 0.384 = 1.464</td></tr>
  </tbody>
</table>
<p>The slope is negative (the loss goes down to the right), so subtracting η·slope moves w to the right, towards 3. As w gets closer the slope gets smaller, so the steps get smaller too. Here every step shrinks the distance to 3 by the same factor, 1 − 2η = 0.8.</p>`,
    },
    { type: 'practice', generator: 'gd-step', count: 3, level: 1, title: 'One step on one weight', intro: 'Slope at the current w first. Then new w = w − η·slope. Watch the signs.' },
    {
      type: 'text',
      html: `
<h2>The learning rate decides everything</h2>
<p>For the same loss <span class="m">(w − 3)²</span>, starting at w = 0, try different η:</p>
<ul>
  <li><b>η = 0.01, too small</b>: every step closes only 2% of the gap. It works, but needs hundreds of steps.</li>
  <li><b>η = 0.1, good</b>: 20% of the gap per step, as in the table.</li>
  <li><b>η = 0.5</b>: the first step lands exactly on 3. This is lucky: it only happens because this loss is a perfect bowl.</li>
  <li><b>η = 1</b>: w jumps from 0 to 6, then back to 0, then to 6 … forever. It never settles.</li>
  <li><b>η = 1.1, too large</b>: from 0 the step goes to 6.6, which is <em>further</em> from 3 than where it started. Each step overshoots more, and the loss blows up. This is called <b>divergence</b>.</li>
</ul>
<p>Now try it on a two-weight bowl. Press the three suggested learning rates, then Run each one.</p>`,
    },
    {
      type: 'widget', name: 'gradient-descent',
      config: { surface: 'bowl', surfaces: false, lr: 0.02, start: [-4, 3], maxSteps: 40, height: 520,
        alt: 'Gradient descent on the round bowl L = w₁² + w₂²: contour lines, a draggable start point, a learning-rate slider, Step and Run buttons, the path of steps and a chart of the loss per step.' },
      caption: 'Round bowl L = w₁² + w₂². Click “too small” and Run: the path crawls. “good”: it reaches the bottom in a few steps. “too large”: it jumps from side to side, further out each time, and the loss chart climbs. Drag the start point S and try again.',
    },
    {
      type: 'text',
      html: `
<h2>A stretched bowl: why one step size is hard</h2>
<p>Real losses are rarely round. Take <span class="m">L = w₁² + 5w₂²</span>: it is five times as steep in the w₂ direction. The safe step size is set by the <b>steepest</b> direction. Here every η above 0.2 makes the w₂ steps overshoot more each time and diverge.</p>
<p>With η = 0.15, the w₂ part overshoots and comes back (a <b>zigzag</b> across the valley) while the w₁ part moves slowly along the flat floor. Make η smaller and the zigzag stops, but the progress along w₁ gets even slower. Try it below.</p>`,
    },
    {
      type: 'widget', name: 'gradient-descent',
      config: { surface: 'stretched', surfaces: true, lr: 0.15, start: [-4, 2], maxSteps: 40, height: 520,
        alt: 'Gradient descent on the stretched bowl L = w₁² + 5w₂², showing a zigzag path when the learning rate is close to its limit.' },
      caption: 'Stretched bowl L = w₁² + 5w₂², η = 0.15. Press Run and watch the zigzag. Then try η = 0.21 (it diverges) and η = 0.05 (smooth but slow). You can also switch back to the round bowl in the menu.',
    },
    { type: 'practice', generator: 'gd-step', count: 3, level: 2, title: 'One step on two weights', intro: 'The gradient has one entry per weight (5.3). Update each weight with its own entry: new wᵢ = wᵢ − η·∂L/∂wᵢ.' },
    {
      type: 'ai',
      html: `
<p>This is how models learn. The loss measures the error on the training data, the gradient is computed with backpropagation (5.5, 7.6), and the weights take one step along <span class="m">−η∇L</span>. Then repeat, often many thousands of times.</p>
<p>Real training uses small variations of this rule. <b>Stochastic gradient descent</b> computes the gradient on a small random batch of examples instead of all the data, which is much cheaper per step. Optimisers such as <b>momentum</b> and <b>Adam</b> adjust the steps to cope with stretched valleys like the one above.</p>
<p>The learning rate is one of the first settings people tune when training goes wrong. A loss that explodes to huge values or <span class="m">nan</span> (“not a number”) is often a learning rate that is too large; a loss that barely moves can be one that is too small.</p>`,
    },
    {
      type: 'code',
      title: 'Gradient descent in NumPy',
      intro: `<p>The loss <span class="m">L(w) = (w₁ − 1)² + 5(w₂ + 2)²</span> has its minimum at (1, −2). Its gradient is already written for you. The loop logs the loss at every step with <span class="m">log_metric</span>, which draws a live chart.</p>
<p><b>Task:</b> replace the line <span class="m">w = w</span> with the gradient descent update, using <span class="m">lr</span> and <span class="m">grad(w)</span>. Run it: the loss should fall towards 0 and w should end near (1, −2). Then try <span class="m">lr=0.21</span> and see what happens.</p>`,
      code: `import numpy as np

def loss(w):
    return (w[0] - 1) ** 2 + 5 * (w[1] + 2) ** 2

def grad(w):
    return np.array([2 * (w[0] - 1), 10 * (w[1] + 2)])

def gd(w, lr, steps, log=True):
    w = np.array(w, dtype=float)
    for step in range(steps):
        # TODO: move w one step against the gradient
        w = w
        if log:
            log_metric("loss", step, loss(w))
    return w

w = gd([-3.0, 2.0], lr=0.05, steps=60)
print("final w:", w.round(4), "  loss:", round(loss(w), 6))
`,
      check: `import numpy as _np
_w = gd([-3.0, 2.0], lr=0.05, steps=60, log=False)
assert _np.allclose(_w, [1, -2], atol=0.01), f"After 60 steps with lr = 0.05, w should be close to (1, −2), but it is {_w}. The update is w = w − lr * grad(w)."
_w = gd([5.0, -5.0], lr=0.05, steps=200, log=False)
assert _np.allclose(_w, [1, -2], atol=1e-6), "From another start point it should also reach (1, −2)."
_w1 = gd([0.0, 0.0], lr=0.1, steps=1, log=False)
assert _np.allclose(_w1, [0.2, -2.0]), f"One step from (0, 0) with lr = 0.1 should give (0.2, −2.0), but gave {_w1}."
print("Correct: your gradient descent reaches the minimum (1, −2).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'At the current weight the slope of the loss is dL/dw = 4 and η = 0.1. What does one gradient descent step do to w?',
          options: ['Adds 0.4', 'Subtracts 0.4', 'Subtracts 4', 'Nothing, because the slope is positive'],
          answer: 1,
          why: 'w ← w − η·slope = w − 0.1·4 = w − 0.4. A positive slope means the loss rises to the right, so we move left.',
        },
        {
          q: 'During training the loss gets bigger at every step and soon shows nan. What is the most likely cause?',
          options: ['The learning rate is too small', 'The learning rate is too large', 'The model has too few weights', 'The gradient is zero'],
          answer: 1,
          why: 'Too large a step overshoots the minimum by more each time: divergence. A too-small rate makes the loss fall slowly, but it does not grow.',
        },
        {
          q: 'On a stretched bowl like L = w₁² + 5w₂², what limits how large η can be?',
          options: ['The flattest direction', 'The steepest direction', 'The starting point', 'Nothing'],
          answer: 1,
          why: 'The steps overshoot first in the steepest direction (here w₂, diverging for η above 0.2). Meanwhile the flat direction moves slowly; that mismatch causes the zigzag.',
        },
        {
          q: 'Gradient descent stops moving at a point where…',
          options: ['the loss is negative', 'the gradient is zero', 'the learning rate is 1', 'the weights are zero'],
          answer: 1,
          why: 'The step is η times the gradient. Where the gradient is zero (a flat spot, such as the bottom of the bowl), the step is zero.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Update</b>: w ← w − η·∇L(w). Step against the gradient, scaled by the learning rate η.</p>
<p><b>Learning rate</b>: too small → slow; good → steady progress; too large → overshoot and divergence.</p>
<p><b>Stretched losses</b>: the steepest direction limits η, the flat direction then moves slowly, and the path zigzags.</p>
<p>Next: the chain rule on computation graphs, the way gradients are computed for real models.</p>`,
    },
  ],
};
