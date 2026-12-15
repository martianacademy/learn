/* Lesson 9.2 — Tokens to vectors: the embedding table. Tiny-model rows from js/llm/tiny-llm-weights.js; Qwen2.5-0.5B
   shapes from its config.json and the tensor list in model.safetensors (embed_tokens [151936, 896], no separate
   lm_head tensor: the output head is tied). Every number was recomputed (see the author's report). */
export default {
  id: 'llm-9-2-embedding-table',
  title: 'Tokens to vectors: the embedding table',
  minutes: 15,
  seo: {
    description: 'How an LLM embedding table turns token IDs into vectors: row lookup, one-hot multiplication, its size in Qwen2.5-0.5B, and tied input and output embeddings.',
    teaches: ['Embedding lookup: token ID to row of the table', 'Lookup as a one-hot vector times a matrix', 'Counting embedding parameters', 'Tied embeddings: the same table as output head'],
  },
  summary: 'Each token ID from 9.1 picks one row of a big learned table, the <b>embedding table</b>. That row of numbers is the token\'s starting vector. In Qwen2.5-0.5B the table has 151,936 rows of 896 numbers, more than a quarter of all its weights, and the same table is reused at the very end to score every possible next token.',
  objectives: [
    'look up the vector of a token ID in an embedding table',
    'show that a lookup equals a one-hot vector times the table',
    'count the numbers in an embedding table from V and d',
    'explain what a tied output head is and what it saves',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A table with one row per token</h2>
<p>Think of a phone book: you look up a name and get a line of details. An <b>embedding table</b> works the same way. You look up a token ID and get a row of numbers, the token's <b>embedding</b>. In 8.1 you met embeddings as vectors where similar words point in similar directions; here you see where a model keeps them.</p>
<p>The table <span class="m">E</span> has one row per token in the vocabulary (V rows) and <span class="m">d</span> numbers in each row. <span class="m">d</span> is the <b>model width</b>: every vector inside the model will have this many numbers.</p>`,
    },
    {
      type: 'math',
      formula: 'x = E[id]',
      caption: 'embedding lookup',
      explain: [
        ['E', 'the embedding table: V rows (one per token) × d numbers'],
        ['id', 'a token ID from the tokenizer, from 0 to V − 1'],
        ['E[id]', 'row number id of the table (counting from 0)'],
        ['x', 'the token\'s starting vector, d numbers'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>In the tiny X-ray model</b> the table has 24 rows (its 24 words) of 8 numbers. The word "mars" has ID 2, so its starting vector is row 2:</p>
<p class="m">E[2] = (−0.544, −0.769, −1.421, −0.610, −0.363, 0.872, −0.502, −0.730)</p>
<p>No arithmetic happens here: it is a pure lookup. The numbers started random and were adjusted during training, like every other weight. Training moved them so that tokens used in similar ways ended up with similar rows.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'embed', focus: true, alt: 'Embedding stage of the LLM X-ray: each word of “mars is a” picks one row of the 24 × 8 embedding table, shown as colour strips, with the prompt’s rows highlighted.' },
      caption: 'Each word of the prompt picks its row of the table (blue = positive, red = negative). Click “mars” at the top, tick “show numbers”, and check that its row matches E[2] above.',
    },
    {
      type: 'text',
      html: `
<h2>Lookup as a matrix product</h2>
<p>A lookup can also be written as a matrix product, which connects it to the matrix lessons of Track 3. Make a <b>one-hot vector</b>: V numbers, all 0 except a 1 at position id. Multiply it by the table:</p>`,
    },
    {
      type: 'math',
      formula: 'one_hot(id) · E = E[id]',
      caption: 'a one-hot row vector picks one row of E',
      explain: [
        ['one_hot(id)', 'a row of V numbers: 1 at position id, 0 everywhere else'],
        ['· E', 'each output number is a dot product with a column of E; only the row at position id survives'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Small example</b> (toy numbers): with V = 3 and d = 2, take <span class="m">E = [(1, 2), (3, 4), (5, 6)]</span>. Then <span class="m">(0, 1, 0) · E = 0·(1, 2) + 1·(3, 4) + 0·(5, 6) = (3, 4)</span>, which is row 1. Real code skips the one-hot vector and indexes the row directly, because multiplying by 151,935 zeros would waste time. The result is the same.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>How big is the table?</h2>
<p>The table holds <span class="m">V × d</span> learned numbers.</p>
<ul>
  <li><b>Tiny model:</b> 24 × 8 = 192 numbers, out of 1,768 weights in the whole model (about 11%).</li>
  <li><b>Qwen2.5-0.5B:</b> 151,936 × 896 = <b>136,134,656</b> numbers. The whole model has 494,032,768 weights, so the embedding table alone is about 27.6% of it.</li>
</ul>
<p>(Qwen2.5's tokenizer uses 151,665 IDs; the table has a few hundred extra rows that no token uses. Model builders often round such sizes up.)</p>`,
    },
    { type: 'practice', generator: 'llm-embedding-params', count: 3, title: 'Embedding table size', intro: 'One row of d numbers for every token in the vocabulary: V × d.' },
    {
      type: 'text',
      html: `
<h2>The same table at the end: tied embeddings</h2>
<p>At the end of the model (lesson 9.7), the final vector <span class="m">h</span> of the last token must be turned into a score for every token in the vocabulary. The simplest way is a dot product of <span class="m">h</span> with one vector per token: V vectors of d numbers, which is exactly the shape of the embedding table.</p>
<p>Some models, including the tiny X-ray model and Qwen2.5-0.5B, therefore <b>reuse</b> the embedding table for this: score(token) = <span class="m">h · E[token]</span>. This is called a <b>tied</b> output head. Qwen2.5-0.5B's weight file has no separate output matrix at all. Other models use a separate output matrix of the same size; for Qwen2.5-0.5B that would have meant another 136,134,656 weights.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'logits', focus: true, alt: 'Logits stage of the LLM X-ray: the final vector of the last word is compared by dot product with every row of the embedding table, giving one score per word; “red” scores highest after “mars is a”.' },
      caption: 'The tied head at work: the final vector of “a” is dotted with every row of the same embedding table E, giving one score (logit) per word. “red” wins with 13.72. A word scores high when its row points the same way as the final vector.',
    },
    { type: 'practice', generator: 'llm-embedding-params', level: 3, count: 2, title: 'Real model sizes, tied or not', intro: 'Answer in millions. A tied head adds nothing; a separate head of the same size doubles the count.' },
    {
      type: 'ai',
      html: `
<p>The embedding table is where a model's vocabulary meets its width, and it grows with both. A bigger vocabulary means shorter token sequences (9.1) but more rows. In small models like Qwen2.5-0.5B this table is a large share of all weights, which is one reason such models tie it to the output head.</p>
<p>The rows are also the model's first, purely word-level picture of meaning. Everything after this step, attention and the MLPs, starts from these vectors and adds to them. Lesson 9.3 adds the missing piece: where in the text each token stands.</p>`,
    },
    {
      type: 'code',
      title: 'Embedding lookup in NumPy',
      intro: `<p>A small table <span class="m">E</span> (10 tokens × 4 numbers) and four token IDs. NumPy can pick many rows at once: <span class="m">E[token_ids]</span>.</p>
<p><b>Task:</b> (1) set <span class="m">X</span> to the rows of <span class="m">E</span> for <span class="m">token_ids</span>; (2) fill <span class="m">one_hot</span> so that row i has a 1 in column <span class="m">token_ids[i]</span> (for example <span class="m">one_hot[np.arange(4), token_ids] = 1</span>). Then <span class="m">X2 = one_hot @ E</span> should equal <span class="m">X</span>, and the tied head scores every token with <span class="m">E @ h</span>.</p>`,
      code: `import numpy as np

rng = np.random.default_rng(0)
V, d = 10, 4
E = rng.normal(0, 1, (V, d)).round(2)        # embedding table: 10 tokens x 4 numbers
token_ids = np.array([2, 5, 2, 7])            # a tokenized prompt (token 2 appears twice)

# TODO 1: look up the rows of E for token_ids  -> shape (4, 4)
X = np.zeros((len(token_ids), d))

# TODO 2: one-hot rows: row i has a 1 in column token_ids[i]
one_hot = np.zeros((len(token_ids), V))
X2 = one_hot @ E

print("X =\\n", X)
print("one-hot lookup gives the same:", np.allclose(X, X2))

# Tied output head: score every token for the last vector with the same table
h = X[-1]
logits = E @ h
print("logits:", np.round(logits, 2))
`,
      check: `import numpy as _np
assert X.shape == (4, 4) and _np.allclose(X, E[token_ids]), "X should be the rows of E for token_ids: E[token_ids]."
assert _np.allclose(X[0], X[2]), "Token 2 appears twice, so rows 0 and 2 of X must be identical."
assert one_hot.shape == (4, 10) and _np.allclose(one_hot.sum(axis=1), 1) and _np.allclose(one_hot.argmax(axis=1), token_ids), "Each row of one_hot needs exactly one 1, in column token_ids[i]."
assert _np.allclose(one_hot @ E, X), "one_hot @ E should give the same rows as the lookup."
assert _np.allclose(E @ X[-1], [E[k] @ X[-1] for k in range(V)]), "The tied head scores token k with the dot product of its row E[k] and h."
print("Correct: lookup and one-hot product agree, and the tied head scores all", V, "tokens.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'An embedding table has V = 50,000 rows and d = 768 numbers per row. How many learned numbers does it hold?',
          options: ['50,768', '38,400,000', '768', '65'],
          answer: 1,
          why: 'One row of 768 numbers per token: 50,000 × 768 = 38,400,000. Adding V and d (50,768) mixes up rows and columns.',
        },
        {
          q: 'What does the embedding step compute for token ID 7?',
          options: ['The average of all rows of the table', 'A dot product of row 7 with every other row', 'Nothing new: it copies row 7 of the table', 'The probability of token 7'],
          answer: 2,
          why: 'Embedding is a pure lookup: row 7 becomes the starting vector. Dot products with all rows happen at the other end, in the output head, and probabilities only after softmax.',
        },
        {
          q: 'Why is multiplying a one-hot vector by E the same as a lookup?',
          options: ['Because every entry except one is 0, so only that row of E survives', 'Because E is a square matrix', 'Because one-hot vectors are normalised', 'It is not the same; it gives the column instead'],
          answer: 0,
          why: 'one_hot · E adds up 0·(row 0) + … + 1·(row id) + … + 0·(last row), which leaves exactly row id. A one-hot row vector picks a row, not a column.',
        },
        {
          q: 'Qwen2.5-0.5B ties its output head to the embedding table. What does that mean?',
          options: ['The table is frozen during training', 'Two tokens share one row', 'The output head is a separate, smaller matrix', 'The same table scores every possible next token at the end: score = h · E[token]'],
          answer: 3,
          why: 'A tied head reuses E: each token\'s score is the dot product of the final vector h with that token\'s row. For Qwen2.5-0.5B this avoids a second 151,936 × 896 matrix.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Embedding lookup</b>: token ID → row of the table <span class="m">E</span> (V × d). No arithmetic, just a lookup, equal to <span class="m">one_hot · E</span>.</p>
<p><b>Size</b>: V × d numbers. Tiny model 24 × 8 = 192; Qwen2.5-0.5B 151,936 × 896 = 136,134,656, about 27.6% of its weights.</p>
<p><b>Tied head</b>: some models, including Qwen2.5-0.5B, reuse E at the end to score every next token.</p>
<p>Next: 9.3 — the vectors so far say <i>what</i> each token is, but not <i>where</i> it stands. See every stage in the <a href="../../llm-xray/">LLM X-ray</a>.</p>`,
    },
  ],
};
