/* Track 6 — Probability for ML: practice generators and practice-hub groups. Only the Track 6 author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import meanVariance from '../mean-variance.js';
import probabilityBasic from '../probability-basic.js';
import softmaxCompute from '../softmax-compute.js';
import crossEntropyCompute from '../cross-entropy-compute.js';

export default {
  generators: [meanVariance, probabilityBasic, softmaxCompute, crossEntropyCompute],
  groups: [{ title: 'Probability for ML', ids: ['mean-variance', 'probability-basic', 'softmax-compute', 'cross-entropy-compute'] }],
};
