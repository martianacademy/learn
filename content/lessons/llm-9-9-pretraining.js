/* Lesson 9.9 — Pretraining: next-token prediction at scale.
   Numbers: the tiny X-ray model's training record (assets/tiny-llm/model.json "training": 78 targets, 3 seeds, loss
   0.295406 / 0.295408 / 0.295463, best possible 0.295203, accuracy 68/78), its probabilities (js/llm engine run in
   node: after "<bos>" the 0.40, mars 0.20; after "<bos> the" earth 0.50, moon 0.25, sun 0.25; after "mars is a" red
   0.99954), the best possible loss and the bigram optimum 0.6445 recomputed in Python from the 10 sentences, and the
   Qwen2.5-0.5B-Instruct weight count 494,032,768 summed from the local model.safetensors header. */
export default {
  id: 'llm-9-9-pretraining',
  title: 'Pretraining: next-token prediction at scale',
  minutes: 20,
  seo: {
    description: 'How LLM pretraining works: every position is a training example, cross-entropy loss per token, perplexity, gradient descent and why scale matters.',
    teaches: ['Next-token prediction as the pretraining objective', 'Cross-entropy loss averaged over every position', 'Perplexity as e to the loss', 'Gradient descent on all weights of a transformer', 'Why data, parameters and compute matter'],
  },
  summary: 'An LLM learns from one simple game: read some text, guess the next token, see the right answer, adjust every weight a little. Here you see how one sentence becomes many training examples, how the loss and perplexity score the guesses, and how the tiny X-ray model was trained exactly this way.',
  objectives: [
    'turn a sentence into next-token training examples, one per position',
    'compute the loss of a prediction and the average loss over a text',
    'convert a loss into a perplexity and explain what the number means',
    'describe one training step and why bigger data, models and compute help',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>One sentence, many examples</h2>
<p>Your phone keyboard suggests the next word while you type. It learned that from text people wrote before. An LLM is trained on the same game, only far larger: <b>read text, guess the next token, compare with the real next token, adjust</b>. This first stage of training is called <b>pretraining</b>. Nobody labels anything by hand: the text itself is the answer key.</p>
<p>Take one sentence the tiny X-ray model was trained on. With the start token <span class="m">&lt;bos&gt;</span> and the end token <span class="m">&lt;eos&gt;</span> it is 8 tokens long, and it gives <b>7</b> examples, one per position:</p>
<table>
  <thead><tr><th>the model has read</th><th>it must predict</th></tr></thead>
  <tbody>
    <tr><td><span class="m">&lt;bos&gt;</span></td><td>mars</td></tr>
    <tr><td><span class="m">&lt;bos&gt; mars</span></td><td>is</td></tr>
    <tr><td><span class="m">&lt;bos&gt; mars is</span></td><td>a</td></tr>
    <tr><td><span class="m">&lt;bos&gt; mars is a</span></td><td>red</td></tr>
    <tr><td><span class="m">… red</span></td><td>planet</td></tr>
    <tr><td><span class="m">… planet</span></td><td>.</td></tr>
    <tr><td><span class="m">… .</span></td><td><span class="m">&lt;eos&gt;</span></td></tr>
  </tbody>
</table>
<p>You do not need 7 separate runs. The <b>causal mask</b> from lesson 9.4 makes position <span class="m">i</span> blind to everything after it, so one forward pass over the whole sentence produces all 7 predictions at once, each honest. That is why transformers train so efficiently on long texts.</p>
<p>The tiny model's 10 training sentences give <b>78</b> such targets in total. Real pretraining uses the same idea on enormous amounts of text.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>The score: loss per token</h2>
<p>At each position the model outputs a probability for every token in its vocabulary (lesson 9.7). We only look at one of them: the probability <span class="m">p</span> it gave the <b>correct</b> next token. The loss there is the cross-entropy from lesson 6.4, <span class="m">−ln p</span>.</p>
<ul>
  <li>After <span class="m">&lt;bos&gt; mars is a</span>, the trained tiny model gives <b>red</b> probability 0.9995, so the loss is <span class="m">−ln 0.9995 ≈ 0.0005</span>. Almost perfect.</li>
  <li>After just <span class="m">&lt;bos&gt;</span> it gives <b>the</b> probability 0.40, so if the real next word is “the” the loss is <span class="m">−ln 0.40 ≈ 0.92</span>.</li>
</ul>
<p>The training loss is the average over every position of every text:</p>`,
    },
    {
      type: 'math',
      formula: 'L = −(1/N) · Σ<sub>t</sub> ln p( token<sub>t+1</sub> | token<sub>1</sub> … token<sub>t</sub> )',
      caption: 'pretraining loss: average next-token cross-entropy',
      explain: [
        ['N', 'the number of positions (targets) in the data, e.g. 78 for the tiny model'],
        ['p( token<sub>t+1</sub> | … )', 'the probability the model gave the real next token, having seen only the tokens up to position t'],
        ['−ln p', '0 when p = 1; grows as p gets smaller (lesson 6.4)'],
        ['L', 'one number for the whole data set: lower is better'],
      ],
    },
    { type: 'practice', generator: 'llm-token-loss', count: 4, intro: 'Loss at one position = −ln(probability of the correct token). Average over positions for a sentence.' },
    {
      type: 'text',
      html: `
<h2>Why the loss never reaches 0</h2>
<p>Look at what the tiny model actually predicts after the start token. Of its 10 training sentences, 4 begin with “the”, 2 with “mars”, and one each with “phobos”, “deimos”, “jupiter” and “io”. The model has learned exactly those shares: the 0.40, mars 0.20, and 0.10 for each of the others.</p>
<p>That is not a weakness. When the data itself is uncertain, the prediction with the lowest average loss is the one that matches the real frequencies. No model can know which sentence comes next, so the best possible loss on these 78 targets is <b>0.2952</b>, not 0. For the same reason the best possible accuracy is <b>68 of 78</b>: at a fork like “the → earth / moon / sun”, the top guess is sometimes wrong.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'the earth', stage: 'probs', focus: true, height: 520, alt: 'The tiny transformer’s next-word probabilities after each word of “the earth”: after the start token it predicts the 40% and mars 20%; after “the” it predicts earth 50%, moon 25% and sun 25%.' },
      caption: 'The trained tiny model on the prompt “the earth”. Click the Word buttons: after &lt;bos&gt; it predicts the 40%, mars 20%; after “the” it predicts earth 50%, moon 25%, sun 25%, which are the real shares in its training sentences. After “earth”, compare “is” and “goes”.',
    },
    {
      type: 'text',
      html: `
<h2>Perplexity: the loss as a number of choices</h2>
<p>A loss like 0.2954 is hard to picture. <b>Perplexity</b> turns it into something you can imagine: <span class="m">e</span> raised to the loss.</p>`,
    },
    {
      type: 'math',
      formula: 'perplexity = e<sup>L</sup>',
      explain: [
        ['L', 'the average loss (natural log), as above'],
        ['e<sup>L</sup>', 'undoes the ln: the model is as unsure as if it picked uniformly among this many tokens'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Three numbers from the tiny model's world, all computed from its 10 sentences:</p>
<ul>
  <li><b>Untrained, uniform guessing</b> over its 24 tokens: loss <span class="m">ln 24 ≈ 3.178</span>, perplexity <b>24</b>.</li>
  <li><b>Best possible model that sees only the previous word</b> (a bigram table): loss 0.6445, perplexity about <b>1.90</b>.</li>
  <li><b>The trained tiny transformer</b>, which sees the whole prefix: loss 0.2954, perplexity about <b>1.34</b>, right next to the best possible 0.2952.</li>
</ul>
<p>The drop from 1.90 to 1.34 is the value of context: “the” at the start of a sentence and “the” after “around” are followed by different words, and only a model that looks further back can tell them apart.</p>`,
    },
    { type: 'practice', generator: 'llm-perplexity', count: 3, intro: 'Perplexity = e^(average loss). A model that spreads its guess evenly over k tokens has perplexity k.' },
    {
      type: 'text',
      html: `
<h2>One training step, on every weight</h2>
<p>Training repeats one step thousands of times. Every piece of it is something you already built:</p>
<ol>
  <li><b>Forward pass</b> on a batch of texts: all predictions at once (lessons 9.1 to 9.7).</li>
  <li><b>Loss</b>: the average <span class="m">−ln p</span> over all positions.</li>
  <li><b>Backpropagation</b> (lesson 7.6): the chain rule gives the gradient of the loss with respect to <em>every</em> weight: embedding table, attention matrices, MLP, norms.</li>
  <li><b>Update</b> (lesson 5.4): move each weight a small step against its gradient, <span class="m">w ← w − η·g</span>.</li>
</ol>
<p>The tiny X-ray model was trained exactly like this: all 1,768 weights, 3,000 steps, with <b>Adam</b>, a common variant of gradient descent that adapts the step size for each weight. It was trained three times from different random starting weights (seeds 0, 1, 2). The final losses were 0.295406, 0.295408 and 0.295463 (mean 0.29543, n = 3), all within 0.0003 of the best possible 0.2952, and each run took about 4.5 seconds.</p>
<p>Be careful what this shows. The tiny model was scored on the same 10 sentences it trained on, so its low loss means it <b>memorised</b> them. Real pretraining also measures the loss on held-out text it never trained on (lesson 7.3), because that is what shows whether it learned patterns that carry over.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Why scale matters</h2>
<p>Nothing in the recipe changes for a real model. What changes is the size of three things:</p>
<ul>
  <li><b>Data</b>: more and more varied text means more patterns to learn and less memorising. Our tiny model saw 78 targets; real models are trained on many billions of tokens.</li>
  <li><b>Parameters</b>: more weights can store more patterns. Qwen2.5-0.5B, the smallest model in its family, has 494,032,768 weights (counted from its model file), about 279,000 times the tiny model's 1,768.</li>
  <li><b>Compute</b>: every token of training costs a forward and a backward pass through all those weights, so bigger models on more data need far more processor time.</li>
</ul>
<p>Researchers have measured that the held-out loss falls smoothly and predictably as these three grow together (Kaplan et al., 2020, “Scaling Laws for Neural Language Models”), and that for a fixed compute budget, model size and data should grow together rather than one alone (Hoffmann et al., 2022). This predictability is a main reason labs dare to spend so much on a single training run.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Everything a base model can do comes from this one objective. To lower its loss on real text, a model has to pick up grammar (which word forms fit), facts (what usually follows “The capital of France is”), and some reasoning patterns (what follows a worked step in a maths solution), because all of these make the next token more predictable.</p>
<p>The same objective also explains the limits. The model is rewarded for predicting likely text, not for being true or helpful. A pretrained model will happily continue a question with more questions, or continue a false statement fluently. Turning it into a helpful assistant needs more training, which is the next lesson.</p>`,
    },
    {
      type: 'code',
      title: 'Pretrain a tiny next-word model in NumPy',
      intro: `<p>This cell turns the tiny model's 10 sentences into 78 (previous word → next word) examples and trains a <b>bigram</b> model: a 24 × 24 table <span class="m">W</span> where row <span class="m">a</span> holds the logits for the word after <span class="m">a</span>. Softmax turns a row into probabilities. The gradient of softmax + cross-entropy is already written (you derived it in 8.4).</p>
<p><b>Task:</b> (1) make <span class="m">loss_of(P, targets)</span> return the average of <span class="m">−ln</span> of the probability each row gives its correct target (<span class="m">P[np.arange(len(targets)), targets]</span> picks those); (2) add the gradient-descent update <span class="m">W -= lr * dW</span>. Run it and watch the loss fall from 3.178 (perplexity 24) towards the bigram best, 0.6445.</p>`,
      code: `import numpy as np

sentences = [
    "mars is a red planet .", "phobos is a moon of mars .", "deimos is a small moon of mars .",
    "the moon goes around the earth .", "the earth is a blue planet .", "jupiter is a big planet .",
    "io is a moon of jupiter .", "the sun is a hot star .", "mars goes around the sun .",
    "the earth goes around the sun .",
]
vocab = ["<bos>", "<eos>", "mars", "is", "a", "red", "planet", ".", "phobos", "moon", "of", "deimos",
         "small", "the", "goes", "around", "earth", "blue", "jupiter", "big", "io", "sun", "hot", "star"]
V = len(vocab)
stoi = {w: i for i, w in enumerate(vocab)}

# every position is a training example: (previous token, next token)
prev, nxt = [], []
for s in sentences:
    ids = [stoi["<bos>"]] + [stoi[w] for w in s.split()] + [stoi["<eos>"]]
    prev += ids[:-1]
    nxt += ids[1:]
prev, nxt = np.array(prev), np.array(nxt)
N = len(nxt)

W = np.zeros((V, V))          # W[a] = logits for the token after a; all zeros = uniform guessing

def softmax_rows(Z):
    Z = Z - Z.max(axis=1, keepdims=True)
    E = np.exp(Z)
    return E / E.sum(axis=1, keepdims=True)

def loss_of(P, targets):
    # TODO 1: average of -ln(probability given to the correct next token)
    return 0.0

lr = 20.0
for step in range(301):
    P = softmax_rows(W[prev])                # (N, V): one prediction per position
    loss = loss_of(P, nxt)
    if step % 20 == 0:
        log_metric("loss", step, loss)
    dZ = P.copy()
    dZ[np.arange(N), nxt] -= 1               # softmax + cross-entropy gradient (lesson 8.4)
    dZ /= N
    dW = np.zeros_like(W)
    np.add.at(dW, prev, dZ)                  # each row of W collects the gradients of its positions
    # TODO 2: one gradient-descent step on every weight

loss = loss_of(softmax_rows(W[prev]), nxt)
print(f"{N} training examples, vocabulary {V}")
print(f"start: loss {np.log(V):.3f}, perplexity {V}")
print(f"end:   loss {loss:.3f}, perplexity {np.exp(loss):.2f}")
p_the = softmax_rows(W[[stoi["the"]]])[0]
top = np.argsort(-p_the)[:3]
print("after 'the':", ", ".join(f"{vocab[k]} {p_the[k]:.2f}" for k in top))
`,
      check: `import numpy as _np
_P = _np.array([[0.5, 0.25, 0.25], [0.1, 0.8, 0.1]])
_l = loss_of(_P, _np.array([0, 1]))
assert abs(_l - (-(_np.log(0.5) + _np.log(0.8)) / 2)) < 1e-9, f"loss_of() gave {_l} on a test case where the answer is {-(_np.log(0.5) + _np.log(0.8)) / 2:.4f}. Average -ln of P[np.arange(len(targets)), targets]."
_final = loss_of(softmax_rows(W[prev]), nxt)
assert _final < 0.70, f"After training the loss is {_final:.3f}; it should fall below 0.70. Did you add W -= lr * dW inside the loop?"
assert _final > 0.6444, "The loss went below the best possible bigram loss (0.6445), which cannot happen. Check your loss function."
print(f"Correct: loss fell from 3.178 to {_final:.3f} (perplexity {_np.exp(_final):.2f}); the bigram best is 0.6445.")`,
    },
    {
      type: 'text',
      html: `
<p>Look at the last line of the output: after “the”, the bigram gives about 0.43 to earth, 0.43 to sun and 0.14 to moon. It mixes up the sentence-starting “the” with the “the” after “around”, because it only sees one word back. The transformer, which sees the whole prefix, gets 0.50 / 0.25 / 0.25 at the start of a sentence. Same loss, same training loop; more context gives a lower loss.</p>`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'A training text is 101 tokens long. How many next-token predictions does one forward pass score?',
          options: ['1, only the last one', '100, one for every position that has a next token', '101 × 101', 'It depends on the batch size'],
          answer: 1,
          why: 'Every position except the last has a known next token, and the causal mask lets one forward pass make all those predictions at once, each without seeing the future.',
        },
        {
          q: 'After the start token the tiny model predicts “the” 40% and “mars” 20%. Why not 100% on one word?',
          options: ['Because 4 of its 10 training sentences start with “the” and 2 with “mars”: matching these shares gives the lowest average loss', 'It was not trained long enough', 'Softmax can never give 100%', 'The causal mask hides the first word'],
          answer: 0,
          why: 'When the data itself is uncertain, the loss-minimising prediction matches the real frequencies. Putting 100% on “the” would give infinite loss on the 6 sentences that start differently.',
        },
        {
          q: 'Model A has perplexity 8 on some held-out text and model B has perplexity 4. What does that mean?',
          options: ['B is twice as large', 'They have the same loss', 'A is better because its number is higher', 'B is, on average, as unsure as choosing among about 4 tokens, A among about 8: B predicts this text better'],
          answer: 3,
          why: 'Perplexity is e^(loss), so lower perplexity means lower loss. It reads as an effective number of choices per token.',
        },
        {
          q: 'The tiny model reaches loss 0.2954 on its 10 training sentences. What can you conclude?',
          options: ['It understands planets', 'It will predict new sentences equally well', 'It fits (has memorised) its training sentences almost as well as possible; this says nothing about new text', 'Its perplexity is 0.2954'],
          answer: 2,
          why: 'The loss was measured on the training data itself. Generalisation can only be measured on held-out text (lesson 7.3). Its perplexity is e^0.2954 ≈ 1.34.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Pretraining</b> = next-token prediction on huge amounts of text. Every position is an example, and the causal mask scores them all in one pass.</p>
<p><b>Loss</b> = average of <span class="m">−ln p(correct next token)</span>. When the data is uncertain, the best prediction matches the real frequencies, so the loss cannot reach 0.</p>
<p><b>Perplexity</b> = <span class="m">e<sup>loss</sup></span>: an effective number of choices per token (24 for uniform guessing in the tiny model, 1.34 after training).</p>
<p>Each step is forward → loss → backprop → update on every weight; scale (data, parameters, compute) is what turns this simple game into a capable model.</p>
<p>Next: 9.10 — how a base model that only continues text becomes a chat assistant.</p>`,
    },
  ],
};
