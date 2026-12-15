/* Lesson 1.4 — template lesson that uses every block type (see docs/CONTENT_GUIDE.md). Numbers checked by hand and with Python. */
export default {
  id: 'la-1-4-lines',
  title: 'Linear equations and lines',
  minutes: 23,
  /* search engines: <meta name="description"> (120–160 chars, plain text) and JSON-LD "teaches" */
  seo: {
    description: 'Learn linear equations and lines from zero: slope, y = mx + c, standard form, x- and y-intercepts and points on a line, with an interactive graph.',
    teaches: ['Slope of a line', 'Slope-intercept form y = mx + c', 'Standard form of a linear equation', 'x- and y-intercepts', 'Checking if a point lies on a line'],
  },
  summary: 'An equation like <span class="m">y = 2x + 1</span> is a rule that turns every x into a y. Draw all those points and you get a straight line. In this lesson you learn to read a line from its equation: how steep it is, where it crosses the axes, and which points sit on it.',
  objectives: [
    'find the slope of a line from two points',
    'read the slope and the y-intercept from <span class="m">y = m·x + c</span>',
    'find where a line crosses the x-axis and the y-axis',
    'check whether a point lies on a line',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>An equation is a rule</h2>
<p>Take the equation <span class="m">y = 2x + 1</span>. Read it as a rule: <em>“take x, double it, add 1 — that is y.”</em></p>
<p>Pick a few values of x and apply the rule:</p>
<table>
  <thead><tr><th>x</th><th>y = 2x + 1</th><th>point (x, y)</th></tr></thead>
  <tbody>
    <tr><td>−1</td><td>2·(−1) + 1 = −1</td><td>(−1, −1)</td></tr>
    <tr><td>0</td><td>2·0 + 1 = 1</td><td>(0, 1)</td></tr>
    <tr><td>1</td><td>2·1 + 1 = 3</td><td>(1, 3)</td></tr>
    <tr><td>2</td><td>2·2 + 1 = 5</td><td>(2, 5)</td></tr>
  </tbody>
</table>
<p>Each row gives one point. Put the points on a grid and they line up perfectly. Fill in every x in between (also 0.5, 1.25, …) and the points join into one straight line. That is why an equation like this is called <b>linear</b>.</p>`,
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['y = 2x + 1'], editable: true, showSystem: false, height: 400 },
      caption: 'The line y = 2x + 1. Hover over it to read points. Try typing your own line, for example y = −x + 3.',
    },
    {
      type: 'text',
      html: `
<h2>Slope: how steep the line is</h2>
<p>Look at the table again. Every time x goes up by 1, y goes up by 2. That fixed “up by 2 for every 1 across” is the <b>slope</b> of the line.</p>
<p>You can measure the slope from any two points on the line. Go from the first point to the second and compare how much you moved up with how much you moved across:</p>`,
    },
    {
      type: 'math',
      formula: 'm = (y₂ − y₁) / (x₂ − x₁)',
      caption: 'slope = rise / run',
      explain: [
        ['m', 'the slope — how much y changes when x grows by 1'],
        ['(x₁, y₁)', 'the first point'],
        ['(x₂, y₂)', 'the second point'],
        ['y₂ − y₁', 'the <b>rise</b>: how far up (or down, if negative) you move'],
        ['x₂ − x₁', 'the <b>run</b>: how far across you move'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> Take the points (1, 3) and (3, 7). The rise is 7 − 3 = 4 and the run is 3 − 1 = 2, so the slope is 4 / 2 = <b>2</b>.</p>
<p>The sign of the slope tells you the direction:</p>
<ul>
  <li><b>positive</b> slope — the line goes <em>up</em> as you move right;</li>
  <li><b>negative</b> slope — the line goes <em>down</em> as you move right;</li>
  <li><b>zero</b> slope — the line is flat (horizontal), like <span class="m">y = 4</span>.</li>
</ul>
<p>A bigger number (ignoring the sign) means a steeper line: slope 5 is steeper than slope 1.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'slope', a: '(1, 3)', b: '(3, 7)', height: 420, alt: 'From P₁(1, 3): run 2 numbered steps right, then rise 4 steps up to P₂(3, 7); slope = 4/2 = 2, shown again as small stairs of 1 right, 2 up along the line.' },
      caption: 'Run 2 steps right, then rise 4 steps up: slope 4/2 = 2. The last step shows the same slope as smaller stairs, 1 right and 2 up. Try (0, 2) and (4, 0) for a negative slope, and (1, 4) and (5, 4) for slope 0.',
    },
    { type: 'practice', generator: 'line-slope', count: 4, intro: 'Find the slope from two points. Fractions like 3/4 and negative numbers are fine.' },
    {
      type: 'text',
      html: `
<h2>Slope–intercept form</h2>
<p>Most of the time a line is written like this:</p>`,
    },
    {
      type: 'math',
      formula: 'y = m·x + c',
      explain: [
        ['y', 'the output: how high the point is'],
        ['x', 'the input: how far right the point is'],
        ['m', 'the <b>slope</b>: how much y changes when x grows by 1'],
        ['c', 'the <b>y-intercept</b>: the value of y when x = 0, where the line crosses the y-axis'],
      ],
    },
    {
      type: 'text',
      html: `
<p>So in <span class="m">y = 2x + 1</span> the slope is 2 and the line crosses the y-axis at 1 — exactly what the table showed: the point (0, 1) is on it.</p>
<p>In <span class="m">y = −3x + 5</span> the slope is −3 (down 3 for every 1 to the right) and the y-intercept is 5.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'line', m: '2', c: '1', height: 420, alt: 'Drawing y = 2x + 1: start at (0, 1) on the y-axis, repeat 1 right and 2 up to (1, 3), (2, 5), (3, 7), go back to (−1, −1), then join the points into the line.' },
      caption: 'Start at c = 1 on the y-axis, then repeat “1 right, 2 up”. Try m = −3 and c = 5, then m = −2/3 and c = 4 (3 right, 2 down).',
    },
    {
      type: 'text',
      html: `
<h2>Standard form and intercepts</h2>
<p>Lines are also written as <span class="m">a·x + b·y = c</span>, for example <span class="m">2x + 3y = 12</span>. This is called <b>standard form</b>. It is the form you will use for systems of equations and matrices later.</p>
<p>Two points on such a line are very easy to find:</p>
<ul>
  <li><b>x-intercept</b> (where the line crosses the x-axis): there y = 0, so 2x = 12 and x = <b>6</b>. The point is (6, 0).</li>
  <li><b>y-intercept</b> (where the line crosses the y-axis): there x = 0, so 3y = 12 and y = <b>4</b>. The point is (0, 4).</li>
</ul>
<p>To get the slope, solve for y: 3y = 12 − 2x, so <span class="m">y = −(2/3)x + 4</span>. The slope is −2/3 and the y-intercept is 4 — the same 4 we just found.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'intercepts', eq: '2x + 3y = 12', height: 400, alt: 'The intercepts of 2x + 3y = 12: setting y = 0 gives (6, 0), setting x = 0 gives (0, 4), and the two points fix the line.' },
      caption: 'Step 1 sets y = 0 and finds (6, 0). Step 2 sets x = 0 and finds (0, 4). Then the two points fix the line. Try x + 2y = 8.',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['2x + 3y = 12', '(6, 0)', '(0, 4)'], editable: true, showSystem: false, height: 380 },
      caption: 'The line 2x + 3y = 12 with its two intercepts (6, 0) and (0, 4).',
    },
    { type: 'practice', generator: 'line-intercepts', count: 3, intro: 'Set y = 0 for the x-intercept and x = 0 for the y-intercept.' },
    {
      type: 'text',
      html: `
<h2>Is a point on the line?</h2>
<p>A point lies on a line exactly when its numbers make the equation true. To test it, put the numbers in.</p>
<p>Is (3, 2) on <span class="m">2x + 3y = 12</span>? Left side: 2·3 + 3·2 = 6 + 6 = 12. That equals the right side, so <b>yes</b>.</p>
<p>Is (1, 3) on it? 2·1 + 3·3 = 2 + 9 = 11, and 11 ≠ 12, so <b>no</b>. The point is close to the line but not on it.</p>`,
    },
    { type: 'practice', generator: 'point-on-line', count: 3 },
    {
      type: 'ai',
      html: `
<p>The simplest machine-learning model is a line. Suppose you want to predict the price of a flat from its size. A <b>linear model</b> guesses</p>
<p class="m">price = w · size + b</p>
<p>This is <span class="m">y = m·x + c</span> with new names: the slope is called the <b>weight</b> w and the intercept is called the <b>bias</b> b. “Training” the model means finding the w and b whose line passes as close as possible to the real data points.</p>
<p>A neural network is built from millions of these weights and biases. You will train exactly this model yourself in Track 7.</p>`,
    },
    {
      type: 'code',
      title: 'A line in NumPy',
      intro: `<p>Your turn in Python. The code below draws the line <span class="m">y = m·x + c</span>. Right now <span class="m">m = 1</span> and <span class="m">c = 0</span>.</p>
<p><b>Task:</b> change <span class="m">m</span> and <span class="m">c</span> so the line passes through the points (0, 4) and (2, 0). Then press Run. Hint: the y-intercept is the easy one; then use the slope formula.</p>`,
      code: `import numpy as np

m = 1   # slope
c = 0   # y-intercept

x = np.arange(-2, 5)        # -2, -1, 0, 1, 2, 3, 4
y = m * x + c

print("x:", x)
print("y:", y)
plot(x, y, label="y = m·x + c")
`,
      check: `assert m * 0 + c == 4, "At x = 0 the line should give y = 4. Which number sets the value at x = 0?"
assert m * 2 + c == 0, "At x = 2 the line should give y = 0. Use the slope formula: (0 − 4) / (2 − 0)."
print("Correct: m = -2 and c = 4, so the line is y = -2x + 4.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What is the slope of <span class="m">y = −3x + 5</span>?',
          options: ['5', '−3', '3', '−5/3'],
          answer: 1,
          why: 'In y = m·x + c the slope is the number in front of x, here −3. The 5 is the y-intercept.',
        },
        {
          q: 'A line goes through (0, 2) and (4, 0). Where does it cross the y-axis?',
          options: ['At y = 4', 'At y = 0', 'At y = 2', 'At y = −1/2'],
          answer: 2,
          why: 'The point (0, 2) has x = 0, so it is on the y-axis: the y-intercept is 2. (The slope is (0 − 2) / (4 − 0) = −1/2.)',
        },
        {
          q: 'What is the slope of a horizontal line such as <span class="m">y = 4</span>?',
          options: ['0', '4', '1', 'It has no slope'],
          answer: 0,
          why: 'Moving right never changes y, so the rise is always 0 and the slope is 0 / run = 0.',
        },
        {
          q: 'Which point lies on the line <span class="m">x + 2y = 8</span>?',
          options: ['(3, 2)', '(2, 3)', '(4, 3)', '(8, 1)'],
          answer: 1,
          why: '2 + 2·3 = 8. The others give 3 + 4 = 7, 4 + 6 = 10 and 8 + 2 = 10.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Slope</b> = rise / run = (y₂ − y₁) / (x₂ − x₁): how much y changes when x grows by 1.</p>
<p><b>y = m·x + c</b>: m is the slope, c is where the line crosses the y-axis.</p>
<p><b>a·x + b·y = c</b>: set y = 0 for the x-intercept, x = 0 for the y-intercept.</p>
<p>A point is on a line when its numbers make the equation true. Next: two lines at once — where do they meet?</p>`,
    },
  ],
};
