# Architecture & component contracts

Static site, **no npm**. `node tools/build.mjs` pre-renders every page into `dist/` (zero dependencies); native ES modules
hydrate the interactive parts. `./serve.sh` builds and serves `dist/` on port **8795** with no-cache headers. Works on any static
host later. All UI text and lesson content in **English**.

## Folder ownership (P1)

| Path | Owner | What |
|---|---|---|
| `index.html`, `css/app.css`, `js/app.js`, `js/core/`, `js/lesson/`, `js/practice/`, `content/`, `docs/CONTENT_GUIDE.md` | **Sub-session A (shell)** | app shell, hash router, design system, progress store, lesson renderer, practice engine + generators, course index, template lessons |
| `js/code/`, `dev/code.html` | **Sub-session B (python)** | Pyodide runner in a Web Worker, code-cell component, Python helpers |
| `js/widgets/`, `dev/widgets.html` | **Sub-session C (widgets)** | the four Lab tools ported to English, instance-based, embeddable |
| `reference/lab/` | read-only, local only (git-ignored) | the original Hinglish lab the widgets were ported from |
| `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` | orchestrator | change only via the orchestrator |

Never edit another owner's files. If you need a change there, say so in your report.

## Design tokens (defined in `css/app.css`, used by every component)

```
--bg:#0a0b0d  --panel:#101216  --panel2:#161920  --line:#1f232a  --line2:#2a2f38
--text:#e7e9ee  --muted:#8a919c  --dim:#5b616b  --accent:#7aa2f7  --ok:#4ade80  --bad:#f87171  --warn:#fbbf24
--mono: ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace
--sans: -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",system-ui,sans-serif
--radius: 12px
```
Dark, matte, uncluttered; accent colour only for thin outlines and small highlights, no heavy fills. Components ship
their own CSS file (`js/code/codecell.css`, `js/widgets/widgets.css`) that only uses these variables; the shell links
them in `index.html`.

## Contracts

### Widgets — `js/widgets/index.js`
```js
export function mountWidget(el, name, config = {}) // → { destroy() }
// name: 'graph' | 'vectors' | 'matrix' | 'elimination' | 'playground'
```
- Several instances on one page must work at once → **no globals / singletons**; each instance owns its canvas,
  state and listeners; `destroy()` removes listeners and DOM.
- Each widget renders its own compact controls inside `el` (layout adapts to the width of `el`; on narrow widths the
  controls go above the canvas). Height from `config.height` (default 420 px).
- Config:
  - `graph`: `{ items: ['x + y = 5', 'x - y = 10'], editable: true, showSystem: true, height }`
  - `vectors`: `{ defs: ['u = (3, 1)', 'v = (1, 2)'], pair: ['u','v'], show: { combo, proj, para, span }, target: '(-1, 3)', height }`
  - `matrix`: `{ m: ['2','1','1','2'], t: 1, show: { grid, square, eig, vec, lines }, height }`
  - `elimination`: `{ a: '2 1 -1 | 8\n…', b: '', op: 'solve' }`
  - `playground`: the full four-tab Lab (used on the Playground page).
- Optional callback `config.onChange(state)`.

### Python code cells — `js/code/codecell.js`, `js/code/runner.js`
```js
export function mountCodeCell(el, { code, title, check, autorun = false, height, onResult }) // → { destroy() }
// check: optional Python source run after the user code in the same namespace; it raises AssertionError
//        with a friendly message when the answer is wrong.
// onResult({ ok: boolean, passed: boolean|null, error?: string })
export function getRunner() // singleton: { status, load(), run(code, { onStdout, onStderr, onEvent }), stop() }
```
- Pyodide pinned to one exact version from the jsDelivr CDN, loaded **lazily** in a Web Worker on the first Run (show
  "Python loads once, about N MB" before downloading, and a progress line). NumPy preloaded.
- Stop button terminates the worker (infinite loops must be stoppable); the next Run restarts it.
- Python helpers injected into every run: `plot(xs, ys, label=None)`, `scatter(xs, ys, label=None)`,
  `log_metric(name, step, value)` (live line chart, e.g. loss while training), `show_matrix(M)`. They post events to
  the cell, which draws them on a canvas (no matplotlib).
- Cell UI: editable code area (monospace, tab inserts 4 spaces, Ctrl/Cmd+Enter runs), Run / Stop / Reset, output
  pane, chart pane when helpers are used, pass/fail banner when `check` is given.

### Lessons — `content/lessons/<id>.js`
```js
export default {
  id: 'la-1-4-lines', title: 'Linear equations and lines', minutes: 15,
  summary: '…', objectives: ['…'],
  blocks: [
    { type: 'text', html: '…' },
    { type: 'math', formula: 'y = m·x + c', explain: [['m', 'slope: how much y changes when x grows by 1'], …] },
    { type: 'widget', name: 'graph', config: { items: ['y = 2x + 1'] } },
    { type: 'ai', html: 'Why this matters in AI: …' },
    { type: 'code', title: '…', code: '…', check: '…' },
    { type: 'practice', generator: 'line-slope', count: 5 },
    { type: 'quiz', questions: [{ q: '…', options: ['…'], answer: 1, why: '…' }] },
    { type: 'note', html: '…' },
  ],
};
```
`content/course.js` lists tracks → lesson ids (no module level) (with titles, minutes, status `ready | planned`), in roadmap
order. Planned lessons appear in the course map as "coming soon".

### Practice generators — `js/practice/generators/<id>.js`
```js
export default {
  id: 'dot-product', skill: 'vectors.dot', title: 'Dot product',
  make(rng, level) { return { prompt /* HTML */, answerType /* number|pair|vector|matrix|choice|text */,
                               answer, choices?, hint, solution /* HTML steps */ }; },
  verify(problem) { /* independent recomputation; returns true if problem.answer is correct */ },
};
```
Answers accept fractions (`3/4`), decimals and negatives, with a tolerance. `node dev/check-generators.mjs` (owned by
A) imports every generator, makes 300 problems per level with fixed seeds and asserts `verify()` passes.

### Progress — `js/core/store.js`
`localStorage` key `mal-progress-v1`: lessons completed, per-skill attempts / streak / mastery (3 correct in a row →
mastered), last visited lesson, daily streak. Exposes `progress.*` functions and a `subscribe(fn)`.

## URLs (pre-rendered pages, base path `/learn/` in production)
`/` home · `/course/` · `/tracks/<slug>/` · `/lessons/<slug>/` (only lessons with status `ready`) · `/practice/` ·
`/playground/` · `/python-sandbox/` · `/progress/` (noindex) · `404.html` (noindex). Old `#/…` URLs redirect
client-side. Tracks with no ready lesson are noindex. Slugs (in `content/course.js`) must never change once live.
`js/lesson/markup.js` holds the HTML builders shared by the build and the browser; `js/app.js` hydrates by
`<body data-page>`. Checks: `node tools/check-seo.mjs --dir dist --base /learn/ --site <url>`.
