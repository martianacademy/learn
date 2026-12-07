/* Lesson 5.3 — Partial derivatives and the gradient. Numbers checked with Python (partials of x² + 3y² and x²y + 4x). */
export default {
  id: 'calc-5-3-gradient',
  title: 'Partial derivatives and the gradient',
  minutes: 20,
  seo: {
    description: 'Learn partial derivatives and the gradient vector from zero: slopes in each direction, steepest ascent, contour lines, and why ML follows the gradient.',
    teaches: ['Functions of two variables', 'Partial derivatives', 'The gradient vector', 'Contour lines', 'Direction of steepest descent'],
  },
  summary: 'A model’s loss depends on many weights at once, not just one. A <b>partial derivative</b> is the slope when you change one input and hold the others still. Put all of them in a list and you get the <b>gradient</b>, a vector that points straight uphill.',
  objectives: [
    'compute a partial derivative by treating the other variables as constants',
    'write the gradient of a function of two variables as a vector',
    'explain why the gradient points uphill and minus the gradient points downhill',
    'estimate a gradient numerically in NumPy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A function of two inputs</h2>
<p>Picture a hilly field. Your position has two numbers: how far east (call it x) and how far north (y). The height of the ground is a function of both: <span class="m">height = f(x, y)</span>.</p>
<p>A map can show such a function with <b>contour lines</b>: each line joins points of equal height, like on a hiking map. Lines close together mean steep ground; lines far apart mean gentle ground.</p>
<p>Our example: <span class="m">f(x, y) = x² + 3y²</span>. It is a bowl with its lowest point at (0, 0). At (1, 2) its value is 1 + 3·4 = 13.</p>
<h2>Partial derivatives: one direction at a time</h2>
<p>Stand at (1, 2) and walk due east. Only x changes; y stays 2. Along that path the function is <span class="m">x² + 3·2² = x² + 12</span>, an ordinary function of x. Its slope is <span class="m">2x</span>, which is 2 at x = 1.</p>
<p>This is the <b>partial derivative with respect to x</b>, written <span class="m">∂f/∂x</span> (the curly ∂ is read “partial”). The rule: <b>treat every other variable as a fixed number</b>, then use the rules from 5.2.</p>`,
    },
    {
      type: 'math',
      formula: 'f(x, y) = x² + 3y²   →   ∂f/∂x = 2x,   ∂f/∂y = 6y',
      caption: 'partial derivatives',
      explain: [
        ['∂f/∂x', 'slope when only x changes; 3y² is a constant for this, so it gives 0'],
        ['∂f/∂y', 'slope when only y changes; x² is a constant for this, so it gives 0'],
        ['at (1, 2)', '∂f/∂x = 2·1 = 2 and ∂f/∂y = 6·2 = 12: walking north is six times as steep as walking east'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example with a product.</b> <span class="m">f(x, y) = x²y + 4x</span>.</p>
<ul>
  <li>For <span class="m">∂f/∂x</span>, y is a fixed number, so x²y is like 5x² with y in place of 5: its slope is 2xy. Plus the 4 from 4x. So <span class="m">∂f/∂x = 2xy + 4</span>.</li>
  <li>For <span class="m">∂f/∂y</span>, x is fixed, so x²y is like 9y with x² in place of 9: its slope is x². The term 4x has no y, so it gives 0. So <span class="m">∂f/∂y = x²</span>.</li>
</ul>
<p>At (1, 3): ∂f/∂x = 2·1·3 + 4 = 10 and ∂f/∂y = 1² = 1.</p>`,
    },
    { type: 'practice', generator: 'partial-derivative', count: 4, intro: 'Freeze the other variable: treat it like a number. Terms without your variable give 0.' },
    {
      type: 'text',
      html: `
<h2>The gradient: all the slopes in one vector</h2>
<p>Put the partial derivatives together in a list and you get a vector (Track 2), called the <b>gradient</b> and written <span class="m">∇f</span> (the symbol ∇ is read “nabla” or “del”).</p>`,
    },
    {
      type: 'math',
      formula: '∇f(x, y) = (∂f/∂x, ∂f/∂y)',
      caption: 'the gradient',
      explain: [
        ['∇f', 'the gradient of f: a vector with one entry per input'],
        ['example', 'for x² + 3y² at (1, 2): ∇f = (2, 12)'],
        ['direction', 'the gradient points in the direction where f rises fastest (steepest uphill)'],
        ['length', 'its length says how steep that steepest direction is'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Two facts make the gradient the main tool of machine learning:</p>
<ul>
  <li><b>It points uphill</b>, in the steepest direction. So <span class="m">−∇f</span>, the opposite vector, points <b>steepest downhill</b>.</li>
  <li><b>It crosses the contour lines at right angles</b>. Moving along a contour line keeps the height the same; the gradient is the direction that changes it most.</li>
</ul>
<p>At the bottom of the bowl, (0, 0), the gradient is (0, 0): no direction goes down any more. A zero gradient is how you recognise a flat spot such as a minimum.</p>`,
    },
    {
      type: 'widget', name: 'gradient-descent',
      config: { surface: 'stretched', lr: 0.05, start: [-3, 1.5], maxSteps: 40, arrow: true, height: 520,
        alt: 'Contour map of the stretched bowl L = w₁² + 5w₂² with a draggable point and a pink arrow showing minus the gradient there.' },
      caption: 'Contour map of the bowl L = w₁² + 5w₂² (the inputs are called w₁ and w₂ here, like weights). Click different spots: the pink arrow is −gradient, pointing steepest downhill, and the panel shows the gradient numbers. Notice the arrow crosses the contour lines at right angles and is longer where the lines are close together.',
    },
    { type: 'practice', generator: 'gradient-vector', count: 3, intro: 'Find both partial derivatives, then put in the point.' },
    {
      type: 'ai',
      html: `
<p>A real model has many weights. A small image classifier can have thousands, a large language model billions. The loss is one function of all of them at once.</p>
<p>The gradient of the loss has one entry per weight. Each entry says how the loss changes when that single weight is nudged. One gradient therefore tells training how to adjust <em>every</em> weight at the same time: move all of them a little along <span class="m">−∇L</span>, the steepest way down. That is gradient descent, the next lesson.</p>`,
    },
    {
      type: 'code',
      title: 'A numeric gradient in NumPy',
      intro: `<p>You can estimate a gradient the same way as in 5.1: nudge one input at a time by a tiny h and compute rise over run.</p>
<p><b>Task:</b> inside the loop, compute the slope for input <span class="m">i</span> and store it in <span class="m">g[i]</span>. A copy of w with entry i nudged is already made for you as <span class="m">w2</span>. Run it: for <span class="m">x² + 3y²</span> at (1, 2) you should get about (2, 12).</p>`,
      code: `import numpy as np

def f(w):
    x, y = w
    return x ** 2 + 3 * y ** 2

def numeric_grad(f, w, h=1e-6):
    w = np.array(w, dtype=float)
    g = np.zeros_like(w)
    for i in range(len(w)):
        w2 = w.copy()
        w2[i] += h              # nudge only input i
        # TODO: g[i] = rise over run for input i
    return g

print("gradient at (1, 2):", numeric_grad(f, [1, 2]).round(4))
`,
      check: `import numpy as _np
_g = numeric_grad(f, [1, 2])
assert _np.allclose(_g, [2, 12], atol=1e-3), f"For x² + 3y² at (1, 2) the gradient should be about (2, 12), but you got {_g}. Use (f(w2) − f(w)) / h."
_h = lambda w: w[0] ** 2 * w[1] + 4 * w[0]
_g = numeric_grad(_h, [1, 3])
assert _np.allclose(_g, [10, 1], atol=1e-3), f"For x²y + 4x at (1, 3) the gradient should be about (10, 1), but you got {_g}."
_g = numeric_grad(lambda w: w[0] + 2 * w[1] - 3 * w[2], [5, 5, 5])
assert _np.allclose(_g, [1, 2, -3], atol=1e-4), "It should also work with three inputs."
print("Correct: numeric_grad() works for any number of inputs.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'For <span class="m">f(x, y) = 5x + y²</span>, what is <span class="m">∂f/∂x</span>?',
          options: ['5 + 2y', '5', '2y', '5x'],
          answer: 1,
          why: 'Hold y fixed: y² is then a constant with slope 0, and 5x has slope 5. So ∂f/∂x = 5.',
        },
        {
          q: 'The gradient of a function at some point is (3, −4). In which direction does the function go down fastest?',
          options: ['(3, −4)', '(−3, 4)', '(4, 3)', '(0, 0)'],
          answer: 1,
          why: 'The gradient points steepest uphill, so steepest downhill is the opposite vector, −(3, −4) = (−3, 4).',
        },
        {
          q: 'On a contour map, how does the gradient meet the contour line through a point?',
          options: ['It runs along the line', 'At a right angle', 'At 45°', 'It never meets it'],
          answer: 1,
          why: 'Along a contour line the height does not change at all. The gradient is the direction of fastest change, which is perpendicular to the contour line.',
        },
        {
          q: 'A model has 1,000 weights. How many numbers does the gradient of its loss have?',
          options: ['1', '2', '1,000', '1,000,000'],
          answer: 2,
          why: 'One partial derivative per weight: the gradient has as many entries as there are weights.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Partial derivative</b> ∂f/∂x: the slope when only x changes; treat the other variables as fixed numbers.</p>
<p><b>Gradient</b> ∇f = (∂f/∂x, ∂f/∂y, …): one entry per input. For x² + 3y² at (1, 2) it is (2, 12).</p>
<p>The gradient points <b>steepest uphill</b> and crosses contour lines at right angles; −∇f points steepest downhill.</p>
<p>Next: gradient descent, walking downhill step by step.</p>`,
    },
  ],
};
