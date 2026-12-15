/* Course index: tracks → lessons, in roadmap order (docs/ROADMAP.md).
   status 'ready'   → content/lessons/<id>.js exists and was checked in a browser
   status 'planned' → shown as "coming soon"
   Lesson ids: <prefix>-<track>-<n>-<slug>; prefix la (tracks 1–4), calc (5), prob (6), ml (7), ai (8).
   slug = the public URL part: /tracks/<track.slug>/ and /lessons/<lesson.slug>/ (lowercase, hyphens, keyword-rich).
   Never change a slug once a page is live — it breaks links and search ranking. Only 'ready' lessons get a page.
   Track seoTitle (≤ 60 chars) and seoDescription (120–160 chars) feed <title> and <meta name="description">. */

const L = (id, slug, num, title, minutes, status = 'planned') => ({ id, slug, num, title, minutes, status });

export const COURSE = {
  title: 'Linear algebra to AI',
  tracks: [
    {
      id: 't1', slug: 'foundations',
      seoTitle: 'Foundations: Graphs, Lines and Equations | Martian Academy',
      seoDescription: 'Start linear algebra from zero: numbers, the coordinate plane, functions, straight lines and systems of equations, with interactive graphs and practice.',
      num: 1, title: 'Foundations', blurb: 'Numbers, the coordinate plane, graphs and straight lines. Start here if math feels rusty.',
      lessons: [
        L('la-1-1-numbers', 'numbers-negatives-fractions-number-line', '1.1', 'Numbers, negatives, fractions and the number line', 20, 'ready'),
        L('la-1-2-coordinates', 'coordinate-plane-points', '1.2', 'The coordinate plane: points (x, y)', 20, 'ready'),
        L('la-1-3-functions', 'functions-and-graphs', '1.3', 'Functions and graphs', 18, 'ready'),
        L('la-1-4-lines', 'linear-equations-and-lines', '1.4', 'Linear equations and lines', 23, 'ready'),
        L('la-1-5-systems', 'systems-of-linear-equations', '1.5', 'Systems of two equations', 25, 'ready'),
      ],
    },
    {
      id: 't2', slug: 'vectors',
      seoTitle: 'Vectors for Machine Learning | Martian Academy',
      seoDescription: 'Learn vectors from zero: add and scale them, measure length, compute the dot product and cosine similarity, and see how AI embeddings use them.',
      num: 2, title: 'Vectors', blurb: 'Arrows, lists of numbers and the dot product — the language of data and embeddings.',
      lessons: [
        L('la-2-1-vectors', 'what-is-a-vector', '2.1', 'What a vector is', 12, 'ready'),
        L('la-2-2-vector-ops', 'vector-addition-and-scalar-multiplication', '2.2', 'Add, subtract and scale vectors', 15, 'ready'),
        L('la-2-3-length', 'vector-length-and-distance', '2.3', 'Length and distance', 15, 'ready'),
        L('la-2-4-dot-product', 'dot-product-and-cosine-similarity', '2.4', 'Dot product and cosine similarity', 25, 'ready'),
        L('la-2-5-projection', 'vector-projection', '2.5', 'Projection', 20, 'ready'),
        L('la-2-6-span', 'linear-combination-span-basis', '2.6', 'Linear combination, span, independence and basis', 25, 'ready'),
        L('la-2-7-n-dimensions', 'vectors-in-n-dimensions', '2.7', 'Vectors in n dimensions', 15, 'ready'),
      ],
    },
    {
      id: 't3', slug: 'matrices',
      seoTitle: 'Matrices for Machine Learning | Martian Academy',
      seoDescription: 'Learn matrices step by step: matrix-vector and matrix-matrix products, transformations, determinant, inverse, elimination and rank, with AI examples.',
      num: 3, title: 'Matrices', blurb: 'Tables of numbers that transform space — and run every neural network layer.',
      lessons: [
        L('la-3-1-matrices', 'what-is-a-matrix', '3.1', 'What a matrix is', 12, 'ready'),
        L('la-3-2-matrix-vector', 'matrix-vector-multiplication', '3.2', 'Matrix times vector: row and column views', 20, 'ready'),
        L('la-3-3-transformations', 'matrix-as-linear-transformation', '3.3', 'A matrix as a transformation', 20, 'ready'),
        L('la-3-4-matrix-matrix', 'matrix-multiplication', '3.4', 'Matrix times matrix and the shape rule', 20, 'ready'),
        L('la-3-5-special-matrices', 'transpose-identity-special-matrices', '3.5', 'Transpose, identity and special matrices', 15, 'ready'),
        L('la-3-6-determinant', 'determinant', '3.6', 'Determinant', 20, 'ready'),
        L('la-3-7-inverse', 'matrix-inverse', '3.7', 'Inverse', 20, 'ready'),
        L('la-3-8-elimination', 'gaussian-elimination-rref', '3.8', 'Gaussian elimination and RREF', 25, 'ready'),
        L('la-3-9-rank', 'rank-column-space-null-space', '3.9', 'Rank, column space and null space', 25, 'ready'),
      ],
    },
    {
      id: 't4', slug: 'linear-algebra-for-ml',
      seoTitle: 'Linear Algebra for Machine Learning | Martian Academy',
      seoDescription: 'The linear algebra machine learning uses every day: orthogonality, least squares, eigenvalues, SVD, PCA and NumPy broadcasting, explained visually.',
      num: 4, title: 'Linear algebra for ML', blurb: 'The tools machine learning uses every day: least squares, eigenvectors, SVD and PCA.',
      lessons: [
        L('la-4-1-orthogonality', 'orthogonality-gram-schmidt', '4.1', 'Orthogonality, orthonormal bases and Gram–Schmidt', 25, 'ready'),
        L('la-4-2-least-squares', 'least-squares-linear-regression', '4.2', 'Least squares and linear regression', 25, 'ready'),
        L('la-4-3-eigen', 'eigenvalues-and-eigenvectors', '4.3', 'Eigenvalues and eigenvectors', 25, 'ready'),
        L('la-4-4-diagonalization', 'diagonalization-matrix-powers', '4.4', 'Diagonalization and matrix powers', 20, 'ready'),
        L('la-4-5-svd', 'singular-value-decomposition-svd', '4.5', 'Singular value decomposition (SVD)', 25, 'ready'),
        L('la-4-6-pca', 'principal-component-analysis-pca', '4.6', 'Principal component analysis (PCA)', 25, 'ready'),
        L('la-4-7-tensors', 'tensors-shapes-numpy-broadcasting', '4.7', 'Tensors, shapes and NumPy broadcasting', 20, 'ready'),
      ],
    },
    {
      id: 't5', slug: 'calculus-for-ml',
      seoTitle: 'Calculus for Machine Learning | Martian Academy',
      seoDescription: 'Just enough calculus to understand how machine learning models learn: rates of change, derivatives, the chain rule, gradients and gradient descent.',
      num: 5, title: 'Calculus for ML', blurb: 'Just enough calculus to understand how models learn.',
      lessons: [
        L('calc-5-1-rate-of-change', 'rate-of-change', '5.1', 'Rate of change', 15, 'ready'),
        L('calc-5-2-derivative-rules', 'derivative-rules-power-chain', '5.2', 'Derivative rules: power and chain', 20, 'ready'),
        L('calc-5-3-gradient', 'partial-derivatives-and-gradient', '5.3', 'Partial derivatives and the gradient', 20, 'ready'),
        L('calc-5-4-gradient-descent', 'gradient-descent', '5.4', 'Gradient descent', 20, 'ready'),
        L('calc-5-5-computation-graphs', 'chain-rule-computation-graphs', '5.5', 'The chain rule on computation graphs', 25, 'ready'),
      ],
    },
    {
      id: 't6', slug: 'probability-for-ml',
      seoTitle: 'Probability for Machine Learning | Martian Academy',
      seoDescription: 'The probability you need for machine learning: mean, variance, distributions, softmax and cross-entropy, in plain English with auto-checked practice.',
      num: 6, title: 'Probability for ML', blurb: 'Averages, spread, distributions, softmax and cross-entropy.',
      lessons: [
        L('prob-6-1-mean-variance', 'mean-variance-standard-deviation', '6.1', 'Mean, variance and standard deviation', 15, 'ready'),
        L('prob-6-2-distributions', 'probability-and-distributions', '6.2', 'Probability and distributions', 20, 'ready'),
        L('prob-6-3-softmax', 'softmax', '6.3', 'Softmax', 15, 'ready'),
        L('prob-6-4-cross-entropy', 'cross-entropy', '6.4', 'Cross-entropy', 20, 'ready'),
      ],
    },
    {
      id: 't7', slug: 'machine-learning',
      seoTitle: 'Machine Learning from Scratch | Martian Academy',
      seoDescription: 'Learn machine learning from scratch: linear and logistic regression, overfitting, neural networks and backpropagation, trained with NumPy in your browser.',
      num: 7, title: 'Machine learning', blurb: 'Train real models in your browser: regression, classification and neural networks.',
      lessons: [
        L('ml-7-1-what-is-learning', 'what-is-machine-learning', '7.1', 'What learning is: data, model, loss, training', 15, 'ready'),
        L('ml-7-2-linear-regression', 'linear-regression-gradient-descent', '7.2', 'Linear regression: closed form and gradient descent', 30, 'ready'),
        L('ml-7-3-overfitting', 'overfitting-and-regularization', '7.3', 'Train/test split, overfitting and regularization', 25, 'ready'),
        L('ml-7-4-logistic-regression', 'logistic-regression', '7.4', 'Logistic regression and decision boundaries', 30, 'ready'),
        L('ml-7-5-neural-networks', 'neural-networks-neurons-layers', '7.5', 'Neural networks: neurons, layers, activations', 25, 'ready'),
        L('ml-7-6-backprop', 'backpropagation-from-scratch', '7.6', 'Backpropagation from scratch', 35, 'ready'),
        L('ml-7-7-train-mlp', 'train-mlp-in-browser', '7.7', 'Train an MLP in the browser', 30, 'ready'),
        L('ml-7-8-softmax-classifier', 'softmax-classifier-digits', '7.8', 'A softmax classifier on tiny digits', 30, 'ready'),
      ],
    },
    {
      id: 't8', slug: 'modern-ai',
      seoTitle: 'Embeddings, Attention and Transformers | Martian Academy',
      seoDescription: 'Build modern AI from the pieces you learned: embeddings, attention as dot products and softmax, a transformer block and a tiny language model.',
      num: 8, title: 'Modern AI', blurb: 'Embeddings, attention and a tiny transformer, built from the pieces you learned.',
      lessons: [
        L('ai-8-1-embeddings', 'embeddings', '8.1', 'Embeddings', 20, 'ready'),
        L('ai-8-2-attention', 'attention-mechanism', '8.2', 'Attention = dot products + softmax', 30, 'ready'),
        L('ai-8-3-transformer-block', 'transformer-block-from-scratch', '8.3', 'A transformer block from scratch', 35, 'ready'),
        L('ai-8-4-tiny-lm', 'tiny-character-language-model', '8.4', 'A tiny character-level language model', 40, 'ready'),
        L('ai-8-5-next-steps', 'next-steps-pytorch-colab', '8.5', 'Next steps: PyTorch and Colab', 10, 'ready'),
      ],
    },
    {
      id: 't9', slug: 'how-llms-work',
      seoTitle: 'How LLMs Work, Step by Step | Martian Academy',
      seoDescription: 'See how an LLM turns text into tokens, vectors, attention and a next-word prediction, with a real tiny transformer you can inspect number by number.',
      num: 9, title: 'How LLMs work', blurb: 'Follow one prompt through a real tiny transformer: tokens, vectors, attention, the MLP, sampling, training and chat models.',
      lessons: [
        L('llm-9-1-tokenization', 'how-llm-tokenizers-work-bpe', '9.1', 'Text to tokens: how tokenizers work', 20, 'ready'),
        L('llm-9-2-embedding-table', 'token-embeddings-lookup-table', '9.2', 'Tokens to vectors: the embedding table', 15, 'ready'),
        L('llm-9-3-position-rope', 'positional-encoding-rope', '9.3', 'Where is each word? Position and RoPE', 20, 'ready'),
        L('llm-9-4-one-head', 'self-attention-head-step-by-step', '9.4', 'One attention head, step by step', 25, 'ready'),
        L('llm-9-5-residual-stream', 'multi-head-attention-residual-stream', '9.5', 'Many heads and the residual stream', 20, 'ready'),
        L('llm-9-6-mlp', 'transformer-mlp-feed-forward', '9.6', 'The MLP: where knowledge lives', 20, 'ready'),
        L('llm-9-7-sampling', 'llm-sampling-temperature-top-k-top-p', '9.7', 'From logits to words: temperature, top-k and top-p', 20, 'ready'),
        L('llm-9-8-kv-cache', 'llm-generation-loop-kv-cache', '9.8', 'The generation loop and the KV cache', 20, 'ready'),
        L('llm-9-9-pretraining', 'how-llms-are-trained-pretraining', '9.9', 'Pretraining: next-token prediction at scale', 20, 'ready'),
        L('llm-9-10-assistants', 'instruction-tuning-rlhf-chat-models', '9.10', 'From base model to assistant', 20, 'ready'),
        L('llm-9-11-inside', 'logit-lens-attention-patterns', '9.11', 'Looking inside: logit lens and attention patterns', 20, 'ready'),
        L('llm-9-12-capstone', 'llm-forward-pass-capstone', '9.12', 'Capstone: trace one prediction end to end', 25, 'ready'),
      ],
    },
  ],
};

/* flat list in course order, each lesson knowing its track */
export const LESSONS = COURSE.tracks.flatMap(t => t.lessons.map(l => ({ ...l, track: t })));
export const lessonInfo = id => LESSONS.find(l => l.id === id) || null;
export function neighbours(id) {
  const i = LESSONS.findIndex(l => l.id === id);
  return { prev: i > 0 ? LESSONS[i - 1] : null, next: i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1] : null };
}

export const trackBySlug = slug => COURSE.tracks.find(t => t.slug === slug) || null;
/* site paths (relative to the site base, e.g. "/learn/"): */
export const lessonPath = l => `lessons/${l.slug}/`;
export const trackPath = t => `tracks/${t.slug}/`;
