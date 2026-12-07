/* Lesson 5.5 — The chain rule on computation graphs. Numbers checked with Python and with the widget's own
   forward/backward code (runGraph): (x + y)·z at (3, 1, −2); the one-neuron graph at w = 1, b = 1, x = 2, t = 7. */
export default {
  id: 'calc-5-5-computation-graphs',
  title: 'The chain rule on computation graphs',
  minutes: 25,
  seo: {
    description: 'Learn the chain rule on computation graphs: a forward pass, a backward pass by hand, and a first gradient step for one neuron, as a preview of backpropagation.',
    teaches: ['Computation graphs', 'Forward pass', 'Backward pass', 'Local derivatives of add and multiply nodes', 'Gradient of a squared-error loss for one neuron'],
  },
  summary: 'Any formula can be drawn as a <b>computation graph</b>: small boxes, each doing one simple operation. A <b>forward pass</b> computes the value of every box. A <b>backward pass</b> applies the chain rule box by box, from the output back to the inputs, and gives every gradient at once. This is backpropagation in miniature.',
  objectives: [
    'draw a formula as a computation graph and run the forward pass',
    'run the backward pass by multiplying local derivatives',
    'use the rules for add and multiply nodes',
    'compute the gradients of a one-neuron squared-error loss and take one learning step',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Break the formula into small steps</h2>
<p>Think of an assembly line. Each station does one small job and passes its result to the next. If the final product is off, you can trace back through the line and ask how much each station contributed.</p>
<p>Take <span class="m">f = (x + y)·z</span>. Give the inner sum a name, <span class="m">q = x + y</span>. Now the formula is two small steps:</p>
<ol>
  <li><span class="m">q = x + y</span> (an <b>add</b> node);</li>
  <li><span class="m">f = q·z</span> (a <b>multiply</b> node).</li>
</ol>
<p>Drawn as boxes with arrows, this is a <b>computation graph</b>. With x = 3, y = 1, z = −2 the <b>forward pass</b> (left to right) gives q = 4 and f = 4·(−2) = −8.</p>
<h2>The backward pass</h2>
<p>We want <span class="m">∂f/∂x</span>, <span class="m">∂f/∂y</span> and <span class="m">∂f/∂z</span>: how much f changes when each input is nudged. Go right to left:</p>
<ul>
  <li>Start at the output: <span class="m">∂f/∂f = 1</span>.</li>
  <li>Multiply node <span class="m">f = q·z</span>: the slope for q is the other input, z = −2; the slope for z is the other input, q = 4. So <span class="m">∂f/∂q = −2</span> and <span class="m">∂f/∂z = 4</span>.</li>
  <li>Add node <span class="m">q = x + y</span>: its slope for x is 1 and for y is 1. Chain rule: <span class="m">∂f/∂x = ∂f/∂q · ∂q/∂x = −2 · 1 = −2</span>, and the same for y: −2.</li>
</ul>
<p><b>Check by nudging.</b> Make x = 3.01. Then q = 4.01 and f = 4.01·(−2) = −8.02. f changed by −0.02, which is −2 times the nudge 0.01, just as <span class="m">∂f/∂x = −2</span> predicted.</p>`,
    },
    {
      type: 'math',
      formula: '∂f/∂(input) = ∂f/∂(node) · ∂(node)/∂(input)',
      caption: 'the backward pass, one node at a time',
      explain: [
        ['∂f/∂(node)', 'the gradient already found for this node (coming back from the output); called the <b>upstream</b> gradient'],
        ['∂(node)/∂(input)', 'the <b>local</b> derivative of this one small step'],
        ['add node a + b', 'local derivative 1 for both inputs: it passes the gradient through unchanged'],
        ['multiply node a·b', 'the local derivative for a is b, and for b it is a: each input gets the other input’s value'],
      ],
    },
    {
      type: 'widget', name: 'comp-graph',
      config: { preset: 'mul', values: { x: 3, y: 1, z: -2 }, height: 400,
        alt: 'Computation graph of f = (x + y)·z with input sliders, forward values in every node, and a step-by-step backward pass showing the gradient of f at every node.' },
      caption: 'Press “Next backward step” several times: the gradients appear from the output back to the inputs. Then pick an input and press “Nudge +0.01”: the predicted change (gradient × 0.01) matches the real change. Move the sliders and repeat.',
    },
    { type: 'practice', generator: 'chain-graph', count: 4, intro: 'Forward pass first: compute every node. Then backward: multiply the local slopes along the path.' },
    {
      type: 'text',
      html: `
<h2>One neuron learns</h2>
<p>Here is the smallest useful model: a prediction <span class="m">y = w·x + b</span> with one weight w and one bias b. For an example with input x and true answer t, the error is <span class="m">e = y − t</span> and the loss is the squared error <span class="m">L = e²</span>. As a graph: multiply, add, subtract, square.</p>
<p>Take the toy numbers <span class="m">x = 2</span>, <span class="m">t = 7</span>, and start with <span class="m">w = 1</span>, <span class="m">b = 1</span>.</p>
<p><b>Forward:</b> w·x = 2, y = 2 + 1 = 3, e = 3 − 7 = −4, L = (−4)² = 16.</p>
<p><b>Backward:</b></p>
<ul>
  <li>square node: <span class="m">∂L/∂e = 2e = −8</span>;</li>
  <li>subtract node <span class="m">e = y − t</span>: slope for y is 1, so <span class="m">∂L/∂y = −8</span>;</li>
  <li>add node <span class="m">y = w·x + b</span>: passes −8 to both w·x and b, so <span class="m">∂L/∂b = −8</span>;</li>
  <li>multiply node <span class="m">w·x</span>: the slope for w is x = 2, so <span class="m">∂L/∂w = −8 · 2 = −16</span>.</li>
</ul>
<p><b>Learn:</b> one gradient descent step (5.4) with η = 0.05: <span class="m">w = 1 − 0.05·(−16) = 1.8</span> and <span class="m">b = 1 − 0.05·(−8) = 1.4</span>. The new prediction is y = 1.8·2 + 1.4 = 5, so the loss drops from 16 to (5 − 7)² = <b>4</b>.</p>`,
    },
    {
      type: 'widget', name: 'comp-graph',
      config: { preset: 'neuron', values: { w: 1, x: 2, b: 1, t: 7 }, train: true, lr: 0.05, height: 520,
        alt: 'Computation graph of one neuron with squared-error loss: y = w·x + b, e = y − t, L = e², with a backward pass and a button for one gradient-descent step on w and b.' },
      caption: 'Show all gradients and compare with the numbers above (∂L/∂w = −16, ∂L/∂b = −8). Then press “Gradient step” once: L goes 16 → 4. Press it a few more times and watch L approach 0 while y approaches t = 7.',
    },
    { type: 'practice', generator: 'chain-rule', count: 2, title: 'Review: the chain rule', intro: 'The same idea in formula form: outer slope times inner slope.' },
    {
      type: 'ai',
      html: `
<p>This is <b>backpropagation</b>. A neural network is a computation graph with millions of nodes, but every node is still a simple operation with a simple local derivative. One forward pass computes the loss; one backward pass multiplies local derivatives from the loss back to every weight and gives the whole gradient. Its cost is roughly that of a few forward passes, not one pass per weight.</p>
<p>Libraries such as PyTorch build this graph automatically while your code runs (this is called <b>automatic differentiation</b>), and a single call computes all the gradients. In lesson 7.6 you will write backpropagation for a small network yourself in NumPy, so you know exactly what that call does.</p>`,
    },
    {
      type: 'code',
      title: 'Forward and backward for one neuron',
      intro: `<p>Write the forward and backward pass of the one-neuron graph <span class="m">y = w·x + b</span>, <span class="m">e = y − t</span>, <span class="m">L = e²</span>.</p>
<p><b>Task:</b> replace the two <span class="m">0.0</span> values with the gradients from the backward pass. Run it: with w = 1, b = 1, x = 2, t = 7 it should print L = 16, dL/dw = −16, dL/db = −8. The check compares your gradients with nudging at several other points.</p>`,
      code: `def forward_backward(w, b, x, t):
    # forward pass
    y = w * x + b
    e = y - t
    L = e ** 2
    # backward pass
    dL_de = 2 * e
    dL_dy = dL_de * 1
    # TODO: use the chain rule
    dL_dw = 0.0
    dL_db = 0.0
    return L, dL_dw, dL_db

print(forward_backward(1.0, 1.0, 2.0, 7.0))
`,
      check: `def _num(w, b, x, t, h=1e-6):
    _L = lambda w_, b_: (w_ * x + b_ - t) ** 2
    return (_L(w + h, b) - _L(w, b)) / h, (_L(w, b + h) - _L(w, b)) / h
for _case in [(1.0, 1.0, 2.0, 7.0), (-0.5, 2.0, 3.0, -1.0), (2.0, -1.0, -1.5, 4.0)]:
    _L, _dw, _db = forward_backward(*_case)
    _nw, _nb = _num(*_case)
    assert abs(_db - _nb) < 1e-3, f"For w, b, x, t = {_case}: dL/db should be about {_nb:.4f}, you have {_db}. The add node passes dL/dy straight to b."
    assert abs(_dw - _nw) < 1e-3, f"For w, b, x, t = {_case}: dL/dw should be about {_nw:.4f}, you have {_dw}. The multiply node w·x gives w the slope x."
print("Correct: your backward pass matches the nudging test at three points.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'An <b>add</b> node <span class="m">q = a + b</span> receives the upstream gradient 5. What gradients does it send to a and b?',
          options: ['5 and 5', '2.5 and 2.5', 'b·5 and a·5', '1 and 1'],
          answer: 0,
          why: 'The local derivative of a + b is 1 for both inputs, so each gets 5 · 1 = 5. An add node passes the gradient through unchanged.',
        },
        {
          q: 'A <b>multiply</b> node <span class="m">p = a·b</span> has a = 3, b = −2 and upstream gradient 1. What is the gradient for a?',
          options: ['3', '−2', '1', '−6'],
          answer: 1,
          why: 'The local slope for a is the other input, b = −2. Times the upstream gradient 1 gives −2. (−6 is the forward value a·b.)',
        },
        {
          q: 'In what order does the backward pass visit the nodes?',
          options: ['From the inputs to the output', 'From the output back to the inputs', 'In random order', 'Only the output node'],
          answer: 1,
          why: 'Each node needs the upstream gradient, ∂L/∂(node), which comes from the nodes after it. So it must start at the output, where ∂L/∂L = 1, and work backwards.',
        },
        {
          q: 'Why is backpropagation fast even for millions of weights?',
          options: ['It skips most weights', 'One backward pass reuses the upstream gradients and gives every weight’s gradient at once', 'It uses a very large learning rate', 'It only works on small networks'],
          answer: 1,
          why: 'Each node’s gradient is computed once and reused by all the nodes before it. Nudging each weight separately would need one extra forward pass per weight.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Computation graph</b>: a formula split into small nodes. The <b>forward pass</b> computes every value.</p>
<p><b>Backward pass</b>: start with 1 at the output; at each node, gradient for an input = upstream gradient × local derivative. Add nodes pass it through; multiply nodes give each input the other input’s value.</p>
<p><b>One neuron</b>: with x = 2, t = 7, w = b = 1: ∂L/∂w = −16, ∂L/∂b = −8; one step with η = 0.05 takes the loss from 16 to 4.</p>
<p>Next: Track 6, probability for ML, starting with mean, variance and standard deviation.</p>`,
    },
  ],
};
