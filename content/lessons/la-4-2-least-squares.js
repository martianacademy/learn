/* Lesson 4.2 — Least squares and linear regression. Every number checked with Python (see the Track 4 report). */
export default {
  id: 'la-4-2-least-squares',
  title: 'Least squares and linear regression',
  minutes: 25,
  seo: {
    description: 'Learn least squares and linear regression from scratch: best-fit lines, squared error, the normal equations AᵀA·x̂ = Aᵀb and the projection picture.',
    teaches: ['Overdetermined systems with no exact solution', 'Squared error of a fitted line', 'The normal equations AᵀA·x̂ = Aᵀb', 'Least squares as a projection', 'Linear regression with NumPy lstsq'],
  },
  summary: 'Real data never sits exactly on a line, so the equations “line passes through every point” have no solution. Least squares picks the line whose squared errors add up to the smallest total. That one idea is linear regression, the starting point of machine learning.',
  objectives: [
    'explain why a system with more equations than unknowns usually has no exact solution',
    'compute the squared error of a candidate line',
    'solve the normal equations AᵀA·x̂ = Aᵀb for a best-fit line',
    'fit y = w·x + b in NumPy with lstsq and with the normal equations',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Too many equations</h2>
<p>You record three data points: after 1 hour of practice a score of 1, after 2 hours a score of 2, after 3 hours a score of 2 (toy numbers). You want a straight line <span class="m">y = w·x + b</span> through them, where <span class="m">w</span> is the slope and <span class="m">b</span> the intercept.</p>
<p>“The line passes through the point” gives one equation per point, with the unknowns w and b:</p>
<p class="m">w + b = 1    2w + b = 2    3w + b = 2</p>
<p>The first two give <span class="m">w = 1, b = 0</span>, but then the third says <span class="m">3 = 2</span>. There is no exact solution. With three equations and only two unknowns, this is the usual situation: an <b>overdetermined</b> system. Data is noisy, so points almost never sit exactly on a line.</p>
<p>So we change the question. Instead of “which line goes through every point?” we ask “which line comes <em>closest</em> to all of them?”</p>`,
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['x + y = 1', '2x + y = 2', '3x + y = 2'], height: 420 },
      caption: 'Here x stands for w and y stands for b: each line is one data point’s equation. The three lines do not meet at one point, so the widget marks the least-squares point instead, about (0.5, 0.67). Change the last equation to 3x + y = 3 (that is, move the third data point to (3, 3)) and the three lines meet at (1, 0): the line y = x then fits all three points exactly.',
    },
    {
      type: 'text',
      html: `
<h2>Measuring “closest”: the squared error</h2>
<p>For any candidate line, the <b>error</b> (or <b>residual</b>) at a point is the actual y minus the y the line predicts: <span class="m">eᵢ = yᵢ − (w·xᵢ + b)</span>. Some errors are positive, some negative, so we square them before adding. The total is the <b>sum of squared errors</b>.</p>
<p>Try the line <span class="m">y = x</span> (w = 1, b = 0): predictions 1, 2, 3; errors 0, 0, −1; sum of squares <span class="m">0 + 0 + 1 = 1</span>.</p>
<p>Try the line <span class="m">y = 0.5x + 2/3</span>: predictions 7/6, 5/3, 13/6; errors −1/6, 1/3, −1/6; sum of squares <span class="m">1/36 + 4/36 + 1/36 = 1/6 ≈ 0.167</span>. Much better. In fact no line does better than this one, as you will see next.</p>
<p><b>Least squares</b> means: choose w and b to make the sum of squared errors as small as possible. Squaring punishes big misses much more than small ones, and it leads to a neat formula.</p>`,
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['(1, 1)', '(2, 2)', '(3, 2)', 'y = 0.5x + 2/3'], showSystem: false, height: 380 },
      caption: 'The three data points and the least-squares line. Edit the line to y = x: it passes through the first two points but misses (3, 2) by 1. Edit it back, or try your own w and b, and compare how far the points are from the line.',
    },
    {
      type: 'text',
      html: `
<h2>The normal equations</h2>
<p>Write the system as one matrix equation (lesson 3.2). Each row of A is <span class="m">(xᵢ, 1)</span>, the unknown vector is <span class="m">(w, b)</span>, and the vector y holds the y-values:</p>
<p class="m">A = [1 1; 2 1; 3 1]    A·(w, b) = y    y = (1, 2, 2)</p>
<p>The best (w, b), written <span class="m">x̂</span> (“x-hat”), solves a smaller, square system called the <b>normal equations</b>. Textbooks usually call the right-hand side b and write <span class="m">AᵀA·x̂ = Aᵀb</span>; here it is y, so that b can stay the intercept.</p>`,
    },
    {
      type: 'math',
      formula: 'AᵀA · x̂ = Aᵀy',
      caption: 'the normal equations (often written AᵀA·x̂ = Aᵀb)',
      explain: [
        ['A', 'the tall matrix: one row per data point, one column per unknown'],
        ['Aᵀ', 'A transposed (lesson 3.5): rows become columns'],
        ['AᵀA', 'a small square matrix, here 2 × 2'],
        ['y', 'the data: one y-value per point'],
        ['x̂', 'the least-squares answer (w, b)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For our data:</p>
<p class="m">AᵀA = [1²+2²+3²  1+2+3; 1+2+3  3] = [14 6; 6 3]    Aᵀy = (1·1+2·2+3·2, 1+2+2) = (11, 5)</p>
<p>Solve <span class="m">14w + 6b = 11</span> and <span class="m">6w + 3b = 5</span>. Subtract twice the second from the first: <span class="m">2w = 1</span>, so <span class="m">w = 0.5</span>, and then <span class="m">3b = 5 − 3 = 2</span>, so <span class="m">b = 2/3</span>. That is the line you saw above.</p>
<h3>Why it works: a projection</h3>
<p>Every vector <span class="m">A·x</span> is a combination of A’s columns, so it lies in the <b>column space</b> of A (lesson 3.9). The vector y of data values does not lie there — that is why there is no exact solution. The closest point of the column space to y is the <b>projection</b> of y onto it (lesson 2.5, now onto a whole plane instead of a line), and the leftover error <span class="m">e = y − A·x̂</span> is perpendicular to every column of A. In symbols <span class="m">Aᵀ(y − A·x̂) = 0</span>, which rearranges to the normal equations.</p>
<p>Check it on our data: the errors are <span class="m">e = (−1/6, 1/3, −1/6)</span>. Against the column of 1s: <span class="m">−1/6 + 1/3 − 1/6 = 0</span>. Against the column of x-values: <span class="m">−1/6 + 2/3 − 1/2 = 0</span>. Perpendicular to both, exactly as promised.</p>`,
    },
    { type: 'practice', generator: 'least-squares-line', count: 3, level: 1, intro: 'Build AᵀA from Σx², Σx and n, and Aᵀy from Σxy and Σy. Then solve the 2 × 2 system.' },
    { type: 'practice', generator: 'least-squares-line', count: 3, title: 'Least-squares line: other x-values', intro: 'Same method with different x-values and with four points. The answers are whole numbers.' },
    {
      type: 'ai',
      html: `
<p>What you just did is <b>linear regression</b>, one of the oldest and most used models in statistics and machine learning. Given examples (x, y), it learns the weights of a linear rule <span class="m">y ≈ w·x + b</span> by minimising the squared error. With many input features the rule becomes <span class="m">y ≈ w₁x₁ + w₂x₂ + … + b</span>, and A simply gets more columns; the normal equations stay the same.</p>
<p>The same idea of minimising a <b>mean squared error</b> (the sum of squared errors divided by the number of examples) is a standard training loss when a neural network predicts a number, such as a price or a temperature. For those bigger models there is no neat formula like the normal equations, so they are trained step by step with gradient descent (Track 5). Least squares is the special case where the best weights can be written down exactly.</p>`,
    },
    {
      type: 'code',
      title: 'Fit a line in NumPy, two ways',
      intro: `<p>Toy data: hours of practice and a test score. <span class="m">np.linalg.lstsq(A, y, rcond=None)</span> is NumPy’s least-squares solver; <span class="m">np.linalg.solve(M, v)</span> solves a square system <span class="m">M·x = v</span>.</p>
<p><b>Task:</b> finish <span class="m">fit_line(x, y)</span> so that it builds A with rows (xᵢ, 1) and returns <span class="m">(w, b)</span> by solving the normal equations <span class="m">AᵀA·x̂ = Aᵀy</span>. Both methods should print w = 4.1 and b = 47.7.</p>`,
      code: `import numpy as np

def fit_line(x, y):
    # TODO: build A (rows (x_i, 1)) and solve the normal equations A^T A x_hat = A^T y
    A = np.column_stack([x, np.ones_like(x)])
    w, b = 0.0, 0.0
    return w, b

hours = np.array([1, 2, 3, 4, 5], dtype=float)
score = np.array([52, 55, 61, 64, 68], dtype=float)

A = np.column_stack([hours, np.ones_like(hours)])
sol, *_ = np.linalg.lstsq(A, score, rcond=None)
print("lstsq:            w = %.3f, b = %.3f" % (sol[0], sol[1]))

w, b = fit_line(hours, score)
print("normal equations: w = %.3f, b = %.3f" % (w, b))
scatter(hours, score, label="data")
plot(hours, w * hours + b, label="your line")
`,
      check: `import numpy as _np
for _x, _y in [([1, 2, 3, 4, 5], [52, 55, 61, 64, 68]), ([1, 2, 3], [1, 2, 2]), ([-1, 0, 2, 5], [3, 1, 0, -4])]:
    _x, _y = _np.array(_x, float), _np.array(_y, float)
    _w, _b = fit_line(_x, _y)
    _want = _np.polyfit(_x, _y, 1)
    assert abs(_w - _want[0]) < 1e-6 and abs(_b - _want[1]) < 1e-6, f"For x = {_x.tolist()}, y = {_y.tolist()} the best line is w = {_want[0]:.4f}, b = {_want[1]:.4f}, but fit_line returned w = {_w}, b = {_b}. Solve np.linalg.solve(A.T @ A, A.T @ y)."
print("Correct: fit_line() matches the least-squares line on three datasets.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why does the system “the line passes through all 3 points” usually have no solution?',
          options: ['Lines can only pass through 2 points', 'There are 3 equations but only 2 unknowns (w and b), and noisy points rarely lie on one line', 'Because the matrix A is not square, it has no transpose', 'Because the slope must be positive'],
          answer: 1,
          why: 'Two unknowns can usually satisfy two equations. A third equation is an extra condition, and with real, noisy data it almost never holds exactly. A line can pass through 3 points when they happen to be collinear.',
        },
        {
          q: 'What does least squares minimise?',
          options: ['The largest single error', 'The sum of the errors', 'The sum of the squared errors', 'The number of points the line misses'],
          answer: 2,
          why: 'Plain errors can cancel (+2 and −2 add to 0), so they are squared first. Least squares makes the sum of squared errors as small as possible.',
        },
        {
          q: 'At the least-squares solution, the error vector <span class="m">e = y − A·x̂</span> is…',
          options: ['always zero', 'perpendicular to every column of A', 'parallel to the column of x-values', 'equal to x̂'],
          answer: 1,
          why: 'A·x̂ is the projection of y onto the column space of A, so the leftover e is perpendicular to it: Aᵀe = 0. Writing that out gives the normal equations.',
        },
        {
          q: 'Large neural networks are not trained with the normal equations. Why not?',
          options: ['Squared error is never used for neural networks', 'Their predictions are not a linear function of the weights, so there is no formula like AᵀA·x̂ = Aᵀy; they use gradient descent', 'The normal equations only work for exactly 3 data points', 'NumPy cannot transpose large matrices'],
          answer: 1,
          why: 'The normal equations come from the model being linear in its weights. A neural network has non-linear steps, so its best weights cannot be written down in closed form and are found step by step (Track 5).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>More equations than unknowns usually means <b>no exact solution</b>; noisy data never sits exactly on a line.</p>
<p><b>Least squares</b> chooses the answer with the smallest sum of squared errors.</p>
<p>It solves the <b>normal equations</b> <span class="m">AᵀA·x̂ = Aᵀy</span> (often written with b). Picture: A·x̂ is the projection of y onto the column space, and the error is perpendicular to every column.</p>
<p>Fitting <span class="m">y = w·x + b</span> this way is <b>linear regression</b>; in NumPy use <span class="m">np.linalg.lstsq</span>.</p>
<p>Next: eigenvalues and eigenvectors — the directions a matrix only stretches.</p>`,
    },
  ],
};
