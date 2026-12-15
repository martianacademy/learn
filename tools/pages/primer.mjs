/* /python-primer/ — "Python & NumPy from zero": just enough Python and NumPy for the optional code task in every lesson.
   Imported by tools/build.mjs; zero dependencies. Not a lesson: it is not in content/course.js, so it never counts toward
   progress ("N/62 done"). The course tree lists it right after the Introduction; Introduction → primer → lesson 1.1.

   Every runnable cell lives in SECTIONS below, so dev/check-primer.mjs can run it with a local python3 + NumPy:
   - example cells: { code, out }      → the printed output must equal `out` exactly (the page text quotes these numbers)
   - error cells:   { code, error }    → must raise that error type (they break on purpose)
   - task cells:    { code, check, solution } → the starter must NOT pass, the solution must pass the check
   Topics follow what the 64 lesson code tasks actually use (node dev/check-primer.mjs --features counts them). */

export const PRIMER_PATH = 'python-primer/';
export const PRIMER_LABEL = 'Python & NumPy primer';

/* ---------------- small HTML diagrams (theme tokens only; css/primer.css) ---------------- */

/* a row of numbered boxes: index above, negative index below; `on` = highlighted positions */
const boxes = (vals, { on = [], neg = true, name = '' } = {}) => `<div class="pp-row">${name ? `<span class="pp-name">${name}</span>` : ''}<ol class="pp-boxes">${vals.map((v, i) =>
  `<li${on.includes(i) ? ' class="on"' : ''}><i class="ix">${i}</i><b>${v}</b>${neg ? `<i class="nx">${i - vals.length}</i>` : ''}</li>`).join('')}</ol></div>`;

/* element-wise operation drawn box by box: a (op) b = result */
const elementwise = (a, b, op, res, label) => `<div class="pp-ew" style="--n:${a.length}" role="img" aria-label="${label}">
  <span class="pp-name">a</span>${a.map(v => `<b>${v}</b>`).join('')}
  <span></span>${a.map(() => `<i class="op">${op}</i>`).join('')}
  <span class="pp-name">b</span>${b.map(v => `<b>${v}</b>`).join('')}
  <span class="pp-name res">a ${op} b</span>${res.map(v => `<b class="res">${v}</b>`).join('')}
</div>`;

/* a 2-D array as a grid with row / column indices; hl = [[r, c], …] highlighted cells */
const grid = (M, hl, code, result) => `<figure class="pp-gridfig"><table class="pp-grid">
  <thead><tr><th></th>${M[0].map((_, c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
  <tbody>${M.map((row, r) => `<tr><th scope="row">${r}</th>${row.map((v, c) => `<td${hl.some(([y, x]) => y === r && x === c) ? ' class="on"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody>
</table><figcaption><code>${code}</code> → <span class="m">${result}</span></figcaption></figure>`;

const M23 = [[1, 2, 3], [4, 5, 6]];

/* ---------------- content ----------------
   section = { id, toc, h2, parts: [ string (HTML, a text block) | { fig } | { cell } | { note, title } ] } */
const SECTIONS = [
  {
    id: 'code-cells', toc: 'How a code cell works', h2: '1. How a code cell works',
    parts: [
      `<p><b>Python</b> is a programming language: you write instructions, and the computer follows them from top to bottom. It is the most used language in AI. <b>NumPy</b> adds fast maths on many numbers at once.</p>
<p>The box below is a <b>code cell</b>. Press <b>▶ Run</b> (or <kbd>Ctrl</kbd> + <kbd>Enter</kbd>; <kbd>⌘</kbd> + <kbd>Enter</kbd> on a Mac). The first Run downloads Python into your browser (about 9 MB, only once). What the code prints appears under the box.</p>`,
      { cell: { title: 'Your first program', code: 'print("Hello, Mars!")\nprint(2 + 3)\n', out: 'Hello, Mars!\n5\n' } },
      `<p><code>print( )</code> shows what is inside its brackets. Text needs quotes; numbers and sums do not, so <code>2 + 3</code> prints <span class="m">5</span>. You cannot break anything: <b>↺ Reset</b> brings the original code back.</p>`,
      { note: 'Each Run starts fresh. A cell does not remember other cells, or its own earlier runs. So every cell on this page is complete on its own.', title: 'Good to know' },
    ],
  },
  {
    id: 'numbers', toc: 'Numbers and arithmetic', h2: '2. Numbers and arithmetic',
    parts: [
      `<p>The signs are the ones from school, except that <b>multiply is <code>*</code></b> and <b>power is <code>**</code></b>. (Never use <code>^</code> for power: in Python it means something else.)</p>`,
      { cell: { title: 'Python as a calculator', code: `print(7 + 2)
print(7 * 2)          # multiply
print(7 / 2)          # divide
print(7 ** 2)         # power: 7 squared = 7 * 7
print((1 + 2) * 3)
print(7 // 2, 7 % 2)  # whole-number division, remainder
print(round(3.14159, 2))   # round to 2 decimals
print(abs(-4))             # distance from 0
print(0.1 + 0.2)           # a tiny rounding error!
`, out: '9\n14\n3.5\n49\n9\n3 1\n3.14\n4\n0.30000000000000004\n' } },
      `<p>Decimals use a dot, and <code>/</code> always gives a decimal: <code>6 / 2</code> is <span class="m">3.0</span>. <code>0.1 + 0.2</code> is not exactly 0.3, because computers store decimals with a tiny rounding error. That is normal, and it is why the lesson checks accept answers that are very close. A number like <code>1e-3</code> means 0.001.</p>`,
    ],
  },
  {
    id: 'variables', toc: 'Variables and comments', h2: '3. Variables and comments',
    parts: [
      `<p>A <b>variable</b> is a name for a value: <code>price = 120</code> stores 120 under the name <code>price</code>. Here <code>=</code> means <b>store</b>, not “is equal to”. So <code>count = count + 1</code> makes sense: take the old value, add 1, store it back. Everything after a <code>#</code> is a <b>comment</b>, a note for people that Python skips.</p>`,
      { cell: { title: 'Variables', code: `price = 120        # a variable: a name for a value
count = 3
total = price * count
print("total:", total)

count = count + 1  # take the old value, add 1, store it back
print("count is now", count)
count += 1         # a short way to write the same thing
print("and now", count)
`, out: 'total: 360\ncount is now 4\nand now 5\n' } },
      `<p>Commas in <code>print</code> put a space between the values. Names may use letters, digits and <code>_</code>, and capitals matter: <code>Total</code> and <code>total</code> are two different names.</p>
<p>Now your first <b>task</b>. It works like the lesson tasks: change the line marked <code>TODO</code> and press Run. Then a <b>check</b> runs and shows <b>✓ Correct</b> or a hint. Stuck? Open “Show one answer”.</p>`,
      { cell: { task: 1, title: 'Task 1: area of a rectangle', intro: 'Make <code>area</code> equal to <code>width</code> times <code>height</code>. Use the two variables, not a number you work out yourself.', code: `width = 8
height = 2.5
area = 0    # TODO: replace 0 with width times height
print("area =", area)
`, solution: `width = 8
height = 2.5
area = width * height
print("area =", area)
`, check: `assert abs(area - 20) < 1e-9, f"area should be width × height = 8 × 2.5 = 20, but area is {area}. Multiply with *."
print("Correct: area = 20.0")
` } },
    ],
  },
  {
    id: 'text', toc: 'Text and f-strings', h2: '4. Text and f-strings',
    parts: [
      `<p>Text is called a <b>string</b> and sits inside quotes. Lesson cells often print with an <b>f-string</b>: an <code>f</code> before the quotes, and anything inside <code>{ }</code> is replaced by its value. <code>:.2f</code> inside the braces shows a number with 2 decimals.</p>`,
      { cell: { title: 'f-strings', code: `name = "Ada"
loss = 0.123456
print("Hello, " + name)
print(f"Hello, {name}! The loss is {loss}")
print(f"2 decimals: {loss:.2f}")
print(f"4 decimals: {loss:.4f}")
`, out: 'Hello, Ada\nHello, Ada! The loss is 0.123456\n2 decimals: 0.12\n4 decimals: 0.1235\n' } },
    ],
  },
  {
    id: 'lists', toc: 'Lists: numbered boxes', h2: '5. Lists: numbered boxes',
    parts: [
      `<p>A <b>list</b> holds several values in order, in square brackets: <code>marks = [7, 3, 9, 4]</code>. Think of a row of boxes. Each box has a number, its <b>index</b>, and <b>Python starts counting at 0</b>. So the first box is <code>marks[0]</code>. Negative indexes count from the end: <code>marks[-1]</code> is the last box.</p>`,
      { fig: `${boxes([7, 3, 9, 4], { name: 'marks' })}<figcaption>Index above each box, negative index below. <code>marks[0]</code> is 7, <code>marks[2]</code> is 9, <code>marks[-1]</code> is 4.</figcaption>` },
      { cell: { title: 'Lists and indexes', code: `marks = [7, 3, 9, 4]
print(marks[0])     # the first box is number 0
print(marks[2])
print(marks[-1])    # -1 = the last box
print(len(marks))   # how many boxes
print(marks[1:3])   # boxes 1 and 2 (it stops BEFORE 3)
marks[1] = 5        # change one box
print(marks)
`, out: '7\n9\n4\n4\n[3, 9]\n[7, 5, 9, 4]\n' } },
      `<p>4 boxes means indexes 0 to 3; <code>marks[4]</code> gives an <b>IndexError</b>. <code>marks[1:3]</code> is a <b>slice</b>: from index 1 up to, <i>not including</i>, 3. <code>marks[:2]</code> is the first two boxes, <code>marks[2:]</code> the rest.</p>`,
      { fig: `${boxes([7, 3, 9, 4], { on: [1, 2], neg: false, name: 'marks[1:3]' })}<figcaption>The slice <code>marks[1:3]</code> takes boxes 1 and 2 → <span class="m">[3, 9]</span>.</figcaption>` },
      { cell: { task: 2, title: 'Task 2: pick from a list', intro: 'Fix the three <code>TODO</code> lines: the first temperature, the last one (use <code>-1</code>) and how many there are (use <code>len</code>).', code: `temps = [21, 25, 19, 30, 24]
first = temps[1]   # TODO: this is the SECOND box. Get the first one.
last = temps[0]    # TODO: get the last one (use -1)
n = 0              # TODO: how many temperatures? Use len()
print(first, last, n)
`, solution: `temps = [21, 25, 19, 30, 24]
first = temps[0]
last = temps[-1]
n = len(temps)
print(first, last, n)
`, check: `assert first == 21, f"first is {first}, but the first temperature is 21. Python counts from 0: the first box is temps[0]."
assert last == 24, f"last is {last}, but the last temperature is 24. temps[-1] is always the last box."
assert n == 5, f"n is {n}, but there are 5 temperatures. len(temps) counts them."
print("Correct: 21, 24 and 5.")
` } },
    ],
  },
  {
    id: 'loops', toc: 'for loops', h2: '6. for loops: do it for each item',
    parts: [
      `<p>A <b><code>for</code> loop</b> repeats some lines once for every item. The line ends with a colon <code>:</code>, and the lines to repeat are <b>indented</b> (moved 4 spaces to the right; <kbd>Tab</kbd> does it). The indent shows Python where the loop ends.</p>`,
      { cell: { title: 'Loops', code: `for m in [7, 3, 9]:
    print("mark:", m)       # indented: repeated for each m
print("done")               # not indented: runs once, after the loop

for i in range(3):          # range(3) gives 0, 1, 2
    print("step", i)

total = 0
for x in [5, 10, 20]:
    total += x              # add each number to the total
print("total:", total)

squares = [x ** 2 for x in range(5)]   # a list built in one line
print(squares)
`, out: 'mark: 7\nmark: 3\nmark: 9\ndone\nstep 0\nstep 1\nstep 2\ntotal: 35\n[0, 1, 4, 9, 16]\n' } },
      `<p><code>range(n)</code> gives 0, 1, …, n − 1: n numbers from 0. Lessons use <code>for i in range(n):</code> to repeat something n times, for example 300 training steps. The last two lines build a list in one line, which some lessons do.</p>`,
      { cell: { task: 3, title: 'Task 3: add up with a loop', intro: 'Replace <code>pass</code> with a line that adds <code>s</code> to <code>total</code>. (<code>pass</code> means “do nothing”; lesson tasks use it to mark a spot you fill in.)', code: `steps = [3, 5, 2, 8]
total = 0
for s in steps:
    pass    # TODO: add s to total
print("total steps:", total)
`, solution: `steps = [3, 5, 2, 8]
total = 0
for s in steps:
    total += s
print("total steps:", total)
`, check: `assert total == 18, f"total is {total}, but 3 + 5 + 2 + 8 = 18. Inside the loop write: total += s (indented by 4 spaces)."
print("Correct: 18 steps in total.")
` } },
    ],
  },
  {
    id: 'functions', toc: 'Functions: def and return', h2: '7. Functions: def and return',
    parts: [
      `<p>A <b>function</b> is a named recipe: write it once with <code>def</code>, use it as often as you like. The names in its brackets are the <b>inputs</b>, the indented lines are the recipe, and <code>return</code> hands the answer back. A function can choose with <code>if</code> / <code>elif</code> / <code>else</code>, and return two answers at once.</p>`,
      { cell: { title: 'Functions', code: `def area(w, h):
    return w * h

print(area(8, 2.5))
print(area(3, 4))

def sign(x):
    if x > 0:
        return "positive"
    elif x < 0:
        return "negative"
    else:
        return "zero"

print(sign(3), sign(-2), sign(0))
print(3 > 2, 3 == 4)      # a comparison is True or False

def smallest_and_biggest(xs):
    return min(xs), max(xs)

lo, hi = smallest_and_biggest([4, 1, 9])   # unpack two answers
print(lo, hi)
`, out: '20.0\n12\npositive negative zero\nTrue False\n1 9\n' } },
      `<p>Comparisons are <code>&gt;</code> <code>&lt;</code> <code>&gt;=</code> <code>&lt;=</code>, <code>==</code> (is equal: two <code>=</code>) and <code>!=</code> (is not equal). Each gives <code>True</code> or <code>False</code>.</p>
<p><b>Most lesson tasks are “fill in a function”.</b> The starter has a <code>def</code> with a <code>TODO</code> and a wrong <code>return</code>. The check then calls <i>your</i> function with other inputs, so it must work for any input, not just the example.</p>`,
      { cell: { task: 4, title: 'Task 4: write a function', intro: 'Make <code>average(a, b)</code> return the average of its two inputs. The check tries other numbers too.', code: `def average(a, b):
    # TODO: return the average of a and b
    return 0

print(average(4, 10))    # should print 7.0
`, solution: `def average(a, b):
    return (a + b) / 2

print(average(4, 10))    # should print 7.0
`, check: `_r = average(4, 10)
assert _r != 9, "average(4, 10) gave 9: Python did 10 / 2 first. Put brackets around a + b."
assert abs(_r - 7) < 1e-9, f"average(4, 10) should be (4 + 10) / 2 = 7, but your function returned {_r}."
assert abs(average(-2, 3) - 0.5) < 1e-9, "average(-2, 3) should be 0.5. Use the inputs a and b, not fixed numbers."
assert abs(average(1, 1) - 1) < 1e-9, "average(1, 1) should be 1."
print("Correct: your average() works for any two numbers.")
` } },
    ],
  },
  {
    id: 'numpy', toc: 'NumPy and np.array', h2: '8. NumPy: import numpy as np',
    parts: [
      `<p>A <b>library</b> is ready-made code that someone else wrote; NumPy is the library for maths on lists and tables of numbers. In <code>import numpy as np</code>, <code>import numpy</code> loads it and <code>as np</code> gives it a short nickname, an <b>alias</b>: you write <code>np.array</code>, not <code>numpy.array</code>. (Here <code>np</code> is pre-loaded in every cell, but lessons still write the line, as normal Python needs it.)</p>
<p><code>np.array([1, 2, 3])</code> makes a NumPy <b>array</b>. The big idea: <b>one line does every box at once</b>. <code>a + b</code> adds box 0 to box 0, box 1 to box 1, and so on, with no loop. This is <b>element-wise</b> maths.</p>`,
      { fig: `${elementwise([1, 2, 3], [10, 20, 30], '+', [11, 22, 33], 'a = [1, 2, 3] plus b = [10, 20, 30], box by box: 1 + 10 = 11, 2 + 20 = 22, 3 + 30 = 33')}<figcaption><code>a + b</code> works box by box. So do <code>-</code>, <code>*</code>, <code>/</code> and <code>**</code>.</figcaption>` },
      { cell: { title: 'Arrays: one line, every box', code: `import numpy as np

a = np.array([1, 2, 3])
b = np.array([10, 20, 30])
print(a + b)      # box by box: 1+10, 2+20, 3+30
print(a * b)
print(b / a)
print(a * 2)      # one number works on every box
print(a ** 2)

print([1, 2, 3] + [10, 20, 30])   # plain lists: + glues them together!
`, out: '[11 22 33]\n[10 40 90]\n[10. 10. 10.]\n[2 4 6]\n[1 4 9]\n[1, 2, 3, 10, 20, 30]\n' } },
      `<p>With plain lists, <code>+</code> glues them together instead of adding: one reason we use arrays for maths. Arrays print without commas, and a dot after a number (<span class="m">10.</span>) means it is a decimal number.</p>`,
      { cell: { task: 5, title: 'Task 5: one line for every box', intro: 'Every price gets 10% off: multiply the whole array by <code>0.9</code> in one line. No loop.', code: `import numpy as np

prices = np.array([100, 250, 40, 80])
sale = prices    # TODO: every price times 0.9, in one line
print(sale)
`, solution: `import numpy as np

prices = np.array([100, 250, 40, 80])
sale = prices * 0.9
print(sale)
`, check: `import numpy as _np
assert _np.shape(sale) == (4,), f"sale should hold 4 prices, but its shape is {_np.shape(sale)}."
assert _np.allclose(sale, [90, 225, 36, 72]), f"sale is {sale}, but 10% off gives [90, 225, 36, 72]. Write: sale = prices * 0.9"
print("Correct: one line changed all four prices.")
` } },
    ],
  },
  {
    id: 'summaries', toc: 'sum, mean, abs, sqrt', h2: '9. Sums, means and other helpers',
    parts: [
      `<p>NumPy has a helper for most things you want to know about an array. Some go after the array with a dot, like <code>x.sum()</code>; others go in front, like <code>np.abs(x)</code>.</p>`,
      { cell: { title: 'Helpers', code: `import numpy as np

x = np.array([4.0, -1.0, 2.5, -3.5])
print(x.sum())          # add up every box
print(x.mean())         # the average: sum / count
print(np.abs(x))        # distance from 0, box by box
print(np.sqrt(np.array([1, 4, 9, 16])))   # square root, box by box
print(x.max(), x.argmax())   # biggest value, and its index
print(np.round(x / 3, 2))    # round every box to 2 decimals
`, out: '2.0\n0.5\n[4.  1.  2.5 3.5]\n[1. 2. 3. 4.]\n4.0 0\n[ 1.33 -0.33  0.83 -1.17]\n' } },
      `<p><code>x.argmax()</code> gives the <i>index</i> of the biggest value (box 0), not the value. Later tracks add <code>np.exp(x)</code> and <code>np.log(x)</code>, which also work box by box.</p>`,
      { cell: { task: 6, title: 'Task 6: day and night', intro: 'For each day, compute day temperature minus night temperature (all at once), then the average of those gaps.', code: `import numpy as np

day = np.array([31.0, 33.5, 29.0, 35.5])
night = np.array([22.0, 21.5, 23.0, 24.5])
gap = 0        # TODO: day minus night, for every day at once
avg_gap = 0    # TODO: the average of gap (use .mean())
print("gap:", gap)
print("average gap:", avg_gap)
`, solution: `import numpy as np

day = np.array([31.0, 33.5, 29.0, 35.5])
night = np.array([22.0, 21.5, 23.0, 24.5])
gap = day - night
avg_gap = gap.mean()
print("gap:", gap)
print("average gap:", avg_gap)
`, check: `import numpy as _np
assert _np.shape(gap) == (4,), f"gap should have one number per day (4), but its shape is {_np.shape(gap)}. Write: gap = day - night"
assert _np.allclose(gap, [9, 12, 6, 11]), f"gap is {gap}, but day - night is [9, 12, 6, 11]."
assert abs(avg_gap - 9.5) < 1e-9, f"avg_gap is {avg_gap}, but the average of 9, 12, 6 and 11 is 9.5. Write: avg_gap = gap.mean()"
print("Correct: the gaps are 9, 12, 6 and 11 degrees, 9.5 on average.")
` } },
    ],
  },
  {
    id: 'making-arrays', toc: 'Making arrays, drawing a plot', h2: '10. Making arrays, and drawing them',
    parts: [
      `<p>You do not have to type every number. These make arrays for you:</p>`,
      { cell: { title: 'Ready-made arrays and a plot', code: `import numpy as np

print(np.zeros(3))             # three zeros
print(np.arange(5))            # 0, 1, 2, 3, 4 (like range)
print(np.linspace(0, 1, 5))    # 5 evenly spaced numbers from 0 to 1

xs = np.linspace(-2, 2, 41)
plot(xs, xs ** 2, label="y = x²")   # draws a chart under the cell
`, out: '[0. 0. 0.]\n[0 1 2 3 4]\n[0.   0.25 0.5  0.75 1.  ]\n' } },
      `<p><code>plot(xs, ys)</code> draws a line and <code>scatter(xs, ys)</code> draws dots. These two are helpers of this website, not part of normal Python.</p>
<p>For random numbers, lessons write <code>rng = np.random.default_rng(0)</code>, then for example <code>rng.normal(size=3)</code>. The <code>0</code> is a <b>seed</b>: the same seed gives the same “random” numbers every run, so your result matches the lesson.</p>`,
    ],
  },
  {
    id: 'two-d', toc: '2-D arrays (matrices)', h2: '11. 2-D arrays: tables of numbers',
    parts: [
      `<p>An array can also be a table with rows and columns: in maths, a <b>matrix</b>. You write it as a list of rows. Each box now has two indexes: <b>row first, then column</b>, both from 0.</p>`,
      { fig: `<div class="pp-grids">${grid(M23, [[1, 2]], 'M[1, 2]', '6')}${grid(M23, [[0, 0], [0, 1], [0, 2]], 'M[0]', '[1 2 3]')}${grid(M23, [[0, 0], [1, 0]], 'M[:, 0]', '[1 4]')}</div><figcaption>One 2 × 3 array <code>M</code>, three ways to read it. Row indexes on the left, column indexes on top; <code>:</code> means “every row”.</figcaption>` },
      { cell: { title: 'A 2-D array', code: `import numpy as np

M = np.array([[1, 2, 3],
              [4, 5, 6]])
print(M.shape)     # (rows, columns)
print(M[0])        # row 0
print(M[1, 2])     # row 1, column 2
print(M[:, 0])     # every row, column 0
print(M.T)         # transpose: rows become columns

rows, cols = M.shape
print(rows, "rows,", cols, "columns")
print(M.sum(axis=0))   # add down each column
print(M.sum(axis=1))   # add along each row
`, out: '(2, 3)\n[1 2 3]\n6\n[1 4]\n[[1 4]\n [2 5]\n [3 6]]\n2 rows, 3 columns\n[5 7 9]\n[ 6 15]\n' } },
      `<p>A 1-D array like <code>np.array([7, 3, 9])</code> has shape <span class="m">(3,)</span>. <code>axis=0</code> adds down the rows (one answer per column); <code>axis=1</code> adds along each row.</p>`,
      { cell: { task: 7, title: 'Task 7: read a table', intro: 'Each row is a student; the columns are maths, science and art marks. Get the whole science column, and the art mark of the student in row 2.', code: `import numpy as np

#                  maths science art
marks = np.array([[78,   91,    66],    # row 0
                  [85,   72,    90],    # row 1
                  [60,   88,    75]])   # row 2
science = marks[0]           # TODO: the science column, every student
art_row2 = marks[0, 0]       # TODO: the art mark in row 2
print(science, art_row2)
`, solution: `import numpy as np

#                  maths science art
marks = np.array([[78,   91,    66],    # row 0
                  [85,   72,    90],    # row 1
                  [60,   88,    75]])   # row 2
science = marks[:, 1]
art_row2 = marks[2, 2]
print(science, art_row2)
`, check: `import numpy as _np
assert _np.shape(science) == (3,), f"science should hold 3 marks (one per student), but its shape is {_np.shape(science)}."
assert _np.array_equal(science, [91, 72, 88]), f"science is {science}, but the science column is [91 72 88]. Science is column 1: marks[:, 1]."
assert art_row2 == 75, f"art_row2 is {art_row2}, but row 2, column 2 holds 75. Write marks[2, 2]: row first, then column."
print("Correct: science = [91 72 88], art in row 2 = 75.")
` } },
    ],
  },
  {
    id: 'matmul', toc: '@: matrix multiplication', h2: '12. @: matrix multiplication (a first look)',
    parts: [
      `<p>Linear algebra has its own multiplication, written <code>@</code> in NumPy. For a matrix <code>A</code> and a vector <code>x</code>, <code>A @ x</code> gives one number per row of <code>A</code>: multiply that row by <code>x</code> box by box, then add up. That “multiply and add up” is the <b>dot product</b>.</p>`,
      { fig: `<div class="formula"><table class="mat"><tbody><tr><td>2</td><td>0</td></tr><tr><td>1</td><td>1</td></tr></tbody></table> @ <table class="mat"><tbody><tr><td>3</td></tr><tr><td>1</td></tr></tbody></table> = <table class="mat"><tbody><tr><td>2·3 + 0·1</td></tr><tr><td>1·3 + 1·1</td></tr></tbody></table> = <table class="mat"><tbody><tr><td>6</td></tr><tr><td>4</td></tr></tbody></table></div><figcaption>Each answer is one row of the matrix times the vector, added up.</figcaption>`, math: true },
      { cell: { title: '@ and *', code: `import numpy as np

A = np.array([[2, 0],
              [1, 1]])
x = np.array([3, 1])
print(A @ x)      # matrix times vector
print(A * x)      # NOT the same: box by box, x reused for each row

u = np.array([3, 1])
v = np.array([3, 2])
print(u @ v)      # two vectors: the dot product 3*3 + 1*2
print(np.linalg.norm(np.array([3, 4])))   # length of the arrow (3, 4)
`, out: '[6 4]\n[[6 0]\n [3 1]]\n11\n5.0\n' } },
      ({ lessonHref }) => `<p><code>*</code> is box by box; <code>@</code> is row times column. No need to master <code>@</code> now: the lessons build it up in <a href="${lessonHref('la-2-4-dot-product')}">2.4</a> (dot product), <a href="${lessonHref('la-3-2-matrix-vector')}">3.2</a> (matrix times vector) and <a href="${lessonHref('la-3-4-matrix-matrix')}">3.4</a> (matrix times matrix). <code>np.linalg</code> is NumPy’s linear algebra toolbox (<code>norm</code>, <code>solve</code> and more); each lesson explains the part it uses.</p>`,
    ],
  },
  {
    id: 'errors', toc: 'Reading error messages', h2: '13. When it goes wrong: error messages',
    parts: [
      `<p>Everybody gets errors. Python tells you <b>which line</b> and <b>what kind of problem</b>: read the <b>last line</b> first. Each cell below breaks on purpose. Run it, read the message, then fix it.</p>`,
      { cell: { title: 'NameError', code: `total = 5
print(Total)     # capital T: a different name!
`, error: 'NameError' } },
      `<p><span class="m">NameError: name 'Total' is not defined</span>. Python does not know that name: a typo, wrong capitals, or a variable you never made. Fix: <code>total</code>.</p>`,
      { cell: { title: 'Forgotten import', code: `x = numpy.array([1, 2, 3])
print(x)
`, error: 'NameError' } },
      `<p><span class="m">NameError: name 'numpy' is not defined</span>. A library you forgot to import gives the same error. Here only the nickname <code>np</code> is pre-loaded, so this is what normal Python says when you forget <code>import numpy as np</code>. Fix: add that line and write <code>np.array</code>.</p>`,
      { cell: { title: 'IndentationError', code: `for x in [1, 2, 3]:
print(x)
`, error: 'IndentationError' } },
      `<p><span class="m">IndentationError: expected an indented block</span>. After a line ending in <code>:</code>, the next lines must be indented. Fix: 4 spaces before <code>print(x)</code>.</p>`,
      { cell: { title: 'Shape mismatch', code: `import numpy as np

a = np.array([1, 2, 3])
b = np.array([10, 20])
print(a + b)
`, error: 'ValueError' } },
      `<p><span class="m">ValueError: operands could not be broadcast together with shapes (3,) (2,)</span>. Box-by-box maths needs matching shapes (“broadcast” is NumPy’s word for matching up the boxes). With <code>@</code> the message says <i>mismatch</i> instead. Fix: <code>print(a.shape, b.shape)</code> to see what you really have.</p>`,
      { cell: { task: 8, title: 'Task 8: fix two bugs', intro: 'This code has two mistakes. Run it, read the error, fix it, and repeat until the check says Correct.', code: `import numpy as np

heights = np.array([1.50, 1.62, 1.71])        # in metres
weights = np.array([50.0, 61.0, 70.0, 58.0])  # one number too many: delete the 58.0
ratio = weights / heights ** 2
prnt(np.round(ratio, 1))
`, solution: `import numpy as np

heights = np.array([1.50, 1.62, 1.71])        # in metres
weights = np.array([50.0, 61.0, 70.0])
ratio = weights / heights ** 2
print(np.round(ratio, 1))
`, check: `import numpy as _np
assert _np.shape(weights) == (3,), f"weights should have 3 numbers, one per height, but its shape is {_np.shape(weights)}."
assert _np.allclose(ratio, _np.array([50, 61, 70]) / _np.array([1.50, 1.62, 1.71]) ** 2), "ratio should be weights / heights ** 2 for the three people. Keep the other numbers as they were."
print("Correct: both bugs fixed.")
` } },
    ],
  },
];

/* the "You are ready" cheat sheet: [code, meaning]; two spaces separate snippets shown as separate code chips */
const CHEAT = [
  ['print(x, y)', 'show values, separated by a space'],
  ['# a note', 'a comment: Python skips it'],
  ['x = 5', 'store 5 under the name x'],
  ['+ - * /', 'add, subtract, multiply, divide'],
  ['x ** 2', 'power: x squared'],
  ['round(x, 2)  abs(x)', 'round to 2 decimals; distance from 0'],
  ['f"{x:.2f}"', 'text with the value of x, 2 decimals'],
  ['[7, 3, 9]', 'a list'],
  ['xs[0]  xs[-1]', 'first box (counting from 0); last box'],
  ['xs[1:3]', 'a slice: boxes 1 and 2'],
  ['len(xs)', 'how many boxes (xs[len(xs)] is an IndexError)'],
  ['for x in xs:', 'repeat the indented lines for each item'],
  ['range(n)', '0, 1, …, n − 1'],
  ['[x ** 2 for x in xs]', 'a new list, built in one line'],
  ['for i, x in enumerate(xs):', 'loop with the index i and the item x'],
  ['def f(x): … return y', 'a function: inputs in, answer out'],
  ['if / elif / else', 'choose what to do'],
  ['== != < > <= >=', 'compare: gives True or False'],
  ['a, b = f(x)', 'unpack two answers'],
  ['pass', 'do nothing (an empty spot to fill in)'],
  ['import numpy as np', 'load NumPy with the nickname np'],
  ['np.array([1, 2, 3])', 'a NumPy array'],
  ['a + b  a * 2', 'element-wise: every box at once'],
  ['x.sum()  x.mean()  x.max()', 'add up, average, biggest'],
  ['x.argmax()', 'the index of the biggest value'],
  ['np.abs(x)  np.sqrt(x)  np.round(x, 2)', 'box by box'],
  ['np.zeros(n)  np.arange(n)  np.linspace(a, b, n)', 'ready-made arrays'],
  ['plot(xs, ys)  scatter(xs, ys)', 'draw a chart (helpers of this site)'],
  ['M.shape', '(rows, columns)'],
  ['M[i, j]  M[i]  M[:, j]', 'one box; row i; column j'],
  ['M.T', 'transpose: rows become columns'],
  ['M.sum(axis=0)', 'add down each column (axis=1: along each row)'],
  ['A @ x', 'matrix multiplication (lessons 2.4, 3.2, 3.4)'],
  ['np.linalg.norm(v)', 'length of a vector'],
  ['np.random.default_rng(0)', 'random numbers, the same every run'],
];

/* every runnable cell on the page, in order (for dev/check-primer.mjs) */
export const PRIMER_CELLS = SECTIONS.flatMap(s => s.parts.filter(p => p && p.cell).map(p => ({ section: s.id, ...p.cell })));

/* ---------------- render ---------------- */

const plainWords = html => html.replace(/<(svg|style|script)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;

function body(ctx, minutes) {
  const { href, esc, M, COURSE, lessonPath, lessonInfo } = ctx;
  const first = COURSE.tracks[0].lessons[0];
  const lessonHref = id => { const l = lessonInfo(id); if (!l || l.status !== 'ready') throw new Error(`primer: lesson "${id}" is not ready`); return href(lessonPath(l)); };
  const nTasks = PRIMER_CELLS.filter(c => c.check).length;
  const part = p => {
    if (typeof p === 'function') p = p({ lessonHref });
    if (typeof p === 'string') return `<div class="blk blk-text col">${p}</div>`;
    if (p.note) return `<aside class="blk blk-callout note col"><div class="lbl">${esc(p.title || 'Note')}</div><div>${p.note}</div></aside>`;
    if (p.fig) return p.math ? `<figure class="blk blk-math col pp-fig pp-mathfig">${p.fig}</figure>` : `<figure class="blk col pp-fig">${p.fig}</figure>`;
    const c = p.cell;
    return `<section class="blk blk-code wide${c.check ? ' pp-task' : ''}">${c.intro ? `<div class="code-intro"><p>${c.intro}</p></div>` : ''}
  ${M.codeCellStaticHTML({ code: c.code, title: c.title, check: c.check || '' })}${c.solution ? `
  <details class="pp-sol"><summary>Show one answer</summary><pre><code>${esc(c.solution)}</code></pre></details>` : ''}</section>`;
  };
  const sections = SECTIONS.map(s => [`<div class="blk blk-text col"><h2 id="${s.id}">${s.h2}</h2></div>`, ...s.parts.map(part)].join('\n')).join('\n\n');

  return `<article class="preface primer">
<header class="lesson-head col">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${href('')}">Home</a><span aria-hidden="true">/</span><a href="${href('course/')}">Course</a></nav>
  <h1><span class="lnum">Optional primer</span>Python &amp; NumPy from zero</h1>
  <div class="lesson-meta"><span>Optional</span><span>about ${minutes} min</span><span>${nTasks} small tasks</span></div>
  <p class="lede">Almost every lesson has a small Python task. Those tasks are an optional bonus: you finish a lesson with its practice problems and quiz alone. If you want to try the code too and have never programmed, this page teaches you just enough Python and NumPy, from zero. Every example runs right here in your browser.</p>
</header>
<div class="lesson-body">

${sections}

<div class="blk blk-text col">
<h2 id="ready">14. You are ready</h2>
<p>That is all the Python the lesson tasks need. You do not have to remember it all: each task gives you starter code and tells you which line to change, and you can come back here any time. The table below sums up the page.</p>
</div>
<div class="blk blk-text col">
<table class="pp-cheat">
<thead><tr><th scope="col">You write</th><th scope="col">What it does</th></tr></thead>
<tbody>${CHEAT.map(([c, m]) => `<tr><td>${c.split('  ').map(x => `<code>${esc(x)}</code>`).join(' ')}</td><td>${esc(m)}</td></tr>`).join('')}</tbody>
</table>
<p>Ready? Start with <a href="${href(lessonPath(first))}">lesson ${esc(first.num)}: ${esc(first.title)}</a>. Its code task uses <code>np.abs</code> and <code>.mean()</code>, which you now know.</p>
</div>

</div>
<footer class="lesson-foot col">
  <nav class="pager" aria-label="Lessons">
    <a class="pager-link prev" href="${href(ctx.PREFACE_PATH)}"><span class="lbl">Previous</span><span>${esc(ctx.PREFACE_LABEL)}</span></a>
    <a class="pager-link next" href="${href(lessonPath(first))}"><span class="lbl">Next</span><span>${esc(first.num)} ${esc(first.title)}</span></a>
  </nav>
  <p class="more"><a href="${href('python-sandbox/')}">Python sandbox</a> · <a href="${href('course/')}">Course map</a> · <a href="${href('glossary/')}">Glossary</a></p>
</footer>
</article>`;
}

/* "On this page" entries (ids match the h2s) */
export const PRIMER_TOC = [...SECTIONS.map(s => [s.id, s.toc]), ['ready', 'You are ready']].map(([id, html]) => ({ id, html, level: 1 }));

/* time: reading at 200 words per minute (not counting code, answers or the cheat-sheet table, which is a summary of
   the page) + 1 minute per task + 15 s per example cell (run it, look at the output) */
export function primerMinutes(ctx) {
  const words = plainWords(body(ctx, 0).replace(/<details class="pp-sol">[\s\S]*?<\/details>/g, ' ').replace(/<pre class="mal-cc-code">[\s\S]*?<\/pre>/g, ' ')
    .replace(/<table class="pp-cheat">[\s\S]*?<\/table>/g, ' '));
  const tasks = PRIMER_CELLS.filter(c => c.check).length, examples = PRIMER_CELLS.length - tasks;
  return Math.max(1, Math.round(words / 200 + tasks + examples / 4));
}

export function buildPrimerPage(ctx) {
  const { layout, abs, crumbsLD, ORG, fileDate } = ctx;
  const minutes = primerMinutes(ctx);
  const html = body(ctx, minutes);
  for (const { id } of PRIMER_TOC) if (!html.includes(`id="${id}"`)) throw new Error(`primer: TOC id "${id}" has no heading`);
  const title = 'Python & NumPy for Beginners | Martian Academy';
  const description = 'Never coded before? Learn just enough Python and NumPy for AI maths: print, variables, lists, loops, functions, arrays and errors, all runnable in your browser.';
  const page = layout({
    file: `${PRIMER_PATH}index.html`, urlPath: PRIMER_PATH, page: 'primer', nav: 'course', ogType: 'article',
    title, description, body: html, css: ['css/primer.css', 'js/code/codecell.css'],
    tree: { primer: true }, toc: PRIMER_TOC,
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: 'Python & NumPy from zero', description,
        url: abs(PRIMER_PATH), learningResourceType: 'tutorial', educationalLevel: 'Beginner', timeRequired: `PT${minutes}M`, inLanguage: 'en',
        isAccessibleForFree: true, provider: ORG, programmingLanguage: 'Python',
        teaches: ['Python basics: print, variables, lists, loops and functions', 'NumPy arrays and element-wise maths', '2-D arrays, shape and indexing', 'Reading Python error messages'],
        isPartOf: { '@type': 'Course', '@id': `${abs('course/')}#course`, url: abs('course/') },
      },
      crumbsLD([['Home', ''], ['Course', 'course/'], ['Python & NumPy primer', PRIMER_PATH]]),
    ],
  });
  return { page, urlPath: PRIMER_PATH, lastmod: [fileDate('tools/pages/primer.mjs'), fileDate('content/course.js')].sort().pop() };
}
