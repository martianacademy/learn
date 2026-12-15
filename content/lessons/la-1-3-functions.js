/* Lesson 1.3 — functions and graphs. Every number recomputed with Python (see the Track 1 report). */
export default {
  id: 'la-1-3-functions',
  title: 'Functions and graphs',
  minutes: 22,
  seo: {
    description: 'Learn what a function is from zero: input and output, f(x) notation, tables of values, graphs of y = f(x), and how to tell linear from non-linear functions.',
    teaches: ['What a function is (input → output)', 'Function notation f(x)', 'Tables of values', 'Graphing y = f(x)', 'Linear and non-linear functions', 'Solving f(x) = k for the input'],
  },
  summary: 'A function is a rule that turns each input number into one output number. Write the inputs and outputs as points <span class="m">(x, y)</span> and you get the graph of the function. In this lesson you evaluate functions, draw their graphs and learn to tell a straight-line (linear) function from a curved one.',
  objectives: [
    'evaluate a function such as <span class="m">f(x) = 3x − 2</span> at a given input',
    'make a table of values and turn it into a graph',
    'tell a linear function from a non-linear one, from its formula or from a table',
    'find the input that gives a wanted output',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A rule from input to output</h2>
<p>A <b>function</b> is a rule that takes a number in and gives exactly one number out. Think of a machine: you put in an <b>input</b>, it follows its rule, and out comes the <b>output</b>.</p>
<p>Example: a taxi charges a fixed 3 plus 2 for every kilometer. For a ride of x kilometers the price is <span class="m">2x + 3</span>. Put in 5 km, get out 2·5 + 3 = 13.</p>
<p>We give the rule a name, usually <b>f</b>, and write the output for input x as <span class="m">f(x)</span>, read “f of x”:</p>`,
    },
    {
      type: 'math',
      formula: 'f(x) = 2x + 3',
      explain: [
        ['f', 'the name of the function (the rule)'],
        ['x', 'the input'],
        ['f(x)', 'the output for that input'],
        ['2x + 3', 'the rule itself: double the input, then add 3'],
      ],
    },
    {
      type: 'text',
      html: `
<p>To <b>evaluate</b> a function, replace x by the number everywhere and work it out: <span class="m">f(5) = 2·5 + 3 = 13</span> and <span class="m">f(−4) = 2·(−4) + 3 = −8 + 3 = −5</span>. The brackets in f(5) do not mean multiplication here; they hold the input.</p>
<p>Careful with powers of negative numbers. For <span class="m">g(x) = x² + 1</span>, <span class="m">g(−3) = (−3)² + 1 = 9 + 1 = 10</span>, because <span class="m">(−3)·(−3) = 9</span> (lesson 1.1: same signs give +).</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'machine', rule: '2x + 3', xs: '5, -4', height: 400, alt: 'A function machine for f(x) = 2x + 3: the input 5 is multiplied by 2 and then 3 is added, giving 13; the input −4 gives −5. Each pair becomes a point on the plane.' },
      caption: 'Each input goes through the rule one step at a time: multiply first, then add. Each answer becomes a point (x, y). Now type x^2 + 1 as the rule and −3 as the input.',
    },
    { type: 'practice', generator: 'function-eval', count: 4, intro: 'Put the number in place of x. Powers first, then multiply, then add.' },
    {
      type: 'text',
      html: `
<p><b>Exactly one output.</b> The word “exactly” matters. Draw every input on the left, every output on the right, and an arrow from each input to its output. That picture is called a <b>mapping diagram</b>. A rule is a function when <b>one</b> arrow leaves every input. Two inputs may point at the same output: for <span class="m">x²</span>, both −2 and 2 go to 4. But one input with two arrows would mean two different answers for the same question, and that is not allowed.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'mapping', pairs: '(-2, 4), (-1, 1), (0, 0), (1, 1), (2, 4)', height: 400, alt: 'A mapping diagram for x²: inputs −2, −1, 0, 1, 2 on the left, outputs 4, 1, 0 on the right; one arrow leaves each input, and −2 and 2 both point at 4.' },
      caption: 'One arrow per pair. −2 and 2 share the output 4, which is fine: every input still has one arrow. Now add (2, 5) at the end: the input 2 gets a second arrow, and the rule is no longer a function.',
    },
    {
      type: 'text',
      html: `
<h2>From a table to a graph</h2>
<p>Evaluate a function at several inputs and write the results in a <b>table of values</b>. Here is <span class="m">f(x) = x²</span>:</p>
<table>
  <thead><tr><th>x</th><th>−2</th><th>−1</th><th>0</th><th>1</th><th>2</th></tr></thead>
  <tbody><tr><td>f(x) = x²</td><td>4</td><td>1</td><td>0</td><td>1</td><td>4</td></tr></tbody>
</table>
<p>Each column is a point <span class="m">(x, f(x))</span> on the coordinate plane from lesson 1.2: (−2, 4), (−1, 1), (0, 0), (1, 1), (2, 4). Fill in every x in between and the points join into a smooth curve. That curve is the <b>graph</b> of the function, and we label it <span class="m">y = f(x)</span>: the height y of each point is the output.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'machine', rule: 'x^2', xs: '-2, -1, 0, 1, 2', height: 480, alt: 'The table of f(x) = x² is filled one input at a time; each pair drops onto the plane as a point, and the five points join into the curve y = x².' },
      caption: 'The table fills in one input at a time, and each pair (x, f(x)) drops onto the plane as a point. The last step joins the points into the curve y = x².',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['y = x^2', '(-2, 4)', '(-1, 1)', '(0, 0)', '(1, 1)', '(2, 4)'], editable: true, showSystem: false, view: { cx: 0, cy: 3.5, scale: 40 }, height: 400, alt: 'The graph of y = x² through the five table points (−2, 4), (−1, 1), (0, 0), (1, 1) and (2, 4).' },
      caption: 'The five table points sit on the curve y = x². Hover over the curve to read more points, for example at x = 1.5. Add the point (3, 9) — it lands on the curve too.',
    },
    {
      type: 'text',
      html: `
<p><b>The vertical line test.</b> On a graph, all the points with the same input x sit on one vertical line. So you can see “exactly one output” directly: slide a vertical line across the picture. If it never hits the graph more than once, the graph belongs to a function. If some vertical line hits it twice, that input has two outputs, and it is not a function. The curve <span class="m">x = y²</span> (a parabola lying on its side) fails: at x = 4 it has both y = 2 and y = −2, because 2² = 4 and (−2)² = 4.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'vline', eq: 'x = y^2', height: 420, alt: 'The sideways parabola x = y² with a vertical line sliding across: at x = −1 no hit, at x = 0 one hit, at x = 1 two hits (y = 1 and y = −1), at x = 4 two hits (y = 2 and y = −2), so it is not a function.' },
      caption: 'The vertical line stops at x = −1, 0, 1 and 4. Two hits at x = 1 and x = 4: not a function. Now type y = x^2: every vertical line hits it exactly once. Also try x^2 + y^2 = 25 (a circle) and x = 3.',
    },
    {
      type: 'text',
      html: `
<h2>Linear or not?</h2>
<p>Compare two tables. For <span class="m">f(x) = 2x + 1</span> the outputs at x = 0, 1, 2, 3 are 1, 3, 5, 7: each step of 1 in x adds the <b>same</b> amount, 2. For <span class="m">x²</span> at x = −2, −1, 0, 1, 2 the outputs 4, 1, 0, 1, 4 change by −3, −1, +1, +3: the change itself keeps changing.</p>
<p>A function whose output changes by the same amount for every step of 1 in x has a straight-line graph. It is called <b>linear</b>, and it can always be written as <span class="m">f(x) = m·x + c</span> — the slope and intercept you will meet in lesson 1.4. Everything else is <b>non-linear</b>, and its graph bends:</p>
<ul>
  <li>linear: <span class="m">3x − 2</span>, <span class="m">x/2 + 1</span>, <span class="m">5 − x</span>, and even <span class="m">5</span> (a flat line);</li>
  <li>non-linear: <span class="m">x²</span>, <span class="m">x³</span>, <span class="m">1/x</span>, <span class="m">√x</span> — x is squared, cubed, in a denominator or under a root.</li>
</ul>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'diffs', rule: '2x + 1', xs: '0, 1, 2, 3', height: 420, alt: 'For f(x) = 2x + 1 at x = 0, 1, 2, 3: each step of 1 to the right goes up by +2, the same stair every time, so the points lie on a straight line.' },
      caption: 'Each step of 1 to the right is drawn as a stair: across 1, then up by the change in y. For 2x + 1 every stair is the same, +2, so the points line up. Now type x^2 with the inputs −2, −1, 0, 1, 2: the stairs are −3, −1, +1, +3, and the points bend.',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['y = 2x + 1', 'y = x^2'], editable: true, showSystem: false, show: { icept: false }, view: { cx: 1, cy: 3.5, scale: 40 }, height: 400, alt: 'The straight line y = 2x + 1 and the curve y = x² on one graph; the panel marks the curve as not linear.' },
      caption: 'A line and a curve. The list on the left marks y = x² as “not linear”. Type more functions and see which ones are straight: y = 3x − 2, y = x^3, y = 5, y = x/2 + 1.',
    },
    { type: 'practice', generator: 'function-linear', count: 4, intro: 'In a table, compare how much y changes for each step in x. In a formula, look for x², x³, 1/x or √x.' },
    {
      type: 'text',
      html: `
<h2>Going backwards: which input?</h2>
<p>Sometimes you know the output and want the input. For <span class="m">f(x) = 3x − 2</span>, which x gives <span class="m">f(x) = 13</span>? Write the rule equal to 13 and undo the steps in reverse order:</p>
<p class="m">3x − 2 = 13 → 3x = 15 → x = 5</p>
<p>Check: <span class="m">f(5) = 3·5 − 2 = 13</span>. This kind of “solve for the unknown” is what lesson 1.5 does with two equations at once.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'undo', rule: '3x - 2', y: '13', height: 400, alt: 'Going backwards for f(x) = 3x − 2 and the output 13: add 2 to get 15, divide by 3 to get x = 5; on the graph, go across from 13 to the line and down to x = 5.' },
      caption: 'Start at the output 13 and undo the steps in reverse: add 2, then divide by 3. On the graph: go across from 13 to the line, then down to x = 5.',
    },
    { type: 'practice', generator: 'function-eval', count: 3, level: 3, title: 'Find the input', intro: 'Set the rule equal to the output, then undo the steps: remove the added number first, then divide.' },
    {
      type: 'ai',
      html: `
<p>An AI model <b>is</b> a function. The input is a list of numbers — the pixels of a photo, the size of a flat, the words of a sentence turned into numbers — and the output is a number or a list of numbers, such as a price or the chance that the photo shows a cat.</p>
<p>The model you will meet in lesson 1.4, <span class="m">price = w·size + b</span>, is a linear function. A neural network chains many functions: a linear step, then a simple non-linear function such as <span class="m">max(0, x)</span> (called <b>ReLU</b>), then another linear step, and so on. The non-linear pieces matter: a chain of only linear functions is still just one linear function, a straight line, however long the chain. You will build such a network in Track 7.</p>`,
    },
    {
      type: 'deepdive',
      title: 'Why does a chain of linear functions stay linear?',
      teaser: 'Put one straight-line rule into another and look at what comes out. Optional.',
      blocks: [
        {
          type: 'text',
          html: `
<p>Take two linear functions, <span class="m">f(x) = 2x + 1</span> and <span class="m">g(x) = 3x − 2</span>. A chain feeds the output of f into g: first f, then g. Write it out:</p>`,
        },
        {
          type: 'math',
          formula: 'g(f(x)) = 3·(2x + 1) − 2 = 6x + 3 − 2 = 6x + 1',
          caption: 'f first, then g: the result is again m·x + c',
          explain: [
            ['f(x) = 2x + 1', 'the first step'],
            ['3·(2x + 1)', 'g multiplies its input by 3 …'],
            ['− 2', '… and subtracts 2'],
            ['6x + 1', 'one linear function: slope 6 = 3·2, intercept 1'],
          ],
        },
        {
          type: 'text',
          html: `
<p>Check with a number: f(1) = 3 and g(3) = 7; the single rule gives 6·1 + 1 = 7 ✓. In general, <span class="m">g(f(x)) = p·(m·x + c) + q = (p·m)·x + (p·c + q)</span>: again a number times x plus a number. So however many linear steps you chain, the result is one straight line. A step like <span class="m">max(0, x)</span> breaks this: it is flat for negative x and slanted for positive x, so the chain can bend.</p>`,
        },
      ],
    },
    {
      type: 'code',
      title: 'A function in Python',
      intro: `<p>In Python you write a function with <span class="m">def</span>. Given a NumPy array of inputs, it computes all the outputs at once. <span class="m">np.diff(ys)</span> lists how much each output changes from the previous one.</p>
<p><b>Task:</b> make <span class="m">f</span> compute <span class="m">3x − 2</span> (in Python: <span class="m">3 * x - 2</span>). Run it and look at the changes: for a linear function they are all equal.</p>`,
      code: `import numpy as np

def f(x):
    return x        # TODO: return 3x - 2

xs = np.arange(-3, 6)   # -3, -2, ..., 5
ys = f(xs)

print("x:      ", xs)
print("f(x):   ", ys)
print("changes:", np.diff(ys))
plot(xs, ys, label="y = f(x)")
`,
      check: `import numpy as _np
assert f(0) == -2, f"f(0) should be 3*0 - 2 = -2, but your f gives {f(0)}."
assert f(5) == 13, "f(5) should be 13: that is the input found in the lesson."
assert _np.array_equal(f(_np.array([-1, 4])), [-5, 10]), "f should work on arrays too: f(-1) = -5 and f(4) = 10."
print("Correct: f(x) = 3x - 2. Every change is 3, so the function is linear with slope 3.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'For <span class="m">f(x) = x² − 1</span>, what is <span class="m">f(−3)</span>?',
          options: ['−10', '8', '10', '−8'],
          answer: 1,
          why: '(−3)² = (−3)·(−3) = 9, and 9 − 1 = 8. The answer −10 comes from treating (−3)² as −9, which forgets that two negatives multiply to a positive.',
        },
        {
          q: 'The inputs are x = 0, 1, 2, 3. Which list of outputs comes from a linear function?',
          options: ['0, 1, 4, 9', '1, 2, 4, 8', '5, 3, 1, −1', '0, 1, 8, 27'],
          answer: 2,
          why: '5, 3, 1, −1 goes down by 2 at every step, so the graph is a straight line (f(x) = −2x + 5). The others change by growing amounts: x², a doubling, and x³.',
        },
        {
          q: 'What does the graph of <span class="m">y = 5</span> look like?',
          options: ['A single point at (5, 5)', 'A vertical line through x = 5', 'A curve', 'A horizontal straight line'],
          answer: 3,
          why: 'Every input gives the output 5, so all points have height 5: (−1, 5), (0, 5), (2, 5), … They form a flat line. It is linear with slope 0. A vertical line would be x = 5.',
        },
        {
          q: 'Why does a neural network need non-linear functions such as <span class="m">max(0, x)</span> between its linear steps?',
          options: ['Without them the whole chain would still be one linear function — a straight line', 'They make the computer run faster', 'Linear functions cannot be computed on a GPU', 'They remove negative numbers from the data'],
          answer: 0,
          why: 'Putting a linear function into another linear function gives again a linear function, so stacking only linear steps can never model a curve. The non-linear pieces let the network bend. They are not about speed.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Function:</b> a rule that gives exactly one output f(x) for each input x; evaluate it by putting the number in place of x.</p>
<p><b>Graph:</b> plot the points (x, f(x)) from a table of values; the curve is y = f(x).</p>
<p><b>Linear:</b> equal changes in y for equal steps in x, form m·x + c, straight graph. x², x³, 1/x, √x are not linear.</p>
<p>An AI model is a function from input numbers to output numbers. Next: linear functions in detail — slope, intercepts and lines.</p>`,
    },
  ],
};
