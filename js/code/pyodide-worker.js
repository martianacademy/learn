// Pyodide Web Worker (module worker). Owned by js/code/runner.js — do not import elsewhere.
// Protocol (main → worker):  {type:'init', indexURL}  ·  {type:'run', id, code, check}
// Protocol (worker → main):  {type:'progress', text} · {type:'ready', ms, resources} · {type:'init-error', error}
//                            {type:'stdout'|'stderr', id, text} · {type:'event', id, event} · {type:'done', id, result}

let pyodide = null;
let currentId = null;
let runFn = null;

const HELPERS = String.raw`
import builtins as _b, json as _json, math as _math, sys as _sys, time as _time, traceback as _tb
import numpy as _np
import _mal_js

__all__ = ['plot', 'scatter', 'log_metric', 'show_matrix']

_MAX_POINTS = 5000
_pending = []
_last_flush = [0.0]

def _emit(ev):
    _mal_js.emit(_json.dumps(ev, allow_nan=True))

def _floats(a, name):
    try:
        arr = _np.asarray(a, dtype=float).ravel()
    except Exception:
        raise TypeError(f"{name} must be a list or array of numbers") from None
    return arr

def _series(kind, xs, ys, label):
    if ys is None:
        ys = xs
        xs = _np.arange(len(_np.asarray(ys).ravel()))
    x = _floats(xs, 'xs'); y = _floats(ys, 'ys')
    if len(x) != len(y):
        raise ValueError(f"{kind}(): xs has {len(x)} values but ys has {len(y)} — they must be the same length")
    if len(x) > _MAX_POINTS:
        step = int(_math.ceil(len(x) / _MAX_POINTS)); x = x[::step]; y = y[::step]
    clean = lambda v: [None if not _math.isfinite(t) else float(t) for t in v]
    _emit({'type': 'plot', 'kind': kind, 'xs': clean(x), 'ys': clean(y),
           'label': None if label is None else str(label)})

def plot(xs, ys=None, label=None):
    """Draw a line. plot(ys) uses 0, 1, 2, ... as x."""
    _series('line', xs, ys, label)

def scatter(xs, ys=None, label=None):
    """Draw points."""
    _series('scatter', xs, ys, label)

def _flush_metrics():
    if _pending:
        _emit({'type': 'metrics', 'points': list(_pending)})
        _pending.clear()
    _last_flush[0] = _time.monotonic()

def log_metric(name, step, value):
    """Add one point to a live line chart named 'name' (e.g. the loss while training)."""
    v = float(value)
    _pending.append([str(name), float(step), v if _math.isfinite(v) else None])
    if _time.monotonic() - _last_flush[0] >= 0.1:
        _flush_metrics()

def _fmt_num(v):
    if isinstance(v, (bool, _np.bool_)): return str(bool(v))
    if isinstance(v, (int, _np.integer)): return str(int(v))
    if isinstance(v, (float, _np.floating)):
        f = float(v)
        if f == 0: return '0'
        if f.is_integer() and abs(f) < 1e9: return str(int(f))
        return f"{f:.4g}"
    if isinstance(v, (complex, _np.complexfloating)): return f"{complex(v):.3g}".strip('()')
    return str(v)

def show_matrix(M, label=None):
    """Show a vector or matrix as a neat table."""
    a = _np.asarray(M)
    if a.ndim == 0: a = a.reshape(1, 1)
    if a.ndim == 1: a = a.reshape(1, -1)
    if a.ndim > 2:
        raise ValueError(f"show_matrix() needs a vector or a 2-D matrix, got shape {a.shape}")
    R, C = a.shape; LIM = 12
    rows = list(range(R)) if R <= LIM else list(range(LIM - 2)) + [None] + [R - 1]
    cols = list(range(C)) if C <= LIM else list(range(LIM - 2)) + [None] + [C - 1]
    data = [['⋮' if r is None else ('…' if c is None else _fmt_num(a[r, c])) for c in cols] for r in rows]
    data = [[('⋱' if (r is None and c is None) else d) for d, c in zip(row, cols)] for row, r in zip(data, rows)]
    _emit({'type': 'matrix', 'shape': list(_np.asarray(M).shape), 'data': data,
           'label': None if label is None else str(label)})

def _no_input(*args, **kwargs):
    raise RuntimeError("input() is not supported here — the code runs in your browser without a keyboard prompt. "
                       "Put the value directly in the code instead, e.g.  name = 'Ada'")

def _fmt_exc(e, sources):
    files = tuple(sources)
    if isinstance(e, SyntaxError) and e.filename in files:
        msg = ''.join(_tb.format_exception_only(type(e), e)).rstrip()
        return msg.replace('File "<cell>", line', 'Your code, line').replace('File "<check>", line', 'The check, line')
    frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename in files]
    lines = []
    for f in frames[-3:]:
        where = 'your code' if f.filename == '<cell>' else 'the check'
        src = sources[f.filename].splitlines()
        text = src[f.lineno - 1].strip() if f.lineno and 0 < f.lineno <= len(src) else ''
        lines.append(f"Line {f.lineno} in {where}:  {text}")
    lines.append(''.join(_tb.format_exception_only(type(e), e)).rstrip())
    return '\n'.join(lines)

def _run(code, check):
    ns = {'__name__': '__main__', '__builtins__': _b, 'input': _no_input}
    exec('import numpy as np\nfrom _mal_helpers import *', ns)
    _pending.clear(); _last_flush[0] = 0.0
    try:
        exec(compile(code, '<cell>', 'exec'), ns)
    except BaseException as e:
        return {'ok': False, 'passed': None, 'error': _fmt_exc(e, {'<cell>': code})}
    finally:
        _flush_metrics()
        try: _sys.stdout.flush(); _sys.stderr.flush()
        except Exception: pass
    if not check:
        return {'ok': True, 'passed': None}
    try:
        exec(compile(check, '<check>', 'exec'), ns)
    except AssertionError as e:
        msg = str(e).strip() or 'Not quite yet — compare your result with the task and try again.'
        return {'ok': True, 'passed': False, 'message': msg}
    except BaseException as e:
        return {'ok': True, 'passed': False, 'message': 'The check could not run on your result:\n' + _fmt_exc(e, {'<cell>': code, '<check>': check})}
    finally:
        _flush_metrics()
        try: _sys.stdout.flush(); _sys.stderr.flush()
        except Exception: pass
    return {'ok': True, 'passed': True}
`;

function makeStream(kind) {
  const dec = new TextDecoder();
  return {
    isatty: true, // line-buffered → prints appear live
    write(buf) {
      const text = dec.decode(buf, { stream: true });
      if (text && currentId !== null) self.postMessage({ type: kind, id: currentId, text });
      return buf.length;
    },
  };
}

async function init(indexURL) {
  const t0 = performance.now();
  self.postMessage({ type: 'progress', text: 'Downloading Python…' });
  const { loadPyodide } = await import(indexURL + 'pyodide.mjs');
  pyodide = await loadPyodide({ indexURL });
  self.postMessage({ type: 'progress', text: 'Loading NumPy…' });
  await pyodide.loadPackage('numpy', { messageCallback: () => {}, errorCallback: () => {} });
  pyodide.setStdout(makeStream('stdout'));
  pyodide.setStderr(makeStream('stderr'));
  pyodide.setStdin({ stdin: () => { throw new Error('input() is not supported here'); } });
  pyodide.registerJsModule('_mal_js', {
    emit: (json) => { if (currentId !== null) self.postMessage({ type: 'event', id: currentId, event: JSON.parse(json) }); },
  });
  pyodide.FS.writeFile('/home/pyodide/_mal_helpers.py', HELPERS);
  pyodide.runPython("import sys\nif '/home/pyodide' not in sys.path: sys.path.insert(0, '/home/pyodide')\nimport numpy, _mal_helpers");
  runFn = pyodide.pyimport('_mal_helpers')._run;
  const resources = performance.getEntriesByType('resource').map((r) => ({
    name: r.name.split('/').pop(), transfer: r.transferSize, encoded: r.encodedBodySize, decoded: r.decodedBodySize, ms: Math.round(r.duration),
  }));
  self.postMessage({ type: 'ready', ms: Math.round(performance.now() - t0), resources });
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === 'init') {
    try { await init(msg.indexURL); }
    catch (err) { self.postMessage({ type: 'init-error', error: String(err && err.message || err) }); }
  } else if (msg.type === 'run') {
    currentId = msg.id;
    let result;
    try {
      const proxy = runFn(msg.code, msg.check || '');
      result = proxy.toJs({ dict_converter: Object.fromEntries });
      proxy.destroy();
    } catch (err) {
      result = { ok: false, passed: null, error: 'Internal error: ' + String(err && err.message || err).split('\n').slice(-3).join('\n') };
    }
    self.postMessage({ type: 'done', id: msg.id, result });
    currentId = null;
  }
};
