/* Interactive widgets (ported from the Linear Algebra Lab, reference/lab/) — contract in docs/ARCHITECTURE.md.
   mountWidget(el, name, config) → { destroy(), state() }
   name: 'graph' | 'vectors' | 'matrix' | 'elimination' | 'playground' | any name from tracks/tN.js. Every instance is
   independent. This file imports every widget; pages that know which widget they need import mount.js + that module. */
import { GraphWidget } from './graph.js';
import { VectorsWidget } from './vectors.js';
import { MatrixWidget } from './matrix.js';
import { EliminationWidget } from './elimination.js';
import { Playground } from './playground.js';
import { mountWidgetClass } from './mount.js';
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
import t9x from './tracks/t9x.js';
import t9p from './tracks/t9p.js';
import t9 from './tracks/t9.js';
import t9b from './tracks/t9b.js';
import t9c from './tracks/t9c.js';

/* name → widget class. Exported so tools/build.mjs can find which module defines each widget and let a page
   import only that module (see mount.js). */
export const WIDGETS = { graph: GraphWidget, vectors: VectorsWidget, matrix: MatrixWidget, elimination: EliminationWidget, playground: Playground,
  ...t1, ...t2, ...t3, ...t3b, ...t4, ...t5, ...t6, ...t7, ...t8, ...t9x, ...t9p, ...t9, ...t9b, ...t9c };

export function mountWidget(el, name, config = {}) {
  const W = WIDGETS[name];
  if (!W) throw new Error(`Unknown widget "${name}" — use one of: ${Object.keys(WIDGETS).join(', ')}`);
  return mountWidgetClass(el, name, W, config);
}
