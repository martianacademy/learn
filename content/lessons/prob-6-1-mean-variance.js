/* Lesson 6.1 — Mean, variance and standard deviation. Numbers checked with Python (4 8 6 5 7; with 20 added; the two classes). */
export default {
  id: 'prob-6-1-mean-variance',
  title: 'Mean, variance and standard deviation',
  minutes: 15,
  seo: {
    description: 'Learn mean, variance and standard deviation from zero with worked examples and an interactive histogram, and see why ML standardizes data with them.',
    teaches: ['Mean (average)', 'Variance', 'Standard deviation', 'Outliers', 'Standardizing features for machine learning'],
  },
  summary: 'Two numbers describe a pile of data surprisingly well: the <b>mean</b> says where the middle is, and the <b>standard deviation</b> says how spread out the values are. Machine learning uses both constantly, for example to put features on the same scale before training.',
  objectives: [
    'compute the mean of a list of numbers',
    'compute the variance and the standard deviation',
    'explain what a large or small standard deviation means',
    'standardize data in NumPy so it has mean 0 and standard deviation 1',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The mean: the middle</h2>
<p>Two classes take the same test. Class A scores 65, 70, 70, 75. Class B scores 40, 60, 80, 100. Which class did better?</p>
<p>The <b>mean</b> (the everyday “average”) is the sum divided by how many values there are. Class A: (65 + 70 + 70 + 75) / 4 = 280 / 4 = 70. Class B: (40 + 60 + 80 + 100) / 4 = 280 / 4 = 70. The same.</p>
<p>Yet the classes are clearly different: in A everyone is close to 70, in B the scores are spread far apart. The mean alone hides that. We need a second number for the <b>spread</b>.</p>`,
    },
    {
      type: 'math',
      formula: 'mean  μ = (x₁ + x₂ + … + xₙ) / n',
      explain: [
        ['x₁, …, xₙ', 'the data values'],
        ['n', 'how many values there are'],
        ['μ', 'the Greek letter “mu”, the usual name for the mean'],
      ],
    },
    { type: 'practice', generator: 'mean-variance', count: 3, level: 1, title: 'Mean', intro: 'Add them all, divide by how many.' },
    {
      type: 'text',
      html: `
<h2>Variance and standard deviation: the spread</h2>
<p>Take the small data set <span class="m">4, 8, 6, 5, 7</span>. Its mean is 30 / 5 = 6. Now measure how far each value is from the mean:</p>
<table>
  <thead><tr><th>value x</th><th>distance from the mean x − μ</th><th>squared (x − μ)²</th></tr></thead>
  <tbody>
    <tr><td>4</td><td>−2</td><td>4</td></tr>
    <tr><td>8</td><td>2</td><td>4</td></tr>
    <tr><td>6</td><td>0</td><td>0</td></tr>
    <tr><td>5</td><td>−1</td><td>1</td></tr>
    <tr><td>7</td><td>1</td><td>1</td></tr>
    <tr><td></td><td>sum: 0</td><td>sum: 10</td></tr>
  </tbody>
</table>
<p>The plain distances always add up to 0 (the values below the mean cancel the ones above), so they are useless as a measure. Squaring makes every distance positive, and it counts big distances much more than small ones.</p>
<p>The <b>variance</b> is the average of the squared distances: 10 / 5 = <b>2</b>. Its unit is “squared points”, which is hard to picture, so we take the square root: the <b>standard deviation</b> (std) is √2 ≈ <b>1.41</b>, back in the same unit as the data. Roughly: a typical value is about 1.4 away from the mean.</p>`,
    },
    {
      type: 'math',
      formula: 'variance  σ² = ((x₁ − μ)² + … + (xₙ − μ)²) / n,     std  σ = √σ²',
      explain: [
        ['x − μ', 'how far one value is from the mean'],
        ['(x − μ)²', 'that distance squared: always ≥ 0'],
        ['σ²', 'the variance: the average squared distance (σ is the Greek letter “sigma”)'],
        ['σ', 'the standard deviation: the square root of the variance, in the units of the data'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For the two classes: class A has variance (25 + 0 + 0 + 25) / 4 = 12.5 and std ≈ 3.54. Class B has variance (900 + 100 + 100 + 900) / 4 = 500 and std ≈ 22.36. Same mean, very different spread.</p>
<p><b>A note on n − 1.</b> Some books divide by n − 1 instead of n when the data is only a sample from a bigger group; that version is slightly larger. In this course we divide by n, which is also what NumPy’s <span class="m">np.var</span> and <span class="m">np.std</span> do by default.</p>`,
    },
    {
      type: 'widget', name: 'histogram',
      config: { data: [4, 8, 6, 5, 7], sampler: false, binWidth: 1, range: [0, 22], decimals: 0, height: 380,
        alt: 'Histogram of the data 4, 8, 6, 5, 7 with its mean as a line and the band mean ± 1 standard deviation; values can be typed or added by clicking.' },
      caption: 'The data 4, 8, 6, 5, 7: mean 6 (yellow line) and the band mean ± 1 std (blue). Add the value 20: type it at the end of the list (or click on the chart at 20). The mean jumps to about 8.33 and the std to about 5.37: one extreme value, an outlier, moves both a lot. Edit the numbers in the box to undo it.',
    },
    { type: 'practice', generator: 'mean-variance', count: 3, level: 2, title: 'Variance', intro: 'Mean first, then the squared distances, then their average.' },
    { type: 'practice', generator: 'mean-variance', count: 3, level: 3, title: 'Standard deviation', intro: 'Variance first, then the square root. Round to 2 decimal places.' },
    {
      type: 'ai',
      html: `
<p>Before training, data is usually <b>standardized</b>: for each feature, subtract its mean and divide by its standard deviation, <span class="m">z = (x − μ) / σ</span>. Afterwards every feature has mean 0 and std 1. Without this, a feature measured in thousands (a salary) and one measured in single digits (number of children) give a stretched loss surface, and you saw in lesson 5.4 how a stretched bowl slows gradient descent down.</p>
<p>Neural networks also do this <em>inside</em> the network. <b>Batch normalization</b> and <b>layer normalization</b> compute a mean and a variance of the numbers flowing through a layer and rescale them; layer normalization is part of every transformer block (lesson 8.3).</p>`,
    },
    {
      type: 'code',
      title: 'Standardize a feature',
      intro: `<p>NumPy has <span class="m">np.mean(x)</span> and <span class="m">np.sqrt(v)</span>. Compute the standard deviation yourself, from the formula.</p>
<p><b>Task:</b> make <span class="m">standardize(x)</span> return <span class="m">(x − mean) / std</span>. Run it: the result should have mean 0 and std 1.</p>`,
      code: `import numpy as np

def standardize(x):
    x = np.array(x, dtype=float)
    mean = np.mean(x)
    # TODO: compute the variance and the standard deviation (divide by n)
    # TODO: return (x - mean) / std
    return x

z = standardize([4, 8, 6, 5, 7])
print("standardized:", z.round(3))
print("mean:", round(float(np.mean(z)), 6), "  std:", round(float(np.std(z)), 6))
`,
      check: `import numpy as _np
_z = standardize([4, 8, 6, 5, 7])
assert _np.allclose(_z, _np.array([-2, 2, 0, -1, 1]) / _np.sqrt(2)), f"For 4, 8, 6, 5, 7 (mean 6, std √2) you should get (x − 6) / √2, but got {_z}."
_z = standardize([10, 20, 30, 40, 1000])
assert abs(_np.mean(_z)) < 1e-9 and abs(_np.std(_z) - 1) < 1e-9, "Any data should come out with mean 0 and std 1."
print("Correct: standardize() gives mean 0 and standard deviation 1.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Data set P is 9, 10, 11 and data set Q is 0, 10, 20. Which statement is true?',
          options: ['P has the larger mean', 'Q has the larger mean', 'Same mean; Q has the larger standard deviation', 'Same mean and same standard deviation'],
          answer: 2,
          why: 'Both means are 10. Q’s values are much further from 10, so its standard deviation is larger.',
        },
        {
          q: 'Why do we square the distances from the mean before averaging them?',
          options: ['To make the numbers bigger', 'Because the plain distances always add up to 0, and squares are never negative', 'To get the mean back', 'Squaring is optional'],
          answer: 1,
          why: 'Values below the mean cancel values above it, so the plain distances always sum to 0. Squaring makes every term ≥ 0, so spread cannot cancel out.',
        },
        {
          q: 'A data set has standard deviation 0. What does that mean?',
          options: ['The mean is 0', 'All values are equal', 'There is no data', 'The values are spread very widely'],
          answer: 1,
          why: 'The std is 0 only if every squared distance is 0, so every value equals the mean.',
        },
        {
          q: 'Why do people standardize features before training with gradient descent?',
          options: ['It removes outliers', 'It puts features on similar scales, so the loss surface is less stretched and training is easier', 'It makes the model smaller', 'It is required by NumPy'],
          answer: 1,
          why: 'Features on very different scales stretch the loss surface, and one learning rate cannot suit every direction (lesson 5.4). Standardized features have mean 0 and std 1.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Mean</b> μ: sum / n, the middle of the data.</p>
<p><b>Variance</b> σ²: the average squared distance from the mean. <b>Standard deviation</b> σ = √σ², in the data’s units. For 4, 8, 6, 5, 7: μ = 6, σ² = 2, σ ≈ 1.41.</p>
<p><b>Standardize</b>: z = (x − μ) / σ gives mean 0, std 1; used before training and inside networks.</p>
<p>Next: probability and distributions, and drawing random samples with NumPy.</p>`,
    },
  ],
};
