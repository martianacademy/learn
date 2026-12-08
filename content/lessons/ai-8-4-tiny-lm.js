/* Lesson 8.4 — A tiny character-level language model. Every number checked independently with Python (verify_all.py). */
const CORPUS = `the cat sat on the mat. the dog sat on the log. the cat saw the dog and the dog saw the cat.
a small bird sang in the tall tree. the bird sang and the cat sat still. the sun was warm and the day was long.
the dog ran to the gate and the cat ran to the tree. the bird flew over the gate and over the tree.
in the morning the sun came up over the hill. in the evening the sun went down behind the hill.
the cat and the dog are friends now. they sit on the mat in the sun and watch the bird in the tree.
when it rains the cat stays in the house and the dog sleeps by the door. the bird waits in the nest.
the old man walks to the market with his dog. he buys bread and milk and a red apple for the day.
the children play in the park after school. they run and jump and sing until the sun goes down.
a good friend is kind and honest. a good friend helps when you are sad and laughs when you are glad.
we read a book every night. the book tells a story of a cat, a dog and a bird who live by the sea.
the sea is wide and blue. the boats go out in the morning and come back in the evening with fish.
the girl draws a map of the town. she draws the river, the bridge, the school and the long road home.
the boy plants a seed in the garden. he gives it water every day and waits for it to grow.
after many days a small green leaf comes out of the ground. the boy smiles and shows it to his mother.
the wind blows over the field and the grass moves like water. the clouds are white and slow.
at night the sky is dark and full of stars. the moon is round and bright above the quiet town.
the baker wakes up before the sun. he makes bread, cakes and sweet buns for the people of the town.
the teacher writes a question on the board. the children think, and one by one they give an answer.
a train runs along the river to the city. it stops at every small town and the people get on and off.
the cat sleeps on the warm mat by the fire. the dog sleeps by the door. the house is quiet and the night is long.
`;

/* Hand-made 2-D toy character embeddings illustrating why an embedding table groups similar letters. */
const CHAR_TOY_EMBEDDINGS = [
  { w: 'a', x:  2.4, y:  2.2, g: 'Vowels' },
  { w: 'e', x:  2.7, y:  1.9, g: 'Vowels' },
  { w: 'i', x:  2.1, y:  2.5, g: 'Vowels' },
  { w: 'o', x:  2.6, y:  1.5, g: 'Vowels' },
  { w: 'u', x:  2.0, y:  1.7, g: 'Vowels' },
  { w: 't', x: -2.5, y:  2.1, g: 'Common consonants' },
  { w: 'h', x: -2.2, y:  2.4, g: 'Common consonants' },
  { w: 'n', x: -2.7, y:  1.6, g: 'Common consonants' },
  { w: 's', x: -2.3, y:  1.4, g: 'Common consonants' },
  { w: 'r', x: -1.9, y:  1.8, g: 'Common consonants' },
  { w: 'd', x: -2.6, y:  1.0, g: 'Common consonants' },
  { w: 'l', x: -1.8, y:  1.2, g: 'Common consonants' },
  { w: 'c', x: -1.5, y:  2.1, g: 'Common consonants' },
  { w: 'm', x: -2.0, y:  0.8, g: 'Common consonants' },
  { w: 'space', x:  0.4, y: -2.7, g: 'Separators' },
  { w: '.',     x:  1.1, y: -2.4, g: 'Separators' },
  { w: ',',     x:  0.9, y: -2.0, g: 'Separators' },
  { w: 'newline', x: 0.1, y: -2.2, g: 'Separators' },
];

export default {
  id: 'ai-8-4-tiny-lm',
  title: 'A tiny character-level language model',
  minutes: 40,
  seo: {
    description: 'Train a real character-level language model in your browser with NumPy: bigram baseline, small MLP, hand-written gradients, live loss, and samples.',
    teaches: ['Next-character language modeling', 'Bigram count tables and add-1 smoothing', 'Character-level MLP with hand-written backpropagation', 'Evaluating loss on held-out text'],
  },
  summary: 'Put every piece of the course together and train a real language model from scratch in your browser using only NumPy: first a bigram table baseline, then a small neural network with hand-written gradients, live loss curves, and before-vs-after text generation.',
  objectives: [
    'frame next-character prediction as a classification problem with cross-entropy loss',
    'build a smoothed bigram baseline and compute next-character probabilities by hand',
    'write the softmax + cross-entropy gradient and verify it numerically',
    'train a tiny character-level MLP in NumPy and compare generated text before and after training',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Language modeling = predicting the next token</h2>
<p>At its core, a language model does one simple task over and over: given the tokens seen so far, assign a probability to every possible next token in the vocabulary. Once it can do that, generating text is just sampling one token from those probabilities, appending it to the prompt, and repeating.</p>
<p>Real LLMs use vocabularies of 32,000 to 150,000 subword tokens. To train a real model in a few seconds right inside your browser, we will work at the <b>character level</b> on a small self-written English story of <b>1,994 characters</b> containing <span class="m">V = 28</span> distinct characters (lowercase <span class="m">a–z</span>? actually 24 letters that appear in the story plus space, newline, comma, and period — 28 characters total).</p>
<p>As in lesson 7.3, we split the text into two parts before training: the first <b>90%</b> for training and the last <b>10%</b> held out for validation, so we can check whether the model generalizes to sentences it never trained on.</p>
<h2>How we score a language model: cross-entropy loss</h2>
<p>Suppose the model assigns probability <span class="m">p</span> to the actual next character. From lesson 6.4, the <b>cross-entropy loss</b> on that character is <span class="m">−ln(p)</span>, averaged over all positions:</p>`,
    },
    {
      type: 'math',
      formula: 'L = −(1 / N) · Σ ln( p<sub>correct</sub> )',
      caption: 'average cross-entropy loss (nats per character)',
      explain: [
        ['p_correct', 'the probability the model gave to the true next character'],
        ['−ln(p)', '0 if p = 1 (perfect certainty), larger as p gets smaller'],
        ['uniform baseline', 'guessing equally among all V = 28 characters gives p = 1/28 and loss ln(28) ≈ 3.332'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>Baseline 1: a bigram count table</h2>
<p>Before building a neural network, always build a simple baseline. A <b>bigram model</b> looks at only the single previous character <span class="m">a</span> and counts how often every character <span class="m">b</span> followed it in the training text.</p>
<p>One trap: if a pair like <span class="m">"qz"</span> never appeared in training, its raw probability is <span class="m">0</span>, and <span class="m">−ln(0) = ∞</span>. The standard fix is <b>add-1 (Laplace) smoothing</b>: start every cell of the <span class="m">V × V</span> count table at <span class="m">1</span> instead of <span class="m">0</span>, add the real counts from the training text, and divide each row by its row sum.</p>`,
    },
    {
      type: 'practice',
      generator: 'bigram-next-prob',
      count: 4,
      intro: 'Read or count pairs and divide by the row total. At level 3, add 1 to every count first (add-1 smoothing).',
    },
    {
      type: 'code',
      title: 'Baseline: smoothed bigram language model',
      intro: `<p>This cell loads the 1,994-character story (<span class="m">V = 28</span>), splits it 90/10, and evaluates a <span class="m">V × V</span> bigram table <span class="m">P</span>. Right now <span class="m">P</span> guesses uniformly (<span class="m">1/28</span> everywhere, loss ≈ 3.332).</p>
<p><b>Task:</b> replace the uniform <span class="m">P</span> with a smoothed bigram table: start with <span class="m">counts = np.ones((V, V))</span>, add <span class="m">1</span> to <span class="m">counts[a, b]</span> for every adjacent pair <span class="m">(a, b)</span> in <span class="m">train</span>, and divide each row by its sum.</p>`,
      code: `import numpy as np

text = """${CORPUS}"""

chars = sorted(set(text))
V = len(chars)
stoi = {c: i for i, c in enumerate(chars)}
data = np.array([stoi[c] for c in text])
n = int(0.9 * len(data))
train, val = data[:n], data[n:]

# TODO: build a smoothed bigram table P of shape (V, V) from train
P = np.full((V, V), 1.0 / V)

def bigram_loss(seq, P):
    return float(-np.mean(np.log(P[seq[:-1], seq[1:]])))

print(f"V = {V}, uniform guessing = ln({V}) = {np.log(V):.3f}")
print(f"bigram train loss: {bigram_loss(train, P):.3f}")
print(f"bigram val loss:   {bigram_loss(val, P):.3f}")

rng = np.random.default_rng(0)
cur = stoi['t']
out = 't'
for _ in range(100):
    cur = int(rng.choice(V, p=P[cur]))
    out += chars[cur]
print("sample:", repr(out))
`,
      check: `import numpy as _np
assert P.shape == (V, V), f"P should have shape ({V}, {V}), got {P.shape}."
assert _np.allclose(P.sum(axis=1), 1.0, atol=1e-6), "Every row of P must sum to 1 (divide by counts.sum(axis=1, keepdims=True))."
assert (P > 0).all(), "Use add-1 smoothing (start counts from np.ones((V, V))) so no probability is 0."
_vl = bigram_loss(val, P)
assert abs(_vl - 2.178) < 0.02, f"Expected add-1 smoothed bigram val loss near 2.178, got {_vl:.3f}. Did you count adjacent pairs (train[:-1], train[1:])?"
print(f"Correct: your smoothed bigram table drops held-out loss from {np.log(V):.3f} to {_vl:.3f}.")`,
    },
    {
      type: 'text',
      html: `
<h2>Model 2: a tiny 3-character MLP language model</h2>
<p>A bigram table only sees <b>1</b> previous character, so it cannot tell the difference between <span class="m">"ca"</span> (probably followed by <span class="m">t</span>) and <span class="m">"sa"</span> (maybe <span class="m">t</span>, <span class="m">w</span>, or <span class="m">d</span>). Storing a full lookup table for 3 previous characters would already need <span class="m">28³ = 21,952</span> rows — almost all of them empty on a short text.</p>
<p>Instead, we use a tiny neural language model (a miniature version of Bengio et al., 2003): look up a learned vector of length <span class="m">E = 10</span> for each of the last <span class="m">CTX = 3</span> characters from an embedding table <span class="m">C</span> (shape <span class="m">28 × 10</span>), stick the three vectors side by side into one vector of length <span class="m">30</span>, pass it through a <span class="m">tanh</span> hidden layer of <span class="m">H = 64</span> neurons, and project to <span class="m">V = 28</span> logits followed by softmax.</p>
<p>Because similar characters (such as vowels) can learn similar rows in <span class="m">C</span>, the network can share patterns across combinations it has rarely seen. Count its parameters:</p>
<ul>
  <li>embedding table <span class="m">C</span>: <span class="m">28 × 10 = 280</span>;</li>
  <li>hidden layer <span class="m">W₁, b₁</span>: <span class="m">30 × 64 + 64 = 1,984</span>;</li>
  <li>output layer <span class="m">W₂, b₂</span>: <span class="m">64 × 28 + 28 = 1,820</span>;</li>
  <li><b>total: 4,084 learnable numbers</b> — small enough to train in seconds right here in NumPy.</li>
</ul>`,
    },
    {
      type: 'widget',
      name: 'embedding-map',
      config: {
        words: CHAR_TOY_EMBEDDINGS,
        selected: 'a',
        showAnalogy: false,
        topK: 5,
        height: 410,
        note: 'Hand-made 2-D illustration of character embeddings: models group vowels, common consonants, and separators into similar directions so patterns generalize.',
        alt: 'Interactive 2-D toy map of character embeddings showing vowels, common consonants, and separators clustered by direction. Click or drag any character to see its nearest neighbours by cosine.',
      },
      caption: 'Illustration of what the embedding table C learns (hand-made 2-D toy layout; our MLP below uses 10-D vectors learned from scratch). Click "a" to see the other vowels as its nearest neighbours, or drag "e" into the consonant cluster.',
    },
    {
      type: 'practice',
      generator: 'layer-param-count',
      count: 3,
      intro: 'Practice counting weights and biases for embedding tables and MLP layers like the one you are about to train.',
    },
    {
      type: 'text',
      html: `
<h2>The one gradient you need to write</h2>
<p>When softmax (lesson 6.3) is combined with cross-entropy loss (lesson 6.4), the derivative of the mean batch loss with respect to the output logits <span class="m">z</span> simplifies to one remarkably clean expression:</p>`,
    },
    {
      type: 'math',
      formula: '∂L / ∂z<sub>i, j</sub> = (p<sub>i, j</sub> − 1<sub>[j = yᵢ]</sub>) / B',
      caption: 'gradient of mean cross-entropy loss with respect to softmax logits',
      explain: [
        ['p_i,j', 'predicted probability for example i, class j (after softmax)'],
        ['1_[j = y_i]', '1 for the true next character y_i, and 0 for all other characters'],
        ['B', 'batch size (dividing by B matches taking the mean loss over the batch)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>In the training cell below, every other backpropagation step is already written out using the chain rule (lesson 7.6). Before training starts, the cell automatically runs a <b>numerical gradient check</b> (nudging each logit by <span class="m">±10⁻⁵</span>) so you know your gradient is exact before running 2,500 steps of gradient descent.</p>`,
    },
    {
      type: 'code',
      title: 'Train a real tiny character-level MLP in NumPy',
      intro: `<p>This cell trains the 4,084-parameter character-level MLP for 2,500 steps right in your browser, plots live training and held-out loss with <span class="m">log_metric</span>, and prints generated text <b>before</b> vs <b>after</b> training.</p>
<p><b>Task:</b> complete <span class="m">dlogits_of(probs, Y)</span> by subtracting <span class="m">1</span> at the true character index in every row (<span class="m">d[np.arange(len(Y)), Y] -= 1</span>) and dividing by <span class="m">len(Y)</span>. Press Run: once the gradient check says OK, watch the loss drop below the bigram baseline (2.178) and compare the before/after text.</p>`,
      code: `import numpy as np, time

text = """${CORPUS}"""

chars = sorted(set(text))
V = len(chars)
stoi = {c: i for i, c in enumerate(chars)}
data = np.array([stoi[c] for c in text])
n = int(0.9 * len(data))
train, val = data[:n], data[n:]

CTX, E, H = 3, 10, 64
def windows(d):
    X = np.array([d[i:i + CTX] for i in range(len(d) - CTX)])
    return X, d[CTX:]

Xtr, Ytr = windows(train)
Xva, Yva = windows(val)

rng = np.random.default_rng(0)
C  = rng.normal(0, 0.5, (V, E))
W1 = rng.normal(0, 1.0, (CTX * E, H)) / np.sqrt(CTX * E); b1 = np.zeros(H)
W2 = rng.normal(0, 0.1, (H, V)) / np.sqrt(H);             b2 = np.zeros(V)

def forward(X):
    emb = C[X].reshape(len(X), -1)                # (B, 30)
    h = np.tanh(emb @ W1 + b1)                    # (B, 64)
    logits = h @ W2 + b2                          # (B, 28)
    logits = logits - logits.max(axis=1, keepdims=True)
    probs = np.exp(logits)
    probs = probs / probs.sum(axis=1, keepdims=True)
    return emb, h, probs

def loss_of(probs, Y):
    return float(-np.mean(np.log(probs[np.arange(len(Y)), Y])))

def dlogits_of(probs, Y):
    # TODO: subtract 1 at the true character Y in each row, then divide by len(Y)
    d = probs.copy()
    return d

# Numerical gradient check on 5 random rows before training
_z = np.random.default_rng(1).normal(size=(5, V))
_y = np.array([0, 3, 7, 1, 2])
def _ce(z):
    z = z - z.max(axis=1, keepdims=True)
    p = np.exp(z); p /= p.sum(axis=1, keepdims=True)
    return loss_of(p, _y)
_num = np.zeros_like(_z); _eps = 1e-5
for i in range(5):
    for j in range(V):
        zp = _z.copy(); zp[i, j] += _eps
        zm = _z.copy(); zm[i, j] -= _eps
        _num[i, j] = (_ce(zp) - _ce(zm)) / (2 * _eps)
_p = np.exp(_z - _z.max(axis=1, keepdims=True)); _p /= _p.sum(axis=1, keepdims=True)
grad_ok = bool(np.allclose(dlogits_of(_p, _y), _num, atol=1e-6))
print("gradient check:", "OK" if grad_ok else "WRONG - fix dlogits_of() first")

def sample(length, seed=0, start="the "):
    r = np.random.default_rng(seed)
    ctx = [stoi[c] for c in start[-CTX:]]
    out = start
    for _ in range(length):
        p = forward(np.array([ctx]))[2][0]
        k = int(r.choice(V, p=p))
        out += chars[k]
        ctx = ctx[1:] + [k]
    return out

before_loss = loss_of(forward(Xva)[2], Yva)
print(f"before training (val loss {before_loss:.3f}, uniform {np.log(V):.3f}):")
print(" ", repr(sample(100)))

val_loss = before_loss
if grad_ok:
    t0 = time.time()
    B, steps = 64, 2500
    for step in range(steps):
        idx = rng.integers(0, len(Xtr), B)
        xb, yb = Xtr[idx], Ytr[idx]
        emb, h, probs = forward(xb)
        d = dlogits_of(probs, yb)                 # backprop through softmax + CE
        dW2 = h.T @ d;     db2 = d.sum(axis=0)
        dz = (d @ W2.T) * (1.0 - h ** 2)          # backprop through tanh
        dW1 = emb.T @ dz;  db1 = dz.sum(axis=0)
        demb = (dz @ W1.T).reshape(B, CTX, E)
        dC = np.zeros_like(C); np.add.at(dC, xb, demb)
        lr = 0.3 if step < 0.75 * steps else 0.03
        for P, G in ((C, dC), (W1, dW1), (b1, db1), (W2, dW2), (b2, db2)):
            P -= lr * G
        if step % 100 == 0 or step == steps - 1:
            log_metric("train loss", step, loss_of(probs, yb))
            log_metric("held-out loss", step, loss_of(forward(Xva)[2], Yva))
    val_loss = loss_of(forward(Xva)[2], Yva)
    print(f"trained {steps} steps in {time.time() - t0:.1f} s")
    print(f"after training  (val loss {val_loss:.3f}, bigram was 2.178):")
    print(" ", repr(sample(180)))
`,
      check: `assert grad_ok, "Fix dlogits_of(probs, Y): subtract 1 at the true character in each row (d[np.arange(len(Y)), Y] -= 1) and divide by len(Y)."
assert val_loss < 2.0, f"Held-out loss after training should beat the bigram baseline (2.178) and fall below 2.0, got {val_loss:.3f}."
print(f"Correct: gradient check passed and your trained MLP reached held-out loss {val_loss:.3f}.")`,
    },
    {
      type: 'ai',
      title: 'What this tiny model can — and cannot — do',
      html: `
<p>Be honest about what just happened. With only 4,084 parameters trained on 1,994 bytes of text, your model genuinely learned English letter combinations, word boundaries, and short words from the story — and beat both uniform guessing (3.332) and the bigram table (2.178) on held-out text.</p>
<p>It also has strict limits compared with a real LLM:</p>
<ul>
  <li><b>Tiny memory window</b>: it only sees the last <b>3 characters</b>, so it cannot track a subject across a sentence or answer questions.</li>
  <li><b>Tiny dataset</b>: 2 KB of sentences is millions of times smaller than real training corpora, so it quickly overfits if trained too long or made too wide.</li>
  <li><b>No attention</b>: real LLMs stack dozens of transformer blocks (lesson 8.3) over thousands of subword tokens, trained on GPUs with billions of parameters. Yet the training loop — forward pass, cross-entropy loss, backpropagation, gradient step — is the exact same loop you just ran in NumPy.</li>
</ul>`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'If a character-level model has vocabulary size <span class="m">V = 28</span> and guesses every character with equal probability <span class="m">1/28</span>, what is its cross-entropy loss?',
          options: ['0', '1/28 ≈ 0.036', 'ln(28) ≈ 3.332', '28'],
          answer: 2,
          why: 'Cross-entropy is −ln(p) = −ln(1/28) = ln(28) ≈ 3.332. Any useful model should get well below this uniform baseline.',
        },
        {
          q: 'Why do we add 1 to every entry of a bigram count table before dividing by the row sum?',
          options: ['To double the size of the training text', 'To prevent zero probabilities on unseen character pairs, which would make −ln(0) infinite', 'To make the model run faster', 'Because NumPy cannot divide integers'],
          answer: 1,
          why: 'If a pair appears in held-out text but never appeared in training, an unsmoothed count gives probability 0 and infinite cross-entropy loss.',
        },
        {
          q: 'Why do we hold out the last 10% of the text and never train on it?',
          options: ['To save memory in the browser', 'To measure whether the model generalizes to unseen text instead of only memorizing training pairs', 'Because the last 10% contains punctuation', 'To make the gradient check pass'],
          answer: 1,
          why: 'A model can push training loss very low by memorizing the training text. Held-out validation loss reveals whether it actually learned patterns that transfer to new text.',
        },
        {
          q: 'What is the main reason our tiny 3-character MLP cannot hold a coherent multi-sentence story?',
          options: ['NumPy uses 64-bit floats', 'It only looks at the last 3 characters at a time and has ~4,000 parameters trained on ~2 KB of text', 'Cross-entropy only works for bigrams', 'Gradient descent cannot train tanh layers'],
          answer: 1,
          why: 'With a 3-character context window, once a word finishes the model has no memory of what came earlier in the sentence. Longer context requires architectures like transformers (lesson 8.3) plus far more data and compute.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A language model predicts a probability distribution over the next token and is trained to minimize <b>cross-entropy loss</b>.</p>
<p>A <b>smoothed bigram table</b> gives a fast, honest baseline (held-out loss ≈ 2.18 vs uniform 3.33 on our 2 KB story).</p>
<p>A tiny <b>4,084-parameter MLP</b> trained with hand-written gradients beats the bigram baseline on held-out text and produces readable short words — using the exact same training loop that scales up to real LLMs.</p>
<p>Next: lesson 8.5 — moving from hand-written NumPy to <b>PyTorch and Google Colab</b> so you can train larger models on a GPU.</p>`,
    },
  ],
};
