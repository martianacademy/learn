/* Lesson 9.5 — Many heads and the residual stream. Tiny-model numbers come from js/llm/tiny-transformer.js on the
   prompt "mars is a" (word "a", layer 1); Qwen2.5-0.5B-Instruct numbers from its config.json and safetensors header.
   Every number was recomputed with node / python (see the author's report). */
export default {
  id: 'llm-9-5-residual-stream',
  title: 'Many heads and the residual stream',
  minutes: 20,
  seo: {
    description: 'Multi-head attention and the residual stream explained with a real tiny transformer: merging heads, the output projection, x = x + attn(norm(x)) and RMSNorm.',
    teaches: ['Multi-head attention: concatenation and output projection', 'The residual stream as a shared running vector', 'Pre-norm transformer layers: x = x + attn(norm(x))', 'RMSNorm'],
  },
  summary: 'An LLM runs several attention heads side by side, glues their results together and mixes them with one more matrix. The result is <b>added</b> to a running vector for each token, the <b>residual stream</b>, which every layer reads and writes. RMSNorm keeps what each layer reads at a steady size.',
  objectives: [
    'explain why a model runs several attention heads in parallel and how their outputs are merged',
    'compute one entry of the merged output [o₁ | o₂] · W_o and see it as a sum of per-head parts',
    'describe the residual stream and the pre-norm update x = x + attn(norm(x))',
    'compute RMSNorm of a small vector by hand',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A shared notebook</h2>
<p>Picture a group project with one shared notebook per topic. Each person reads the notebook, thinks, and then writes a short note at the end. Nobody erases what is already there. After everyone has had a turn, the notebook holds the original text plus all the notes.</p>
<p>A transformer treats every token this way. Each token has one vector, its notebook. Every attention step and every MLP reads that vector and <b>adds</b> a note to it. In this lesson you will see the two pieces that make this work: many attention heads writing at once, and the running vector they write into.</p>
<p>In 9.4 you followed <b>one</b> attention head through the tiny model in the X-ray, from queries and keys to the weighted sum of values. Here we zoom out to what happens next.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Many heads, side by side</h2>
<p>One head produces one set of attention weights per token, so it can follow only one pattern at a time, for example "look at the previous word". A model gets more out of the same layer by running several <b>heads</b> in parallel. Each head has its own query weights, so each can look for something different.</p>
<p>The tiny model in the X-ray has 2 query heads. Each head works with vectors of 4 numbers, and 2 × 4 = 8, the model width. (Both heads share one key/value head: that is grouped-query attention, GQA, which matters for the KV cache in 9.8.)</p>
<p>Qwen2.5-0.5B, a real open model, has 14 query heads of 64 numbers each in every layer: 14 × 64 = 896, its model width. It shares 2 key/value heads among those 14.</p>
<p>In 8.3 you saw the recipe: after all heads have run, their outputs are placed side by side (<b>concatenated</b>) and multiplied by one more learned matrix, the <b>output projection</b> W_o. The result, called Δ ("delta", a change), is what attention adds to the token's vector.</p>`,
    },
    {
      type: 'math',
      formula: 'Δ = [o₁ | o₂] · W_o = o₁ · W_o<sup>(rows 1–4)</sup> + o₂ · W_o<sup>(rows 5–8)</sup>',
      caption: 'merging two heads (tiny model: 4 + 4 numbers in, 8 out)',
      explain: [
        ['o₁, o₂', 'the outputs of head 1 and head 2 for one token (4 numbers each in the tiny model)'],
        ['[o₁ | o₂]', 'the two outputs glued side by side into one row of 8 numbers'],
        ['W_o', 'the output projection, an 8 × 8 learned matrix'],
        ['right-hand side', 'the same product split in two: head 1 only meets the top 4 rows of W_o, head 2 only the bottom 4'],
      ],
    },
    {
      type: 'text',
      html: `
<p>The second form is worth a moment. Multiplying a glued row by a matrix is the same as letting each piece meet its own block of rows and adding the results. So each head writes its own message, and Δ is simply the sum of the messages.</p>
<p><b>A real example.</b> In the tiny model, for the word "a" in the prompt "mars is a", layer 1, the fourth number of head 1's part is 1.195 and of head 2's part is 0.790. Together: 1.195 + 0.790 = <b>1.985</b>, the fourth number of Δ. The widget below shows all 8 numbers.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'merge', focus: true, values: true, alt: 'Merge-heads stage of the LLM X-ray: for each word of “mars is a”, the parts written by head 1 and head 2 and their sum Δ_attn after the output projection.' },
      caption: 'Pick a word with the buttons at the top and switch between layer 1 and 2. Check that the “head 1” and “head 2” rows add up to Δ_attn, number by number.',
    },
    { type: 'practice', generator: 'llm-head-merge', count: 3, intro: 'Glue the two heads into one row, then take its dot product with one column of W_o. You can also add the two heads’ parts.' },
    {
      type: 'text',
      html: `
<h2>The residual stream</h2>
<p>Δ does not replace the token's vector. It is <b>added</b> to it. In 8.3 you met this as a residual connection. In a deep model it helps to picture it as one running vector per token that flows from the embedding at the bottom to the output head at the top. This running vector is called the <b>residual stream</b>.</p>
<p>Every layer does two reads and two writes. Attention reads the stream, computes Δ, and adds it. Then the MLP (lesson 9.6) reads the updated stream and adds its own Δ. In code, one layer is two lines:</p>`,
    },
    {
      type: 'math',
      formula: 'x ← x + attn(norm(x)) &nbsp;&nbsp; then &nbsp;&nbsp; x ← x + mlp(norm(x))',
      caption: 'one pre-norm transformer layer, for every token',
      explain: [
        ['x', 'the residual stream of one token: 8 numbers in the tiny model, 896 in Qwen2.5-0.5B'],
        ['norm(x)', 'a rescaled copy of x that the sublayer reads (RMSNorm, below); x itself is not changed by it'],
        ['attn(…), mlp(…)', 'what the sublayer wants to add: Δ_attn and Δ_mlp'],
        ['x ← x + …', 'add the note to the stream; the old content stays'],
      ],
    },
    {
      type: 'text',
      html: `
<p>For the word "a" in layer 1, the fourth number of the stream was −0.94 before attention. Attention added Δ₄ ≈ 1.98, so it became −0.94 + 1.98 = <b>1.04</b>. All the other numbers changed the same way: old value plus Δ.</p>
<p>Because every layer only adds, the stream keeps the same shape from bottom to top: 8 numbers in the tiny model, 896 in Qwen2.5-0.5B. That is what lets the same layer design be stacked 2 times (tiny model) or 24 times (Qwen2.5-0.5B). It also gives the gradient a direct path back through all the additions during training, as you saw in 8.3.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'layers', focus: true, values: true, alt: 'Residual-stream stage of the LLM X-ray: the vector of one word after the embedding and after each attention and MLP step of both layers, with the word the model would predict if it stopped there.' },
      caption: 'The residual stream of one word, row by row: embedding, after attention 1, after MLP 1, after attention 2, after MLP 2. Choose the word “a”: the table shows what the model would predict if it stopped early. Only the last row says “red”; the rows before it point at “a” or “&lt;eos&gt;”.',
    },
    {
      type: 'text',
      html: `
<h2>RMSNorm: read at a steady size</h2>
<p>As layers keep adding notes, the size of the stream can drift. For the word "a", its root mean square (defined below) was 0.74 when it entered layer 1 and 1.53 when it entered layer 2. A sublayer works best when its input always has about the same size. So before each sublayer reads the stream, the model makes a normalised copy. This is the "norm" in <span class="m">attn(norm(x))</span>, and because it comes <b>before</b> the sublayer, the design is called <b>pre-norm</b>.</p>
<p>Modern models such as Llama and Qwen use <b>RMSNorm</b> (root-mean-square norm). It is LayerNorm from 8.3 with two parts removed: it does not subtract the mean and has no shift β. It only divides by the typical size and multiplies by learned gains.</p>`,
    },
    {
      type: 'math',
      formula: 'rms = √( (x₁² + x₂² + … + x<sub>d</sub>²) / d + ε ) &nbsp;&nbsp;→&nbsp;&nbsp; n = (x / rms) ⊙ g',
      caption: 'RMSNorm of one token vector x with d numbers',
      explain: [
        ['x₁² + … + x<sub>d</sub>²', 'square every number of x and add them'],
        ['/ d', 'divide by how many numbers there are: the mean of the squares'],
        ['ε', 'a tiny constant (Qwen2.5 uses 0.000001) so we never divide by zero'],
        ['x / rms', 'every number divided by rms; the result has a root mean square of 1 and the same direction as x'],
        ['⊙ g', 'multiply number by number by the learned gains g (one per position)'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Worked example</b> (toy numbers, ε left out, gains all 1). Take <span class="m">x = (5, −1, 1, 3)</span>.</p>
<ol>
  <li>Squares: 25 + 1 + 1 + 9 = 36.</li>
  <li>Mean of the squares: 36 / 4 = 9.</li>
  <li>rms = √9 = <b>3</b>.</li>
  <li>Divide: <span class="m">n = (5/3, −1/3, 1/3, 1) ≈ (1.67, −0.33, 0.33, 1)</span>. Check: (25 + 1 + 1 + 9) / 9 / 4 = 1, so the root mean square of n is 1.</li>
</ol>
<p>With gains <span class="m">g = (1, 2, 1, 1)</span> the second number would become −2/3. The gains are learned: training decides which positions of the stream each sublayer should hear louder.</p>`,
    },
    { type: 'practice', generator: 'llm-rmsnorm-step', count: 3, intro: 'Square, average, square root: that is the rms. Then divide every entry by it (and multiply by the gains if there are any).' },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'norm', focus: true, alt: 'RMSNorm stage of the LLM X-ray: the size of each word vector before the norm, the learned gains and the normalised vectors.' },
      caption: 'RMSNorm in the real tiny model. Compare the bar lengths (the rms of each word) for layer 1 and layer 2, and tick “show numbers” to read the gains.',
    },
    {
      type: 'ai',
      html: `
<p>The residual stream is the main road through every modern LLM. In Qwen2.5-0.5B each token carries a stream of 896 numbers through 24 layers, and each layer adds two notes to it: one from 14 attention heads merged by W_o, one from the MLP. The output head at the end reads only the final stream.</p>
<p>Because every layer writes into the same stream, researchers can also read it in the middle. The table in the second widget above did exactly that: it applied the final norm and output head to the stream after each step. This is called the <b>logit lens</b>, and lesson 9.11 uses it on Qwen2.5-0.5B.</p>`,
    },
    {
      type: 'code',
      title: 'RMSNorm, merging heads and the residual add in NumPy',
      intro: `<p>Two small functions make one layer's bookkeeping: <span class="m">rmsnorm</span> (what a sublayer reads) and <span class="m">merge_heads</span> (what attention writes).</p>
<p><b>Task:</b> finish both functions. <span class="m">rmsnorm(x, g)</span> divides x by <span class="m">√(mean(x²) + eps)</span> and multiplies by g (use <span class="m">np.mean</span> and <span class="m">np.sqrt</span>). <span class="m">merge_heads(o1, o2, W_o)</span> glues the heads with <span class="m">np.concatenate([o1, o2])</span> and multiplies by W_o with <span class="m">@</span>. Expected: rmsnorm gives about [1.6667 −0.3333 0.3333 1.0] and delta is [1. 0. 1. −3.].</p>`,
      code: `import numpy as np

def rmsnorm(x, g, eps=1e-6):
    # TODO: divide x by its root mean square, then multiply by the gains g
    return x

def merge_heads(o1, o2, W_o):
    # TODO: glue the two head outputs side by side, then multiply by W_o
    return np.zeros(W_o.shape[1])

x = np.array([5.0, -1.0, 1.0, 3.0])          # one token's residual stream (toy numbers)
g = np.ones(4)                                # gains
print("rmsnorm(x):", np.round(rmsnorm(x, g), 4))

o1 = np.array([1.0, 2.0])                     # head 1 output
o2 = np.array([0.0, -1.0])                    # head 2 output
W_o = np.array([[1, 0, 2,  0],
                [0, 1, 0, -1],
                [1, 1, 0,  0],
                [0, 2, 1,  1]], dtype=float)
delta = merge_heads(o1, o2, W_o)
print("delta:", delta)
print("stream after the residual add:", x + delta)
`,
      check: `import numpy as _np
_r = rmsnorm(_np.array([5.0, -1.0, 1.0, 3.0]), _np.ones(4))
assert _np.allclose(_r, [5/3, -1/3, 1/3, 1.0], atol=1e-4), f"rmsnorm([5, -1, 1, 3]) should be about [1.6667, -0.3333, 0.3333, 1], got {_np.round(_r, 4)}. Divide x by sqrt(mean(x**2) + eps)."
_x = _np.array([0.3, -2.0, 1.1, 0.4, -0.7]); _g = _np.array([1.0, 0.5, 2.0, 1.0, 3.0])
_want = _x / _np.sqrt(_np.mean(_x * _x) + 1e-6) * _g
assert _np.allclose(rmsnorm(_x, _g), _want, atol=1e-6), "rmsnorm must also multiply by the gains g, number by number."
_W = _np.arange(16, dtype=float).reshape(4, 4) - 5
_a, _b = _np.array([2.0, -1.0]), _np.array([0.5, 3.0])
assert _np.allclose(merge_heads(_a, _b, _W), _a @ _W[:2] + _b @ _W[2:]), "merge_heads should equal concat(o1, o2) @ W_o, which is head 1 times the top rows plus head 2 times the bottom rows."
assert _np.allclose(merge_heads(o1, o2, W_o), [1, 0, 1, -3]), "For the example, delta should be [1, 0, 1, -3]."
print("Correct: rmsnorm and merge_heads match. The stream after the add is", x + merge_heads(o1, o2, W_o))`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why does a transformer layer run several attention heads instead of one?',
          options: ['Each head can learn to look for a different pattern, and their messages are added together', 'One head cannot handle more than one word', 'Several heads make the softmax faster', 'Each head predicts a different next word'],
          answer: 0,
          why: 'Every head has its own query weights and makes its own attention pattern. After merging with W_o, the result is the sum of what each head writes. No head predicts a word; only the output head at the very end does.',
        },
        {
          q: 'After attention computes Δ for a token, what happens to the token\'s vector x?',
          options: ['x is replaced by Δ', 'x is multiplied by Δ', 'x becomes x + Δ', 'x is normalised and Δ is thrown away'],
          answer: 2,
          why: 'The residual stream only ever adds: x ← x + Δ. The old content stays, which keeps the shape fixed and gives gradients a direct path through deep stacks.',
        },
        {
          q: 'What does RMSNorm do that LayerNorm (from 8.3) also does?',
          options: ['Subtracts the mean of the vector', 'Divides by a measure of the vector\'s size and multiplies by learned gains', 'Adds a learned shift β', 'Mixes information between different tokens'],
          answer: 1,
          why: 'Both divide by a size measure and apply learned gains. RMSNorm skips subtracting the mean and has no shift β. Neither norm mixes tokens: each token vector is normalised on its own.',
        },
        {
          q: 'In a pre-norm layer, <span class="m">x ← x + attn(norm(x))</span>. Which vector is normalised?',
          options: ['The final output of the model only', 'The stream itself, permanently', 'Δ, after attention', 'A copy of the stream, just before attention reads it'],
          answer: 3,
          why: 'Pre-norm means the norm comes before the sublayer and only shapes what the sublayer reads. The stream x keeps its unnormalised values, and Δ is added to it.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Many heads</b> run in parallel. Their outputs are concatenated and multiplied by <span class="m">W_o</span>; the result Δ is the sum of each head's part.</p>
<p><b>The residual stream</b> is one running vector per token. Every layer adds two notes to it: <span class="m">x ← x + attn(norm(x))</span>, then <span class="m">x ← x + mlp(norm(x))</span>.</p>
<p><b>RMSNorm</b> divides a copy of the stream by its root mean square and multiplies by learned gains, so each sublayer reads a vector of steady size.</p>
<p>Next: 9.6, the MLP, the second note every layer writes. See every stage in the full <a href="../../llm-xray/">LLM X-ray</a>.</p>`,
    },
  ],
};
