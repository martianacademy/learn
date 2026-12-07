/* Lesson 2.2 — Add, subtract and scale vectors. Numbers checked by hand and with Python (see the Track 2 report). */
export default {
  id: 'la-2-2-vector-ops',
  title: 'Add, subtract and scale vectors',
  minutes: 15,
  seo: {
    description: 'Learn vector addition, subtraction and scalar multiplication step by step: tip to tail, component by component, negative vectors and the vector from A to B.',
    teaches: ['Vector addition (tip to tail)', 'Component-wise addition', 'Scalar multiplication', 'Negative of a vector', 'Vector subtraction as from-to'],
  },
  summary: 'Vectors can be added, subtracted and stretched, and every one of these is done one position at a time. On the grid, adding means putting arrows tip to tail, and subtracting gives the arrow from one point to another.',
  objectives: [
    'add two vectors tip to tail and component by component',
    'multiply a vector by a number (a scalar), including negative numbers',
    'subtract vectors and read u − v as the arrow from v to u',
    'solve simple vector equations such as u + x = w',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Adding: one move after another</h2>
<p>You walk the move <span class="m">u = (3, 1)</span> — 3 right, 1 up — and then the move <span class="m">v = (1, 2)</span> — 1 right, 2 up. Where did you end up compared with the start? In total you went 3 + 1 = 4 right and 1 + 2 = 3 up. So</p>
<p class="m">u + v = (3 + 1, 1 + 2) = (4, 3)</p>
<p>On the grid this is the <b>tip-to-tail</b> rule: draw v starting at the tip of u. The arrow from the start of u to the end of v is <span class="m">u + v</span>.</p>
<p>In numbers it is even simpler: add the first components, then add the second components. This is called <b>component-wise</b> addition. Both vectors must have the same number of components.</p>`,
    },
    {
      type: 'math',
      formula: 'u + v = (u₁ + v₁, u₂ + v₂)',
      explain: [
        ['u = (u₁, u₂)', 'the first vector; u₁ is its first component'],
        ['v = (v₁, v₂)', 'the second vector'],
        ['u₁ + v₁', 'the first components added: the total move across'],
        ['u₂ + v₂', 'the second components added: the total move up'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The order does not matter: <span class="m">v + u = (1 + 3, 2 + 1) = (4, 3)</span> as well. Walking v first and then u ends at the same place.</p>
<p>Addition also works for data. Two shopping baskets with (apples, bananas, bottles of milk) = <span class="m">(2, 6, 1)</span> and <span class="m">(1, 0, 2)</span> together hold <span class="m">(3, 6, 3)</span>.</p>`,
    },
    {
      type: 'widget', name: 'vectors',
      config: { alt: 'Draggable vectors u = (3, 1) and v = (1, 2) with u + v = (4, 3), u − v = (2, −1) and 2u = (6, 2) recomputed live.', defs: ['u = (3, 1)', 'v = (1, 2)', 'u + v', 'u - v', '2u'], pair: ['u', 'v'], show: { combo: false }, height: 420 },
      caption: 'u + v, u − v and 2u are recomputed whenever you drag the tips of u or v. Make v point straight down, for example v = (0, −2), and check that u + v = (3, −1). Then drag u to (−1, 2) and watch 2u stay twice as long.',
    },
    {
      type: 'text',
      html: `
<h2>Scaling: stretch, shrink, flip</h2>
<p>A plain number such as 2, 0.5 or −1 is called a <b>scalar</b>, because it scales a vector. Multiplying by a scalar multiplies every component:</p>
<p class="m">2·(3, 1) = (6, 2) &nbsp;&nbsp; 0.5·(3, 1) = (1.5, 0.5) &nbsp;&nbsp; −1·(3, 1) = (−3, −1)</p>
<ul>
  <li>a scalar bigger than 1 <b>stretches</b> the arrow: 2u points the same way and is twice as long;</li>
  <li>a scalar between 0 and 1 <b>shrinks</b> it: 0.5u is half as long;</li>
  <li>a negative scalar also <b>flips</b> it to point the opposite way. <span class="m">−u = (−3, −1)</span> is called the <b>negative</b> of u: the same move, backwards.</li>
</ul>
<p>Scaling works for data too: three copies of the basket <span class="m">(2, 6, 1)</span> hold <span class="m">3·(2, 6, 1) = (6, 18, 3)</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'c·u = (c·u₁, c·u₂)',
      caption: 'scalar multiplication',
      explain: [
        ['c', 'a scalar: one ordinary number'],
        ['c·u₁', 'the first component multiplied by c'],
        ['c &lt; 0', 'the arrow turns around and points the opposite way'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Subtracting: the arrow from one point to another</h2>
<p>Subtracting is adding the negative: <span class="m">u − v = u + (−v)</span>. Component by component:</p>
<p class="m">u − v = (3 − 1, 1 − 2) = (2, −1)</p>
<p>The picture is the useful part. <span class="m">u − v</span> is the arrow that goes <b>from the tip of v to the tip of u</b>, because v + (u − v) = u. This is the same “tip minus tail” rule from lesson 2.1: the vector from point P = (1, 2) to point Q = (4, 3) is Q − P = (3, 1).</p>
<p>Careful with the order: <span class="m">v − u = (−2, 1)</span> is the arrow from u to v, pointing the other way.</p>`,
    },
    { type: 'practice', generator: 'vector-add', count: 4, intro: 'Work one position at a time. A minus sign in front of a vector flips the sign of every component.' },
    {
      type: 'text',
      html: `
<h2>Vector equations</h2>
<p>Because everything happens position by position, you can solve equations with vectors the same way you solve them with numbers. If <span class="m">(1, 4) + x = (6, 1)</span>, subtract (1, 4) from both sides: <span class="m">x = (6 − 1, 1 − 4) = (5, −3)</span>.</p>
<p>And if <span class="m">2x = (6, 2)</span>, divide every component by 2: <span class="m">x = (3, 1)</span>.</p>`,
    },
    { type: 'practice', generator: 'vector-equation', count: 4, intro: 'Moves placed tip to tail add up. For an equation, undo the addition first, then undo the scaling.' },
    {
      type: 'ai',
      html: `
<p>Adding and scaling are the two operations machine learning uses most.</p>
<ul>
  <li><b>Averaging.</b> The average of several vectors is “add them all, then scale by 1/n”. A simple way to turn a sentence into one vector is to average the embeddings of its words.</li>
  <li><b>Learning steps.</b> A model's settings (its weights) form a vector w. Training repeatedly computes a direction g and takes a small step: <span class="m">w − 0.01·g</span> — a scaling and a subtraction. You will see this in 5.4, gradient descent.</li>
  <li><b>Meaning as direction.</b> Researchers who trained early word embeddings (word2vec, 2013) found that <span class="m">king − man + woman</span> lands close to the vector for <span class="m">queen</span>. Subtracting removed something like “male”, adding put in “female”.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'The average of vectors',
      intro: `<p>NumPy adds arrays component by component (<span class="m">a + b</span>) and scales them (<span class="m">0.5 * a</span>), exactly as in this lesson.</p>
<p><b>Task:</b> make <span class="m">average(vectors)</span> return the average vector: add all the vectors, then multiply by 1 / (how many there are). For the three toy houses below it should print <span class="m">[100. 3. 20.]</span>.</p>`,
      code: `import numpy as np

def average(vectors):
    # TODO: add all vectors, then scale by 1 / len(vectors)
    return vectors[0]

houses = [np.array([120, 3, 15]),   # (size m², rooms, age) — toy numbers
          np.array([80, 2, 40]),
          np.array([100, 4, 5])]

print("average house:", average(houses))
print("u + v =", np.array([3, 1]) + np.array([1, 2]))
print("-1 * u =", -1 * np.array([3, 1]))
`,
      check: `import numpy as _np
_r = _np.asarray(average([_np.array([120, 3, 15]), _np.array([80, 2, 40]), _np.array([100, 4, 5])]), dtype=float)
assert _r.shape == (3,) and _np.allclose(_r, [100, 3, 20]), f"For the three houses the average should be (100, 3, 20), but average() returned {_r}. Add all vectors first, then divide by how many there are."
assert _np.allclose(average([_np.array([1.0, 2.0]), _np.array([3.0, 4.0])]), [2, 3]), "The average of (1, 2) and (3, 4) should be (2, 3)."
assert _np.allclose(average([_np.array([5.0, -1.0])]), [5, -1]), "The average of a single vector is that vector."
print("Correct: average() adds the vectors and scales by 1/n.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'You draw v starting at the tip of u (tip to tail). Which arrow is u + v?',
          options: ['From the tip of u to the tip of v', 'From the start of u to the end of v', 'From the end of v back to the start of u', 'The longer of the two arrows'],
          answer: 1,
          why: 'u + v is the total move: walk u, then v. So it starts where u starts and ends where v ends. The arrow from the end of v back to the start is −(u + v).',
        },
        {
          q: 'What does multiplying a vector by −2 do to its arrow?',
          options: ['Makes it half as long', 'Turns it by 90°', 'Makes it twice as long and flips it to the opposite direction', 'Nothing, because the minus cancels'],
          answer: 2,
          why: '−2·u = (−2u₁, −2u₂). The size 2 doubles the length; the minus sign turns the arrow around. A rotation by 90° is a different operation.',
        },
        {
          q: 'Points P and Q are drawn as vectors from the origin. Which vector goes from P to Q?',
          options: ['P − Q', 'P + Q', 'Q + P', 'Q − P'],
          answer: 3,
          why: 'Tip minus tail: the arrow ends at Q and starts at P, so it is Q − P. Check: P + (Q − P) = Q. The other order, P − Q, points from Q back to P.',
        },
        {
          q: 'Can you add (1, 2) and (1, 2, 3)?',
          options: ['No — both vectors need the same number of components', 'Yes, the answer is (2, 4, 3)', 'Yes, the answer is (2, 4)', 'Yes, the answer is 9'],
          answer: 0,
          why: 'Addition pairs up positions one by one. The third position of the second vector has no partner, so the sum is not defined. Filling the gap with 0 would invent data.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Add</b>: tip to tail on the grid, component by component in numbers. <span class="m">(3, 1) + (1, 2) = (4, 3)</span>.</p>
<p><b>Scale</b>: multiply every component by the scalar. Bigger than 1 stretches, between 0 and 1 shrinks, negative flips.</p>
<p><b>Subtract</b>: <span class="m">u − v = u + (−v)</span> is the arrow from the tip of v to the tip of u.</p>
<p>Next: 2.3 — how long a vector is, and how far apart two points are.</p>`,
    },
  ],
};
