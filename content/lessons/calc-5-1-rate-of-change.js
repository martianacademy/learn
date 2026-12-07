/* Lesson 5.1 — Rate of change. Numbers checked with Python (secant slopes of x², car example, x³ − 3x slopes). */
export default {
  id: 'calc-5-1-rate-of-change',
  title: 'Rate of change',
  minutes: 15,
  seo: {
    description: 'Learn rate of change from zero: average rate as rise over run, then the derivative as the slope of the tangent line, with an interactive graph.',
    teaches: ['Average rate of change', 'Secant line and its slope', 'The derivative as a limit of rise over run', 'Tangent line', 'Why machine learning needs derivatives'],
  },
  summary: 'How fast does something change? Between two points the answer is rise over run, the slope you know from lines. Let the two points move closer and closer, and you get the <b>derivative</b>: the slope of a curve at one single point. It is the tool every machine learning model uses to learn.',
  objectives: [
    'compute the average rate of change of a function between two points',
    'explain the derivative as the slope you get when the two points move together',
    'read from the sign of the derivative whether a curve goes up, goes down or is flat',
    'estimate a derivative with numbers in Python',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Average rate of change</h2>
<p>You drive on a long road. After 2 hours you have gone 100 km. After 5 hours you have gone 280 km. How fast did you drive in between?</p>
<p>In those 3 hours you covered 280 − 100 = 180 km, so on average 180 / 3 = <b>60 km per hour</b>. That is an <b>average rate of change</b>: how much one thing changed, divided by how much the other thing changed.</p>
<p>The same idea works for any function. The average rate of change of <span class="m">f</span> from <span class="m">x = a</span> to <span class="m">x = b</span> is the change in the output divided by the change in the input.</p>`,
    },
    {
      type: 'math',
      formula: 'average rate = (f(b) − f(a)) / (b − a)',
      caption: 'rise over run',
      explain: [
        ['f(b) − f(a)', 'the <b>rise</b>: how much the output changed'],
        ['b − a', 'the <b>run</b>: how much the input changed'],
        ['result', 'the slope of the straight line through the points (a, f(a)) and (b, f(b))'],
      ],
    },
    {
      type: 'text',
      html: `
<p>You have seen this formula before: it is the slope of a line through two points, from lesson 1.4. The straight line through two points of a curve is called a <b>secant line</b>.</p>
<p><b>Example.</b> Take <span class="m">f(x) = x²</span>. From <span class="m">x = 1</span> to <span class="m">x = 3</span>: f(1) = 1 and f(3) = 9, so the average rate is (9 − 1) / (3 − 1) = 8 / 2 = <b>4</b>.</p>`,
    },
    { type: 'practice', generator: 'line-slope', count: 2, level: 1, title: 'Warm-up: slope through two points', intro: 'Rise over run, exactly as in lesson 1.4.' },
    { type: 'practice', generator: 'average-rate', count: 4, intro: 'Compute f at both x values first. Then divide the change in f by the change in x.' },
    {
      type: 'text',
      html: `
<h2>Shrink the gap: the derivative</h2>
<p>A curve is not a straight line, so its steepness changes from place to place. The curve <span class="m">x²</span> is gentle near 0 and steep further out. Can we say how steep it is at <em>exactly</em> <span class="m">x = 1</span>?</p>
<p>Start at <span class="m">a = 1</span> and take a second point a small step <span class="m">h</span> to the right. Then compute rise over run for smaller and smaller <span class="m">h</span>:</p>
<table>
  <thead><tr><th>h</th><th>second point</th><th>rise / run = (f(1 + h) − f(1)) / h</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>x = 2</td><td>(4 − 1) / 1 = 3</td></tr>
    <tr><td>0.5</td><td>x = 1.5</td><td>(2.25 − 1) / 0.5 = 2.5</td></tr>
    <tr><td>0.1</td><td>x = 1.1</td><td>(1.21 − 1) / 0.1 = 2.1</td></tr>
    <tr><td>0.01</td><td>x = 1.01</td><td>(1.0201 − 1) / 0.01 = 2.01</td></tr>
    <tr><td>0.001</td><td>x = 1.001</td><td>2.001</td></tr>
  </tbody>
</table>
<p>The answers settle down towards <b>2</b>. That number is the <b>derivative</b> of <span class="m">x²</span> at <span class="m">x = 1</span>, written <span class="m">f′(1) = 2</span> (read “f prime of 1”). It is the slope of the curve at that one point.</p>`,
    },
    {
      type: 'math',
      formula: 'f′(a) = limit of (f(a + h) − f(a)) / h  as h → 0',
      caption: 'the derivative',
      explain: [
        ['f′(a)', 'the derivative of f at the point a: the slope of the curve right there'],
        ['h', 'a small step to the right of a'],
        ['(f(a + h) − f(a)) / h', 'rise over run between the points at a and a + h'],
        ['limit … as h → 0', 'the value this rise over run gets closer and closer to as h shrinks towards 0 (h itself is never 0)'],
      ],
    },
    {
      type: 'widget', name: 'derivative-slope',
      config: { fn: 'x^2', fns: ['x^2', '2x+1', '0.5x^2-2x', 'sin'], a: 1, h: 1, tangent: true, height: 440,
        alt: 'Interactive graph of a curve with a draggable point P, a second point Q a gap h away, the secant line through them with its rise over run, and the tangent line at P.' },
      caption: 'Press “Shrink h to 0.01” and watch the yellow secant line turn into the green tangent line while its slope goes 3 → 2. Then drag P to other places. Try f(x) = 2x + 1 too: for a straight line the slope is 2 everywhere and h does not matter.',
    },
    {
      type: 'text',
      html: `
<p>The line that just touches the curve at P with this slope is the <b>tangent line</b>. Rise over run between two points gives a secant; the limit gives the tangent.</p>
<h2>What the sign tells you</h2>
<p>The derivative is a number with a sign, and the sign has a meaning:</p>
<ul>
  <li><b>positive</b>: the curve goes <b>up</b> as x grows. For <span class="m">x²</span> at x = 1 the slope is 2.</li>
  <li><b>negative</b>: the curve goes <b>down</b>. For <span class="m">x²</span> at x = −1 the slope is −2.</li>
  <li><b>zero</b>: the curve is <b>flat</b> there. For <span class="m">x²</span> this happens only at x = 0, the bottom of the curve.</li>
</ul>
<p>The size tells you how steep: a slope of 6 is three times as steep as a slope of 2. In the widget, pick <span class="m">0.5x² − 2x</span> and drag P until the tangent is flat. You should find the bottom of that curve at x = 2.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>A machine learning model has adjustable numbers called <b>weights</b>, and a <b>loss</b>: one number that says how wrong the model is on its training data. The loss depends on the weights, like f depends on x.</p>
<p>The derivative of the loss with respect to a weight answers the question training needs: <em>if I increase this weight a tiny bit, does the loss go up or down, and how fast?</em> A negative derivative says “increase the weight to lower the loss”; a positive one says “decrease it”. Repeating that small step is <b>gradient descent</b> (lesson 5.4).</p>
<p>The numeric method from this lesson, a tiny h and rise over run, is still used in practice to check that the exact derivatives computed by a training program are correct. This is called <b>gradient checking</b>.</p>`,
    },
    {
      type: 'code',
      title: 'A derivative from numbers',
      intro: `<p>A computer can estimate a derivative exactly the way the table did: pick a small <span class="m">h</span> and compute rise over run.</p>
<p><b>Task:</b> complete <span class="m">slope(f, a, h)</span> so it returns <span class="m">(f(a + h) − f(a)) / h</span>. Run it: for <span class="m">x²</span> at 1 the printed slopes should go 3, 2.1, 2.01, … towards 2.</p>`,
      code: `def slope(f, a, h):
    # TODO: return rise over run between a and a + h
    return 0.0

def square(x):
    return x ** 2

for h in [1, 0.1, 0.01, 0.001, 0.0001]:
    print("h =", h, "  slope ≈", slope(square, 1, h))
`,
      check: `_s = slope(lambda x: x ** 2, 1, 1)
assert abs(_s - 3) < 1e-9, f"With h = 1, x² from 1 to 2 should give (4 − 1) / 1 = 3, but slope() returned {_s}."
_s = slope(lambda x: x ** 3, 2, 1e-6)
assert abs(_s - 12) < 1e-3, f"For x³ at 2 with a tiny h the slope should be close to 12, but slope() returned {_s}."
_s = slope(lambda x: 5 - 2 * x, 7, 0.5)
assert abs(_s + 2) < 1e-9, "For the line 5 − 2x the slope should be −2 for any h."
print("Correct: your slope() estimates derivatives. Smaller h gives a closer estimate.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A plant is 4 cm tall on day 2 and 10 cm tall on day 5. What is its average growth rate?',
          options: ['2 cm per day', '3 cm per day', '6 cm per day', '5 cm per day'],
          answer: 0,
          why: 'Rise over run: (10 − 4) / (5 − 2) = 6 / 3 = 2 cm per day. 6 cm is the total change, not the rate.',
        },
        {
          q: 'What happens to the secant line through P and Q when the gap h shrinks towards 0?',
          options: ['It becomes vertical', 'It disappears', 'It turns into the tangent line at P', 'It turns into the x-axis'],
          answer: 2,
          why: 'As Q slides towards P, the line through them settles on the tangent line at P, and its slope settles on the derivative f′(a).',
        },
        {
          q: 'At some point the derivative of a function is −3. What does that tell you?',
          options: ['The function value there is −3', 'The curve goes down there, fairly steeply', 'The curve is flat there', 'The curve goes up there'],
          answer: 1,
          why: 'The derivative is the slope, not the height. A negative slope means the curve goes down as x grows; size 3 means it drops about 3 units per 1 unit of x near that point.',
        },
        {
          q: 'Why does training a model need derivatives of the loss?',
          options: ['To make the loss exactly zero in one step', 'To count the weights', 'To know in which direction to change each weight so the loss goes down', 'To draw the loss curve'],
          answer: 2,
          why: 'The sign of the derivative says whether increasing a weight raises or lowers the loss. Training moves each weight a small step in the direction that lowers it, many times over.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Average rate of change</b> = (f(b) − f(a)) / (b − a): rise over run, the slope of the secant line.</p>
<p><b>Derivative</b> f′(a): the value rise over run approaches as the gap h shrinks to 0. It is the slope of the tangent line. For x² at 1 it is 2.</p>
<p><b>Sign</b>: positive → going up, negative → going down, zero → flat (often a bottom or a top).</p>
<p>Next: rules that give the derivative directly, without shrinking h by hand.</p>`,
    },
  ],
};
