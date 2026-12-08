/* Lesson 6.2 — Probability and distributions. Numbers checked with Python (dice and coin counts; normal 68.27% / 95.45%). */
export default {
  id: 'prob-6-2-distributions',
  title: 'Probability and distributions',
  minutes: 20,
  seo: {
    description: 'Learn probability and distributions from zero: events, the uniform and normal distributions, and random sampling with NumPy, with an interactive histogram.',
    teaches: ['Probability of an event', 'Complement, “or” and “and” rules', 'Probability distributions', 'Uniform distribution', 'Normal distribution and the 68–95 rule', 'Sampling with NumPy'],
  },
  summary: 'Probability puts a number between 0 and 1 on how likely something is. A <b>distribution</b> lists how likely every possible outcome is. Machine learning uses distributions everywhere: to start the weights, to shuffle data, and as the output of every classifier and language model.',
  objectives: [
    'compute the probability of an event when all outcomes are equally likely',
    'use the complement, “or” and “and” rules',
    'describe the uniform and the normal distribution',
    'draw random samples with NumPy and estimate a probability by simulation',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Probability: a number from 0 to 1</h2>
<p>A weather app says “70% chance of rain”. An image model says “cat, 0.9”. Both are <b>probabilities</b>: numbers from 0 (impossible) to 1 (certain). 70% is the same as 0.7.</p>
<p>Some words first. An <b>experiment</b> is something with an uncertain result, like rolling a die. The possible results are the <b>outcomes</b>: 1, 2, 3, 4, 5, 6. An <b>event</b> is a group of outcomes you care about, for example “an even number” = {2, 4, 6}.</p>
<p>When every outcome is equally likely, the probability of an event is simply a count:</p>`,
    },
    {
      type: 'math',
      formula: 'P(event) = (number of outcomes in the event) / (number of all outcomes)',
      explain: [
        ['P(event)', '“the probability of the event”'],
        ['example', 'P(even) on a fair die = 3/6 = 1/2'],
        ['condition', 'only valid when every outcome is equally likely (a fair die, a well-shuffled deck, a random draw)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Three rules cover most everyday cases:</p>
<ul>
  <li><b>Not</b> (the complement): <span class="m">P(not A) = 1 − P(A)</span>. P(not a 6) = 1 − 1/6 = 5/6.</li>
  <li><b>Or</b>, when A and B cannot both happen: <span class="m">P(A or B) = P(A) + P(B)</span>. P(1 or 2) = 1/6 + 1/6 = 1/3.</li>
  <li><b>And</b>, when A and B do not influence each other (they are <b>independent</b>): <span class="m">P(A and B) = P(A) · P(B)</span>. Two coins both heads: 1/2 · 1/2 = 1/4.</li>
</ul>
<p>When in doubt, list all the outcomes and count. Two dice give 6 · 6 = 36 equally likely pairs; six of them add up to 7: (1,6) (2,5) (3,4) (4,3) (5,2) (6,1). So P(sum = 7) = 6/36 = 1/6.</p>`,
    },
    { type: 'practice', generator: 'probability-basic', count: 4, intro: 'Count the outcomes you want and divide by all equally likely outcomes. A fraction like 3/8 is a fine answer.' },
    {
      type: 'text',
      html: `
<h2>Distributions</h2>
<p>A <b>probability distribution</b> gives the probability of every possible outcome. The probabilities are never negative and they always add up to 1, because something must happen.</p>
<p>For a fair die every outcome has probability 1/6. A distribution where every outcome is equally likely is called <b>uniform</b>. It also exists for numbers on a range: a <b>uniform distribution from 0 to 1</b> is equally likely to give any number between 0 and 1; its histogram is flat.</p>
<p>Many measurements instead pile up around a middle value and get rarer further out: heights of adults, small measurement errors, test scores in a big group. Their histogram has a bell shape: the <b>normal distribution</b> (also called Gaussian). It is described by two numbers you know from 6.1: its mean μ (the center) and its standard deviation σ (the width).</p>`,
    },
    {
      type: 'math',
      formula: 'normal(μ, σ):  about 68% within μ ± σ,  about 95% within μ ± 2σ',
      caption: 'the 68–95 rule',
      explain: [
        ['μ', 'the mean: the center of the bell'],
        ['σ', 'the standard deviation: how wide the bell is'],
        ['68%, 95%', 'more precisely 68.27% and 95.45% of the values, for a normal distribution'],
        ['example (toy numbers)', 'heights with μ = 170 cm, σ = 10 cm: about 68% between 160 and 180 cm, about 95% between 150 and 190 cm'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Sampling</h2>
<p>A <b>sample</b> is a set of values drawn at random from a distribution. A computer does this with a random number generator. With a few values the histogram looks ragged; with many values it looks more and more like the true shape, and the sample mean gets closer to μ. (This is called the <b>law of large numbers</b>.)</p>`,
    },
    {
      type: 'widget', name: 'histogram',
      config: { sample: true, dist: 'normal', mu: 0, sigma: 1, n: 100, decimals: 2, seed: 7, height: 520,
        alt: 'Histogram of random samples from a normal or uniform distribution, with sliders for the mean and standard deviation, a sample-size menu, and the share of values within one standard deviation of the mean.' },
      caption: 'Samples from a normal distribution with μ = 0, σ = 1. Change n to 10 and to 10,000 and press Sample a few times: with more values the shape becomes a smooth bell, the mean gets close to 0, and “within ±1 std” gets close to 68%. Then move μ and σ, and switch to the uniform distribution.',
    },
    {
      type: 'text',
      html: `
<p>In NumPy you get random numbers from a generator: <span class="m">rng = np.random.default_rng(0)</span> (the 0 is a <b>seed</b>, so you get the same numbers every run). Then:</p>
<ul>
  <li><span class="m">rng.normal(170, 10, size=1000)</span>: 1000 values from a normal distribution with μ = 170, σ = 10;</li>
  <li><span class="m">rng.uniform(0, 1, size=1000)</span>: 1000 values spread evenly between 0 and 1;</li>
  <li><span class="m">rng.integers(1, 7, size=1000)</span>: 1000 die rolls (whole numbers from 1 up to, but not including, 7).</li>
</ul>`,
    },
    { type: 'practice', generator: 'probability-basic', count: 3, level: 3, title: 'Two events together', intro: 'Two dice: count pairs out of 36. Marble put back: multiply.' },
    {
      type: 'ai',
      html: `
<p>Randomness and distributions appear all through machine learning:</p>
<ul>
  <li>Before training, a network’s weights are set to small <b>random</b> numbers, usually drawn from a normal or uniform distribution. If every weight started equal, all neurons in a layer would stay identical.</li>
  <li>Training data is <b>shuffled</b> and split at random into training and test sets (lesson 7.3).</li>
  <li>A classifier outputs a probability distribution over the classes (softmax, next lesson). A language model outputs a distribution over the next token and then <b>samples</b> from it to write text.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Estimate a probability by simulation',
      intro: `<p>You can estimate a probability by running the experiment many times and counting. The code rolls two dice 100,000 times.</p>
<p><b>Task:</b> set <span class="m">frac</span> to the fraction of rolls where the two dice add up to 7. Hint: <span class="m">(a + b) == 7</span> gives an array of True/False, and <span class="m">np.mean</span> of it is the fraction of True. It should come out close to 1/6 ≈ 0.1667.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
a = rng.integers(1, 7, size=100_000)   # first die
b = rng.integers(1, 7, size=100_000)   # second die

frac = 0.0   # TODO: fraction of rolls with a + b == 7

print("simulated P(sum = 7):", round(frac, 4))
print("exact     P(sum = 7):", round(1 / 6, 4))
`,
      check: `import numpy as _np
assert abs(frac - _np.mean((a + b) == 7)) < 1e-12, "frac should be computed from the rolls a and b: the mean of (a + b) == 7."
assert abs(frac - 1 / 6) < 0.01, f"With 100,000 rolls the fraction should be close to 1/6 ≈ 0.1667, but it is {frac}."
print("Correct: the simulation agrees with the exact answer 6/36 = 1/6.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A bag has 3 red and 5 blue marbles. You draw one at random. What is P(red)?',
          options: ['3/5', '3/8', '5/8', '1/3'],
          answer: 1,
          why: 'There are 8 marbles in total and 3 are red, so 3/8. The tempting 3/5 compares red with blue instead of with all marbles.',
        },
        {
          q: 'The probabilities in a distribution over 4 classes are 0.5, 0.2, 0.2 and p. What is p?',
          options: ['0.2', '0.1', '0.5', '0.9'],
          answer: 1,
          why: 'The probabilities of all outcomes add up to 1: 0.5 + 0.2 + 0.2 + p = 1, so p = 0.1.',
        },
        {
          q: 'Test scores follow a normal distribution with mean 60 and standard deviation 8. About what share of scores lie between 52 and 68?',
          options: ['About 50%', 'About 68%', 'About 95%', 'About 100%'],
          answer: 1,
          why: '52 and 68 are exactly one standard deviation below and above the mean, and about 68% of a normal distribution lies within μ ± σ.',
        },
        {
          q: 'You roll a die 10 times and get a 6 four times. What is the best conclusion?',
          options: ['The die is certainly unfair', 'P(6) = 0.4 for this die', 'Ten rolls are too few to tell; with many more rolls the share of 6s should approach 1/6 if the die is fair', 'The next roll cannot be a 6'],
          answer: 2,
          why: 'Small samples vary a lot. The share in a sample approaches the true probability only as the number of rolls grows (the law of large numbers).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Probability</b>: a number from 0 to 1. With equally likely outcomes, P = wanted / all.</p>
<p><b>Rules</b>: not → 1 − P; or (cannot both happen) → add; and (independent) → multiply.</p>
<p><b>Distributions</b>: uniform (all equal) and normal (bell, mean μ, std σ; about 68% within μ ± σ, 95% within μ ± 2σ). Bigger samples look more like the true distribution.</p>
<p>Next: softmax, which turns a model’s scores into a probability distribution.</p>`,
    },
  ],
};
