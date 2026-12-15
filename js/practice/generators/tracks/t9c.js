/* Track 9 part C (9.9–9.12) — practice generators and practice-hub groups. Only this part's author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import llmTokenLoss from '../llm-token-loss.js';
import llmPerplexity from '../llm-perplexity.js';
import llmAnswerOnlyLoss from '../llm-answer-only-loss.js';
import llmChatTemplateCount from '../llm-chat-template-count.js';
import llmLogitLens from '../llm-logit-lens.js';
import llmForwardShapes from '../llm-forward-shapes.js';

export default {
  generators: [
    llmTokenLoss,
    llmPerplexity,
    llmAnswerOnlyLoss,
    llmChatTemplateCount,
    llmLogitLens,
    llmForwardShapes,
  ],
  groups: [
    {
      title: 'LLM training and inspection',
      ids: ['llm-token-loss', 'llm-perplexity', 'llm-answer-only-loss', 'llm-chat-template-count', 'llm-logit-lens', 'llm-forward-shapes'],
    },
  ],
};
