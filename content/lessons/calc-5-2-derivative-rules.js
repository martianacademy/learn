/* Lesson 5.2 — Derivative rules: power and chain. Numbers checked with Python (numeric derivatives vs the rules). */
export default {
  id: 'calc-5-2-derivative-rules',
  title: 'Derivative rules: power and chain',
  minutes: 20,
  seo: {
    description: 'Learn the power rule and the chain rule for derivatives step by step, with worked examples, interactive slopes and practice, as used in machine learning.',
    teaches: ['Power rule for derivatives', 'Sum and constant-multiple rules', 'Derivative of 1/x', 'Chain rule', 'Derivative of a squared error'],
  },
  summary: 'Shrinking h by hand works, but it is slow. A few short rules give the derivative of most functions directly. In this lesson you learn the two that machine learning uses all the time: the <b>power rule</b> and the <b>chain rule</b>.',
  objectives: [
    'differentiate powers of x and sums of them with the power rule',
    'use the chain rule for a function inside another function',
    'check a derivative rule with numbers',
    'differentiate a squared error, the most common loss',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The power rule</h2>
<p>In lesson 5.1 you found that the slope of <span class="m">x²</span> at <span class="m">x = 1</span> is 2. Repeat the table at other points and you find slope 4 at x = 2, slope 6 at x = 3, slope −2 at x = −1. The pattern: the slope of <span class="m">x²</span> is always <span class="m">2x</span>.</p>
<p>The same kind of pattern holds for every power of x. It is called the <b>power rule</b>:</p>`,
    },
    {
      type: 'math',
      formula: 'f(x) = xⁿ  →  f′(x) = n·xⁿ⁻¹',
      caption: 'power rule',
      explain: [
        ['xⁿ', 'x to the power n, for example x³ = x·x·x'],
        ['n·xⁿ⁻¹', 'bring the power n down in front, then lower the power by 1'],
        ['examples', 'x² → 2x,  x³ → 3x²,  x⁴ → 4x³,  x = x¹ → 1'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Two more rules make the power rule useful for whole formulas:</p>
<ul>
  <li><b>Numbers in front stay.</b> The derivative of <span class="m">5x⁴</span> is <span class="m">5·4x³ = 20x³</span>.</li>
  <li><b>Sums go term by term.</b> Differentiate each term and add. A constant on its own (like + 7) does not change, so its derivative is 0.</li>
</ul>
<p><b>Example.</b> <span class="m">f(x) = 3x² − 4x + 7</span> gives <span class="m">f′(x) = 6x − 4</span>. At x = 2 the slope is 6·2 − 4 = <b>8</b>.</p>
<p><b>Check with numbers.</b> For <span class="m">x³</span> the rule says the slope at x = 2 is 3·2² = 12. Rise over run with h = 0.001 gives (2.001³ − 2³) / 0.001 ≈ 12.006. Close, and closer for smaller h.</p>
<p><b>Negative powers work too.</b> <span class="m">1/x</span> is <span class="m">x⁻¹</span>, so its derivative is <span class="m">−1·x⁻² = −1/x²</span>. At x = 2 that is −1/4 = −0.25.</p>`,
    },
    {
      type: 'widget', name: 'derivative-slope',
      config: { fn: 'x^3-3x', fns: ['x^3-3x', 'x^2', '0.5x^2-2x'], a: 2, h: 0.5, tangent: true, height: 440,
        alt: 'Interactive graph of f(x) = x³ − 3x with a draggable point and its tangent line, to compare the tangent slope with the power rule f′(x) = 3x² − 3.' },
      caption: 'The power rule says f(x) = x³ − 3x has slope f′(x) = 3x² − 3. At x = 2 that is 9. Drag P and compare the green tangent slope with the rule. Where is the curve flat? (The rule says 3x² − 3 = 0, so x = 1 or x = −1.)',
    },
    { type: 'practice', generator: 'power-rule', count: 4, intro: 'Do each term: bring the power down, lower it by one. Then put in the number.' },
    {
      type: 'text',
      html: `
<h2>The chain rule: a function inside a function</h2>
<p>Look at <span class="m">f(x) = (3x + 1)²</span>. It is built in two steps: first an <b>inner</b> function <span class="m">u = 3x + 1</span>, then an <b>outer</b> function that squares it, <span class="m">u²</span>.</p>
<p>Think of two gears. When x grows by a little, u grows 3 times as much (its slope is 3). When u grows by a little, u² grows 2u times as much (power rule). So the whole thing grows <span class="m">2u · 3</span> times as fast as x. <b>The rates multiply.</b></p>`,
    },
    {
      type: 'math',
      formula: 'df/dx = df/du · du/dx',
      caption: 'chain rule',
      explain: [
        ['u', 'the inner function, here u = 3x + 1'],
        ['du/dx', 'the slope of the inner function, here 3'],
        ['df/du', 'the slope of the outer function with respect to u, here 2u'],
        ['df/dx', 'what we want: the slope of the whole thing with respect to x'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The notation <span class="m">df/dx</span> is another way to write <span class="m">f′(x)</span>: “the change in f per change in x”. It makes the chain rule easy to remember: the <span class="m">du</span> parts look as if they cancel.</p>
<p><b>Example.</b> For <span class="m">(3x + 1)²</span>: df/dx = 2u · 3 = 6(3x + 1). At x = 1: u = 4, so the slope is 6·4 = <b>24</b>. Check another way: (3x + 1)² = 9x² + 6x + 1, whose derivative is 18x + 6, and at x = 1 that is 24 as well.</p>
<p><b>Example.</b> <span class="m">(x² + 1)³</span>: inner u = x² + 1 with du/dx = 2x; outer u³ with df/du = 3u². At x = 1: u = 2, so df/dx = 3·2² · 2·1 = <b>24</b>.</p>
<p><b>A squared error.</b> Suppose a model predicts <span class="m">2w</span>, the right answer is 6, and the loss is the squared error <span class="m">L(w) = (2w − 6)²</span>. Chain rule: dL/dw = 2(2w − 6) · 2. At w = 4 that is 2·2·2 = <b>8</b>. Positive, so a smaller w lowers the loss. You will see this pattern in every model that trains on squared error.</p>`,
    },
    { type: 'practice', generator: 'chain-rule', count: 4, intro: 'Name the inside u. Outer derivative (with u inside) times the derivative of u.' },
    {
      type: 'ai',
      html: `
<p>A neural network is a long chain of simple functions: multiply by weights, add, apply an activation, repeat, then compute the loss. To train it you need the derivative of the loss with respect to every weight, even the ones deep inside the chain.</p>
<p>The chain rule is how that is done. The algorithm called <b>backpropagation</b> is the chain rule applied step by step, from the loss back to each weight. You will see it on a small graph in lesson 5.5 and write it yourself in lesson 7.6.</p>
<p>Two more facts you will meet later: the derivative of <span class="m">eˣ</span> is <span class="m">eˣ</span> itself, and the derivative of <span class="m">ln x</span> is <span class="m">1/x</span>. They appear in softmax (6.3) and cross-entropy (6.4).</p>`,
    },
    {
      type: 'code',
      title: 'Chain rule, checked by numbers',
      intro: `<p>The function <span class="m">f(x) = (x² + 1)³</span> is coded below. A numeric slope (rise over run with a tiny h) is also given.</p>
<p><b>Task:</b> write <span class="m">df(x)</span> with the chain rule (outer derivative times inner derivative). Run it: your column and the numeric column should agree, for example 24 at x = 1.</p>`,
      code: `def f(x):
    return (x ** 2 + 1) ** 3

def df(x):
    # TODO: the exact derivative of f, using the chain rule
    return 0.0

def numeric(x, h=1e-6):
    return (f(x + h) - f(x)) / h

for x in [-2, -1, 0, 1, 2]:
    print("x =", x, "  chain rule:", round(df(x), 4), "  numeric:", round(numeric(x), 4))
`,
      check: `for _x in [-2.0, -0.5, 0.0, 1.0, 1.5, 3.0]:
    _want = 3 * (_x ** 2 + 1) ** 2 * 2 * _x
    assert abs(df(_x) - _want) < 1e-6 * max(1, abs(_want)), f"At x = {_x} the derivative should be {_want}, but df() returned {df(_x)}. Inner u = x² + 1 has slope 2x; outer u³ has slope 3u²."
print("Correct: df(x) = 3(x² + 1)² · 2x matches the numbers.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is the derivative of <span class="m">4x³</span>?',
          options: ['12x³', '12x²', '4x²', '3x²'],
          answer: 1,
          why: 'Power rule: bring 3 down and lower the power: 3x². The 4 in front stays: 4·3x² = 12x².',
        },
        {
          q: 'What is the derivative of the constant function <span class="m">f(x) = 7</span>?',
          options: ['7', '1', '0', '7x'],
          answer: 2,
          why: 'A constant never changes, so its graph is a flat line with slope 0.',
        },
        {
          q: 'In <span class="m">(5x − 2)³</span>, what does the chain rule multiply together?',
          options: ['3(5x − 2)² and 5', '3(5x − 2)² and 3', '(5x − 2)³ and 5', '3 and 5 only'],
          answer: 0,
          why: 'Outer: u³ has slope 3u² = 3(5x − 2)². Inner: u = 5x − 2 has slope 5. Multiply them. Forgetting the inner slope 5 is the most common mistake.',
        },
        {
          q: 'Why does the chain rule matter so much for neural networks?',
          options: ['Networks only use powers of x', 'A network is a chain of functions, and training needs the loss derivative for weights deep inside the chain', 'It makes the network smaller', 'It replaces the loss function'],
          answer: 1,
          why: 'The loss is a function of a function of a function … of the weights. The chain rule multiplies the slopes along that chain; done systematically, this is backpropagation.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Power rule</b>: xⁿ → n·xⁿ⁻¹. Numbers in front stay, sums go term by term, constants give 0.</p>
<p><b>Chain rule</b>: for a function inside a function, df/dx = df/du · du/dx. The rates multiply.</p>
<p><b>Squared error</b>: (2w − 6)² has derivative 2(2w − 6)·2.</p>
<p>Next: functions of several inputs, partial derivatives and the gradient.</p>`,
    },
  ],
};
