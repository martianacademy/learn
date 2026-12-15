# Content guide — writing lessons and practice generators

Read this before adding a lesson or a generator. The two template lessons are the reference:
`content/lessons/la-1-4-lines.js` and `content/lessons/la-2-4-dot-product.js`. Between them they use every block type.

## 1. Who we write for

A true beginner who is good at nothing in math yet but wants to understand AI. Adults, often learning in their second
language. So:

- **Plain English.** Short sentences. Common words. Explain every new word the first time it appears, in **bold**.
- **Concrete first, general second.** Show `(3, 1)·(1, 2) = 3 + 2 = 5` before `u·v = u₁v₁ + u₂v₂`.
- **Short paragraphs** (2–4 sentences). One idea per paragraph. Use a list when there are 3+ parallel items.
- **Mature, calm tone.** No hype, no "amazing!", no emoji, no exclamation marks, no jokes that need context.
  Say *why* something matters, plainly.
- **Honest.** Made-up example numbers are labelled as made up ("toy numbers"). Never claim more than the math shows.
- **Every number is checked** (see the checklist). A wrong number in a lesson destroys trust.

## 2. Lesson structure

```
summary + objectives  (rendered as the lesson header)
for each idea (2–4 ideas per lesson):
  text      — the idea with one concrete example
  math      — the formula, symbol by symbol (optional)
  widget    — let the learner see / move it (optional)
  practice  — 3–5 auto-checked problems on exactly this idea
ai          — "Why this matters in AI" (one per lesson, near the end)
code        — a small NumPy task with a check (optional but preferred)
quiz        — 3–5 concept questions (not arithmetic; the practice blocks cover that)
note        — "Summary": 3–5 lines, one per idea, + one line pointing to the next lesson
```

Aim for 15–25 minutes. If a lesson needs more than 4 ideas, split it.

## 3. The lesson file

`content/lessons/<id>.js`, default export. The id must match `content/course.js` (then set the lesson's `status`
there to `'ready'` — only after you checked it in a browser).

```js
export default {
  id: 'la-2-4-dot-product',
  title: 'Dot product and cosine similarity',   // same as in course.js
  minutes: 25,
  summary: 'One or two sentences: what and why. HTML allowed.',
  objectives: ['compute the dot product of two vectors', '…'],   // "You will learn to …" (lowercase verbs)
  blocks: [ /* see below */ ],
};
```

All `html` strings are trusted HTML written by us. Use `<p>`, `<h2>` (one per idea), `<h3>`, `<ul>/<ol>`, `<b>`, `<em>`,
`<table>`, and `<span class="m">…</span>` for inline math (monospace, no wrapping). Use real symbols: `−` (minus),
`·` (times), `√`, `θ`, `₁ ₂` subscripts, `²` superscript, `≈`, `≠`, `≤`.

### Block types

```js
{ type: 'text', html: `<h2>Multiply, then add</h2><p>…</p>` }

{ type: 'math',
  formula: 'u·v = u₁v₁ + u₂v₂ + … + uₙvₙ',      // HTML allowed, centred, large monospace
  caption: 'optional short name under the formula',
  explain: [['u, v', 'two vectors with the same number of entries'],   // symbol → plain-English meaning
            ['u₁v₁', 'first entry of u times first entry of v']] }

{ type: 'widget', name: 'graph',                  // graph | vectors | matrix | elimination  (see ARCHITECTURE.md)
  config: { items: ['y = 2x + 1'], height: 400 },
  caption: 'What to look at / what to try.' }     // always say what to try

{ type: 'ai', html: '<p>…</p>' }                  // label "Why this matters in AI" (override with title: '…')

{ type: 'code', title: 'Cosine similarity in NumPy',
  intro: '<p>What the code does.</p><p><b>Task:</b> exactly what to change.</p>',
  code: `import numpy as np\n…`,                    // starter code; it must RUN without errors as given
  check: `assert …, "friendly hint"\nprint("Correct: …")` }   // runs after the user code, same namespace

{ type: 'practice', generator: 'dot-product', count: 4,
  intro: 'optional one-line tip', title: 'optional (default: generator title)', level: 1 /* optional fixed level */ }

{ type: 'quiz', title: 'optional', questions: [
  { q: 'What is <span class="m">(2, 3)·(4, −1)</span>?', options: ['11', '5', '(8, −3)', '−5'], answer: 1,
    why: 'Shown after answering, right or wrong. Explain the reasoning, and why the tempting wrong option is wrong.' } ] }

{ type: 'note', title: 'Summary', html: '<p>…</p>' }   // title defaults to "Note"

{ type: 'deepdive', title: 'Why does Pythagoras’ theorem work?',   // click-to-open panel ("go deeper", optional)
  teaser: 'optional one-line HTML under the title',  label: 'Deep dive' /* optional chip text */, open: false,
  blocks: [ /* text, math, widget, ai, note, code blocks — no practice, quiz or nested deepdive */ ] }
```

Notes on blocks:

- **Activities.** `practice` and `quiz` blocks are activities. When all of them are finished the lesson is marked
  complete automatically (a practice block is finished when its set of `count` problems is done; a quiz when every
  question is answered). Code cells do not count, because Python is a one-time download.
- **Code cells.** The starter must run cleanly and fail the check; the intended solution must pass it. The check
  should give a hint in each `assert` message, test more than one case where possible (so a hard-coded answer fails),
  and end with a `print("Correct: …")`. Prefix helper names in the check with `_` so they do not clash with the
  learner's names. Helpers available in every cell: `plot(xs, ys, label=None)`, `scatter(…)`, `log_metric(name, step, value)`,
  `show_matrix(M)`.
- **Quizzes** test understanding, not arithmetic. 4 options, one clearly right, wrong options = real misconceptions.
  Vary the position of the right answer.
- **Widgets.** Only use config keys listed in `docs/ARCHITECTURE.md`. The caption says what to look at or try.
- **Deep dives** hold optional extra depth (a proof, a "why"), so the main path stays short. They are native
  `<details>` (open without JavaScript, keyboard, find-in-page); `js/lesson/deepdive.js` adds the slide animation
  (none with reduced motion), opens the panel for `#links` to it, and fires a `resize` when it opens so widgets
  inside size themselves. Each one gets a level-2 "On this page" entry (id `deep-<title slug>`). Inside, use `<h3>`
  (an `<h2>` throws at build time). Activities stay outside, because lesson completion counts them.

## 4. Practice generators

One file per skill in `js/practice/generators/<id>.js`, registered in `js/practice/generators/index.js`
(`GENERATORS` list and a `SKILL_GROUPS` group for the practice hub). Generators are **pure** (no DOM) so they run in
Node for the self-check.

```js
import { num, pn, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'dot-product',            // unique, kebab-case; used in lessons and in #/practice/<id>
  skill: 'vectors.dot',         // progress key (mastery = 3 first-try correct in a row)
  title: 'Dot product',
  levels: 3,                    // the engine raises the level as the learner's streak grows (1 + ⌊streak/2⌋)
  make(rng, level) {
    // use ONLY rng for randomness: rng.int(lo, hi), rng.nz(lo, hi) (never 0), rng.pick(arr), rng.bool(p),
    // rng.sign(), rng.shuffle(arr), rng.next()
    return {
      prompt: `Find ${m('u·v')} for …`,            // HTML
      answerType: 'number',                       // number | pair | vector | matrix | choice | text
      answer: 16,
      data: { u, v },                             // everything verify() needs to recompute the answer
      hint: 'One sentence that points to the method, without giving the answer.',
      solution: steps(step('u·v = 4·(−1) + 4·5', 'multiply position by position'), step('= −4 + 20 = 16')) + ans('16'),
      // optional: tol (absolute tolerance), choices (for 'choice'), labels (names for vector boxes),
      //           allowSpecial (pair answers may be 'none' / 'infinite')
    };
  },
  verify(p) {
    // recompute the answer from p.data with a DIFFERENT method than make() used, and compare.
    // e.g. make() builds a system from a chosen solution → verify() solves it by elimination with exact fractions.
  },
};
```

### Answer types and what the learner can type

| type | `answer` | input | accepted |
|---|---|---|---|
| `number` | `Number` | text box | `3`, `-2`, `−2`, `0.25`, `3/4`, `sqrt(13)`, `√13`, `2√3`, `2^3`; a decimal with ≥ 2 places that is the answer rounded or cut (`0.33` for 1/3) |
| `pair` | `[x, y]` or `'none'`/`'infinite'` | text box | `(2, -3)`, `2, -3`, `2 -3`; with `allowSpecial`: `none`, `no solution`, `infinite`, `infinitely many` (+ buttons) |
| `vector` | `[a, b, …]` | one box per entry, optional `labels` | each box like `number` |
| `matrix` | `[[…], […]]` | grid | each box like `number` |
| `choice` | one of `choices` | buttons | exact option |
| `text` | string or array of strings | text box | case/space-insensitive |

Prefer **nice answers**: integers at level 1, simple fractions at level 2–3. When an answer cannot be nice (e.g. a
cosine), say "Round to 2 decimal places." in the prompt and set `tol: 0.005`.

### Writing solutions

- Steps are short lines of math (`step(math, note)`), each with an optional plain-English note.
- Show the numbers being substituted, with brackets around negatives: use `pn(x)` → `(−3)`.
- Use `num(x)` for display: it prints fractions for repeating decimals (`1/3`), the real minus sign, no `-0`.
- End with `ans(…)`.

### Self-check (must pass before you report)

```
node dev/check-generators.mjs
```

For every generator and level it makes 300 problems with fixed seeds and checks: `verify()` passes; shape is valid;
no `NaN`/`undefined` in the text; the correct answer typed as a learner would type it is accepted; the answer to 3
decimals is accepted; a wrong answer is rejected; the same seed gives the same problem. It also prints how many
distinct answers each level produces — if that number is tiny, the level is too repetitive.

## 5. Checklist before setting a lesson to `ready`

1. Every number in the text, formulas, quizzes, AI callout and code intro is recomputed (by hand **and** with a
   short Python/Node script). Write down how you checked in your report.
2. Code cell: starter runs and fails the check; the intended solution passes (run both).
3. `node dev/check-generators.mjs` passes (0 failures) if you added or changed a generator.
4. Open the lesson in a browser (`./serve.sh`): every block renders, every widget and code cell mounts, practice
   accepts a right answer and rejects a wrong one, the quiz explains, the lesson auto-completes when all activities
   are done, and the console has no errors.
5. Read it once aloud. Cut any sentence that does not help a beginner.
6. Set `status: 'ready'` in `content/course.js`.

## 6. Ids and files

- Lesson ids: `<prefix>-<track>-<n>-<slug>` — `la` (tracks 1–4), `calc` (5), `prob` (6), `ml` (7), `ai` (8).
  All ids already exist in `content/course.js`; use those.
- Generator ids: short kebab-case nouns (`matrix-vector`, `determinant-2x2`). Skill keys: `<area>.<name>`.
- Shared helpers: `js/core/format.js` (`num`, `pn`, `vecStr`, `linStr`, `polyStr`, `Q` exact fractions, `matHTML`),
  `js/practice/generators/util.js` (`m`, `step`, `steps`, `ans`, `gridSVG` for a small coordinate grid with points).

## 7. Widget configs (what each widget accepts — from the widgets port, verified 2026-12-07)

All fields are optional. `height` defaults to 420 (640 for the playground). `onChange(state)` works on all.
Embedded widgets zoom with Ctrl/⌘ + scroll (plain scroll moves the page); tell the learner when zoom matters.

- `graph`: `{ items: ['x + y = 5', '(2, 3)', 'x + 2y <= 8', '10/(x+y) + 2/(x-y) = 4'], editable: true, showSystem: true,
  show: { inter: true, icept: true, labels: true, normals: false }, view: { cx, cy, scale }, height }`.
  Items can be lines, inequalities, points (`(2, 3)` or `A = (1, 4)`), non-linear curves, and reciprocal-substitution
  equations (two of them with the same denominators are solved step by step). `editable: false` = read-only.
- `vectors`: `{ defs: ['u = (3, 1)', 'v = (1, 2)', 'u + v'], pair: ['u', 'v'], show: { combo: true, proj: false,
  para: false, span: false }, target: '(-1, 3)', s: 1, t: 1, editable, view, height }`.
- `matrix`: `{ m: ['2', '1', '1', '2'], t: 1, v: [2, -1], theta: 30, show: { grid, square, eig, vec, lines },
  lines: ['x + y = 2'], presets: false, editable, view, height }` (`editable: false` also stops dragging î/ĵ).
- `elimination`: `{ a: '2 1 -1 | 8\n-3 -1 2 | -11\n-2 1 2 | -3', b: '', op: 'solve', ops: [...], editable, height }`;
  `op` ∈ solve | det | inverse | rank | transpose | mul | add | sub (B box shows only when needed).
- `playground`: `{ height: 640, tab: 'graph' }` — the full four-tab lab.

Test page: `dev/widgets.html` (`?only=graph1,playground` loads a subset). Maths self-check: `node dev/check-widgets-math.mjs`.

## 8. SEO fields (needed for every new lesson)

- In `content/course.js` each lesson has a `slug` (lowercase, hyphenated, keyword-rich, e.g.
  `dot-product-and-cosine-similarity`). Never change a slug after the lesson is live — it is the page URL.
- In the lesson file add `seo: { description: '120–160 characters, for humans, with the main keyword', teaches: ['…'] }`.
- Set `status: 'ready'` only after the checklist above passes; only ready lessons get a page and enter the sitemap.
- Run `node tools/build.mjs --base /learn/ --site https://martianacademy.github.io/learn/ --out dist` and
  `node tools/check-seo.mjs --dir dist --base /learn/ --site https://martianacademy.github.io/learn/` — must be 0 errors.
