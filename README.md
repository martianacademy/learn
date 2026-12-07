# Martian Academy Learn

Learn linear algebra from zero, then use it to build AI — a free, interactive course in plain English.

**Live:** https://martianacademy.github.io/learn/

- Short lessons with interactive graphs, vectors and matrix transformations
- Auto-checked practice with hints and step-by-step solutions
- Real Python (NumPy) running in the browser via [Pyodide](https://pyodide.org/) — no install, no account

## Run locally

```sh
./serve.sh            # builds into dist/ and serves http://127.0.0.1:8795
```

No npm and no build dependencies: plain HTML, CSS and ES modules, plus a small Node build script that pre-renders
every page for search engines.

```sh
node tools/build.mjs --base /learn/ --site https://martianacademy.github.io/learn/ --out dist
node tools/check-seo.mjs --dir dist --base /learn/ --site https://martianacademy.github.io/learn/
node dev/check-generators.mjs        # every practice generator verifies its own answers
node dev/check-widgets-math.mjs      # widget maths against known results
```

Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/pages.yml`).

## Structure

| Path | What |
|---|---|
| `content/` | course map and lessons (one ES module per lesson) |
| `js/lesson/`, `js/practice/`, `js/core/` | lesson rendering, practice engine and generators, progress |
| `js/widgets/` | interactive graph, vectors, matrix and elimination widgets |
| `js/code/` | in-browser Python runner (Pyodide in a Web Worker) |
| `tools/` | static build and SEO checks |
| `docs/` | roadmap, architecture, content guide |
