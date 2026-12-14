/* Lesson 9.2 — Embedding tables: lookup of token IDs to vectors. Numbers checked independently with Python. */
export default {
  id: 'llm-9-2-embedding-table',
  title: 'Tokens to vectors: the embedding table',
  minutes: 15,
  seo: {
    description: 'Learn how embedding tables turn token IDs into learned vectors: one-hot encoding, matrix lookup, parameter count in real models like Qwen2.5-0.5B, and tied output heads.',
    teaches: ['Embedding matrix shape and size', 'One-hot vectors and lookup', 'Parameter count in real models', 'Tied embeddings in modern LLMs'],
  },
  summary: 'After tokenization (lesson 9.1), each token is an integer ID. The embedding table is a lookup matrix that turns each ID into a learned vector. For Qwen2.5-0.5B, it is a 151,936 × 896 matrix — 136 million learned numbers just for embedding.',
  objectives: [
    'explain how a one-hot vector picks a row from the embedding matrix',
    'read the shape of an embedding matrix from vocabulary and embedding dimension',
    'calculate the parameter count in an embedding table',
    'understand why modern LLMs tie the embedding and output matrices',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From token ID to vector</h2>
<p>At the end of lesson 9.1, we had an integer ID for each token. For example, the word "hello" might be token ID 2048 in the vocabulary.</p>
<p>A language model multiplies numbers, so we need to turn each integer into a vector of real numbers. The tool is an <b>embedding matrix</b> <span class="m">E</span>, also called the embedding table. It is simply a lookup table:</p>
<ul>
  <li>shape: <span class="m">V × d</span>, where <span class="m">V</span> is the vocabulary size (how many tokens) and <span class="m">d</span> is the <b>embedding dimension</b> (how many numbers per token);</li>
  <li>row <span class="m">i</span> of <span class="m">E</span> is the learned vector for token <span class="m">i</span>;</li>
  <li>to look up token 2048, pick row 2048 of <span class="m">E</span> and get a vector of <span class="m">d</span> numbers.</li>
</ul>
<p>These numbers start random and are updated during training, just like any other weight matrix in the model (see lesson 7.1).</p>`,
    },
    {
      type: 'math',
      formula: 'e<sub>i</sub> = E[i] ∈ ℝ<sup>d</sup>',
      caption: 'embedding lookup',
      explain: [
        ['E', 'the embedding matrix of shape V × d'],
        ['i', 'the token ID (an integer from 0 to V − 1)'],
        ['e<sub>i</sub>', 'row i of E — the embedding vector for token i'],
        ['d', 'the embedding dimension (hundreds to thousands in real models)'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>One-hot encoding: how to pick one row</h2>
<p>Mathematically, looking up row <span class="m">i</span> is the same as multiplying by a <b>one-hot vector</b>: a vector with a 1 in position <span class="m">i</span> and 0s everywhere else.</p>
<p><b>Toy example:</b> suppose <span class="m">V = 5</span>, and we want row 2 (the third row, since we start counting at 0):</p>`,
    },
    {
      type: 'math',
      formula: 'one_hot = [0, 0, 1, 0, 0]<br>e₂ = one_hot · E = [0, 0, 1, 0, 0] · E = E[2]',
      caption: 'one-hot vector picks one row',
      explain: [
        ['one_hot', 'a vector with one 1 and the rest 0s'],
        ['position 2', 'corresponds to token ID 2'],
        ['one_hot · E', 'picks the row of E at position 2 (row-vector times matrix)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>In practice, neural network code skips the one-hot vector entirely and indexes directly: <span class="m">e = E[token_id]</span> picks the row in one operation.</p>`,
    },
    {
      type: 'widget',
      name: 'llm-xray',
      config: {
        prompt: 'mars is a',
        stage: 'embed',
        focus: true,
        height: 400,
        alt: 'Interactive embedding lookup for the tiny model: each token is looked up as a row of the embedding matrix, showing real numbers learned during training.',
      },
      caption: 'Here is a real embedding table from the tiny transformer (d = 8, tiny vocabulary). Each column represents one of 8 dimensions. The rows are tokens from the prompt "mars is a". Scroll left and right to see all 24 vocabulary words, and click to see their embeddings.',
    },
    {
      type: 'text',
      html: `
<h2>Parameter count: how many numbers to learn</h2>
<p>Embedding tables are huge because vocabulary and dimension are both large. A tiny model might have:</p>
<ul>
  <li>vocabulary size: 24 (toy)</li>
  <li>embedding dimension: 8</li>
  <li>parameters: 24 × 8 = 192 numbers</li>
</ul>
<p>A real model, Qwen2.5-0.5B, has:</p>
<ul>
  <li>vocabulary size: 151,936 tokens</li>
  <li>embedding dimension: 896 numbers per token</li>
  <li>parameters: 151,936 × 896 = 136,087,296 (136 million) learned numbers</li>
</ul>
<p>That is 136 million parameters just for embedding — before the transformer layers, the MLP, or anything else. For comparison, the entire tiny model (all layers, all attention heads) is only 1,768 parameters.</p>`,
    },
    {
      type: 'practice',
      generator: 'llm-embedding-params',
      count: 3,
      intro: 'Calculate the parameter count in an embedding table from vocabulary size and embedding dimension.',
    },
    {
      type: 'text',
      html: `
<h2>Tied embeddings: the same matrix twice</h2>
<p>At the end of the transformer, the model produces a vector for each token position. To turn that vector back into a word (to generate text), it multiplies by the <b>output projection matrix</b>, which turns each vector back into logits (scores) for every token in the vocabulary.</p>
<p>Naively, this output matrix would be <span class="m">d × V</span> in shape — another 136 million parameters for Qwen2.5-0.5B. But modern LLMs use a shortcut called <b>tied embeddings</b>: the output matrix is simply the <b>transpose</b> of the embedding matrix.</p>
<ul>
  <li>embedding: input one-hot vectors, output embedding vectors (<span class="m">V × d</span>)</li>
  <li>output projection: input embedding vectors, output logits (<span class="m">d × V</span> = transpose of embedding)</li>
</ul>
<p>This saves 136 million parameters and often works well: the learned embedding vectors capture both how to represent tokens and how to predict them. The model can still learn different meanings because attention and the MLP layers reshape the vectors between embedding and output.</p>`,
    },
    {
      type: 'ai',
      html: `
<p><b>Why this matters in AI:</b> embedding tables are the model's vocabulary storage. Every token in a prompt must have a row in the table:</p>
<ul>
  <li><b>Out-of-vocabulary (OOV):</b> if a user types a token the model has never seen (or was trained long ago, before that token was added), there is no row for it. The tokenizer may have already handled this by breaking it into subword tokens, but if a truly unknown byte or character sneaks in, some models return an error or a default.</li>
  <li><b>Multilingual models:</b> must include rows for tokens in many languages. That means a large vocabulary (100k+) and massive embedding tables. Monolingual models can be smaller.</li>
  <li><b>Efficiency:</b> tied embeddings save huge amounts of memory, allowing larger models to fit on consumer hardware. They are now standard in modern LLMs.</li>
  <li><b>Transfer learning:</b> in lesson 8.1, you learned that embeddings learned on one task can transfer to another (similar words have similar vectors). This is why pre-trained models work: the embedding table, trained on billions of tokens, captures meaningful semantic patterns.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Embedding lookup in NumPy',
      intro: `<p>This cell shows the core operation: looking up rows of an embedding matrix using token IDs.</p>
<p><b>Task:</b> given a list of token IDs and an embedding matrix <span class="m">E</span> (of shape <span class="m">V × d</span>), use NumPy indexing to retrieve the embeddings for those tokens. The result should be a matrix of shape <span class="m">(num_tokens, d)</span>.</p>`,
      code: `import numpy as np

# Tiny toy embedding matrix: 10 tokens, 4 dimensions each
V, d = 10, 4
E = np.random.randn(V, d)  # shape (10, 4)

# Token IDs for a sequence (e.g., from tokenization of "hello world")
token_ids = np.array([2, 5, 2, 7, 1])  # 5 tokens

# TODO: look up the embedding for each token ID
# embeddings should be a (5, 4) matrix where embeddings[i] = E[token_ids[i]]
embeddings = E  # TODO: replace this with the correct indexing

print(f"token IDs: {token_ids}")
print(f"E shape: {E.shape}")
print(f"embeddings shape: {embeddings.shape}")
print(f"embeddings[0] (first token): {embeddings[0]}")
`,
      check: `import numpy as _np
assert embeddings.shape == (len(token_ids), d), f"embeddings should be shape ({len(token_ids)}, {d}), got {embeddings.shape}"
# Check that embeddings[i] matches E[token_ids[i]] for all i
for i in range(len(token_ids)):
  _expected = E[token_ids[i]]
  _actual = embeddings[i]
  assert _np.allclose(_actual, _expected), f"embeddings[{i}] should be E[{token_ids[i]}], but does not match"
print(f"Correct: you indexed the embedding matrix correctly to get {embeddings.shape[0]} embeddings of dimension {d}.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'An embedding matrix has shape 50,000 × 768. How many learned numbers are in it?',
          options: ['50,768', '50,000 + 768', '50,000 × 768 = 38.4 million', '768 / 50,000'],
          answer: 2,
          why: 'The shape V × d means V rows and d columns. Each entry is one learned number, so the total is V × d = 50,000 × 768 = 38,400,000.',
        },
        {
          q: 'What does "tied embeddings" mean?',
          options: ['The embedding matrix is shared between two models', 'The input embedding and output projection use the same (or transposed) matrix', 'Embeddings are frozen during training', 'The vocabulary is split into groups'],
          answer: 1,
          why: 'Tied embeddings mean the output projection matrix is the transpose of the input embedding matrix. This saves parameters by reusing the same learned table for both input and output.',
        },
        {
          q: 'If a tokenizer produces an ID that is ≥ vocabulary size, what happens?',
          options: ['The model crashes', 'The embedding matrix returns a zero vector', 'The tokenizer should not produce IDs outside [0, V−1] by design', 'The model learns a default embedding for unknown tokens'],
          answer: 2,
          why: 'The tokenizer is trained to produce only valid token IDs (0 to V−1). It cannot produce an out-of-range ID because every byte and merge is part of the vocabulary. If truly unknown input arrives, the tokenizer breaks it into subword tokens.',
        },
        {
          q: 'Why use tied embeddings instead of a separate output projection matrix?',
          options: ['It makes the model faster', 'It saves parameters and memory, while still allowing the model to learn', 'It improves accuracy', 'It is required by law in some countries'],
          answer: 1,
          why: 'A separate output matrix would add V × d parameters (another 136 million for Qwen2.5). Tying (using the transpose of the embedding) saves that memory and usually works well because attention and MLP layers transform embeddings between input and output.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Embedding tables look up token IDs to get vectors.</b> Shape V × d: one learned row per token. Looking up token i picks row i, which is the same as multiplying a one-hot vector by the matrix.</p>
<p><b>Embedding tables are huge.</b> Even a small 50k-token model has 38 million parameters just in embedding. Qwen2.5-0.5B has 136 million.</p>
<p><b>Tied embeddings save parameters.</b> Modern models reuse the embedding matrix as the output projection (transposed) to avoid duplicating 136 million numbers.</p>
<p><b>Next: in lesson 9.3 we add position information using RoPE rotation.</b></p>`,
    },
  ],
};
