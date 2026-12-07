/* Track 2 — Vectors: practice generators and practice-hub groups. Only the Track 2 author edits this file. */
import vectorAdd from '../vector-add.js';
import vectorLength from '../vector-length.js';
import dotProduct from '../dot-product.js';
import cosineSimilarity from '../cosine-similarity.js';

export default {
  generators: [vectorAdd, vectorLength, dotProduct, cosineSimilarity],
  groups: [{ title: 'Vectors', ids: ['vector-add', 'vector-length', 'dot-product', 'cosine-similarity'] }],
};
