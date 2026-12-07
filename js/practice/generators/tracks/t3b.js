/* Track 3, part B (3.6–3.9) — practice generators and practice-hub groups. Only the Track 3 part-B author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import det2x2 from '../det-2x2.js';
import det3x3 from '../det-3x3.js';
import inverse2x2 from '../inverse-2x2.js';
import inverseExists from '../inverse-exists.js';
import solve3x3 from '../solve-3x3.js';
import matrixRank from '../matrix-rank.js';
import nullColumnSpace from '../null-column-space.js';

export default {
  generators: [det2x2, det3x3, inverse2x2, inverseExists, solve3x3, matrixRank, nullColumnSpace],
  groups: [{
    title: 'Determinant, inverse, elimination and rank',
    ids: ['det-2x2', 'det-3x3', 'inverse-2x2', 'inverse-exists', 'solve-3x3', 'matrix-rank', 'null-column-space'],
  }],
};
