/* Track 9 part B (9.5–9.8) — practice generators and practice-hub groups. Only this part's author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import llmHeadMerge from '../llm-head-merge.js';
import llmRmsnormStep from '../llm-rmsnorm-step.js';
import llmSwigluParams from '../llm-swiglu-params.js';
import llmSwigluUnit from '../llm-swiglu-unit.js';
import llmTemperatureProbs from '../llm-temperature-probs.js';
import llmTopkToppRenorm from '../llm-topk-topp-renorm.js';
import llmKvCacheSize from '../llm-kv-cache-size.js';
import llmKvRecompute from '../llm-kv-recompute.js';

export default {
  generators: [
    llmHeadMerge,
    llmRmsnormStep,
    llmSwigluUnit,
    llmSwigluParams,
    llmTemperatureProbs,
    llmTopkToppRenorm,
    llmKvRecompute,
    llmKvCacheSize,
  ],
  groups: [
    {
      title: 'Inside an LLM: heads, MLP, sampling, KV cache',
      ids: [
        'llm-head-merge',
        'llm-rmsnorm-step',
        'llm-swiglu-unit',
        'llm-swiglu-params',
        'llm-temperature-probs',
        'llm-topk-topp-renorm',
        'llm-kv-recompute',
        'llm-kv-cache-size',
      ],
    },
  ],
};
