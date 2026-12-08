/* Lesson 7.5 — Neural networks: neurons, layers, activations. All numbers verified in Python. */
export default {
  id: 'ml-7-5-neural-networks',
  title: 'Neural networks: neurons, layers, activations',
  minutes: 25,
  seo: {
    description: 'Understand neural networks from linear algebra: neurons as dot products, layers as matrix multiplications, why ReLU and tanh matter, and parameter counts.',
    teaches: ['Artificial neuron computation', 'Dense layers as matrix multiplication', 'Why non-linear activations are essential', 'Counting neural network parameters'],
  },
  summary: 'A neuron is just a dot product, a bias, and a non-linear bend. Put several neurons side by side and you get a matrix multiplication; stack layers with ReLU or tanh between them and the network can bend straight boundaries into any shape.',
  objectives: [
    'compute the output of a single ReLU neuron from its weights, bias and input',
    'write a whole neural layer as a matrix multiplication plus a bias vector',
    'explain why stacking linear layers without an activation collapses into one linear layer',
    'count the exact number of trainable parameters in a multi-layer network',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>One neuron = dot product + bias + activation</h2>
<p>In 7.4, logistic regression took a dot product <span class="m">w·x</span>, added a bias <span class="m">b</span>, and passed the score through a curve. That exact three-step unit is an artificial <b>neuron</b>:</p>`,
    },
    {
      type: 'math',
      formula: 'z = w·x + b &nbsp;&nbsp;→&nbsp;&nbsp; a = f(z)',
      caption: 'one artificial neuron',
      explain: [
        ['x', 'input vector'],
        ['w, b', 'the neuron’s weight vector and scalar bias'],
        ['z', 'the pre-activation (linear) score'],
        ['f', 'the <b>activation function</b> — a non-linear bend such as ReLU or tanh'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The most common activation in modern networks is <b>ReLU</b> (rectified linear unit): <span class="m">ReLU(z) = max(0, z)</span>. It leaves positive numbers untouched and sets negative numbers to 0. Another classic choice is <b>tanh(z)</b>, a smooth S-curve that outputs values between <span class="m">−1</span> and <span class="m">+1</span>.</p>
<p><b>Example.</b> Take input <span class="m">x = (2, −1)</span>:</p>
<ul>
  <li>Neuron 1 has <span class="m">w = (3, 4), b = −1</span>: <span class="m">z = 3·2 + 4·(−1) − 1 = 1</span>, so <span class="m">ReLU(1) = <b>1</b></span>.</li>
  <li>Neuron 2 has <span class="m">w = (−1, 3), b = 1</span>: <span class="m">z = (−1)·2 + 3·(−1) + 1 = −4</span>, so <span class="m">ReLU(−4) = <b>0</b></span>.</li>
</ul>`,
    },
    {
      type: 'practice',
      generator: 'relu-forward',
      count: 3,
      intro: 'Keep positive numbers as they are and turn every negative number into 0.',
    },
    {
      type: 'practice',
      generator: 'neuron-output',
      count: 3,
      intro: 'Compute the dot product w·x, add b, then apply ReLU.',
    },
    {
      type: 'text',
      html: `
<h2>One layer = a matrix multiplication</h2>
<p>Instead of computing neurons one by one, stack their weights into a matrix <span class="m">W</span> (from 3.2) and their biases into a vector <span class="m">b</span>. In NumPy, we usually store a batch of <span class="m">N</span> inputs as rows of an <span class="m">N × d_in</span> matrix <span class="m">X</span>, and store the layer weights as a <span class="m">d_in × d_out</span> matrix <span class="m">W</span> (each column is one neuron’s weight vector):</p>`,
    },
    {
      type: 'math',
      formula: 'H = f(X · W + b)',
      caption: 'a dense (fully connected) layer on a batch X',
      explain: [
        ['X', 'batch of N inputs, shape (N, d_in)'],
        ['W', 'weight matrix, shape (d_in, d_out)'],
        ['b', 'bias vector, shape (d_out,), added to every row by broadcasting (from 4.7)'],
        ['H', 'hidden layer outputs, shape (N, d_out)'],
      ],
    },
    {
      type: 'text',
      html: `
<p>A network made by chaining dense layers — input → one or more <b>hidden layers</b> → output — is called a <b>multi-layer perceptron (MLP)</b>. Every layer from size <span class="m">d_in</span> to <span class="m">d_out</span> has <span class="m">d_in · d_out</span> weights plus <span class="m">d_out</span> biases.</p>
<p><b>Example.</b> An MLP with sizes <span class="m">2 → 16 → 1</span> has <span class="m">2·16 + 16 = <b>48</b></span> parameters in layer 1 and <span class="m">16·1 + 1 = <b>17</b></span> parameters in layer 2, for <b>65</b> trainable parameters in total.</p>`,
    },
    {
      type: 'practice',
      generator: 'layer-param-count',
      count: 3,
      intro: 'For each layer d_in → d_out, count d_in × d_out weights plus d_out biases, then add across layers.',
    },
    {
      type: 'text',
      html: `
<h2>Why non-linear activations are mandatory</h2>
<p>What happens if you stack two layers <i>without</i> a non-linear activation between them? Suppose layer 1 multiplies by <span class="m">A</span> and layer 2 multiplies by <span class="m">B</span> (from 3.4):</p>
<p class="m">A = [[2, 1], [0, 3]], &nbsp; B = [[1, −1], [2, 1]] &nbsp;→&nbsp; B·(A·x) = (B·A)·x = [[2, −2], [4, 5]]·x</p>
<p>Two linear layers in a row collapse algebraically into <b>one single matrix</b> <span class="m">B·A</span>. Even a 100-layer network with no activation function can only draw a single straight decision boundary — no better than logistic regression.</p>
<p>Adding ReLU or tanh between layers breaks this collapse. Each hidden neuron draws its own bent hinge or ridge, and the next layer combines them into curved or closed boundaries. Try it on XOR and Circles below.</p>`,
    },
    {
      type: 'widget',
      name: 'classifier-playground',
      config: {
        dataset: 'xor',
        model: 'mlp',
        hidden: 4,
        activation: 'tanh',
        allowModel: true,
        allowDataset: true,
        lr: 0.4,
        height: 480,
        alt: 'Interactive classifier playground comparing logistic regression with a 1-hidden-layer MLP on XOR, Circles, Moons and Two blobs with adjustable hidden width and activation.',
      },
      caption: 'Press Run on XOR with the MLP (4 hidden neurons, tanh): it reaches 100% accuracy. Switch Model to Logistic and press Run to see why a straight line gets stuck near 51%. Then switch back to MLP, try ReLU vs tanh, and test Circles with 2 vs 4 vs 8 hidden neurons.',
    },
    {
      type: 'ai',
      html: `
<p>Inside every modern transformer block (Track 8), right after attention, sits a two-layer MLP: expand the vector width (often by 4×), apply a smooth ReLU-like activation, and project back down. Roughly two-thirds of the parameters of a large language model live inside these dense matrix-multiply + activation layers.</p>`,
    },
    {
      type: 'code',
      title: 'Solve XOR with a 2-layer ReLU forward pass',
      intro: `<p>Logistic regression cannot solve XOR because no single line separates <span class="m">(0, 0), (1, 1)</span> (label 0) from <span class="m">(0, 1), (1, 0)</span> (label 1). A 2-layer ReLU network with just 2 hidden neurons solves it exactly.</p>
<p><b>Task:</b> complete <span class="m">forward(X, W1, b1, W2, b2)</span> so it computes <span class="m">h = np.maximum(0, X @ W1 + b1)</span> and returns <span class="m">h @ W2 + b2</span>. Run it to see the exact outputs <span class="m">[0, 1, 1, 0]</span>.</p>`,
      code: `import numpy as np

X = np.array([
    [0.0, 0.0],
    [0.0, 1.0],
    [1.0, 0.0],
    [1.0, 1.0],
])
y = np.array([[0.0], [1.0], [1.0], [0.0]])

# Hand-crafted weights that solve XOR using 2 ReLU neurons
W1 = np.array([[1.0, 1.0],
               [1.0, 1.0]])
b1 = np.array([0.0, -1.0])
W2 = np.array([[1.0],
               [-2.0]])
b2 = np.array([0.0])

def forward(X, W1, b1, W2, b2):
    # TODO: compute h = np.maximum(0, X @ W1 + b1), then return h @ W2 + b2
    return np.zeros((len(X), 1))

out = forward(X, W1, b1, W2, b2)
print("Inputs X -> predicted vs true:")
for xi, oi, yi in zip(X, out.ravel(), y.ravel()):
    print(f"  {xi} -> pred = {oi:.1f}, true = {yi:.1f}")
show_matrix(np.maximum(0, X @ W1 + b1), "Hidden layer H")
`,
      check: `import numpy as _np
_out = forward(X, W1, b1, W2, b2)
assert _out.shape == (4, 1), f"Expected output shape (4, 1), got {_out.shape}."
assert _np.allclose(_out, y, atol=1e-9), f"Got {_out.ravel().tolist()}, expected [0, 1, 1, 0]. Compute h = np.maximum(0, X @ W1 + b1) and return h @ W2 + b2."
# also test on a fresh random batch so hard-coding fails
_rng = _np.random.default_rng(3)
_Xr = _rng.normal(size=(5, 2))
_ref = _np.maximum(0, _Xr @ W1 + b1) @ W2 + b2
assert _np.allclose(forward(_Xr, W1, b1, W2, b2), _ref, atol=1e-9), "Make sure forward() uses its arguments X, W1, b1, W2, b2."
print("Correct: your 2-layer ReLU forward pass solves XOR and passes a random-batch check.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'If you stack 5 dense layers with <b>no</b> non-linear activation function between them, what can the network represent?',
          options: [
            'Any curved decision boundary',
            'Only a single linear function (equivalent to 1 dense layer)',
            'Only probabilities between 0 and 1',
            'Quadratic curves up to degree 5',
          ],
          answer: 1,
          why: 'Multiplying matrices together (W₅·W₄·…·W₁) produces one matrix. Without a non-linearity between layers, extra depth adds zero expressive power.',
        },
        {
          q: 'A dense layer receives inputs of length 10 and outputs vectors of length 6 (with biases). What are the shapes of <span class="m">W</span> and <span class="m">b</span> for batch multiplication <span class="m">X @ W + b</span>?',
          options: [
            'W is (6, 10) and b is (10,)',
            'W is (10, 6) and b is (6,)',
            'W is (10, 10) and b is (6,)',
            'W is (6, 6) and b is (10,)',
          ],
          answer: 1,
          why: 'X has shape (N, 10), so X @ W produces shape (N, 6) only when W has shape (10, 6). Bias b has one number per output neuron: shape (6,).',
        },
        {
          q: 'How many trainable parameters are in a <span class="m">4 → 8 → 3</span> fully connected network (including biases)?',
          options: ['56', '67', '59', '35'],
          answer: 1,
          why: 'Layer 1 has 4×8 + 8 = 40 parameters. Layer 2 has 8×3 + 3 = 27 parameters. Total = 40 + 27 = 67.',
        },
        {
          q: 'What does <span class="m">ReLU(−5)</span> equal?',
          options: ['−5', '5', '0', '0.5'],
          answer: 2,
          why: 'ReLU(z) = max(0, z). Every negative input becomes 0.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Neuron:</b> <span class="m">a = f(w·x + b)</span> — dot product, bias, then non-linear activation (<span class="m">ReLU</span> or <span class="m">tanh</span>).</p>
<p><b>Layer:</b> <span class="m">H = f(X·W + b)</span> runs all neurons on a whole batch via matrix multiplication (3.4).</p>
<p><b>Why activations matter:</b> stacked linear layers collapse into one linear layer; non-linearities let MLPs bend boundaries to solve XOR and circles.</p>
<p><b>Parameter count:</b> <span class="m">d_in · d_out + d_out</span> per layer. Next: 7.6 — computing every gradient efficiently with backpropagation.</p>`,
    },
  ],
};
