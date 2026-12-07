/* Registry of all practice generators, in course order. Add new generators here. */
import readPoint from './read-point.js';
import lineSlope from './line-slope.js';
import pointOnLine from './point-on-line.js';
import lineIntercepts from './line-intercepts.js';
import solve2x2 from './solve-2x2.js';
import vectorAdd from './vector-add.js';
import vectorLength from './vector-length.js';
import dotProduct from './dot-product.js';
import cosineSimilarity from './cosine-similarity.js';

export const GENERATORS = [readPoint, lineSlope, pointOnLine, lineIntercepts, solve2x2, vectorAdd, vectorLength, dotProduct, cosineSimilarity];

export const byId = Object.fromEntries(GENERATORS.map(g => [g.id, g]));

export function getGenerator(id) {
  const g = byId[id];
  if (!g) throw new Error(`Unknown practice generator "${id}"`);
  return g;
}

/* practice hub grouping */
export const SKILL_GROUPS = [
  { title: 'Coordinates and lines', ids: ['read-point', 'line-slope', 'point-on-line', 'line-intercepts', 'solve-2x2'] },
  { title: 'Vectors', ids: ['vector-add', 'vector-length', 'dot-product', 'cosine-similarity'] },
];
