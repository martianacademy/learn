/* Track 8 — Modern AI: practice generators and practice-hub groups. Only the Track 8 author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import embeddingNearest from '../embedding-nearest.js';
import attentionScore from '../attention-score.js';
import attentionSoftmax from '../attention-softmax.js';
import attentionOutput from '../attention-output.js';
import layerNorm1d from '../layer-norm-1d.js';
import layerParamCount from '../layer-param-count.js';
import bigramNextProb from '../bigram-next-prob.js';

export default {
  generators: [
    embeddingNearest,
    attentionScore,
    attentionSoftmax,
    attentionOutput,
    layerNorm1d,
    layerParamCount,
    bigramNextProb,
  ],
  groups: [
    {
      title: 'Modern AI',
      ids: [
        'embedding-nearest',
        'attention-score',
        'attention-softmax',
        'attention-output',
        'layer-norm-1d',
        'layer-param-count',
        'bigram-next-prob',
      ],
    },
  ],
};
