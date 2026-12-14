/* Track 9 part A (9.1–9.4) — practice generators and practice-hub groups. Only this part's author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import llmBpeMerge from '../llm-bpe-merge.js';
import llmEmbeddingParams from '../llm-embedding-params.js';
import llmRopeRotate from '../llm-rope-rotate.js';
import llmAttentionOutput from '../llm-attention-output.js';

export default {
  generators: [
    llmBpeMerge,
    llmEmbeddingParams,
    llmRopeRotate,
    llmAttentionOutput,
  ],
  groups: [
    {
      title: 'How LLMs work',
      ids: [
        'llm-bpe-merge',
        'llm-embedding-params',
        'llm-rope-rotate',
        'llm-attention-output',
      ],
    },
  ],
};
