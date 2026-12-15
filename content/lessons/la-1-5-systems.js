/* Lesson 1.5 — systems of two equations. Every number recomputed with Python (see the Track 1 report). */
export default {
  id: 'la-1-5-systems',
  title: 'Systems of two equations',
  minutes: 30,
  seo: {
    description: 'Solve systems of two linear equations step by step: graph view, substitution, elimination, the determinant test and the reciprocal substitution trick.',
    teaches: ['What a system of linear equations is', 'One, no or infinitely many solutions', 'The determinant test for a 2×2 system', 'Solving by substitution', 'Solving by elimination', 'Substitution u = 1/(x + y), v = 1/(x − y) for equations with variables in denominators'],
  },
  summary: 'Lesson 1.4 ended with a question: when you draw two lines, where do they meet? The meeting point is the one (x, y) that makes both equations true at once. In this lesson you find it from the graph, by substitution and by elimination, learn to tell in advance whether there is one answer, none or infinitely many, and use a substitution trick for equations with x and y in a denominator.',
  objectives: [
    'read the solution of a system of two equations from a graph',
    'tell whether a system has one solution, none or infinitely many',
    'solve a system by substitution and by elimination',
    'solve equations like <span class="m">10/(x+y) + 2/(x−y) = 4</span> with the substitution u = 1/(x+y), v = 1/(x−y)',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Two equations, one point</h2>
<p>Two friends have 5 apples together, and one has 1 apple more than the other. How many does each have? Call the numbers x and y. The two facts become two equations:</p>
<p class="m">x + y = 5 &nbsp;&nbsp; and &nbsp;&nbsp; x − y = 1</p>
<p>Two or more equations that must be true at the same time are called a <b>system of equations</b>. A <b>solution</b> is a pair (x, y) that makes <em>every</em> equation true.</p>
<p>From lesson 1.4 you know that each equation is a line: all its solutions together. A point that lies on <b>both</b> lines solves both equations. So the solution of the system is where the two lines <b>cross</b>. Here that is <span class="m">(3, 2)</span>. Check it: 3 + 2 = 5 and 3 − 2 = 1. So one friend has 3 apples and the other has 2.</p>`,
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['x + y = 5', 'x - y = 1'], editable: true, showSystem: false, height: 400, alt: 'The lines x + y = 5 and x − y = 1 crossing at the point (3, 2).' },
      caption: 'The two lines cross at (3, 2). Hover over the crossing point. Then change the second equation to x − y = 3 and watch the point move to (4, 1).',
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'both', eq1: 'x + y = 5', eq2: 'x - y = 1', p: '(4, 1)', height: 420, alt: 'The lines x + y = 5 and x − y = 1 and a point P(4, 1): 4 + 1 = 5 is true, so P is on line 1, but 4 − 1 = 3, not 1, so P is not on line 2 and is not a solution.' },
      caption: 'P(4, 1) makes x + y = 5 true but x − y = 1 false: it is on line 1 only. Drag P around. Only one spot makes both equations true: (3, 2), where the lines cross.',
    },
    {
      type: 'text',
      html: `
<h2>One, none or infinitely many</h2>
<p>Two straight lines can meet in only three ways:</p>
<ul>
  <li><b>They cross</b> at one point → exactly <b>one solution</b>.</li>
  <li><b>They are parallel</b> (same slope, different place), like <span class="m">x + y = 5</span> and <span class="m">x + y = 8</span> → they never meet: <b>no solution</b>. No two numbers add up to both 5 and 8.</li>
  <li><b>They are the same line</b>, like <span class="m">x + y = 5</span> and <span class="m">2x + 2y = 10</span> (the second is the first doubled) → every point on the line works: <b>infinitely many solutions</b>.</li>
</ul>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'cases', eq1: 'x + y = 5', eq2: 'x - y = 1', height: 420, alt: 'Line 1 x + y = 5 stays. Line 2 starts as x − y = 1, crossing at (3, 2); it turns into x + y = 8, parallel, with no crossing; then it slides onto line 1 as 2x + 2y = 10, the same line.' },
      caption: 'Press Play: line 2 crosses line 1 once, then turns until it is parallel (no meeting point), then slides onto line 1 (every point shared). D is shown at every stage.',
    },
    {
      type: 'text',
      html: `
<p>You can tell which case you have without drawing. Write the system as <span class="m">a₁x + b₁y = c₁</span> and <span class="m">a₂x + b₂y = c₂</span> and compute one number from the four numbers in front of x and y:</p>`,
    },
    {
      type: 'math',
      formula: 'D = a₁·b₂ − a₂·b₁',
      caption: 'the determinant of the system (a preview of lesson 3.6)',
      explain: [
        ['a₁, b₁', 'the numbers in front of x and y in the first equation'],
        ['a₂, b₂', 'the numbers in front of x and y in the second equation'],
        ['D ≠ 0', 'the lines cross: exactly one solution'],
        ['D = 0', 'the lines are parallel (no solution) or the same line (infinitely many)'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Examples.</b> For <span class="m">x + y = 5</span> and <span class="m">x − y = 1</span>: D = 1·(−1) − 1·1 = −2, not 0, so there is exactly one solution. For <span class="m">x + y = 5</span> and <span class="m">2x + 2y = 10</span>: D = 1·2 − 2·1 = 0, so the lines are parallel or the same; here they are the same line. The number D is called the <b>determinant</b>. You will meet it again in Track 3, where it measures how a matrix stretches space.</p>`,
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['x + y = 5', 'x + y = 8'], editable: true, showSystem: true, height: 420, alt: 'Two parallel lines x + y = 5 and x + y = 8, with a panel that shows the system and says it has no solution.' },
      caption: 'Parallel lines: no solution. The System panel shows the numbers of the system and its verdict. Change the second line to 2x + 2y = 10 (same line), then to x − y = 1 (one crossing).',
    },
    { type: 'practice', generator: 'solve-2x2', level: 2, count: 3, title: 'How many solutions?', intro: 'Is one equation a multiple of the other on the left side? Then compare the right sides. Or compute D.' },
    {
      type: 'deepdive',
      title: 'Why only these three cases, and why does D = 0 mean parallel?',
      teaser: 'Two different lines can never share two points, and D compares the two slopes. Optional.',
      blocks: [
        {
          type: 'text',
          html: `
<h3>Two different lines meet at most once</h3>
<p>Through two points there is only one straight line. Suppose two lines shared two points A and B. Each of them would be “the straight line through A and B”, so they would be the same line. So two <em>different</em> lines share at most one point: they cross once, or not at all. Those are the three cases: one point, no point, or the same line.</p>`,
        },
        {
          type: 'widget', name: 'plane-steps',
          config: { mode: 'twopts', a: '(1, 1)', b: '(4, 3)', height: 400, alt: 'Line 1 through A(1, 1) and B(4, 3) with slope 2/3; a second line through A with slope 5/3 misses B by 3, turned to slope −1/3 it misses B by 3 again, and turned until it reaches B it lies exactly on line 1.' },
          caption: 'Line 2 turns around A. It misses B until its slope is 2/3, and then it lies exactly on line 1. Only one straight line goes through both A and B.',
        },
        {
          type: 'text',
          html: `
<h3>D = 0 means the same slope</h3>
<p>Solve <span class="m">a₁x + b₁y = c₁</span> for y (when b₁ ≠ 0): <span class="m">y = −(a₁/b₁)·x + c₁/b₁</span>. So its slope is <span class="m">−a₁/b₁</span>, and the slope of the second line is <span class="m">−a₂/b₂</span>. The two slopes are equal exactly when</p>`,
        },
        {
          type: 'math',
          formula: 'a₁/b₁ = a₂/b₂  ⟺  a₁·b₂ = a₂·b₁  ⟺  D = a₁·b₂ − a₂·b₁ = 0',
          caption: 'multiply both sides by b₁·b₂',
          explain: [
            ['a₁/b₁ = a₂/b₂', 'the two lines have the same slope'],
            ['D = 0', 'the same statement, with no division'],
          ],
        },
        {
          type: 'text',
          html: `
<p>Same slope means parallel or the same line, so D = 0 means no solution or infinitely many. D ≠ 0 means different slopes, so the lines cross exactly once. The form without division also covers vertical lines: if b₁ = b₂ = 0, both lines are vertical (parallel or the same), and indeed D = a₁·0 − a₂·0 = 0. Example: <span class="m">x + y = 5</span> has slope −1/1 = −1 and <span class="m">x − y = 1</span> has slope −1/(−1) = 1; different, and D = −2 ≠ 0.</p>`,
        },
      ],
    },
    {
      type: 'text',
      html: `
<h2>Substitution</h2>
<p>Reading a crossing point from a graph is not exact when the answer is something like 2.37. Algebra gives the exact answer. The first method is <b>substitution</b>: use one equation to say what one unknown equals, then put that into the other equation.</p>
<p><b>Example.</b> Solve <span class="m">y = 2x − 1</span> and <span class="m">x + y = 8</span>.</p>
<ol>
  <li>The first equation already says what y is. Replace y in the second equation by <span class="m">2x − 1</span>: <span class="m">x + (2x − 1) = 8</span>.</li>
  <li>Now there is only one unknown: <span class="m">3x − 1 = 8</span>, so <span class="m">3x = 9</span> and <span class="m">x = 3</span>.</li>
  <li>Put x back into the first equation: <span class="m">y = 2·3 − 1 = 5</span>.</li>
  <li>Check in both: 5 = 2·3 − 1 ✓ and 3 + 5 = 8 ✓. The solution is <span class="m">(3, 5)</span>.</li>
</ol>
<p>If no equation is solved for x or y yet, rearrange one first. For <span class="m">2x + y = 7</span>, move 2x to the other side: <span class="m">y = 7 − 2x</span>.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'subst', eq1: 'y = 2x - 1', eq2: 'x + y = 8', height: 420, alt: 'Substitution for y = 2x − 1 and x + y = 8: x + (2x − 1) = 8 gives 3x = 9 and x = 3; then y = 2·3 − 1 = 5, the point (3, 5) where the two lines cross.' },
      caption: 'Equation 1 says what y is, so put it into equation 2 and solve for x. Then go up to the crossing point (3, 5). Try 2x + y = 7 with 3x + 2y = 12: the first step rearranges it to y = −2x + 7.',
    },
    { type: 'practice', generator: 'substitution-solve', count: 3 },
    {
      type: 'text',
      html: `
<h2>Elimination</h2>
<p>The second method is <b>elimination</b>: add or subtract the two equations so that one unknown disappears.</p>
<p><b>Example 1.</b> In <span class="m">3x + 2y = 16</span> and <span class="m">x − 2y = 0</span> the y terms are +2y and −2y. Add the equations, left side to left side and right side to right side: <span class="m">4x = 16</span>, so <span class="m">x = 4</span>. Then <span class="m">4 − 2y = 0</span> gives <span class="m">y = 2</span>. Check: 3·4 + 2·2 = 16 ✓.</p>
<p><b>Example 2.</b> In <span class="m">2x + y = 7</span> and <span class="m">3x + 2y = 12</span> nothing cancels yet. Multiply the first equation by 2 so it has 2y too: <span class="m">4x + 2y = 14</span>. Now subtract the second equation: <span class="m">(4x − 3x) + (2y − 2y) = 14 − 12</span>, so <span class="m">x = 2</span>. Then <span class="m">2·2 + y = 7</span> gives <span class="m">y = 3</span>. Check: 3·2 + 2·3 = 12 ✓.</p>
<p>Multiplying both sides of an equation by the same number does not change its solutions: <span class="m">4x + 2y = 14</span> is the same line as <span class="m">2x + y = 7</span>.</p>
<p>Adding two equations also gives a true equation for the solution point, so it is again a line through the crossing. When y cancels, that new line is <span class="m">x = 4</span>: a vertical line straight through the crossing point. That is the picture of elimination.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'elim', eq1: '3x + 2y = 16', eq2: 'x - 2y = 0', height: 420, alt: 'Elimination for 3x + 2y = 16 and x − 2y = 0: adding gives 4x = 16, the vertical line x = 4 through the crossing; then 3·4 + 2y = 16 gives y = 2, and (4, 2) checks in both equations.' },
      caption: 'Example 1: +2y and −2y cancel when you add, leaving 4x = 16. The vertical line x = 4 passes through the crossing; go up to y = 2. Now type Example 2: 2x + y = 7 and 3x + 2y = 12 (multiply the first by 2, then subtract).',
    },
    {
      type: 'widget', name: 'elimination',
      config: { a: '2 1 | 7\n3 2 | 12', op: 'solve', ops: ['solve', 'det'], height: 420, alt: 'An elimination calculator solving 2x + y = 7 and 3x + 2y = 12 step by step, giving x = 2 and y = 3.' },
      caption: 'Example 2 in the elimination calculator: each row is one equation (the numbers in front of x and y, a bar, then the right side). Press the button to see every step. Try det to get D = 2·2 − 3·1 = 1. Then type your own system.',
    },
    { type: 'practice', generator: 'solve-2x2', count: 4, title: 'Solve two equations', intro: 'Use whichever method you like. Fractions like 7/3 are fine. Later problems may have no solution or infinitely many — type none or infinite.' },
    {
      type: 'text',
      html: `
<h2>A trick for x and y in the denominator</h2>
<p>Some systems are not linear but can be made linear. Look at this one:</p>
<p class="m">10/(x+y) + 2/(x−y) = 4 <br> 15/(x+y) − 5/(x−y) = −2</p>
<p>x and y are inside denominators, so these are curves, not lines (lesson 1.3). But both equations contain the same two pieces, <span class="m">1/(x+y)</span> and <span class="m">1/(x−y)</span>. Give them new names:</p>`,
    },
    {
      type: 'math',
      formula: 'u = 1/(x + y), &nbsp;&nbsp; v = 1/(x − y)',
      caption: 'substitution: new unknowns for the repeated pieces',
      explain: [
        ['u', 'a new unknown that stands for 1/(x + y)'],
        ['v', 'a new unknown that stands for 1/(x − y)'],
        ['10/(x+y)', 'is 10 · 1/(x+y), so it becomes 10u'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The system turns into an ordinary linear one:</p>
<p class="m">10u + 2v = 4 <br> 15u − 5v = −2</p>
<ol>
  <li><b>Eliminate v.</b> Multiply the first equation by 5 and the second by 2: <span class="m">50u + 10v = 20</span> and <span class="m">30u − 10v = −4</span>. Add them: <span class="m">80u = 16</span>, so <span class="m">u = 16/80 = 1/5</span>.</li>
  <li><b>Find v.</b> <span class="m">10·(1/5) + 2v = 4</span> → <span class="m">2 + 2v = 4</span> → <span class="m">v = 1</span>.</li>
  <li><b>Go back to x and y.</b> u = 1/(x+y) = 1/5 means <span class="m">x + y = 5</span>; v = 1/(x−y) = 1 means <span class="m">x − y = 1</span>.</li>
  <li>That is the apple system from the start of this lesson: <span class="m">x = 3, y = 2</span>.</li>
</ol>
<p>Check in the original equations: <span class="m">10/5 + 2/1 = 2 + 2 = 4</span> ✓ and <span class="m">15/5 − 5/1 = 3 − 5 = −2</span> ✓. One condition: x + y and x − y must not be 0, because you cannot divide by 0.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'recip', eq1: '10/(x+y) + 2/(x-y) = 4', eq2: '15/(x+y) - 5/(x-y) = -2', height: 460, alt: 'A flow diagram: the pieces 1/(x + y) and 1/(x − y) are renamed u and v, the linear system 10u + 2v = 4 and 15u − 5v = −2 gives u = 1/5 and v = 1, flipping back gives x + y = 5 and x − y = 1, so x = 3 and y = 2.' },
      caption: 'The round trip: rename the pieces, solve an ordinary linear system for u and v, flip back, solve for x and y, then check in the original equations. Then try 12/(x+y) + 4/(x−y) = 4 with 18/(x+y) − 2/(x−y) = 2.',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['10/(x+y) + 2/(x-y) = 4', '15/(x+y) - 5/(x-y) = -2'], editable: true, showSystem: true, height: 440, alt: 'The two curves 10/(x+y) + 2/(x−y) = 4 and 15/(x+y) − 5/(x−y) = −2 meeting at (3, 2), with the substitution steps in the side panel.' },
      caption: 'Both equations drawn as curves; they meet at (3, 2). The System panel does the substitution u = 1/(x+y), v = 1/(x−y) step by step. Change a number, for example 4 to 6, and watch the curves and the solution change.',
    },
    { type: 'practice', generator: 'reciprocal-system', count: 3, intro: 'Name the pieces u and v, solve the linear system for u and v, then flip: u = 1/5 means the denominator is 5.' },
    {
      type: 'ai',
      html: `
<p>Training a model means <b>solving for unknown numbers</b>. Take the linear model <span class="m">y = w·x + b</span> from lesson 1.4 and two data points, (1, 3) and (2, 5). Each data point gives one equation in the unknowns w and b:</p>
<p class="m">w + b = 3 &nbsp;&nbsp; and &nbsp;&nbsp; 2w + b = 5</p>
<p>Subtracting gives <span class="m">w = 2</span>, then <span class="m">b = 1</span>: the model is <span class="m">y = 2x + 1</span>. That is training, done by elimination.</p>
<p>Real data has thousands of points that do not lie exactly on one line, so there are far more equations than unknowns and no exact solution. Then we look for the w and b that make the total error as small as possible. That method is called <b>least squares</b> (lesson 4.2), and it is how linear regression is trained.</p>`,
    },
    {
      type: 'code',
      title: 'Let NumPy solve the system',
      intro: `<p>NumPy can solve a system for you. You give it a table <span class="m">A</span> with the numbers in front of x and y (one row per equation) and a list <span class="m">b</span> with the right sides. In Track 3 you will learn that A is called a <b>matrix</b>; for now it is just the table of coefficients.</p>
<p><b>Task:</b> fill in <span class="m">A</span> and <span class="m">b</span> for Example 2: <span class="m">2x + y = 7</span> and <span class="m">3x + 2y = 12</span>. Run it: the answer should be x = 2, y = 3.</p>`,
      code: `import numpy as np

A = np.array([[1.0, 0.0],      # TODO: numbers in front of x and y in equation 1
              [0.0, 1.0]])     # TODO: numbers in front of x and y in equation 2
b = np.array([0.0, 0.0])       # TODO: the right sides

solution = np.linalg.solve(A, b)
print("x, y =", solution)
`,
      check: `import numpy as _np
_A = _np.asarray(A, dtype=float); _b = _np.asarray(b, dtype=float)
assert _A.shape == (2, 2) and _b.shape == (2,), "A should be 2 rows of 2 numbers and b a list of 2 numbers."
_rows = sorted(tuple(_A[i].tolist() + [_b[i]]) for i in range(2))
assert _rows == [(2.0, 1.0, 7.0), (3.0, 2.0, 12.0)], "Each row of A holds the numbers in front of x and y of one equation, and b holds the right sides: [[2, 1], [3, 2]] and [7, 12]."
assert _np.allclose(_np.linalg.solve(_A, _b), [2, 3]), "The solution should be x = 2, y = 3."
print("Correct: NumPy finds x = 2, y = 3, the same answer as elimination by hand.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'The graphs of two equations are parallel lines. How many solutions does the system have?',
          options: ['Exactly one', 'None', 'Infinitely many', 'Two'],
          answer: 1,
          why: 'A solution must lie on both lines. Parallel lines never meet, so no point lies on both. Infinitely many solutions happens only when the two lines are the same line.',
        },
        {
          q: 'For a system <span class="m">a₁x + b₁y = c₁</span>, <span class="m">a₂x + b₂y = c₂</span> you find <span class="m">D = a₁b₂ − a₂b₁ = 0</span>. What does that tell you?',
          options: ['The solution is x = 0, y = 0', 'There is exactly one solution', 'The lines are parallel or the same line, so there is no solution or infinitely many', 'You made a mistake, because D is never 0'],
          answer: 2,
          why: 'D = 0 means the two lines have the same slope, so they cannot cross at a single point. Whether there is no solution or infinitely many depends on the right sides c₁ and c₂. D says nothing about the point (0, 0).',
        },
        {
          q: 'You substituted <span class="m">u = 1/(x+y)</span> and found <span class="m">u = 1/5</span>. What does that tell you about x and y?',
          options: ['x + y = 1/5', 'x + y = −5', 'x = 1/5', 'x + y = 5'],
          answer: 3,
          why: 'If 1/(x+y) = 1/5, then x + y = 5 (flip both sides). Forgetting to flip back, and answering x + y = 1/5, is the most common slip with this trick.',
        },
        {
          q: 'A linear model <span class="m">y = w·x + b</span> must pass exactly through two data points. What is “training” it?',
          options: ['Solving a system of two equations for the unknowns w and b', 'Choosing x and y at random', 'Drawing the two points on a graph', 'Computing the distance between the two points'],
          answer: 0,
          why: 'Each data point gives one equation with the unknowns w and b; solving the system finds the line through both points. With many noisy points there is no exact solution, and least squares (lesson 4.2) finds the best compromise.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>System:</b> the solution makes every equation true; for two lines it is the crossing point.</p>
<p><b>Three cases:</b> D = a₁b₂ − a₂b₁ ≠ 0 → one solution; D = 0 → parallel (none) or the same line (infinitely many).</p>
<p><b>Substitution:</b> express one unknown, put it into the other equation. <b>Elimination:</b> scale and add or subtract the equations so one unknown cancels.</p>
<p><b>Reciprocal trick:</b> u = 1/(x+y), v = 1/(x−y) makes the system linear; solve for u, v, then flip back. Next: Track 2 — vectors, where a pair like (3, 2) becomes an arrow.</p>`,
    },
  ],
};
