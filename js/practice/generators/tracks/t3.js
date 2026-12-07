/* Track 3 — Matrices: practice generators and practice-hub groups. Only the Track 3 author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import matrixShapeEntry from '../matrix-shape-entry.js';
import matrixVectorProduct from '../matrix-vector-product.js';
import matrixTransform from '../matrix-transform.js';
import matrixMultiply from '../matrix-multiply.js';
import matrixTranspose from '../matrix-transpose.js';

export default {
  generators: [matrixShapeEntry, matrixVectorProduct, matrixTransform, matrixMultiply, matrixTranspose],
  groups: [{ title: 'Matrices', ids: ['matrix-shape-entry', 'matrix-vector-product', 'matrix-transform', 'matrix-multiply', 'matrix-transpose'] }],
};
