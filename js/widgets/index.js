/* Interactive widgets (ported from the Linear Algebra Lab, reference/lab/) — contract in docs/ARCHITECTURE.md.
   mountWidget(el, name, config) → { destroy(), state() }
   name: 'graph' | 'vectors' | 'matrix' | 'elimination' | 'playground'. Every instance is independent. */
import { GraphWidget } from './graph.js';
import { VectorsWidget } from './vectors.js';
import { MatrixWidget } from './matrix.js';
import { EliminationWidget } from './elimination.js';
import { Playground } from './playground.js';
/* extra widgets, one registry file per track (see tracks/tN.js) */
import t1 from './tracks/t1.js';
import t2 from './tracks/t2.js';
import t3 from './tracks/t3.js';
import t3b from './tracks/t3b.js';
import t4 from './tracks/t4.js';
import t5 from './tracks/t5.js';
import t6 from './tracks/t6.js';
import t7 from './tracks/t7.js';
import t8 from './tracks/t8.js';

const WIDGETS = { graph: GraphWidget, vectors: VectorsWidget, matrix: MatrixWidget, elimination: EliminationWidget, playground: Playground,
  ...t1, ...t2, ...t3, ...t3b, ...t4, ...t5, ...t6, ...t7, ...t8 };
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
