/* Lesson 9.11 — Looking inside: logit lens and attention patterns.
   Real numbers: Qwen2.5-0.5B-Instruct logit lens from assets/llm-data/logit-lens.json (read with Python: " Paris" rank
   4,411 at the embedding, 382 after layer 20, 66 after layer 21, top guess from layer 22 on with 27.59% / 33.72% /
   30.22% after layers 22 / 23 / 24; "巴黎" 19.38% second at layer 22; " oxygen" first top at layer 21, " five" and
   " small" at layer 20). Tiny model numbers: js/llm engine run in node on "io is a moon of" and "phobos is a moon of"
   (lens after each step; layer-2 head-1 weights of "of": <bos> 0.614, io 0.271, is 0.066, a 0.001, moon 0.034,
   of 0.013). The NumPy cell uses made-up toy numbers, labelled as such. */
export default {
  id: 'llm-9-11-inside',
  title: 'Looking inside: logit lens and attention patterns',
  minutes: 20,
  seo: {
    description: 'Use the logit lens to watch a real LLM’s next-token guess form layer by layer, read attention patterns, and learn the limits of these interpretability tools.',
    teaches: ['The logit lens: final norm and unembedding applied to a middle layer', 'How a real model’s prediction forms across 24 layers', 'Reading attention patterns of individual heads', 'Limits of the logit lens and of attention weights as explanations'],
  },
  summary: 'You can stop a transformer halfway and ask what it would say if it had to answer now. That trick, the logit lens, shows the answer “Paris” forming in the last few layers of a real model. Attention patterns show which earlier words each word reads. Both are useful views, and both can mislead if you over-read them.',
  objectives: [
    'explain the logit lens as final norm + unembedding applied to a middle layer’s residual vector',
    'read a real model’s layer-by-layer guesses and say where the answer appears',
    'read an attention pattern and connect it to what the model predicts',
    'state the limits of both tools',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Reading the notebook before the end</h2>
<p>A teacher learns more from a student’s rough work than from the final answer alone. In lesson 9.5 you saw that each word’s vector is a shared notebook, the <b>residual stream</b>: every layer reads it and adds a note. Normally only the final version is turned into a prediction. What if we read the notebook after layer 10, or layer 20?</p>
<p>The <b>logit lens</b> does exactly that. Take a word’s residual vector after some middle layer and push it through the model’s <em>last</em> steps right away: the final RMSNorm, then the output head (the unembedding, which in these models is the embedding table itself, lesson 9.7), then softmax. The result answers: “if the model had to predict now, what would it say?” The idea was first shared in 2020 in a blog post by the researcher who writes as nostalgebraist.</p>`,
    },
    {
      type: 'math',
      formula: 'lens<sub>ℓ</sub> = softmax( E · ( RMSNorm(x<sub>ℓ</sub>) ⊙ g<sub>f</sub> ) )',
      caption: 'the logit lens at layer ℓ',
      explain: [
        ['x<sub>ℓ</sub>', 'the residual vector of one word after layer ℓ (ℓ = 0 is the embedding itself)'],
        ['RMSNorm(…) ⊙ g<sub>f</sub>', 'the model’s final norm with its learned gains g<sub>f</sub>: rescale, then multiply entry by entry'],
        ['E · h', 'one dot product per vocabulary word: the logits (tied output head)'],
        ['softmax', 'turns the logits into probabilities for the next token'],
      ],
    },
    {
      type: 'text',
      html: `
<h2>The lens on the tiny model</h2>
<p>Start small. The tiny X-ray model completes “io is a moon of” with <b>jupiter</b> but “phobos is a moon of” with <b>mars</b>. The last word is “of” in both, so the answer must travel from the first word to the last position somewhere inside. The lens shows where.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'io is a moon of', stage: 'layers', focus: true, height: 560, alt: 'Logit lens on the tiny transformer for “io is a moon of”: the guess at the last word is “of” after the embedding and the first attention, “mars” (43%) after the first MLP, and “jupiter” after the second attention (85%) and the second MLP.' },
      caption: 'Look at the table “If the model stopped here”. For the word “of”: the embedding and the first attention say “of” itself, after MLP 1 the guess is mars (43%), and after attention 2 it switches to jupiter (85%). Click the word “io” to see that its own row looks very different.',
    },
    {
      type: 'text',
      html: `
<p>Two lessons from this small table:</p>
<ul>
  <li><b>Early rows echo the input.</b> At the embedding the top guess is the word itself (“of”), because the output head is the embedding table, and a vector is most similar to itself. That is not a wrong prediction; the vector simply has not been turned into a prediction yet.</li>
  <li><b>The answer arrives at one step.</b> Up to the first MLP the model leans towards “mars”, the most common answer after “moon of” in its training sentences. Only the second attention layer switches the guess to “jupiter”. For “phobos is a moon of” the lens says “mars” already after MLP 1 (96.5%) and keeps it.</li>
</ul>`,
    },
    { type: 'practice', generator: 'llm-logit-lens', count: 3, intro: 'Normalise x by its rms (gains are 1 here), then a dot product with each word’s row. The norm never changes which word is on top.' },
    {
      type: 'text',
      html: `
<h2>The lens on a real model: where does “Paris” appear?</h2>
<p>Now a real LLM: Qwen2.5-0.5B-Instruct, with 24 layers and a vocabulary of 151,936 tokens. The data below was computed offline by running the model on four prompts and applying the lens after the embedding and after each of the 24 layers. For “The capital of France is”, the full model’s answer is “ Paris” (30.2%).</p>`,
    },
    {
      type: 'widget', name: 'logit-lens',
      config: { prompt: 'The capital of France is', height: 560, alt: 'Logit lens heatmap of Qwen2.5-0.5B-Instruct for “The capital of France is”: the top next-token guess at every layer and position. “ Paris” first becomes the top guess at layer 22 of 24.' },
      caption: 'Press “Play from the embedding” or drag the layer slider. Watch the bar chart of “ Paris”: rank 4,411 at the embedding, still rank 382 after layer 20, rank 66 after layer 21, then the top guess from layer 22 on (27.6%). Then try the other three prompts.',
    },
    {
      type: 'text',
      html: `
<p>What the real data shows:</p>
<ul>
  <li><b>Late arrival.</b> “ Paris” becomes the top guess only at layer 22 of 24. The other prompts are similar: “ oxygen” (after “Water is made of hydrogen and”) first leads at layer 21, “ five” (after “One, two, three, four,”) and “ small” (after “The opposite of hot is cold. The opposite of big is”) at layer 20.</li>
  <li><b>The middle looks like noise.</b> In layers 1 to 15 the top guesses at the last position are code fragments and pieces of words from other languages. That does not mean the model is confused; those vectors are not yet in a form the output head can read.</li>
  <li><b>Interesting runners-up.</b> At layer 22 the second guess is “巴黎”, the Chinese word for Paris (19.4%): Qwen was trained on a lot of Chinese text. In most of layers 16 to 21 the top guesses are blank-line tokens such as “ ____”, as if the model first read the prompt as a fill-in-the-blank exercise.</li>
  <li><b>Not always rising.</b> The probability of “ Paris” is 33.7% after layer 23 but 30.2% after the last layer. The final layer can lower the confidence a little.</li>
</ul>`,
    },
    {
      type: 'text',
      html: `
<h2>Attention patterns: who reads whom</h2>
<p>The lens says <em>when</em> the answer appears. Attention weights hint at <em>where it came from</em>. In lesson 9.4 you computed one head’s weights: row <span class="m">i</span> says how much word <span class="m">i</span> reads from each earlier word. Plotting the whole table gives an <b>attention pattern</b>.</p>
<p>In the tiny model the guess switched to “jupiter” at layer 2’s attention, so look at layer 2. Head 1 at the word “of” puts 61% of its weight on <span class="m">&lt;bos&gt;</span> and <b>27% on “io”</b>, the word that decides the answer. The other words get 7% or less.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'io is a moon of', stage: 'attention', focus: true, layer: 2, head: 1, height: 560, alt: 'Attention weights of layer 2, head 1 of the tiny transformer on “io is a moon of”: the word “of” puts 61% of its weight on the start token and 27% on “io”.' },
      caption: 'Layer 2, head 1, row “of”: 0.61 on &lt;bos&gt; and 0.27 on io. Switch to head 2 (it puts 0.41 on “is”) and to layer 1 to compare. Click other words to see their rows.',
    },
    {
      type: 'text',
      html: `
<p>Two habits you will meet in real models too:</p>
<ul>
  <li><b>Parking on the first token.</b> Many heads put a large share of weight on the first token even when it carries no meaning. One explanation: a head that has nothing useful to read must still spend its weights somewhere, because softmax always adds up to 1. Researchers call this an <b>attention sink</b>.</li>
  <li><b>Specialised heads.</b> Some heads mostly read the previous word; others find an earlier copy of the current word and read what came after it, which helps continue repeated patterns. With many heads per layer (14 in each layer of Qwen2.5-0.5B), different heads take different jobs.</li>
</ul>`,
    },
    { type: 'practice', generator: 'attention-softmax', count: 3, intro: 'A reminder from 8.2: an attention pattern row is a softmax of scores. Mask the future, exponentiate, divide by the sum.' },
    {
      type: 'text',
      html: `
<h2>Honest limits</h2>
<p>Both tools are views, not explanations. Keep these limits in mind:</p>
<ul>
  <li><b>The lens is a rough view.</b> The final norm and output head were trained to read only the <em>last</em> layer. Middle layers were never trained to be read that way, so their lens output can look wrong while the vector still carries the right information in a different form. Early layers are not “wrong”; they are not yet in output space. Improved versions, such as the <b>tuned lens</b> (Belrose et al., 2023), learn a small correction for each layer before reading it.</li>
  <li><b>Weight is not influence.</b> A head can put a big weight on a word whose value vector is small or ignored later, and a small weight can matter a lot. The 27% on “io” makes that head a natural suspect, but it does not prove the head carries the answer.</li>
  <li><b>Testing needs an intervention.</b> To check a suspicion, researchers change the model and measure: switch the head off (<b>ablation</b>) or swap its output with the one from another prompt, and see whether the answer changes. We have not run that test here, so the claim stays a hypothesis.</li>
</ul>`,
    },
    {
      type: 'ai',
      html: `
<p>This is the starting point of <b>interpretability</b> research: understanding what happens inside a trained network instead of treating it as a black box. Tools like these are used to find which layers store a fact, to spot when a model is about to produce an unsafe answer, and to check that a fine-tuned model works the way its builders believe.</p>
<p>The habits you practised here are the important part: look at real numbers, form a hypothesis (“head 1 of layer 2 moves the moon’s name”), and only call it confirmed after an experiment that could have shown it wrong.</p>`,
    },
    {
      type: 'code',
      title: 'Write a logit lens in NumPy',
      intro: `<p>A toy model (made-up numbers chosen for this exercise) has a 5-word vocabulary and vectors of 4 numbers. You get the unembedding rows <span class="m">E</span>, the final norm gains <span class="m">g</span>, and the residual vector of the last word after the embedding and after each of 3 layers.</p>
<p><b>Task:</b> complete <span class="m">lens(x)</span>: compute <span class="m">rms = √(mean(x²) + eps)</span>, then <span class="m">h = x / rms * g</span>, then the logits <span class="m">E @ h</span>, then softmax. Run it: the top guess should move from “of” to “mars” to “jupiter”, the same story as the tiny model.</p>`,
      code: `import numpy as np

words = ["mars", "jupiter", "moon", "of", "the"]
E = np.array([              # unembedding rows (toy numbers)
    [ 1.0,  0.2,  0.0,  0.1],   # mars
    [ 0.1,  1.0,  0.1,  0.0],   # jupiter
    [ 0.0,  0.1,  1.0,  0.2],   # moon
    [ 0.2,  0.0,  0.1,  1.0],   # of
    [-0.5, -0.5,  0.3,  0.3],   # the
])
g = np.array([2.0, 2.0, 2.0, 2.0])    # final RMSNorm gains

# residual vector of the last word ("of") after the embedding and after each layer (toy numbers)
residuals = {
    "embedding": np.array([0.2, 0.0, 0.1, 1.0]),
    "layer 1":   np.array([0.6, 0.1, 0.2, 1.1]),
    "layer 2":   np.array([1.5, 0.6, 0.1, 0.9]),
    "layer 3":   np.array([1.0, 2.2, 0.2, 0.6]),
}

def lens(x, eps=1e-5):
    # TODO: final RMSNorm (x / rms * g), then logits = E @ h, then softmax -> probabilities
    return np.ones(len(words)) / len(words)

for name, x in residuals.items():
    p = lens(x)
    k = int(np.argmax(p))
    print(f"{name:10s} top guess: {words[k]:8s} {p[k]:.2f}")
`,
      check: `import numpy as _np
def _ref(x):
    h = x / _np.sqrt(_np.mean(x ** 2) + 1e-5) * g
    z = E @ h
    p = _np.exp(z - z.max())
    return p / p.sum()
for _name, _x in residuals.items():
    _p = _np.asarray(lens(_x), dtype=float)
    assert _p.shape == (len(words),), f"lens(x) should return {len(words)} probabilities, one per word, got shape {_p.shape}."
    assert abs(_p.sum() - 1) < 1e-6, "The probabilities should add up to 1 (finish with a softmax)."
    assert _np.allclose(_p, _ref(_x), atol=1e-4), f"At {_name} the probabilities are not right yet. Steps: rms = sqrt(mean(x**2) + eps), h = x / rms * g, z = E @ h, then softmax."
_y = _np.array([-0.3, 0.8, 1.7, -0.2])
assert _np.allclose(_np.asarray(lens(_y), dtype=float), _ref(_y), atol=1e-4), "Your lens works for the given vectors but not for a new one: do not hard-code."
print("Correct: your logit lens reads every layer. The guess moves from 'of' to 'mars' to 'jupiter'.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What exactly does the logit lens do at layer ℓ?',
          options: ['It retrains the output head for layer ℓ', 'It applies the model’s final norm and output head to the residual vector after layer ℓ and reads the softmax', 'It removes layer ℓ and runs the model again', 'It averages the attention weights of layer ℓ'],
          answer: 1,
          why: 'Nothing is trained or removed: the existing last steps (final RMSNorm, unembedding, softmax) are simply applied early.',
        },
        {
          q: 'At the embedding, Qwen’s lens puts almost 100% on the input token itself. Why?',
          options: ['The output head uses the same matrix as the embedding table, so a token’s own vector scores highest against its own row', 'The model is broken at the start', 'The causal mask forces it', 'Softmax always picks the first token'],
          answer: 0,
          why: 'With tied embeddings, the logits at layer 0 are dot products of a token’s embedding with all embeddings, and a vector is most aligned with itself.',
        },
        {
          q: 'The lens shows nonsense code fragments as top guesses in Qwen’s middle layers. What is the best reading?',
          options: ['The model is thinking about code', 'Those layers are useless and could be deleted', 'The middle-layer vectors are not in a form the final head was trained to read, so the lens view there is unreliable', 'The prompt was tokenised wrongly'],
          answer: 2,
          why: 'Middle layers were never trained to be read by the output head. Their information can be there in a different form; the lens is only a rough view.',
        },
        {
          q: 'A head puts 27% of its weight on “io” right where the guess switches to “jupiter”. What can you claim?',
          options: ['This head is proven to carry the answer', 'The answer comes from the MLP, so attention is irrelevant', 'Attention weights below 50% never matter', 'This head is a good suspect; an intervention such as ablating it would be needed to test the claim'],
          answer: 3,
          why: 'Weights show where a head reads, not how much that changes the output. Only changing the model and measuring the effect can confirm it.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Logit lens</b>: final RMSNorm + unembedding + softmax applied to a middle layer’s residual vector: “what would the model say now?”.</p>
<p>In Qwen2.5-0.5B the answer appears late: “ Paris” first leads at layer 22 of 24; early layers echo the input and the middle is not readable this way.</p>
<p><b>Attention patterns</b> show which earlier words each word reads; in the tiny model, layer 2 head 1 reads “io” (27%) where the guess becomes “jupiter”.</p>
<p>Both are views, not proof: confirming what a part does needs an intervention such as ablation.</p>
<p>Next: 9.12 — the capstone: trace one prediction through every stage, end to end.</p>`,
    },
  ],
};
