/* Interactive widgets (ported from the Linear Algebra Lab, reference/lab/) — contract in docs/ARCHITECTURE.md.
   mountWidget(el, name, config) → { destroy(), state() }
   name: 'graph' | 'vectors' | 'matrix' | 'elimination' | 'playground'. Every instance is independent. */
import { GraphWidget } from './graph.js';
import { VectorsWidget } from './vectors.js';
import { MatrixWidget } from './matrix.js';
import { EliminationWidget } from './elimination.js';
import { Playground } from './playground.js';

const WIDGETS = { graph: GraphWidget, vectors: VectorsWidget, matrix: MatrixWidget, elimination: EliminationWidget, playground: Playground };
const CSS_URL = new URL('./widgets.css', import.meta.url).href;

/* the shell links widgets.css in index.html; if a page forgot, add it once */
function ensureCSS() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

export function mountWidget(el, name, config = {}) {
  const W = WIDGETS[name];
  if (!W) throw new Error(`Unknown widget "${name}" — use one of: ${Object.keys(WIDGETS).join(', ')}`);
  if (!(el instanceof Element)) throw new Error('mountWidget: el must be a DOM element');
  ensureCSS();
  const height = Number(config.height) > 0 ? Number(config.height) : (name === 'playground' ? 640 : 420);
  const wrap = document.createElement('div');
  wrap.className = `mal-w mal-w-${name}`;
  wrap.style.setProperty('--mal-h', `${height}px`);
  const root = document.createElement('div');
  wrap.appendChild(root);
  el.appendChild(wrap);
  const widget = new W(root, config);
  let alive = true;
  return {
    destroy() { if (!alive) return; alive = false; widget.destroy(); wrap.remove(); },
    state() { return widget.state(); },
  };
}
