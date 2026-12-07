/* Track 1 — Foundations: practice generators and practice-hub groups. Only the Track 1 author edits this file. */
import signedNumbers from '../signed-numbers.js';
import numberOrder from '../number-order.js';
import numberLineDistance from '../number-line-distance.js';
import readPoint from '../read-point.js';
import pointDistance from '../point-distance.js';
import pointMidpoint from '../point-midpoint.js';
import functionEval from '../function-eval.js';
import functionLinear from '../function-linear.js';
import lineSlope from '../line-slope.js';
import pointOnLine from '../point-on-line.js';
import lineIntercepts from '../line-intercepts.js';
import solve2x2 from '../solve-2x2.js';
import substitutionSolve from '../substitution-solve.js';
import reciprocalSystem from '../reciprocal-system.js';

export default {
  generators: [signedNumbers, numberOrder, numberLineDistance, readPoint, pointDistance, pointMidpoint, functionEval, functionLinear,
    lineSlope, pointOnLine, lineIntercepts, solve2x2, substitutionSolve, reciprocalSystem],
  groups: [
    { title: 'Numbers', ids: ['signed-numbers', 'number-order', 'number-line-distance'] },
    { title: 'Coordinates and functions', ids: ['read-point', 'point-distance', 'point-midpoint', 'function-eval', 'function-linear'] },
    { title: 'Lines and systems', ids: ['line-slope', 'point-on-line', 'line-intercepts', 'solve-2x2', 'substitution-solve', 'reciprocal-system'] },
  ],
};
