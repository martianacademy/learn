/* Track 1 — Foundations: practice generators and practice-hub groups. Only the Track 1 author edits this file. */
import readPoint from '../read-point.js';
import lineSlope from '../line-slope.js';
import pointOnLine from '../point-on-line.js';
import lineIntercepts from '../line-intercepts.js';
import solve2x2 from '../solve-2x2.js';

export default {
  generators: [readPoint, lineSlope, pointOnLine, lineIntercepts, solve2x2],
  groups: [{ title: 'Coordinates and lines', ids: ['read-point', 'line-slope', 'point-on-line', 'line-intercepts', 'solve-2x2'] }],
};
