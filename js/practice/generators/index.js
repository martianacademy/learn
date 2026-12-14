/* Registry of all practice generators, in course order. Each track lists its own generators in tracks/tN.js
   (one file per track, so several authors can work in parallel without touching the same file). */
import t1 from './tracks/t1.js';
import t2 from './tracks/t2.js';
import t3 from './tracks/t3.js';
import t3b from './tracks/t3b.js';
import t4 from './tracks/t4.js';
import t5 from './tracks/t5.js';
import t6 from './tracks/t6.js';
import t7 from './tracks/t7.js';
import t8 from './tracks/t8.js';
import t9 from './tracks/t9.js';
import t9b from './tracks/t9b.js';
import t9c from './tracks/t9c.js';

const TRACKS = [t1, t2, t3, t3b, t4, t5, t6, t7, t8, t9, t9b, t9c];

export const GENERATORS = TRACKS.flatMap(t => t.generators);

export const byId = Object.fromEntries(GENERATORS.map(g => [g.id, g]));

export function getGenerator(id) {
  const g = byId[id];
  if (!g) throw new Error(`Unknown practice generator "${id}"`);
  return g;
}

/* practice hub grouping */
export const SKILL_GROUPS = TRACKS.flatMap(t => t.groups);
