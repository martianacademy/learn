/* Lesson 6.3 — Softmax. Numbers checked with Python (softmax of (2, 1, 0) at T = 1, 0.5, 2; exp overflow above about 709). */
export default {
  id: 'prob-6-3-softmax',
  title: 'Softmax',
  minutes: 15,
  seo: {
    description: 'Learn softmax step by step: turn scores (logits) into probabilities, control them with temperature, and write the numerically stable version in NumPy.',
    teaches: ['Logits (scores)', 'The softmax function', 'Temperature', 'Shift invariance of softmax', 'Numerically stable softmax'],
  },
  summary: 'A classifier first produces one raw score per class. Those scores can be any numbers, even negative. <b>Softmax</b> turns them into a probability distribution: all positive, adding up to 1, with the biggest score getting the biggest share. It is the last step of most classifiers and a core part of attention in transformers.',
  objectives: [
    'compute softmax probabilities from a list of scores',
    'explain what the temperature does',
    'explain why adding the same number to every score changes nothing',
    'write a numerically stable softmax in NumPy',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From scores to probabilities</h2>
<p>An image model looks at a photo and gives one score per class: cat 2, dog 1, bird 0. These raw scores are called <b>logits</b>. A higher score means “more likely”, but the scores are not probabilities: they can be negative and they do not add up to 1.</p>
<p>Dividing each score by the sum does not work in general: a score can be negative, and the sum can even be 0. Softmax fixes this in two steps:</p>
<ol>
  <li><b>Exponentiate</b>: replace each score z by <span class="m">eᶻ</span> (e ≈ 2.718). This is always positive, and a bigger score still gives a bigger number.</li>
  <li><b>Normalize</b>: divide each of these by their sum, so they add up to 1.</li>
</ol>
<p><b>Example.</b> Scores (2, 1, 0): e² ≈ 7.389, e¹ ≈ 2.718, e⁰ = 1. The sum is ≈ 11.107. So the probabilities are 7.389 / 11.107 ≈ <b>0.665</b> (cat), 2.718 / 11.107 ≈ <b>0.245</b> (dog) and 1 / 11.107 ≈ <b>0.090</b> (bird). They add up to 1.</p>`,
    },
    {
      type: 'math',
      formula: 'softmax(z)ᵢ = e^(zᵢ) / (e^(z₁) + e^(z₂) + … + e^(zₖ))',
      caption: 'softmax',
      explain: [
        ['z = (z₁, …, zₖ)', 'the k scores (logits), one per class'],
        ['e^(zᵢ)', 'e to the power of score i: always positive'],
        ['denominator', 'the sum of all k exponentials, so that the results add up to 1'],
        ['softmax(z)ᵢ', 'the probability the model gives to class i'],
      ],
    },
    {
      type: 'widget', name: 'softmax',
      config: { labels: ['cat', 'dog', 'bird'], logits: [2, 1, 0], T: 1, temperature: false, table: true, height: 400,
        alt: 'Softmax widget: sliders for the scores of cat, dog and bird, bars for the scores and the resulting probabilities, and a table of the steps.' },
      caption: 'Scores (2, 1, 0) give probabilities about 0.665, 0.245, 0.090. Drag the scores: the biggest score always gets the biggest probability, and the bars always add up to 1. Press “shift all scores together” a few times: the probabilities do not change at all.',
    },
    {
      type: 'text',
      html: `
<h2>Only differences matter</h2>
<p>Add 10 to every score: (12, 11, 10). Every <span class="m">eᶻ</span> gets multiplied by the same factor e¹⁰, top and bottom, so it cancels. The probabilities stay 0.665, 0.245, 0.090. Softmax only cares about how far apart the scores are, not about their level.</p>
<h2>Temperature</h2>
<p>Often the scores are divided by a number <span class="m">T</span>, the <b>temperature</b>, before softmax: <span class="m">softmax(z / T)</span>.</p>
<ul>
  <li><b>T = 1</b>: plain softmax, (0.665, 0.245, 0.090).</li>
  <li><b>T = 0.5</b> (colder): the scores become (4, 2, 0); the result is sharper, ≈ (0.867, 0.117, 0.016). The top class takes more.</li>
  <li><b>T = 2</b> (warmer): the scores become (1, 0.5, 0); the result is flatter, ≈ (0.506, 0.307, 0.186).</li>
</ul>
<p>As T gets very small, nearly all the probability goes to the top score. As T gets very large, the probabilities approach equal shares.</p>`,
    },
    {
      type: 'widget', name: 'softmax',
      config: { labels: ['the', 'a', 'cat', 'sky'], logits: [3, 2.5, 1, -1], T: 1, temperature: true, table: false, height: 380,
        alt: 'Softmax with a temperature slider for four candidate next words, showing how the probabilities sharpen or flatten.' },
      caption: 'Toy scores for four candidate next words. Move T down to 0.1: almost all probability goes to “the”. Move it up to 5: the four words become much closer to equal.',
    },
    { type: 'practice', generator: 'softmax-compute', count: 3, intro: 'e to the power of each score, then divide by the sum. You need a calculator for eˣ. Round to 2 decimal places.' },
    {
      type: 'text',
      html: `
<h2>The numerically stable version</h2>
<p>Computers store numbers with a limited range. In standard 64-bit floating point, <span class="m">e⁷⁰⁹</span> ≈ 8.2 · 10³⁰⁷ still fits, but <span class="m">e⁷¹⁰</span> is too big: it becomes infinity. Scores of a few hundred or a thousand do happen, and then the naive formula gives infinity divided by infinity, which is <span class="m">nan</span> (“not a number”).</p>
<p>The fix uses the fact you just saw: subtracting the same number from every score changes nothing. So subtract the <b>largest</b> score first. Then the largest exponent is e⁰ = 1 and nothing can overflow:</p>`,
    },
    {
      type: 'math',
      formula: 'softmax(z) = softmax(z − max(z))',
      caption: 'stable softmax',
      explain: [
        ['max(z)', 'the largest score'],
        ['z − max(z)', 'every score minus the largest: all ≤ 0, the largest becomes 0'],
        ['why it is equal', 'subtracting the same number multiplies top and bottom by the same factor, which cancels'],
      ],
    },
    { type: 'practice', generator: 'softmax-compute', count: 2, level: 3, title: 'Softmax with temperature', intro: 'Divide every score by T first, then softmax as usual.' },
    {
      type: 'ai',
      html: `
<p>Softmax appears in two central places:</p>
<ul>
  <li>At the end of almost every <b>classifier</b>: the network produces one score per class and softmax turns them into probabilities (lesson 7.8). Language models do the same over their whole vocabulary to predict the next token.</li>
  <li>Inside <b>attention</b>, the core of transformers: the dot products between a query and all keys are turned into weights with softmax (lesson 8.2).</li>
</ul>
<p>When a language model writes text, it usually samples the next token from <span class="m">softmax(z / T)</span>. A low temperature makes the text more predictable; a higher one makes it more varied.</p>`,
    },
    {
      type: 'code',
      title: 'A stable softmax',
      intro: `<p>The starter is the naive formula. Run it as it is: the second line overflows (NumPy prints a warning) and gives <span class="m">nan</span>.</p>
<p><b>Task:</b> make it stable by subtracting <span class="m">np.max(z)</span> from <span class="m">z</span> before exponentiating. Run again: both lines should print about [0.090 0.245 0.665].</p>`,
      code: `import numpy as np

def softmax(z):
    z = np.array(z, dtype=float)
    # TODO: subtract the largest score first
    e = np.exp(z)
    return e / np.sum(e)

print(softmax([0, 1, 2]).round(4))
print(softmax([1000, 1001, 1002]).round(4))
`,
      check: `import numpy as _np
_p = softmax([1000, 1001, 1002])
assert _np.all(_np.isfinite(_p)), "softmax([1000, 1001, 1002]) still gives nan or inf. Subtract np.max(z) from z before np.exp."
assert _np.allclose(_p, [0.09003057, 0.24472847, 0.66524096]), f"softmax([1000, 1001, 1002]) should be about [0.090, 0.245, 0.665], got {_p}."
_q = softmax([-3.0, 0.5, 2.0, 2.0])
assert abs(_q.sum() - 1) < 1e-12 and _np.allclose(_q[2], _q[3]), "The probabilities must add up to 1, and equal scores must get equal probabilities."
print("Correct: your softmax is stable for large scores.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Softmax of the scores (5, 5) is…',
          options: ['(5, 5)', '(0.5, 0.5)', '(1, 1)', '(0.25, 0.75)'],
          answer: 1,
          why: 'Equal scores give equal exponentials, so each gets half: (0.5, 0.5). Only differences between scores matter.',
        },
        {
          q: 'The scores (3, 1) give probabilities (0.88, 0.12). What do the scores (13, 11) give?',
          options: ['(0.88, 0.12)', '(0.54, 0.46)', '(0.99, 0.01)', 'It depends on the temperature only'],
          answer: 0,
          why: 'Adding 10 to every score does not change softmax: the factor e¹⁰ cancels. The gap is still 2.',
        },
        {
          q: 'What does lowering the temperature T (for example from 1 to 0.2) do?',
          options: ['Makes the probabilities more equal', 'Makes the distribution sharper: the top class gets more', 'Changes which class is on top', 'Makes the probabilities add up to more than 1'],
          answer: 1,
          why: 'Dividing by a small T stretches the gaps between scores, so the top score dominates. The order of the classes never changes, and the sum is always 1.',
        },
        {
          q: 'Why does the stable softmax subtract the largest score?',
          options: ['To make the answer more accurate for small scores', 'So that no exponential can overflow to infinity, without changing the result', 'To make all probabilities equal', 'To remove the largest class'],
          answer: 1,
          why: 'After subtracting the maximum, every exponent is ≤ 0, so every eᶻ is between 0 and 1. Because subtracting the same number from all scores does not change softmax, the result is the same.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Softmax</b>: exponentiate every score, divide by the sum. (2, 1, 0) → (0.665, 0.245, 0.090).</p>
<p><b>Only differences matter</b>: adding the same number to all scores changes nothing.</p>
<p><b>Temperature</b>: softmax(z / T); small T sharper, large T flatter.</p>
<p><b>Stable version</b>: softmax(z − max(z)) avoids overflow.</p>
<p>Next: cross-entropy, the loss that tells a classifier how wrong its probabilities are.</p>`,
    },
  ],
};
