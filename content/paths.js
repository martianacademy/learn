/* Guided learning paths: a short, ordered selection of existing lessons for one goal.
   Rendered by tools/pages/llm.mjs (one page per path, at /<slug>/). Planned lessons are shown as "coming soon"
   without a link, and become links automatically when their status in content/course.js becomes 'ready'.

   path  = { id, slug, title, h1, seoTitle (≤ 60 chars), seoDescription (120–160 chars), intro, steps }
   step  = { lesson: lesson id from content/course.js,
             short: label in the prerequisite map (≤ 22 chars),
             minutes: time to spend on this step in the path (the core idea, not every exercise),
             why: one sentence on why this step is needed,
             after: lesson ids of earlier steps it builds on (only steps of the same path) }
   The prerequisite map is drawn from `after` (redundant arrows removed). tools/pages/llm.mjs checks the ids, the
   order (a step only builds on earlier steps) and that the minutes add up to the advertised total. */

export const PATHS = [
  {
    id: 'llm-60', slug: 'learn-llms-in-60-minutes',
    title: 'Learn how LLMs work in 60 minutes',
    h1: 'Learn how LLMs work in 60 minutes',
    seoTitle: 'Learn How LLMs Work in 60 Minutes | Martian Academy',
    seoDescription: 'A guided 60-minute path through the ideas behind large language models: dot products, matrices, softmax, tokens, embeddings, attention, sampling and training.',
    intro: 'Ten steps, about six minutes each, chosen so that you meet every idea an LLM is built from once and nothing extra. Each step says why its lesson matters; for the hour, read the lesson’s main ideas, and come back later for its practice and code.',
    totalMinutes: 60,
    steps: [
      { lesson: 'la-2-4-dot-product', short: 'Dot product', minutes: 5, after: [],
        why: 'Attention decides which words matter by dot products, so you need to know what a dot product measures.' },
      { lesson: 'la-3-2-matrix-vector', short: 'Matrix × vector', minutes: 5, after: ['la-2-4-dot-product'],
        why: 'Every layer of a language model is a matrix times a vector, and each output number is one dot product.' },
      { lesson: 'prob-6-3-softmax', short: 'Softmax', minutes: 5, after: [],
        why: 'Softmax turns scores into probabilities, both inside attention and for the final next-word guess.' },
      { lesson: 'llm-9-1-tokenization', short: 'Tokens', minutes: 6, after: [],
        why: 'A model never sees letters or words, only token IDs, so the path starts where the text is cut into tokens.' },
      { lesson: 'ai-8-1-embeddings', short: 'Embeddings', minutes: 6, after: ['la-2-4-dot-product', 'llm-9-1-tokenization'],
        why: 'Each token ID becomes a vector of numbers, and similar tokens get similar vectors.' },
      { lesson: 'ai-8-2-attention', short: 'Attention', minutes: 9, after: ['ai-8-1-embeddings', 'la-3-2-matrix-vector', 'prob-6-3-softmax'],
        why: 'Attention is how each token gathers information from the words before it: dot products, softmax and a weighted average.' },
      { lesson: 'ai-8-3-transformer-block', short: 'Transformer block', minutes: 8, after: ['ai-8-2-attention'],
        why: 'A transformer is one block repeated: attention, an MLP, residual adds and normalization.' },
      { lesson: 'llm-9-7-sampling', short: 'Sampling', minutes: 6, after: ['ai-8-3-transformer-block', 'prob-6-3-softmax'],
        why: 'The model only gives probabilities; temperature, top-k and top-p decide which word is actually written.' },
      { lesson: 'llm-9-9-pretraining', short: 'Pretraining', minutes: 5, after: ['ai-8-3-transformer-block', 'prob-6-3-softmax'],
        why: 'All the weights come from one simple task, predicting the next token, repeated over a huge amount of text.' },
      { lesson: 'llm-9-10-assistants', short: 'Base → assistant', minutes: 5, after: ['llm-9-9-pretraining'],
        why: 'A pretrained model only continues text; further tuning turns it into a chat assistant that follows instructions.' },
    ],
  },
];
