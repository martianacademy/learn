/* Track 4 — Linear algebra for ML: practice generators and practice-hub groups. Only the Track 4 author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import orthogonalCheck from '../orthogonal-check.js';
import orthonormalCoords from '../orthonormal-coords.js';
import gramSchmidt2d from '../gram-schmidt-2d.js';
import leastSquaresLine from '../least-squares-line.js';
import eigenvalues2x2 from '../eigenvalues-2x2.js';
import eigenvector2x2 from '../eigenvector-2x2.js';
import matrixPowerDiag from '../matrix-power-diag.js';
import markovSteadyState from '../markov-steady-state.js';
import svdSingularValues from '../svd-singular-values-2x2.js';
import lowRankStorage from '../low-rank-storage.js';
import covariance2x2 from '../covariance-2x2.js';
import pcaDirection from '../pca-direction.js';
import broadcastShape from '../broadcast-shape.js';
import tensorShape from '../tensor-shape.js';

const generators = [orthogonalCheck, orthonormalCoords, gramSchmidt2d, leastSquaresLine, eigenvalues2x2, eigenvector2x2,
  matrixPowerDiag, markovSteadyState, svdSingularValues, lowRankStorage, covariance2x2, pcaDirection, broadcastShape, tensorShape];

export default {
  generators,
  groups: [
    { title: 'Orthogonality and least squares', ids: ['orthogonal-check', 'orthonormal-coords', 'gram-schmidt-2d', 'least-squares-line'] },
    { title: 'Eigenvalues, SVD and PCA', ids: ['eigenvalues-2x2', 'eigenvector-2x2', 'matrix-power-diag', 'markov-steady-state', 'svd-singular-values-2x2', 'low-rank-storage', 'covariance-2x2', 'pca-direction'] },
    { title: 'Tensors and shapes', ids: ['broadcast-shape', 'tensor-shape'] },
  ],
};
