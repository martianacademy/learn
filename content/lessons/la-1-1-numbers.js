/* Lesson 1.1 — numbers, negatives, fractions and the number line. Every number recomputed with Python (see the Track 1 report). */
export default {
  id: 'la-1-1-numbers',
  title: 'Numbers, negatives, fractions and the number line',
  minutes: 20,
  seo: {
    description: 'Refresh the number line from zero: negative numbers, fractions and decimals, ordering numbers and distance as absolute value, with an interactive number line.',
    teaches: ['The number line', 'Negative numbers', 'Adding and subtracting negative numbers', 'Fractions and decimals', 'Comparing and ordering numbers', 'Absolute value and distance on the number line'],
  },
  summary: 'Every number has a place on one long line: negatives to the left of 0, positives to the right, fractions in between. In this lesson you refresh how to order numbers, calculate with negatives and fractions, and measure the distance between two numbers. All of linear algebra is built on these few rules.',
  objectives: [
    'place whole numbers, negatives, fractions and decimals on the number line',
    'add, subtract, multiply and divide with negative numbers',
    'compare numbers and say which is bigger',
    'find the distance between two numbers with the absolute value',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>The number line</h2>
<p>Draw a straight line and mark a point called <b>0</b>. Mark equal steps to the right: 1, 2, 3, … and equal steps to the left: −1, −2, −3, … This is the <b>number line</b>. Every number you will meet in this course has exactly one place on it.</p>
<p>The numbers left of 0 are <b>negative</b> numbers. You already use them:</p>
<ul>
  <li><b>Temperature:</b> −5 °C is 5 degrees below zero. It is colder than 2 °C.</li>
  <li><b>Money:</b> a bank balance of −200 means you owe the bank 200.</li>
  <li><b>Height:</b> a diver at −10 m is 10 meters below the surface of the sea.</li>
</ul>
<p>The whole numbers …, −3, −2, −1, 0, 1, 2, 3, … are called <b>integers</b>. The line keeps going in both directions forever; the arrows at the ends of a drawn number line mean exactly that.</p>
<h3>Right means bigger</h3>
<p>On the number line, a number is <b>bigger</b> than every number to its left. So 4 is bigger than 1, and −2 is bigger than −7, because −2 is further right. This feels strange at first, but think of temperature: −2 °C is warmer than −7 °C.</p>
<p>We write <span class="m">a &lt; b</span> for “a is less than b” and <span class="m">a &gt; b</span> for “a is greater than b”. The open side of the sign faces the bigger number: <span class="m">−7 &lt; −2</span> and <span class="m">4 &gt; 1</span>.</p>`,
    },
    {
      type: 'widget', name: 'numberline',
      config: { a: -3, b: 4, min: -10, max: 10, snap: 0.5, height: 300, alt: 'An interactive number line from −10 to 10 with two draggable points a and b; it shows which one is bigger and the distance between them.' },
      caption: 'Drag a and b, or type a value. The top line says which one is bigger. Put both on negative numbers, for example a = −7 and b = −2.',
    },
    {
      type: 'text',
      html: `
<h2>Calculating with negative numbers</h2>
<p>Think of adding and subtracting as <b>moving</b> along the line.</p>
<ul>
  <li><b>Adding a positive number</b> moves you right: <span class="m">−3 + 5 = 2</span>. (It was −3 °C, it got 5 degrees warmer, now it is 2 °C.)</li>
  <li><b>Subtracting a positive number</b> moves you left: <span class="m">2 − 6 = −4</span>.</li>
  <li><b>Adding a negative number</b> is the same as subtracting: <span class="m">5 + (−2) = 5 − 2 = 3</span>.</li>
  <li><b>Subtracting a negative number</b> is the same as adding: <span class="m">5 − (−2) = 5 + 2 = 7</span>. Taking away a debt of 2 leaves you 2 richer.</li>
</ul>
<p>We put brackets around a negative number that follows a + or − sign, like <span class="m">(−2)</span>, so the two signs do not run together.</p>`,
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'addsub', a: -3, op: '+', b: 5, height: 340, alt: 'A number line that shows an addition or subtraction as unit hops: −3 + 5 starts at −3 and makes 5 hops to the right, landing on 2.' },
      caption: 'Each arrow is one step. Press Play to watch −3 + 5. Then try 5 − (−2): pick −, type −2, and see which way you move.',
    },
    {
      type: 'text',
      html: `
<p>For <b>multiplying and dividing</b>, work with the sizes first and fix the sign at the end:</p>`,
    },
    {
      type: 'math',
      formula: '(+)·(+) = +  &nbsp; (−)·(−) = + &nbsp; (+)·(−) = −',
      caption: 'the sign rule (the same for dividing)',
      explain: [
        ['same signs', 'the answer is positive: <span class="m">(−3)·(−4) = 12</span>, <span class="m">(−12) ÷ (−3) = 4</span>'],
        ['different signs', 'the answer is negative: <span class="m">(−3)·4 = −12</span>, <span class="m">12 ÷ (−3) = −4</span>'],
      ],
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'mul', a: -3, n: 4, height: 380, alt: 'A number line that shows multiplying as equal jumps from 0: (−3)·4 is 4 jumps of −3, landing on −12. A negative count adds a mirror flip to the other side of 0.' },
      caption: 'Multiplying is jumping: (−3)·4 means 4 jumps of −3 from 0. Now change 4 to −4: the jumps are the same, then a mirror flips the answer to the other side of 0.',
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'div', a: 12, b: -3, height: 380, alt: 'A number line that shows dividing as counting jumps: 12 ÷ (−3) counts 4 jumps of size 3 from 0 to 12, and the different signs make the answer −4.' },
      caption: 'Dividing asks: how many jumps of this size reach the number? 12 ÷ (−3) takes 4 jumps, and different signs make it −4. Try 7 ÷ 2: the last jump is only half a jump.',
    },
    {
      type: 'deepdive',
      title: 'Why is minus times minus plus?',
      teaser: 'A times-table pattern that has only one way to go on past 0. Optional: open it if the sign rule feels like magic.',
      blocks: [
        {
          type: 'text',
          html: `
<h3>Follow the pattern</h3>
<p>Multiply −3 by 3, then by 2, 1 and 0. The answers are −9, −6, −3 and 0. Each time the second number goes down by 1, the answer goes <b>up by 3</b>. Nothing special happens at 0, so the pattern goes on the same way: <span class="m">(−3)·(−1) = 3</span>, <span class="m">(−3)·(−2) = 6</span>, <span class="m">(−3)·(−3) = 9</span>. Minus times minus has to be plus, or the pattern would break.</p>`,
        },
        {
          type: 'widget', name: 'numberline-ops',
          config: { mode: 'pattern', a: -3, height: 340, alt: 'A number line with equal hops of +3: (−3)·3 = −9, (−3)·2 = −6, down to (−3)·(−3) = 9. The hops after 0 continue the same pattern into the positive numbers.' },
          caption: 'Each hop is the next line of the times table: the second number goes down by 1 and the answer moves 3 to the right. Type 3 instead of −3: the answers move left, so plus times minus is minus.',
        },
        {
          type: 'text',
          html: `
<h3>The mirror view</h3>
<p>Multiplying by −1 flips a number to the other side of 0, like a mirror: 3 becomes −3, and −3 becomes 3. So <span class="m">(−3)·(−4)</span> is <span class="m">(−3)·4 = −12</span> flipped, which is 12. Two minus signs are two flips, and two flips bring you back to the positive side.</p>
<h3>Dividing follows multiplying</h3>
<p><span class="m">12 ÷ (−3)</span> asks: what times −3 gives 12? The sign rule says <span class="m">(−4)·(−3) = 12</span>, so <span class="m">12 ÷ (−3) = −4</span>. Every division can be checked with a multiplication like this, which is why dividing has the same sign rule.</p>`,
        },
      ],
    },
    { type: 'practice', generator: 'signed-numbers', count: 4, intro: 'Picture the number line. Type a negative answer with a minus sign, like -4.' },
    {
      type: 'text',
      html: `
<h2>Fractions and decimals</h2>
<p>Between any two integers there are many more numbers. A <b>fraction</b> such as <span class="m">3/4</span> means “3 parts out of 4 equal parts”. The top number is the <b>numerator</b>, the bottom number is the <b>denominator</b>. On the number line, 3/4 sits between 0 and 1, three quarters of the way to 1.</p>`,
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'frac', n: 3, d: 4, height: 340, alt: 'A number line where every 1 is cut into equal parts: 3/4 counts 3 parts of 1/4 from 0 and lands three quarters of the way to 1, at 0.75.' },
      caption: 'The bottom number cuts every 1 into equal parts; the top number counts them. Try 7/4 (more than 1), −5/2 (to the left) and 1/3.',
    },
    {
      type: 'text',
      html: `
<p>The same number can also be written as a <b>decimal</b>: divide the top by the bottom. <span class="m">3/4 = 3 ÷ 4 = 0.75</span>, <span class="m">1/2 = 0.5</span>, <span class="m">−5/2 = −2.5</span>. Some fractions never end as decimals: <span class="m">1/3 = 0.3333…</span>, so we often keep them as fractions.</p>`,
    },
    {
      type: 'widget', name: 'numline-steps',
      config: { mode: 'zoom', x: '3/4', height: 400, alt: 'Decimals as zooming in: the line from 0 to 1 is cut into tenths, 3/4 falls between 0.7 and 0.8; that piece is cut into hundredths and 3/4 lands exactly on 0.75.' },
      caption: 'Each row zooms into one piece of the row above and cuts it into 10. The piece the dot falls in gives the next digit. 3/4 lands on a tick at 0.75, so the decimal ends. Now type 1/3: it never lands on a tick, so the 3s go on forever.',
    },
    {
      type: 'text',
      html: `
<p><b>To compare</b> two numbers, write both the same way. Which is bigger, <span class="m">2/3</span> or <span class="m">0.6</span>? Since 2/3 ≈ 0.667 and 0.667 &gt; 0.6, the answer is <span class="m">2/3 &gt; 0.6</span>.</p>`,
    },
    {
      type: 'widget', name: 'numline-steps',
      config: { mode: 'compare', a: '2/3', b: '0.6', height: 380, alt: 'One number line from 0 to 1 with thirds marked above and tenths below: 2/3 lands just right of 0.6, so 2/3 > 0.6.' },
      caption: 'Thirds above the line, tenths below: 2/3 lands just right of 0.6, so it is bigger. The open side of the sign faces the bigger number. Try −7 and −2, or 0.75 and 3/4.',
    },
    {
      type: 'text',
      html: `
<p><b>Same point, different names.</b> Multiply the top and the bottom of a fraction by the same number and every part is cut into smaller equal parts, but the point does not move: <span class="m">1/2 = 2/4 = 3/6</span>. Such fractions are called <b>equivalent fractions</b>. They let you rewrite two fractions with the same bottom.</p>`,
    },
    {
      type: 'widget', name: 'numline-steps',
      config: { mode: 'equiv', list: '1/2, 2/4, 3/6', height: 380, alt: 'Three number lines from 0 to 1, cut into halves, quarters and sixths: 1/2, 2/4 and 3/6 all land on the same spot.' },
      caption: 'Each row cuts 0 to 1 into a different number of parts, and all three land on the same spot. Try 1/3, 2/6, 4/12, or 2/3, 3/4 to see two different spots.',
    },
    {
      type: 'text',
      html: `
<p><b>To add or subtract</b> fractions, first give them the same denominator. For <span class="m">1/2 + 1/3</span> use 6: <span class="m">1/2 = 3/6</span> and <span class="m">1/3 = 2/6</span>, so the sum is <span class="m">5/6</span>.</p>`,
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'fracadd', x: '1/2', op: '+', y: '1/3', height: 400, alt: 'A number line cut into sixths: 1/2 + 1/3 becomes 3/6 + 2/6, two hops from 0 that land on 5/6.' },
      caption: 'The line is cut into sixths so both fractions fit: 3 parts, then 2 more parts. Try 1/4 + 1/4 and watch 2/4 become 1/2.',
    },
    { type: 'practice', generator: 'number-order', count: 4, intro: 'Pick &lt;, &gt; or =. As your streak grows, the problems get harder and ask you to add or subtract fractions; an answer like 5/6 is fine.' },
    {
      type: 'text',
      html: `
<h2>Distance and absolute value</h2>
<p>How far is a number from 0? That distance is called its <b>absolute value</b>, written with two straight bars: <span class="m">|−4| = 4</span> and <span class="m">|4| = 4</span>. A distance is never negative, so the absolute value just drops the minus sign.</p>
<p>The distance between <b>two</b> numbers works the same way: subtract them and take the absolute value.</p>`,
    },
    {
      type: 'math',
      formula: 'distance(a, b) = |a − b|',
      explain: [
        ['a, b', 'two numbers on the number line'],
        ['a − b', 'how far you move from b to a (negative if a is to the left of b)'],
        ['| … |', 'absolute value: drop the minus sign, because a distance is never negative'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example.</b> From −3 to 4: <span class="m">|−3 − 4| = |−7| = 7</span>. Count the steps on the line and you get 7 too. The order does not matter: <span class="m">|4 − (−3)| = |7| = 7</span>.</p>
<p>Go back to the number line above and check: with a = −3 and b = 4 it shows distance 7.</p>`,
    },
    {
      type: 'widget', name: 'numberline-ops',
      config: { mode: 'dist', a: -3, b: 4, height: 380, alt: 'A number line that counts the steps from b = 4 to a = −3: 7 steps to the left, so a − b = −7 and the distance |a − b| is 7.' },
      caption: 'Count the steps from b to a: 7 steps left, so a − b = −7 and the distance is 7. Swap them (a = 4, b = −3): 7 steps right, same distance. Put b = 0 to see an absolute value: −4 and 4 are both 4 steps from 0.',
    },
    { type: 'practice', generator: 'number-line-distance', count: 3, intro: 'Subtract, then drop any minus sign.' },
    {
      type: 'ai',
      html: `
<p>Inside an AI model, everything is numbers like these. The <b>weights</b> of a neural network (the numbers it learns) are mostly small decimals, both positive and negative, such as 0.42 or −0.031. The sign matters: a positive weight pushes the output up, a negative one pushes it down.</p>
<p>Distance on the number line is also how a model measures its mistakes. If a model predicts a price of 3.5 and the true price is 5, the error is <span class="m">|3.5 − 5| = 1.5</span>. Averaging these distances over many examples gives a real score called the <b>mean absolute error</b>. Training a model means changing its weights to make such errors small.</p>`,
    },
    {
      type: 'widget', name: 'numline-steps',
      config: { mode: 'mae', pred: '3.5, -1, 2, 0.25, -4', true: '5, -3, 2, 1, -2.5', height: 480, alt: 'Five number lines, one per prediction: each shows the prediction, the true value and the distance between them (1.5, 2, 0, 0.75, 1.5). The last line lays the distances end to end, 5.75, and marks the mean 5.75 ÷ 5 = 1.15.' },
      caption: 'The five predictions from the code task below. Filled dot = prediction, ring = true value, bracket = distance. Laid end to end the distances make 5.75; shared over 5 examples that is 1.15, the mean absolute error.',
    },
    {
      type: 'code',
      title: 'Distances in NumPy',
      intro: `<p>NumPy (the Python library for numbers) can work on a whole list of numbers at once. Below, <span class="m">pred</span> holds five predictions of a model and <span class="m">true</span> the five correct values.</p>
<p><b>Task:</b> the line <span class="m">errors = pred - true</span> gives some negative errors. Change it so that <span class="m">errors</span> holds the <b>distances</b> (absolute values). <span class="m">np.abs(x)</span> gives the absolute value of every number in x.</p>`,
      code: `import numpy as np

pred = np.array([3.5, -1.0, 2.0, 0.25, -4.0])
true = np.array([5.0, -3.0, 2.0, 1.00, -2.5])

errors = pred - true     # TODO: these should be distances, never negative

print("errors:", errors)
print("mean absolute error:", errors.mean())
`,
      check: `import numpy as _np
assert (_np.asarray(errors) >= 0).all(), "A distance is never negative. Wrap the difference in np.abs( ... )."
assert _np.allclose(errors, [1.5, 2.0, 0.0, 0.75, 1.5]), "Each entry should be |pred - true|, for example |3.5 - 5| = 1.5."
print("Correct: the distances are 1.5, 2, 0, 0.75 and 1.5, so the mean absolute error is 1.15.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Which number is bigger: <span class="m">−3</span> or <span class="m">−8</span>?',
          options: ['−8, because 8 is bigger than 3', '−3, because it is further right on the number line', 'They are equal, because both are negative', 'You cannot compare two negative numbers'],
          answer: 1,
          why: '−3 lies to the right of −8 on the number line, so −3 &gt; −8. Think of temperature: −3 °C is warmer than −8 °C. The 8 is bigger as a size, but the minus sign puts it further left.',
        },
        {
          q: 'What does <span class="m">|a − b|</span> tell you?',
          options: ['Which of a and b is bigger', 'The number halfway between a and b', 'How far apart a and b are on the number line', 'The sum of a and b'],
          answer: 2,
          why: 'a − b is how far you move from b to a; the absolute value removes the direction. The result is the distance, which is never negative. It does not say which number is bigger.',
        },
        {
          q: 'What is <span class="m">6 − (−2)</span>?',
          options: ['4', '−8', '−4', '8'],
          answer: 3,
          why: 'Subtracting a negative number is the same as adding the positive one: 6 − (−2) = 6 + 2 = 8. The tempting answer 4 treats −(−2) as −2.',
        },
        {
          q: 'Where is <span class="m">3/4</span> on the number line?',
          options: ['Between 0 and 1, closer to 1', 'Between 3 and 4', 'Between 0 and 1, closer to 0', 'Left of 0'],
          answer: 0,
          why: '3/4 = 0.75: three quarters of the way from 0 to 1, so closer to 1. It is not between 3 and 4 — the fraction means 3 divided by 4.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Number line:</b> negatives left of 0, positives right; further right means bigger, so −2 &gt; −7.</p>
<p><b>Negatives:</b> subtracting a negative is adding (5 − (−2) = 7); same signs multiply to +, different signs to −.</p>
<p><b>Fractions:</b> 3/4 = 3 ÷ 4 = 0.75; give fractions a common denominator before adding them.</p>
<p><b>Distance:</b> |a − b| is how far apart a and b are; |−4| = 4. Next: two number lines at right angles give the coordinate plane.</p>`,
    },
  ],
};
