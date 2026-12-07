// Shared Python runner: one Pyodide instance in one Web Worker for the whole page.
// Contract: docs/ARCHITECTURE.md → "Python code cells".

export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
/** Approximate one-time download (Pyodide core + NumPy), shown before the first load. */
export const DOWNLOAD_MB = 9;

let singleton = null;

/**
 * getRunner() → {
 *   status: 'idle'|'loading'|'ready'|'running'|'error', progress, lastError, stats,
 *   load(onProgress?) → Promise<void>,
 *   run(code, { check, owner, onStart, onStdout, onStderr, onEvent }) → Promise<{ok, passed, error?, message?, stopped?}>,
 *   stop(owner?)  — no owner: stop whatever runs now; with owner: cancel that owner's queued/running jobs,
 *   subscribe(fn) → unsubscribe   (fn(runner) on every status / progress change)
 * }
 * Runs are queued (one at a time). stop() terminates the worker; the next run re-creates it (files come from cache).
 */
export function getRunner() {
  if (!singleton) singleton = createRunner();
  return singleton;
}

function createRunner() {
  let worker = null;
  let loadPromise = null;
  let nextId = 1;
  const queue = [];
  let current = null; // job running in the worker
  const listeners = new Set();
  const progressCbs = new Set();

  const r = {
    status: 'idle',
    progress: '',
    lastError: '',
    stats: { loads: 0, lastLoadMs: null, resources: null },
    load, run, stop, subscribe,
  };

  function set(status, progress = r.progress) {
    r.status = status;
    r.progress = progress;
    for (const fn of listeners) { try { fn(r); } catch (e) { console.error(e); } }
  }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function load(onProgress) {
    if (onProgress) progressCbs.add(onProgress);
    if (loadPromise) return loadPromise;
    const t0 = performance.now();
    worker = new Worker(new URL('./pyodide-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = onMessage;
    loadPromise = new Promise((resolve, reject) => {
      worker._ready = { resolve, reject };
    });
    worker.onerror = (e) => {
      e.preventDefault?.();
      failLoad(e.message || 'The Python worker could not start.');
    };
    set('loading', 'Starting Python…');
    worker.postMessage({ type: 'init', indexURL: PYODIDE_INDEX_URL });
    worker._t0 = t0;
    // A rejected load must not leave an unhandled rejection when nobody awaits it.
    loadPromise.catch(() => {});
    return loadPromise;
  }

  function failLoad(error) {
    const w = worker;
    r.lastError = 'Python could not be loaded. Check your internet connection and press Run to try again.' +
      (error ? `\n(${error})` : '');
    teardown();
    set('error', '');
    w?._ready?.reject(new Error(r.lastError));
    // fail queued jobs
    while (queue.length) queue.shift().resolve({ ok: false, passed: null, error: r.lastError });
  }

  function teardown() {
    if (worker) { worker.onmessage = null; worker.onerror = null; worker.terminate(); }
    worker = null;
    loadPromise = null;
    progressCbs.clear();
  }

  function onMessage(e) {
    const m = e.data;
    const w = worker;
    switch (m.type) {
      case 'progress':
        set('loading', m.text);
        for (const cb of progressCbs) cb(m.text);
        break;
      case 'ready':
        r.stats.loads += 1;
        r.stats.lastLoadMs = Math.round(performance.now() - w._t0);
        r.stats.resources = m.resources;
        progressCbs.clear();
        set('ready', '');
        w._ready.resolve();
        pump();
        break;
      case 'init-error':
        failLoad(m.error);
        break;
      case 'stdout': case 'stderr': case 'event':
        if (current && current.id === m.id) {
          const cb = m.type === 'stdout' ? current.onStdout : m.type === 'stderr' ? current.onStderr : current.onEvent;
          try { cb?.(m.type === 'event' ? m.event : m.text); } catch (err) { console.error(err); }
        }
        break;
      case 'done':
        if (current && current.id === m.id) {
          const job = current;
          current = null;
          set('ready', '');
          job.resolve(m.result);
          pump();
        }
        break;
    }
  }

  function run(code, opts = {}) {
    return new Promise((resolve) => {
      queue.push({ id: nextId++, code, check: opts.check || '', owner: opts.owner, onStart: opts.onStart,
        onStdout: opts.onStdout, onStderr: opts.onStderr, onEvent: opts.onEvent, resolve });
      pump();
    });
  }

  function pump() {
    if (current || !queue.length) return;
    if (r.status !== 'ready') {
      if (r.status === 'idle' || r.status === 'error') load().catch(() => {});
      return;
    }
    current = queue.shift();
    set('running', '');
    try { current.onStart?.(); } catch (err) { console.error(err); }
    worker.postMessage({ type: 'run', id: current.id, code: current.code, check: current.check });
  }

  function stop(owner) {
    const matches = (j) => owner === undefined || j.owner === owner;
    for (let i = queue.length - 1; i >= 0; i--) {
      if (matches(queue[i])) queue.splice(i, 1)[0].resolve({ ok: false, passed: null, stopped: true, error: 'Stopped.' });
    }
    if (current && matches(current)) {
      const job = current;
      current = null;
      teardown(); // kill the worker → stops infinite loops
      set('idle', '');
      job.resolve({ ok: false, passed: null, stopped: true, error: 'Stopped.' });
      if (queue.length) pump(); // other cells waiting → restart Python for them
    }
  }

  return r;
}
