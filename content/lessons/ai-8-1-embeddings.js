/* Lesson 8.1 — Embeddings. Every number checked independently with Python (verify_all.py). */
export default {
  id: 'ai-8-1-embeddings',
  title: 'Embeddings',
  minutes: 20,
  seo: {
    description: 'Learn how AI embeddings turn words and tokens into vectors, why similarity is measured by cosine, and explore an interactive 2-D embedding map.',
    teaches: ['Tokens and embedding tables', 'Representing words as learned vectors', 'Nearest neighbours by cosine similarity', 'Vector analogies and their real-world limits'],
  },
  summary: 'Computers cannot multiply words — they multiply numbers. An embedding turns every token into a learned vector so that similar meanings point in similar directions.',
  objectives: [
    'explain how an embedding table turns a token ID into a vector',
    'find the nearest neighbours of a token using cosine similarity',
    'distinguish cosine similarity (direction) from straight-line distance',
    'state what word-vector analogies show — and where they break down',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Words as lists of numbers</h2>
<p>In Track 2 you saw that a vector is a list of numbers, and in Track 3 you saw that neural network layers multiply matrices by vectors. That leaves one obvious question for language: how does a word like <em>cat</em> or <em>river</em> become a vector?</p>
<p>First, text is broken into pieces called <b>tokens</b>. A token can be a single character (as you will use in lesson 8.4), a whole word, or a common piece of a word such as <span class="m">play</span> + <span class="m">ing</span>. Every token in the model's <b>vocabulary</b> (size <span class="m">V</span>) gets an integer ID from <span class="m">0</span> to <span class="m">V − 1</span>.</p>
<p>An integer ID alone carries no meaning: ID <span class="m">42</span> is not “closer” to ID <span class="m">43</span> than to ID <span class="m">900</span>. So the model stores a lookup table called an <b>embedding matrix</b> <span class="m">E</span> of shape <span class="m">V × d</span> — one row of <span class="m">d</span> numbers for each token. Looking up token <span class="m">i</span> simply picks row <span class="m">i</span> of <span class="m">E</span>. The numbers inside <span class="m">E</span> start random and are updated during training by gradient descent (Track 5 and Track 7), just like any other weight matrix.</p>`,
    },
    {
      type: 'math',
      formula: 'e<sub>i</sub> = E[i] &nbsp;∈&nbsp; ℝ<sup>d</sup>',
      caption: 'looking up an embedding vector',
      explain: [
        ['E', 'the embedding matrix of shape V × d (V tokens in the vocabulary, d numbers per token)'],
        ['i', 'the integer ID of the token (0 to V − 1)'],
        ['e<sub>i</sub>', 'row i of E — a vector of length d that represents token i'],
        ['d', 'the embedding dimension (hundreds to thousands in real models, e.g. 768 or 4096)'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Similarity = cosine similarity</h2>
<p>Once tokens are vectors, we can measure how alike two tokens are. In lesson 2.4 you met <b>cosine similarity</b>: take the dot product of the two vectors and divide by the product of their lengths.</p>`,
    },
    {
      type: 'math',
      formula: 'cos(u, v) = (u · v) / (|u| · |v|)',
      caption: 'cosine similarity (from lesson 2.4)',
      explain: [
        ['u · v', 'dot product: multiply matching entries and add'],
        ['|u|, |v|', 'lengths of the two vectors: √(u₁² + u₂² + …)'],
        ['range', 'always between −1 (opposite directions), 0 (perpendicular), and +1 (exact same direction)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Here is a small 3-D toy example (made-up numbers to show the calculation):</p>
<p class="m">cat = (0.9, 0.8, 0.1) &nbsp;&nbsp; dog = (0.85, 0.75, 0.2) &nbsp;&nbsp; car = (0.1, 0.2, 0.9)</p>
<p>Computing the cosine similarity gives <span class="m">cos(cat, dog) ≈ 0.9958</span>, while <span class="m">cos(cat, car) ≈ 0.3034</span>. The tokens with the highest cosine similarity to a word are called its <b>nearest neighbours</b>.</p>
<p>Notice why cosine similarity is different from straight-line distance. Take <span class="m">a = (1, 2)</span>, <span class="m">b = (3, 6)</span>, and <span class="m">c = (2, 1)</span>. By straight-line distance, <span class="m">c</span> is much closer to <span class="m">a</span> (<span class="m">√2 ≈ 1.41</span>) than <span class="m">b</span> is (<span class="m">√20 ≈ 4.47</span>). By cosine similarity, <span class="m">cos(a, b) = 1.0</span> because <span class="m">b = 3a</span> points in the exact same direction, while <span class="m">cos(a, c) = 0.8</span>. Cosine compares <b>direction</b>, not length.</p>`,
    },
    {
      type: 'widget',
      name: 'embedding-map',
      config: {
        selected: 'cat',
        height: 440,
        alt: 'Interactive 2-D map of 30 hand-made toy word vectors grouped by topic. Clicking a word shows its nearest neighbours by cosine similarity; dragging a point updates the scores live.',
      },
      caption: 'These 30 word vectors are hand-made 2-D toy coordinates (real embeddings have hundreds of dimensions). Click any word to see its nearest neighbours by cosine similarity. Drag "cat" closer to the origin along the same ray — its neighbours barely change. Then drag it into the Food cluster and watch the nearest neighbours flip.',
    },
    {
      type: 'practice',
      generator: 'embedding-nearest',
      count: 4,
      intro: 'Compute the cosine similarity with each candidate word. Remember that direction wins, not vector length.',
    },
    {
      type: 'practice',
      generator: 'cosine-similarity',
      count: 3,
      intro: 'Quick refresher from lesson 2.4: compute the exact cosine similarity between two vectors.',
    },
    {
      type: 'text',
      html: `
<h2>A note on vector analogies</h2>
<p>You may have seen the famous example <span class="m">king − man + woman ≈ queen</span>. In the widget above, turn on the <b>show king − man + woman</b> checkbox to see the geometric picture: the arrow from <em>man</em> to <em>king</em> points roughly the same way as the arrow from <em>woman</em> to <em>queen</em>, so adding that difference to <em>woman</em> lands near <em>queen</em>.</p>
<p>Treat that picture as an <b>illustration, not a rule</b>. In real learned embeddings:</p>
<ul>
  <li>vector arithmetic works on some clean syntactic or factual patterns (such as singular/plural or country/capital) and fails on many others;</li>
  <li>results depend heavily on how the embedding was trained and which corpus it read — and embeddings can absorb social stereotypes and biases present in that text;</li>
  <li>modern language models do not stop at static word vectors: the same word (like <em>bank</em>) changes its vector depending on the surrounding sentence, which is the job of <b>attention</b> in the next lesson.</li>
</ul>`,
    },
    {
      type: 'ai',
      html: `
<p>Every modern language model begins with an embedding table. If a model has a vocabulary of 50,000 tokens and an embedding width of <span class="m">d = 768</span>, its embedding matrix alone holds <span class="m">50,000 × 768 = 38.4 million</span> learned numbers.</p>
<p>The same idea powers <b>semantic search</b> and retrieval systems: a model turns every document chunk and every user question into a vector, then retrieves the chunks with the highest cosine similarity to the question — even when they do not share the exact same words.</p>`,
    },
    {
      type: 'code',
      title: 'Nearest neighbour by cosine in NumPy',
      intro: `<p>Here is a tiny 6-word toy embedding matrix <span class="m">E</span> of shape <span class="m">(6, 4)</span> (each row is one 4-D word vector). We want <span class="m">nearest(word, E, words)</span> to return the single closest <b>other</b> word and its cosine similarity.</p>
<p><b>Task:</b> replace the starter body of <span class="m">nearest</span> so it computes the cosine similarity between <span class="m">E[idx]</span> and every row of <span class="m">E</span>, ignores <span class="m">idx</span> itself (set its score to <span class="m">-np.inf</span>), and returns <span class="m">(words[best], float(sims[best]))</span>.</p>`,
      code: `import numpy as np

words = ["cat", "dog", "bird", "apple", "bread", "car"]
# Hand-made 4-D toy embeddings (real models learn hundreds of dimensions)
E = np.array([
    [0.90, 0.80, 0.10, 0.00],  # cat
    [0.85, 0.82, 0.12, 0.00],  # dog
    [0.70, 0.50, 0.30, 0.20],  # bird
    [0.10, 0.10, 0.90, 0.80],  # apple
    [0.05, 0.15, 0.85, 0.90],  # bread
    [0.20, 0.00, 0.10, 0.95],  # car
])

def nearest(word, E, words):
    idx = words.index(word)
    # TODO: compute cosine similarity from E[idx] to all rows of E,
    # exclude idx itself, and return (best_word, best_score).
    return words[0], 0.0

for w in ["cat", "apple", "bird"]:
    nb, score = nearest(w, E, words)
    print(f"{w:6s} -> {nb:6s} (cos = {score:.4f})")
`,
      check: `import numpy as _np
_w1, _s1 = nearest("cat", E, words)
assert _w1 == "dog", f"Nearest neighbour of 'cat' should be 'dog', got {_w1!r}. Exclude the word itself before taking argmax."
assert abs(_s1 - 0.99900586) < 1e-4, f"cos(cat, dog) should be about 0.9990, got {_s1:.4f}."
_w2, _s2 = nearest("apple", E, words)
assert _w2 == "bread", f"Nearest neighbour of 'apple' should be 'bread', got {_w2!r}."
assert abs(_s2 - 0.99463515) < 1e-4, f"cos(apple, bread) should be about 0.9946, got {_s2:.4f}."
# check with a scaled vector so straight-line distance would fail
_E2 = _np.array([[1.0, 2.0], [3.0, 6.0], [2.0, 1.0]])
_w3, _s3 = nearest("a", _E2, ["a", "b", "c"])
assert _w3 == "b" and abs(_s3 - 1.0) < 1e-6, "Use cosine similarity (divide by both norms), not raw dot product or Euclidean distance."
print("Correct: nearest() finds the closest word by cosine similarity on every test.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A model has a vocabulary of 1,000 tokens and uses embeddings of dimension <span class="m">d = 64</span>. What is the shape of its embedding matrix <span class="m">E</span>?',
          options: ['64 × 64', '1,000 × 64', '1,000 × 1,000', '64 × 1'],
          answer: 1,
          why: 'The embedding table stores one vector of length d = 64 for each of the V = 1,000 tokens, so it has 1,000 rows and 64 columns: shape 1,000 × 64.',
        },
        {
          q: 'Vector <span class="m">b</span> is simply <span class="m">5 · a</span> (same direction, five times longer). What is <span class="m">cos(a, b)</span>?',
          options: ['5', '0.2', '1', '0'],
          answer: 2,
          why: 'Cosine similarity divides out both lengths, so any positive scaling of a vector has cosine similarity 1 with the original.',
        },
        {
          q: 'Where do the numbers inside a real language model’s embedding table come from?',
          options: ['Humans type coordinates for every word by hand', 'They are initialized randomly and learned by gradient descent during training', 'They are fixed by alphabetical order', 'They come directly from the ASCII codes of the letters'],
          answer: 1,
          why: 'Real embeddings are learned parameters, updated by backpropagation and gradient descent alongside the rest of the network. Only small teaching demos use hand-made coordinates.',
        },
        {
          q: 'Why is a single static embedding table not enough for understanding words in context?',
          options: ['Cosine similarity only works in 2 dimensions', 'A static table gives a word like "bank" the exact same vector whether the sentence is about a river or money', 'Embedding matrices cannot be multiplied by weight matrices', 'Tokens cannot have more than 10 dimensions'],
          answer: 1,
          why: 'A lookup table returns one fixed row per token ID regardless of surrounding words. Mixing information from the rest of the sentence requires a layer like self-attention (lesson 8.2).',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>An <b>embedding matrix</b> <span class="m">E</span> (shape <span class="m">V × d</span>) maps every token ID to a learned vector of length <span class="m">d</span>.</p>
<p><b>Cosine similarity</b> compares directions between vectors (from −1 to +1) and ignores length; the highest-cosine tokens are a token's <b>nearest neighbours</b>.</p>
<p>Vector analogies like <span class="m">king − man + woman ≈ queen</span> are a useful geometric picture, not a universal law.</p>
<p>Next: lesson 8.2 — <b>attention</b>, which lets each token vector look at the rest of the sentence and update its meaning in context.</p>`,
    },
  ],
};
