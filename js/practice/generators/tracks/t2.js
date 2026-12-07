/* Track 2 — Vectors: practice generators and practice-hub groups. Only the Track 2 author edits this file. */
import vectorComponents from '../vector-components.js';
import dataVector from '../data-vector.js';
import vectorAdd from '../vector-add.js';
import vectorEquation from '../vector-equation.js';
import vectorLength from '../vector-length.js';
import unitVector from '../unit-vector.js';
import nearestNeighbour from '../nearest-neighbour.js';
import dotProduct from '../dot-product.js';
import cosineSimilarity from '../cosine-similarity.js';
import vectorProjection from '../vector-projection.js';
import linearCombination from '../linear-combination.js';
import vectorIndependence from '../vector-independence.js';
import vectorNd from '../vector-nd.js';

export default {
  generators: [vectorComponents, dataVector, vectorAdd, vectorEquation, vectorLength, unitVector, nearestNeighbour,
    dotProduct, cosineSimilarity, vectorProjection, linearCombination, vectorIndependence, vectorNd],
  groups: [{
    title: 'Vectors',
    ids: ['vector-components', 'data-vector', 'vector-add', 'vector-equation', 'vector-length', 'unit-vector', 'nearest-neighbour',
      'dot-product', 'cosine-similarity', 'vector-projection', 'linear-combination', 'vector-independence', 'vector-nd'],
  }],
};
