/* Lesson 7.1 — What learning is: data, model, loss, training. All numbers verified in Python. */
export default {
  id: 'ml-7-1-what-is-learning',
  title: 'What learning is: data, model, loss, training',
  minutes: 15,
  seo: {
    description: 'Understand what machine learning really is: features, labels, models, parameters, MSE loss and the guess-measure-adjust training loop, with live visuals.',
    teaches: ['Supervised learning', 'Features, labels and parameters', 'Mean squared error (MSE)', 'The training loop: guess, measure error, adjust'],
  },
  summary: 'Machine learning is not magic. A model starts with a rough guess, measures how wrong it is with one number called the loss, and nudges its numbers to make that loss smaller.',
  objectives: [
    'tell apart features, labels and parameters in a supervised learning problem',
    'compute the mean squared error (MSE) of a model’s predictions',
    'describe the four-step training loop: guess, measure error, adjust, repeat',
    'see how moving data points changes the best-fitting model and its loss',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From hand-written rules to learning from examples</h2>
<p>Suppose you want to predict a student’s exam score from how many hours they studied. You could write a fixed rule by hand, or you could collect past examples and let a program find the rule itself. That second idea is <b>supervised learning</b>: learning a rule from input–output pairs.</p>
<p>Each example has two parts. The input you feed in — here, hours studied — is called a <b>feature</b> (written <span class="m">x</span>). The true answer you want to predict — the exam score — is called the <b>label</b> or <b>target</b> (written <span class="m">y</span>). A table of these pairs <span class="m">(xᵢ, yᵢ)</span> is a <b>dataset</b>.</p>
<p>In real problems an input can be a vector of many features (from 2.7) — square footage, bedrooms and location for a house, or pixel brightnesses for an image. The label can be a number (called <b>regression</b>) or a category such as spam vs not spam (called <b>classification</b>).</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Model and parameters</h2>
<p>A <b>model</b> is a math rule with tunable knobs inside it. The simplest model for one input <span class="m">x</span> is a straight line (from 1.4):</p>`,
    },
    {
      type: 'math',
      formula: 'ŷ = w·x + b',
      caption: 'a one-feature linear model',
      explain: [
        ['x', 'the input feature (what you know)'],
        ['ŷ', 'the model’s prediction (“y-hat”), a guess for the true label y'],
        ['w', 'the <b>weight</b> (slope): how much ŷ changes when x grows by 1'],
        ['b', 'the <b>bias</b> (intercept): the prediction when x = 0'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The numbers <span class="m">w</span> and <span class="m">b</span> are the model’s <b>parameters</b>. Before training, we do not know good values for them, so we start with a rough guess such as <span class="m">w = 0, b = 0</span>. Training means finding parameter values that make the predictions <span class="m">ŷ</span> close to the true labels <span class="m">y</span>.</p>`,
    },
    {
      type: 'practice',
      generator: 'function-eval',
      level: 2,
      count: 3,
      title: 'Evaluate a model rule',
      intro: 'Warm up by plugging an input into a rule to produce its prediction.',
    },
    {
      type: 'text',
      html: `
<h2>Measuring error with a loss function</h2>
<p>To improve a guess, the program needs a single score that says how wrong the whole model is. That score is called the <b>loss</b> (or <b>cost</b>). Smaller loss means better predictions; zero loss means every prediction hits the true label exactly.</p>
<p>Take four toy examples: <span class="m">x = (1, 2, 3, 4)</span> with true labels <span class="m">y = (2.5, 5.5, 6.5, 9.5)</span>. Compare two guesses:</p>
<ul>
  <li>Guess A (<span class="m">w = 1, b = 0</span>): predicts <span class="m">ŷ = (1, 2, 3, 4)</span>. The errors <span class="m">ŷ − y</span> are <span class="m">(−1.5, −3.5, −3.5, −5.5)</span>. Squaring and averaging gives <span class="m">(2.25 + 12.25 + 12.25 + 30.25) / 4 = <b>14.25</b></span>.</li>
  <li>Guess B (<span class="m">w = 2, b = 1</span>): predicts <span class="m">ŷ = (3, 5, 7, 9)</span>. The errors are <span class="m">(0.5, −0.5, 0.5, −0.5)</span>. Squaring and averaging gives <span class="m">(0.25 + 0.25 + 0.25 + 0.25) / 4 = <b>0.25</b></span>.</li>
</ul>
<p>Why square each error before averaging? Two reasons: positive and negative errors cannot cancel out, and a big mistake hurts much more than a small one. This average squared error is the <b>mean squared error (MSE)</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'MSE = (1 / n) · ∑ (ŷᵢ − yᵢ)²',
      caption: 'mean squared error over n examples',
      explain: [
        ['n', 'number of examples in the dataset'],
        ['ŷᵢ − yᵢ', 'the error (residual) on example i'],
        ['(ŷᵢ − yᵢ)²', 'squared error — always ≥ 0, punishes large misses heavily'],
        ['(1 / n) · ∑', 'average over all n examples'],
      ],
    },
    {
      type: 'practice',
      generator: 'mse-compute',
      count: 4,
      intro: 'Subtract y from ŷ for each point, square every error, then average.',
    },
    {
      type: 'text',
      html: `
<h2>The training loop: guess, measure, adjust</h2>
<p>Put the pieces together and you have the core loop of almost all machine learning:</p>
<ol>
  <li><b>Guess:</b> run the model on the inputs <span class="m">x</span> using its current parameters to get predictions <span class="m">ŷ</span>.</li>
  <li><b>Measure error:</b> compute the loss between <span class="m">ŷ</span> and the true labels <span class="m">y</span>.</li>
  <li><b>Adjust:</b> nudge the parameters in the direction that lowers the loss.</li>
  <li><b>Repeat:</b> do steps 1–3 until the loss stops falling.</li>
</ol>
<p>Watch this loop run live below. The red dashed vertical bars are the errors <span class="m">ŷᵢ − yᵢ</span>; MSE is the average of their squared lengths.</p>`,
    },
    {
      type: 'widget',
      name: 'regression-trainer',
      config: {
        preset: 'linear',
        lr: 0.05,
        allowDegree: false,
        allowTest: false,
        allowL2: false,
        allowExact: false,
        height: 450,
        alt: 'Interactive regression trainer showing data points, a straight line trained live by gradient descent, red error bars, parameters w and b, and a loss chart.',
      },
      caption: 'Press Step a few times, then Run, and watch the red error bars shrink and Train MSE drop. Try dragging one green dot far away — notice how the loss jumps and the line pulls toward it. Click empty space to add a new point.',
    },
    {
      type: 'ai',
      html: `
<p>Every modern AI system — from a spam filter with 100 weights to a large language model with billions — runs this exact four-step loop: <b>predict → compute loss → adjust parameters → repeat</b>. Only two things change as models grow: the shape of the model (from a straight line to stacked matrices and attention) and the choice of loss function (from MSE for numbers to cross-entropy for words and classes).</p>`,
    },
    {
      type: 'code',
      title: 'Measure MSE in NumPy',
      intro: `<p>Write a NumPy function that computes the mean squared error of a line <span class="m">ŷ = w·x + b</span>, then compare a bad guess against a good guess.</p>
<p><b>Task:</b> replace <span class="m">return 0.0</span> in <span class="m">mse(w, b, x, y)</span> with the real MSE formula using <span class="m">np.mean(...)</span>. Press Run: Guess A should give <b>14.25</b> and Guess B should give <b>0.25</b>.</p>`,
      code: `import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0])
y = np.array([2.5, 5.5, 6.5, 9.5])

def mse(w, b, x, y):
    # TODO: compute predictions y_hat = w * x + b and return mean((y_hat - y)**2)
    return 0.0

print("Guess A (w=1, b=0) MSE:", mse(1.0, 0.0, x, y))
print("Guess B (w=2, b=1) MSE:", mse(2.0, 1.0, x, y))

scatter(x, y, label="data")
xs = np.linspace(0.5, 4.5, 20)
plot(xs, 1.0 * xs + 0.0, label="Guess A (w=1, b=0)")
plot(xs, 2.0 * xs + 1.0, label="Guess B (w=2, b=1)")
`,
      check: `import numpy as _np
_x = _np.array([1.0, 2.0, 3.0, 4.0])
_y = _np.array([2.5, 5.5, 6.5, 9.5])
_a = mse(1.0, 0.0, _x, _y)
_b = mse(2.0, 1.0, _x, _y)
assert abs(_a - 14.25) < 1e-9, f"Expected 14.25 for (w=1, b=0), got {_a}. Compute y_hat = w * x + b, then np.mean((y_hat - y) ** 2)."
assert abs(_b - 0.25) < 1e-9, f"Expected 0.25 for (w=2, b=1), got {_b}."
assert abs(mse(3.0, -1.0, _np.array([0.0, 2.0]), _np.array([1.0, 5.0])) - 2.0) < 1e-9, "Check that mse() uses the arguments x and y instead of hard-coded numbers."
print("Correct: your mse() matches all three checks.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'In a model that predicts house prices from area and number of rooms, what are the <b>parameters</b>?',
          options: [
            'The areas and room counts of the houses',
            'The true selling prices of the houses',
            'The tunable weights and bias that training adjusts',
            'The MSE score printed after training',
          ],
          answer: 2,
          why: 'Areas and rooms are features (x), selling prices are labels (y), and MSE is the loss. Parameters are the numbers inside the model that change during training.',
        },
        {
          q: 'Why does MSE square each error instead of simply averaging <span class="m">ŷᵢ − yᵢ</span>?',
          options: [
            'Because otherwise positive and negative errors could cancel out to zero',
            'Because squaring makes every prediction positive',
            'Because computers cannot subtract negative numbers',
            'Because MSE only works when there are two data points',
          ],
          answer: 0,
          why: 'If one prediction is +10 too high and another is −10 too low, the plain average error is 0 even though both guesses are terrible. Squaring makes every error ≥ 0.',
        },
        {
          q: 'Model A has MSE = 4.2 on a dataset and Model B has MSE = 0.8 on the same dataset. Which fits those points closer?',
          options: [
            'Model A, because 4.2 is larger',
            'Model B, because smaller loss means smaller squared errors',
            'They fit equally well',
            'Impossible to say without knowing the slope w',
          ],
          answer: 1,
          why: 'Loss measures how wrong the model is. Lower MSE means the predictions are closer to the true labels on average.',
        },
        {
          q: 'Which order matches the supervised training loop?',
          options: [
            'Adjust parameters → collect data → guess → compute loss',
            'Compute loss → adjust parameters → guess',
            'Guess predictions → measure loss → adjust parameters → repeat',
            'Pick the test score → freeze parameters → ignore loss',
          ],
          answer: 2,
          why: 'You first make predictions with the current parameters, measure their error with the loss, and then nudge the parameters to lower that loss.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Supervised learning</b> learns a rule from paired inputs (<b>features</b> <span class="m">x</span>) and answers (<b>labels</b> <span class="m">y</span>).</p>
<p>A <b>model</b> has tunable <b>parameters</b> (such as <span class="m">w</span> and <span class="m">b</span> in <span class="m">ŷ = w·x + b</span>).</p>
<p>A <b>loss function</b> such as <span class="m">MSE = (1/n) ∑ (ŷᵢ − yᵢ)²</span> turns all errors into one number to shrink.</p>
<p><b>Training</b> repeats: guess → measure error → adjust parameters. Next: 7.2 derives the exact adjustment step and compares gradient descent against the closed-form matrix formula.</p>`,
    },
  ],
};
