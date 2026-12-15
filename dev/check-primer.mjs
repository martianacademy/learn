#!/usr/bin/env node
/* Runs every Python cell of the /python-primer/ page (tools/pages/primer.mjs → PRIMER_CELLS) with a local python3 + NumPy,
   the same way the browser worker does (js/code/pyodide-worker.js: fresh namespace per run, `np` pre-imported, the site
   helpers plot / scatter / log_metric / show_matrix available — stubbed here, they draw nothing).

   node dev/check-primer.mjs              run the cells (below)
   node dev/check-primer.mjs --features   count the Python / NumPy features the lesson code tasks use (content/lessons/*.js)
                                          and whether tools/pages/primer.mjs mentions each one (same pattern in its source)

   - example cells: stdout must equal the `out` text exactly (the page quotes these numbers)
   - error cells:   must raise the named error type
   - task cells:    the starter code must NOT pass its check; the solution must pass it
   Needs python3 with NumPy (not part of CI: the browser runs Pyodide's NumPy). Exits 1 on any failure, 2 if python3 or
   NumPy is missing. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PRIMER_CELLS } = await import(pathToFileURL(path.join(ROOT, 'tools/pages/primer.mjs')).href);

if (process.argv.includes('--features')) {
  const FEATURES = [ // [label, pattern] — searched in each task's starter code
    ['print(', /\bprint\(/], ['# comments', /#/], ['def / return', /^\s*def\s/m], ['np.array', /np\.array\(/], ['for loop', /^\s*for\s/m],
    ['tuple unpacking a, b =', /^\s*\w+\s*,\s*\w+\s*=/m], ['@ (matmul)', /\s@\s/], ['round / np.round', /\bround\(/], ['np.zeros / np.ones', /np\.(zeros|ones)\(/],
    ['np.random', /np\.random\./], ['slicing [a:b]', /\[[^\]\[]*:[^\]\[]*\]/], ['range(', /\brange\(/], ['len(', /\blen\(/], ['f-string', /\bf"|\bf'/],
    ['format spec {x:.2f}', /\{[^}]*:\.\d+f\}/], ['.shape', /\.shape/], ['.mean(', /\.mean\(/], ['np.linalg', /np\.linalg\./], ['np.exp / np.log', /np\.(exp|log)\(/],
    ['** power', /\*\*/], ['negative index [-1]', /\[-\d/], ['list literal', /=\s*\[/], ['+=', /\+=/], ['True / False', /\b(True|False)\b/], ['.T', /\.T\b/],
    ['.sum(', /\.sum\(/], ['plot(', /(?<![.\w])plot\(/], ['// or %', /\/\/|\s%\s/], ['axis=', /axis\s*=/], ['if / elif / else', /^\s*(if|elif|else)\b/m], ['np.sqrt', /np\.sqrt\(/],
    ['np.arange', /np\.arange\(/], ['scatter(', /(?<![.\w])scatter\(/], ['log_metric(', /log_metric\(/], ['2-D index a[i, j]', /\w\[\s*-?\w+\s*,\s*-?\w+\s*\]/], ['.reshape', /\.reshape\(/],
    ['np.eye', /np\.eye\(/], ['np.linspace', /np\.linspace\(/], ['zip(', /\bzip\(/], ['enumerate(', /\benumerate\(/], ['list comprehension', /\[[^\]]*\bfor\b[^\]]*\]/],
    ['dict {k: v}', /\{\s*['"][^'"]+['"]\s*:/], ['show_matrix(', /show_matrix\(/], ['keepdims', /keepdims/], ['None', /\bNone\b/], ['column a[:, j]', /\[\s*:\s*,/],
    ['np.abs', /np\.abs\(/], ['lambda', /\blambda\b/], ['sorted(', /\bsorted\(/], ['pass', /^\s*pass\b/m],
  ];
  const tasks = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'content/lessons')).sort()) {
    const mod = await import(pathToFileURL(path.join(ROOT, 'content/lessons', f)).href);
    const L = mod.default || Object.values(mod).find(v => v && v.blocks);
    for (const b of L.blocks) if (b.type === 'code') tasks.push({ lesson: f.replace(/\.js$/, ''), code: b.code });
  }
  const primerSrc = fs.readFileSync(path.join(ROOT, 'tools/pages/primer.mjs'), 'utf8');
  console.log(`${tasks.length} code tasks in ${new Set(tasks.map(t => t.lesson)).size} lessons\n tasks  primer  feature`);
  for (const [label, re] of FEATURES.map(([l, r]) => [l, r]).sort((a, b) => tasks.filter(t => b[1].test(t.code)).length - tasks.filter(t => a[1].test(t.code)).length)) {
    console.log(`${String(tasks.filter(t => re.test(t.code)).length).padStart(6)}  ${re.test(primerSrc) ? ' yes  ' : ' no   '}  ${label}`);
  }
  process.exit(0);
}

const PY = String.raw`
import io, json, sys, contextlib
import numpy as _np

def _noop(*a, **k): pass
HELPERS = {'plot': _noop, 'scatter': _noop, 'log_metric': _noop, 'show_matrix': _noop}

def run(code, check):
    ns = {'__name__': '__main__'}
    exec('import numpy as np', ns)
    ns.update(HELPERS)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        try:
            exec(compile(code, '<cell>', 'exec'), ns)
        except BaseException as e:
            return {'ok': False, 'error': type(e).__name__, 'msg': str(e), 'out': buf.getvalue(), 'passed': None}
        if not check:
            return {'ok': True, 'out': buf.getvalue(), 'passed': None}
        try:
            exec(compile(check, '<check>', 'exec'), ns)
        except AssertionError as e:
            return {'ok': True, 'out': buf.getvalue(), 'passed': False, 'msg': str(e)}
        except BaseException as e:
            return {'ok': True, 'out': buf.getvalue(), 'passed': False, 'msg': 'check crashed: %s: %s' % (type(e).__name__, e)}
    return {'ok': True, 'out': buf.getvalue(), 'passed': True}

cells = json.load(sys.stdin)
res = []
for c in cells:
    r = {'title': c['title']}
    if c.get('check'):
        r['starter'] = run(c['code'], c['check'])
        r['solution'] = run(c['solution'], c['check'])
    else:
        r['run'] = run(c['code'], '')
    res.append(r)
print(json.dumps({'numpy': _np.__version__, 'python': sys.version.split()[0], 'results': res}))
`;

const py = spawnSync('python3', ['-I', '-c', PY], { input: JSON.stringify(PRIMER_CELLS), encoding: 'utf8' });
if (py.error || py.status !== 0) {
  console.error('python3 with NumPy is needed for this check.', py.error?.message || py.stderr);
  process.exit(2);
}
const { numpy, python, results } = JSON.parse(py.stdout);
let fails = 0, n = 0;
const bad = (c, m) => { fails++; console.log(`FAIL  ${c.title}: ${m}`); };
results.forEach((r, i) => {
  const c = PRIMER_CELLS[i];
  n++;
  if (c.check) {
    const s = r.starter, o = r.solution;
    if (s.ok && s.passed) bad(c, 'the starter code already passes the check');
    if (!o.ok) bad(c, `the solution crashed: ${o.error}: ${o.msg}`);
    else if (!o.passed) bad(c, `the solution fails the check: ${o.msg}`);
    if ((!s.ok || !s.passed) && o.ok && o.passed) console.log(`ok    ${c.title}  (starter: ${s.ok ? `check says "${s.msg.split('\n')[0]}"` : `${s.error}`}; solution passes)`);
  } else if (c.error) {
    if (r.run.ok) bad(c, `expected ${c.error}, but it ran without error`);
    else if (r.run.error !== c.error) bad(c, `expected ${c.error}, got ${r.run.error}: ${r.run.msg}`);
    else console.log(`ok    ${c.title}  (${r.run.error}: ${r.run.msg.split('\n')[0]})`);
  } else {
    if (!r.run.ok) bad(c, `crashed: ${r.run.error}: ${r.run.msg}`);
    else if (c.out !== undefined && r.run.out !== c.out) bad(c, `output differs.\n--- expected\n${c.out}--- got\n${r.run.out}`);
    else console.log(`ok    ${c.title}  (${c.out === undefined ? 'ran' : 'output matches'})`);
  }
});
console.log(`\nprimer cells: ${n} (${PRIMER_CELLS.filter(c => c.check).length} tasks, ${PRIMER_CELLS.filter(c => c.error).length} error demos), failures: ${fails}  [python ${python}, numpy ${numpy}]`);
process.exit(fails ? 1 : 0);
