/* Lesson 1.2 — the coordinate plane. Every number recomputed with Python (see the Track 1 report). */
export default {
  id: 'la-1-2-coordinates',
  title: 'The coordinate plane: points (x, y)',
  minutes: 15,
  seo: {
    description: 'Learn the coordinate plane from zero: axes, origin, quadrants, plotting points (x, y), the distance formula and the midpoint, with an interactive graph.',
    teaches: ['The x-axis, y-axis and origin', 'Plotting and reading points (x, y)', 'The four quadrants', 'Distance between two points (Pythagoras)', 'The midpoint of a segment'],
  },
  summary: 'Put two number lines at right angles and every point on a flat surface gets an address of two numbers, <span class="m">(x, y)</span>. This idea turns pictures into numbers and numbers into pictures. You learn to plot and read points, and to measure the distance and the midpoint between two of them.',
  objectives: [
    'name the x-axis, the y-axis, the origin and the four quadrants',
    'plot a point <span class="m">(x, y)</span> and read the coordinates of a point',
    'find the distance between two points with Pythagoras',
    'find the midpoint between two points',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Two number lines make a plane</h2>
<p>In lesson 1.1 every number had a place on one line. Now take two number lines and cross them at 0, at a right angle:</p>
<ul>
  <li>the horizontal one is the <b>x-axis</b> (numbers grow to the right);</li>
  <li>the vertical one is the <b>y-axis</b> (numbers grow upwards);</li>
  <li>the point where they cross is the <b>origin</b>, written <span class="m">(0, 0)</span>.</li>
</ul>
<p>The flat surface around them is the <b>coordinate plane</b>. Every point on it has an address of two numbers, its <b>coordinates</b>, written <span class="m">(x, y)</span>. The order matters: <b>x first</b> (left or right), <b>y second</b> (down or up). A city map with a grid of streets works the same way.</p>
<p><b>Example.</b> To plot <span class="m">(3, 2)</span>, start at the origin, go 3 steps right, then 2 steps up. To plot <span class="m">(−2, 4)</span>, go 2 steps <em>left</em>, then 4 up. Note that <span class="m">(3, 2)</span> and <span class="m">(2, 3)</span> are different points.</p>`,
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'point', p: '(3, 2)', height: 400, alt: 'A coordinate plane that walks to a point step by step: for (3, 2) it takes 3 numbered steps right from the origin, then 2 steps up, and lands in quadrant I.' },
      caption: 'Press Play: 3 steps right along the x-axis, then 2 steps up. Then type (−2, 4), (−3, −1) or (2, −3) and see which quadrant each point lands in.',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['A = (3, 2)', 'B = (-2, 4)', 'C = (-3, -1)', 'D = (2, -3)'], editable: true, showSystem: false, height: 400, alt: 'A coordinate plane with the points A(3, 2), B(−2, 4), C(−3, −1) and D(2, −3).' },
      caption: 'Four points, one in each quadrant. Hover over a point to see its dashed guides to both axes. Type your own point, for example (0, −4) or E = (1.5, 2.5).',
    },
    {
      type: 'text',
      html: `
<h3>The four quadrants</h3>
<p>The two axes cut the plane into four parts called <b>quadrants</b>, numbered counter-clockwise starting top right. The signs of x and y tell you which one a point is in:</p>
<table>
  <thead><tr><th>quadrant</th><th>x</th><th>y</th><th>example</th></tr></thead>
  <tbody>
    <tr><td>I (top right)</td><td>+</td><td>+</td><td>A = (3, 2)</td></tr>
    <tr><td>II (top left)</td><td>−</td><td>+</td><td>B = (−2, 4)</td></tr>
    <tr><td>III (bottom left)</td><td>−</td><td>−</td><td>C = (−3, −1)</td></tr>
    <tr><td>IV (bottom right)</td><td>+</td><td>−</td><td>D = (2, −3)</td></tr>
  </tbody>
</table>
<p>A point with a 0 in it, like <span class="m">(0, −4)</span> or <span class="m">(5, 0)</span>, lies <b>on an axis</b> and is in no quadrant.</p>`,
    },
    { type: 'practice', generator: 'read-point', count: 4, intro: 'Count across first (x), then up or down (y).' },
    {
      type: 'text',
      html: `
<h2>Distance between two points</h2>
<p>How far is <span class="m">A = (1, 1)</span> from <span class="m">B = (4, 5)</span>, in a straight line? Walk from A to B in two moves: first <b>across</b> by 4 − 1 = 3, then <b>up</b> by 5 − 1 = 4. The two moves and the straight path form a triangle with a right angle at the corner <span class="m">(4, 1)</span>.</p>
<p>For a right-angled triangle, <b>Pythagoras’ theorem</b> says: the square of the long side equals the sum of the squares of the two short sides. So the distance d satisfies <span class="m">d² = 3² + 4² = 9 + 16 = 25</span>, and <span class="m">d = √25 = 5</span>. (√ is the <b>square root</b>: the number that, multiplied by itself, gives what is under the sign. √25 = 5 because 5·5 = 25.)</p>`,
    },
    {
      type: 'math',
      formula: 'd = √((x₂ − x₁)² + (y₂ − y₁)²)',
      caption: 'the distance formula',
      explain: [
        ['(x₁, y₁), (x₂, y₂)', 'the two points'],
        ['x₂ − x₁', 'how far across (its sign does not matter, because it is squared)'],
        ['y₂ − y₁', 'how far up or down'],
        ['√( … )', 'the square root of the sum of the two squares'],
      ],
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'distance', a: '(1, 1)', b: '(4, 5)', height: 400, alt: 'The walk from A(1, 1) to B(4, 5): 3 numbered steps across, 4 steps up, then the slanted side of the right triangle, d = √25 = 5.' },
      caption: 'Watch the walk from A to B: 3 steps across, 4 steps up, then the slanted side. Then try A = (0, 0) and B = (2, 3): the distance is √13, about 3.606.',
    },
    {
      type: 'widget', name: 'graph',
      config: { items: ['A = (1, 1)', 'B = (4, 5)', 'C = (4, 1)'], editable: true, showSystem: false, height: 360, alt: 'Points A(1, 1), B(4, 5) and the corner C(4, 1) of the right-angled triangle used to find the distance AB = 5.' },
      caption: 'A, B and the corner C of the right triangle. AC is 3 across, CB is 4 up, so AB is 5. Move B (edit its numbers in the list) and work out the new distance.',
    },
    { type: 'practice', generator: 'point-distance', count: 3, intro: 'Across, up, square both, add, square root. sqrt(13) or √13 is accepted.' },
    {
      type: 'text',
      html: `
<h2>The midpoint</h2>
<p>The <b>midpoint</b> of two points is the point exactly halfway between them. Its x is the average of the two x values, and its y is the average of the two y values.</p>
<p><b>Example.</b> The midpoint of <span class="m">(1, 2)</span> and <span class="m">(5, 8)</span> is <span class="m">((1 + 5)/2, (2 + 8)/2) = (3, 5)</span>.</p>`,
    },
    {
      type: 'math',
      formula: 'M = ((x₁ + x₂)/2, (y₁ + y₂)/2)',
      caption: 'the midpoint formula',
      explain: [
        ['M', 'the midpoint'],
        ['(x₁ + x₂)/2', 'the average of the two x values'],
        ['(y₁ + y₂)/2', 'the average of the two y values'],
      ],
    },
    {
      type: 'widget', name: 'plane-steps',
      config: { mode: 'midpoint', a: '(1, 2)', b: '(5, 8)', height: 400, alt: 'The midpoint of (1, 2) and (5, 8): go half of the 4 across and half of the 6 up, and land on M(3, 5).' },
      caption: 'Go half the way across, then half the way up, and you land on M = (3, 5). The last step shows the same moves again reach B. Try (−4, 0) and (4, 0).',
    },
    { type: 'practice', generator: 'point-midpoint', count: 3 },
    {
      type: 'ai',
      html: `
<p>Machine learning treats data as points. Describe each flat by two numbers, its size and its distance to the city center, and every flat becomes a point <span class="m">(x, y)</span> on a plane. Flats that are alike end up close together.</p>
<p>One of the simplest prediction methods, <b>nearest neighbors</b>, uses exactly the distance formula from this lesson: to guess the price of a new flat, find the known flats whose points are closest to it and look at their prices. Real data usually has more than two numbers per item; the same formula then just has more squares under the root. You will see that in 2.3 and 2.7.</p>`,
    },
    {
      type: 'code',
      title: 'The distance formula in Python',
      intro: `<p>Write the distance formula as a Python function. <span class="m">p[0]</span> is the x of point p and <span class="m">p[1]</span> its y; <span class="m">np.sqrt</span> takes a square root and <span class="m">**2</span> squares a number.</p>
<p><b>Task:</b> replace <span class="m">return 0.0</span> so that <span class="m">distance(p, q)</span> returns the distance between the points. The first print should show 5.0.</p>`,
      code: `import numpy as np

def distance(p, q):
    # TODO: across = q[0] - p[0], up = q[1] - p[1], then Pythagoras
    return 0.0

print(distance((1, 1), (4, 5)))     # should be 5.0
print(distance((-2, 3), (-2, -1)))  # straight down: should be 4.0
`,
      check: `assert abs(distance((1, 1), (4, 5)) - 5) < 1e-9, "distance((1, 1), (4, 5)) should be 5: across 3, up 4, sqrt(9 + 16)."
assert abs(distance((-2, 3), (-2, -1)) - 4) < 1e-9, "Two points with the same x are straight above each other: the distance is 4."
assert abs(distance((0, 0), (1, 1)) - 2 ** 0.5) < 1e-9, "distance((0, 0), (1, 1)) should be the square root of 2."
print("Correct: your distance() works for all three test cases.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'How do you plot the point <span class="m">(−2, 5)</span>, starting at the origin?',
          options: ['2 steps left, then 5 steps up', '5 steps right, then 2 steps down', '2 steps right, then 5 steps up', '5 steps up, then 2 steps right'],
          answer: 0,
          why: 'The first number is x (left/right) and the second is y (down/up). x = −2 means 2 steps left, y = 5 means 5 steps up. Swapping the two numbers gives a different point.',
        },
        {
          q: 'In which quadrant is <span class="m">(−3, −4)</span>?',
          options: ['Quadrant I', 'Quadrant III', 'Quadrant II', 'Quadrant IV'],
          answer: 1,
          why: 'Both numbers are negative: left of the y-axis and below the x-axis. That is the bottom-left quadrant, III. Quadrant II has x negative but y positive.',
        },
        {
          q: 'What is the distance between <span class="m">(2, 1)</span> and <span class="m">(2, 7)</span>?',
          options: ['√40', '8', '6', '36'],
          answer: 2,
          why: 'Both points have x = 2, so one is straight above the other: the distance is 7 − 1 = 6. The formula agrees: √(0² + 6²) = √36 = 6. The answer 36 forgets the square root.',
        },
        {
          q: 'What is the midpoint of <span class="m">(−4, 0)</span> and <span class="m">(4, 0)</span>?',
          options: ['(4, 0)', '(8, 0)', '(0, 4)', '(0, 0)'],
          answer: 3,
          why: 'Average the x values: (−4 + 4)/2 = 0, and the y values: (0 + 0)/2 = 0. The midpoint is the origin, halfway between the two points. (8, 0) is what you get if you forget to divide by 2.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Coordinates:</b> a point is <span class="m">(x, y)</span> — x across from the origin, then y up; the order matters.</p>
<p><b>Quadrants:</b> I (+, +), II (−, +), III (−, −), IV (+, −); a point with a 0 is on an axis.</p>
<p><b>Distance:</b> d = √((x₂ − x₁)² + (y₂ − y₁)²) — Pythagoras on “across” and “up”.</p>
<p><b>Midpoint:</b> average the x values and the y values. Next: rules that turn an x into a y — functions and their graphs.</p>`,
    },
  ],
};
