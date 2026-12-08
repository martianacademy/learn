/* Lesson 8.5 — Next steps: PyTorch and Colab. PyTorch snippet verified locally with PyTorch 2.10.0; shown read-only because PyTorch does not run in the browser. */
const PYTORCH_SNIPPET = `import torch
import torch.nn as nn
import torch.nn.functional as F

# Same tiny 3-character MLP from lesson 8.4 — now in PyTorch
class TinyCharLM(nn.Module):
    def __init__(self, vocab_size, ctx=3, emb_dim=10, hidden=64):
        super().__init__()
        self.emb = nn.Embedding(vocab_size, emb_dim)     # was C[X]
        self.fc1 = nn.Linear(ctx * emb_dim, hidden)      # was emb @ W1 + b1
        self.fc2 = nn.Linear(hidden, vocab_size)         # was h @ W2 + b2

    def forward(self, x):
        e = self.emb(x).reshape(x.size(0), -1)           # (B, ctx * emb_dim)
        h = torch.tanh(self.fc1(e))                      # (B, hidden)
        return self.fc2(h)                               # raw logits (B, vocab_size)

# Example training loop (assuming Xtr, Ytr are integer tensors on device)
device = "cuda" if torch.cuda.is_available() else "cpu"
model = TinyCharLM(vocab_size=28).to(device)
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-2)

for step in range(2500):
    idx = torch.randint(0, len(Xtr), (64,), device=device)
    logits = model(Xtr[idx])
    loss = F.cross_entropy(logits, Ytr[idx])             # softmax + cross-entropy

    optimizer.zero_grad()                                # clear old gradients
    loss.backward()                                      # autograd computes all dW, db, dC
    optimizer.step()                                     # updates every parameter`;

export default {
  id: 'ai-8-5-next-steps',
  title: 'Next steps: PyTorch and Colab',
  minutes: 10,
  seo: {
    description: 'Map your NumPy language model to PyTorch tensors, autograd, nn.Linear and optimizers, run it on a free GPU in Google Colab, and see what to learn next.',
    teaches: ['Mapping NumPy concepts to PyTorch', 'Autograd, nn.Linear, nn.Embedding and optimizers', 'Running PyTorch on a GPU in Google Colab', 'Next topics after building a tiny language model'],
  },
  summary: 'You now understand every matrix multiply, softmax, gradient, and training step from scratch in NumPy. Here is how those exact pieces map to PyTorch, how to run them on a free GPU in Google Colab, and where to go next.',
  objectives: [
    'map each piece of your NumPy training loop to its PyTorch equivalent',
    'explain what autograd replaces — and why writing backprop by hand first still mattered',
    'know how to run a PyTorch notebook on a GPU in Google Colab',
    'choose a concrete next project to build on top of this course',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Everything you built already exists in PyTorch</h2>
<p>In lessons 7.6 through 8.4 you wrote forward passes, cross-entropy gradients, and parameter updates by hand in NumPy. Real ML projects use a framework such as <b>PyTorch</b> so you do not have to derive gradients manually for every new layer — and so the exact same code can run on a <b>GPU</b> (thousands of matrix operations in parallel).</p>
<p>Nothing about the math changes. Every PyTorch line corresponds directly to something you already built:</p>
<table>
  <thead>
    <tr><th>What you built in NumPy</th><th>PyTorch equivalent</th><th>Role</th></tr>
  </thead>
  <tbody>
    <tr><td><code>np.array(...)</code></td><td><code>torch.tensor(...)</code></td><td>N-dimensional array; can live on CPU or GPU</td></tr>
    <tr><td><code>C[xb]</code></td><td><code>nn.Embedding(V, E)</code></td><td>Learnable lookup table of shape V × E</td></tr>
    <tr><td><code>x @ W + b</code></td><td><code>nn.Linear(in_f, out_f)</code></td><td>Matrix multiply plus bias vector</td></tr>
    <tr><td><code>layernorm(...)</code></td><td><code>nn.LayerNorm(d)</code></td><td>Mean/variance normalization with γ and β</td></tr>
    <tr><td><code>softmax + −ln(p)</code></td><td><code>F.cross_entropy(logits, y)</code></td><td>Numerically stable softmax + cross-entropy</td></tr>
    <tr><td>hand-written <code>dW1, dW2, dC</code></td><td><code>loss.backward()</code></td><td><b>Autograd</b>: automatic chain rule on the computation graph</td></tr>
    <tr><td><code>P -= lr * G</code></td><td><code>optimizer.step()</code></td><td>Updates parameters (e.g. SGD or AdamW)</td></tr>
  </tbody>
</table>`,
    },
    {
      type: 'text',
      html: `
<h2>Lesson 8.4’s model rewritten in PyTorch</h2>
<p>Below is the exact same 4,084-parameter character-level MLP from lesson 8.4, written in PyTorch. <b>This code is read-only and does not run inside this page</b>: PyTorch is a native C++/CUDA library and does not run in browser Python (Pyodide). Copy it into a local Python environment or Google Colab to run it.</p>
<div class="mal-cc cc-static">
  <div class="mal-cc-head">
    <span class="mal-cc-title">TinyCharLM in PyTorch (read-only — copy to Colab or local Python)</span>
    <span class="mal-cc-tag">PyTorch · not runnable in browser</span>
  </div>
  <pre class="mal-cc-code"><code>${PYTORCH_SNIPPET.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>
</div>
<p>Notice three things that match what you already learned:</p>
<ul>
  <li><code>forward()</code> returns raw <b>logits</b>, not softmax probabilities, because <code>F.cross_entropy</code> combines log-softmax and cross-entropy in one numerically stable step.</li>
  <li><code>optimizer.zero_grad()</code> comes before <code>loss.backward()</code> because PyTorch <em>adds</em> new gradients into <code>.grad</code> by default rather than overwriting them.</li>
  <li>Moving the model and batch tensors with <code>.to(device)</code> is the only change needed to run on a GPU instead of a CPU.</li>
</ul>`,
    },
    {
      type: 'text',
      html: `
<h2>How to run PyTorch for free in Google Colab</h2>
<p>If your laptop does not have an NVIDIA GPU, you can run PyTorch notebooks in a browser tab on <b>Google Colab</b> (a hosted Jupyter notebook service with free limited GPU sessions):</p>
<ol>
  <li>Open <a href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer">colab.research.google.com</a> and sign in with a Google account.</li>
  <li>Click <b>New notebook</b>. PyTorch is already pre-installed in Colab.</li>
  <li>To enable a GPU, open <b>Runtime → Change runtime type → Hardware accelerator → T4 GPU</b> and save.</li>
  <li>Verify the GPU in the first cell with <code>import torch; print(torch.cuda.is_available())</code>, then paste your dataset and the <code>TinyCharLM</code> script above.</li>
</ol>
<p>For official documentation and beginner walkthroughs, start with the official PyTorch website at <a href="https://pytorch.org/" target="_blank" rel="noopener noreferrer">pytorch.org</a> and its tutorials at <a href="https://pytorch.org/tutorials/" target="_blank" rel="noopener noreferrer">pytorch.org/tutorials</a>.</p>`,
    },
    {
      type: 'ai',
      title: 'What to build next',
      html: `
<p>You have finished the full path from straight lines and vectors all the way to training a working language model from scratch. Four concrete next steps build directly on what you now know:</p>
<ul>
  <li><b>Train a multi-block character transformer in PyTorch</b>: combine your transformer block (lesson 8.3) with the training loop (lesson 8.4) on a larger public-domain text (a few megabytes) on a Colab GPU.</li>
  <li><b>Subword tokenization (BPE)</b>: learn how real models merge frequent character pairs into a vocabulary of 32,000+ subwords so sequences are much shorter.</li>
  <li><b>Evaluation and overfitting checks</b>: always track held-out perplexity, check for data leakage, and compare against simple baselines.</li>
  <li><b>Fine-tuning small open-weight models</b>: once you understand every layer inside a transformer, reading how techniques like LoRA (low-rank updates to weight matrices, connecting straight back to SVD in lesson 4.5) work becomes straightforward.</li>
</ul>`,
    },
    {
      type: 'practice',
      generator: 'layer-param-count',
      count: 3,
      title: 'Quick review: layer parameter counts',
      intro: 'Every nn.Linear, nn.Embedding, and attention layer in PyTorch holds the exact parameter count you calculate here.',
    },
    {
      type: 'practice',
      generator: 'attention-score',
      count: 3,
      title: 'Quick review: scaled attention scores',
      intro: 'A quick check on the dot product and √d scaling inside every transformer head.',
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why can the PyTorch snippet in this lesson not run inside this website’s Python cells?',
          options: ['PyTorch only works in JavaScript', 'This site runs NumPy in browser Pyodide, while PyTorch is a native C++/CUDA library that needs local Python or a cloud notebook like Colab', 'PyTorch cannot train character-level models', 'PyTorch requires at least 1 million parameters'],
          answer: 1,
          why: 'Pyodide compiles Python and pure/WASM scientific libraries like NumPy for the browser, but native C++/CUDA PyTorch binaries do not run inside the browser sandbox.',
        },
        {
          q: 'In the PyTorch training loop, what does <span class="m">loss.backward()</span> replace from lesson 8.4?',
          options: ['The forward pass through the embedding table', 'All the hand-written backpropagation lines computing dW2, db2, dW1, db1, and dC', 'Splitting the text into train and validation sets', 'Sampling characters from the trained model'],
          answer: 1,
          why: 'PyTorch autograd records the computation graph during the forward pass and automatically applies the chain rule in loss.backward() to populate .grad on every parameter.',
        },
        {
          q: 'Why does <span class="m">TinyCharLM.forward()</span> return raw logits instead of calling softmax first?',
          options: ['PyTorch does not have a softmax function', 'F.cross_entropy expects raw logits and combines log-softmax + cross-entropy in one numerically stable step', 'Softmax only works on CPUs', 'Logits are always positive'],
          answer: 1,
          why: 'Passing probabilities into F.cross_entropy would apply softmax twice. F.cross_entropy takes raw logits directly and computes log-softmax stably internally.',
        },
        {
          q: 'Why must you call <span class="m">optimizer.zero_grad()</span> before <span class="m">loss.backward()</span> on each step?',
          options: ['To reset all model weights to zero', 'Because PyTorch accumulates (adds) gradients into .grad instead of overwriting them', 'To move the model onto the GPU', 'To turn off dropout'],
          answer: 1,
          why: 'If you forget zero_grad(), gradients from previous batches keep adding onto .grad, causing incorrect parameter updates.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>Every concept from this course maps 1-to-1 to PyTorch: <code>torch.Tensor</code>, <code>nn.Embedding</code>, <code>nn.Linear</code>, <code>nn.LayerNorm</code>, <code>F.cross_entropy</code>, <code>loss.backward()</code> (autograd), and <code>torch.optim</code>.</p>
<p>PyTorch does not run in the browser; run it locally or on a free GPU notebook at <a href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer">colab.research.google.com</a>, with official guides at <a href="https://pytorch.org/" target="_blank" rel="noopener noreferrer">pytorch.org</a>.</p>
<p>You have reached the end of Track 8 — Modern AI. Use the Practice hub whenever you want to keep any skill sharp.</p>`,
    },
  ],
};
