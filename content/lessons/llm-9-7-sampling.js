/* Lesson 9.7 — From logits to words: temperature, top-k and top-p. Tiny-model numbers from js/llm/tiny-transformer.js
   (prompt "the"); Qwen2.5-0.5B-Instruct numbers from assets/llm-data/sampling.json with the playground's own maths
   (js/widgets/lib/sampling.js). Every number was recomputed with node / python (see the author's report). */
export default {
  id: 'llm-9-7-sampling',
  title: 'From logits to words: temperature, top-k and top-p',
  minutes: 20,
  seo: {
    description: 'How an LLM picks the next token: softmax over logits, greedy decoding, temperature, top-k and top-p (nucleus) sampling, shown on real Qwen2.5 data.',
    teaches: ['From logits to next-token probabilities', 'Greedy decoding vs sampling', 'Temperature scaling', 'Top-k and top-p (nucleus) sampling with renormalisation'],
  },
  summary: 'The model\'s last step gives a score, a logit, for every token in its vocabulary. Softmax turns them into probabilities, and then a decoding rule picks one token. Temperature, top-k and top-p are the three dials that decide how safe or how varied that pick is.',
  objectives: [
    'turn logits into next-token probabilities with softmax and pick greedily',
    'explain temperature as dividing the logits by T and predict its effect',
    'apply top-k and top-p (nucleus) filtering and renormalise the kept probabilities',
    'explain why chat models usually sample instead of always taking the top token',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A menu, not an answer</h2>
<p>The keyboard on your phone suggests three next words. You could always tap the first one, or sometimes pick the second for variety. A language model is in the same position at every step: it does not output one word, it outputs a <b>score for every word it knows</b>. A separate rule then decides which word is written.</p>
<p>At the end of the forward pass (the X-ray stages "Logits" and "Probabilities") the model compares the final vector with every row of the output table. Qwen2.5-0.5B does this for all 151,936 tokens of its vocabulary. These raw scores are the <b>logits</b>.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Logits to probabilities, and greedy decoding</h2>
<p>In 6.3 you learned <b>softmax</b>: raise e to each score and divide by the total. It turns logits into probabilities that are positive and add up to 1.</p>
<p><b>A real example.</b> After the prompt "the", the tiny X-ray model gives its three best words the logits <span class="m">earth 10.37, moon 9.67, sun 9.67</span>. The gap of about 0.69 is close to ln 2, so e<sup>0.69</sup> ≈ 2 and earth is about twice as likely as each of the others. Softmax gives about <b>50%, 25%, 25%</b>. All 21 other words share less than 0.1%.</p>
<p>The simplest rule is <b>greedy decoding</b>: always take the token with the highest probability. Here that is always "earth". Greedy is predictable, but the model's other good answers ("the moon …", "the sun …") are never used.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Temperature: sharpen or flatten</h2>
<p>To <b>sample</b> means to draw a token at random using the probabilities, like spinning a wheel whose slices have those sizes. Before drawing, models usually apply a <b>temperature</b> T: every logit is divided by T before softmax.</p>`,
    },
    {
      type: 'math',
      formula: 'p<sub>T</sub>(w) = e<sup>z(w) / T</sup> / Σ<sub>v</sub> e<sup>z(v) / T</sup>',
      caption: 'softmax with temperature',
      explain: [
        ['z(w)', 'the logit of token w'],
        ['T', 'the temperature, a number above 0 chosen by whoever runs the model'],
        ['Σ<sub>v</sub>', 'add up over every token v in the vocabulary'],
        ['T &lt; 1', 'gaps between logits grow: the top token gets more probability (sharper)'],
        ['T &gt; 1', 'gaps shrink: probability spreads to more tokens (flatter); T → 0 becomes greedy'],
      ],
    },
    {
      type: 'text',
      html: `
<p>Back to the tiny model after "the". Dividing by T changes the gap between earth and moon:</p>
<ul>
  <li><b>T = 0.5</b>: the gap doubles to about 1.39, and e<sup>1.39</sup> ≈ 4. Earth becomes 4 times as likely as moon: about <b>67%, 17%, 17%</b>.</li>
  <li><b>T = 1</b>: unchanged, about 50%, 25%, 25%.</li>
  <li><b>T = 2</b>: the gap halves to about 0.35, and e<sup>0.35</sup> ≈ 1.41. About <b>40%, 28%, 28%</b>, and the 21 other words now share about 3%, so nonsense words start to get drawn now and then.</li>
</ul>
<p>Temperature never changes the <b>order</b> of the tokens, only how far apart their probabilities are.</p>`,
    },
    { type: 'practice', generator: 'llm-temperature-probs', count: 3, intro: 'Divide every logit by T first. Then softmax: e to each, divide by the sum.' },
    {
      type: 'text',
      html: `
<h2>Top-k and top-p: cut the long tail</h2>
<p>A real vocabulary has thousands of tokens with tiny probabilities. Each one alone is unlikely, but together they can add up, and one bad draw can derail a sentence. Two filters remove this <b>long tail</b> before drawing:</p>
<ul>
  <li><b>Top-k</b>: keep only the k most likely tokens.</li>
  <li><b>Top-p</b> (also called <b>nucleus sampling</b>): sort from most to least likely and keep the smallest set whose probabilities add up to at least p.</li>
</ul>
<p>After filtering, the kept probabilities no longer add up to 1, so they are <b>renormalised</b>: each one is divided by the kept total.</p>`,
    },
    {
      type: 'math',
      formula: 'p<sub>new</sub>(w) = p(w) / Σ<sub>v kept</sub> p(v) &nbsp;&nbsp;(0 for tokens that were cut)',
      caption: 'renormalising after top-k or top-p',
      explain: [
        ['p(w)', 'the probability of token w after temperature'],
        ['Σ<sub>v kept</sub> p(v)', 'the total probability of the tokens that survived the filter'],
      ],
    },
    {
      type: 'text',
      html: `
<p><b>Example</b> (toy numbers). Probabilities 50%, 20%, 15%, 10%, 5%.</p>
<ul>
  <li><b>Top-k with k = 2</b> keeps 50% and 20%. Kept total 70%, so they become 50/70 = 5/7 ≈ <b>0.714</b> and 20/70 = 2/7 ≈ 0.286.</li>
  <li><b>Top-p with p = 0.8</b>: running total 50% → 70% → 85%. 85% is the first total that reaches 80%, so 3 tokens are kept, and the top one becomes 50/85 = 10/17 ≈ <b>0.588</b>.</li>
</ul>
<p>The two filters behave differently. Top-k always keeps k tokens, whether the model is sure or unsure. Top-p adapts: when the model is confident, a single token may already reach p; when it is unsure, many tokens are kept. When all three are set, the widgets on this site apply temperature first, then top-k, then top-p.</p>`,
    },
    { type: 'practice', generator: 'llm-topk-topp-renorm', count: 3, intro: 'Decide which tokens survive, add their probabilities, then divide the one you want by that total.' },
    {
      type: 'widget', name: 'sampling-playground',
      config: { prompt: 'The capital of France is', temperature: 1, topK: 50, topP: 1, alt: 'Bar chart of the next-token probabilities of Qwen2.5-0.5B-Instruct after “The capital of France is”, after temperature, top-k and top-p.' },
      caption: 'Real next-token data from Qwen2.5-0.5B-Instruct (its 50 most likely tokens, which hold about 94.5% of the probability for this prompt). At T = 1 “ Paris” gets about 32%. Set T to 0.5: it rises to about 73%. Now set top-p to 0.9: only 4 tokens are kept. Move T back to 1 and 16 are kept, because the probability is spread more widely. Try “Once upon a time” and “The sky is” to see how top-p keeps few tokens when the model is sure and many when it is not.',
    },
    {
      type: 'text',
      html: `
<h2>Why chat models sample</h2>
<p>If greedy picks the best token every time, why not always use it? Because the most likely token at each step does not always make the best text. Greedy output is the same every time, and it can fall into loops, repeating the same phrase over and over. Sampling with a moderate temperature and top-p gives more natural, varied answers, and lets you ask again and get a different one.</p>
<p>The right setting depends on the task. For a precise answer, such as code or arithmetic, a low temperature (or greedy) is safer. For brainstorming or stories, a higher temperature gives more variety. These are settings of the <b>decoding</b>, not of the model: the same weights produce all of these behaviours.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'the', stage: 'pick', focus: true, alt: 'Pick stage of the LLM X-ray on the prompt “the”: temperature, top-k and top-p controls, the distribution the next word is drawn from, and buttons to draw a word.' },
      caption: 'The tiny model after “the”. Press “Draw a word” several times at T = 1. Then set the temperature to 0 (greedy) and to 2, and try top-k = 1 or 2: watch which words are cut and how the others are renormalised.',
    },
    {
      type: 'ai',
      html: `
<p>Every chat model you use runs this loop at every single token: logits, temperature, a filter such as top-p, renormalise, draw. Many APIs and local tools expose exactly these settings, usually named <span class="m">temperature</span>, <span class="m">top_k</span> and <span class="m">top_p</span>.</p>
<p>The Qwen data above shows why the dials matter. After "Once upon a time", Qwen2.5-0.5B-Instruct puts about 82% on "," (within its top 50), so top-p = 0.9 keeps only 3 tokens. After "The best programming language is", its best token gets only about 19%, and top-p = 0.9 keeps 32 tokens. The same filter is strict when the model is sure and loose when it is not.</p>`,
    },
    {
      type: 'code',
      title: 'Top-p (nucleus) filtering in NumPy',
      intro: `<p>Write the filter yourself. The probabilities are not sorted, so first find the order from most to least likely with <span class="m">np.argsort(-probs)</span>, and use <span class="m">np.cumsum</span> for running totals.</p>
<p><b>Task:</b> finish <span class="m">top_p_filter(probs, p)</span>. Keep the smallest set of most likely tokens whose probabilities add up to at least p, set the others to 0, and renormalise so the kept ones add up to 1. (A token is kept when the tokens <i>before</i> it in sorted order add up to less than p.) Expected for p = 0.8: about [0. 0.5882 0.1765 0.2353 0.].</p>`,
      code: `import numpy as np

def top_p_filter(probs, p):
    # TODO: keep the smallest set of most likely tokens whose probabilities reach p,
    #       set the rest to 0, then renormalise the kept ones to add up to 1
    return probs

probs = np.array([0.05, 0.50, 0.15, 0.20, 0.10])   # toy next-token probabilities
filtered = top_p_filter(probs, 0.8)
print("after top-p 0.8:", np.round(filtered, 4))

rng = np.random.default_rng(1)
draws = rng.choice(len(probs), size=1000, p=filtered)
print("tokens drawn in 1000 tries:", np.bincount(draws, minlength=len(probs)))
`,
      check: `import numpy as _np
_p = _np.array([0.05, 0.50, 0.15, 0.20, 0.10])
_r = _np.asarray(top_p_filter(_p.copy(), 0.8), dtype=float)
assert _np.allclose(_r, [0, 0.5/0.85, 0.15/0.85, 0.2/0.85, 0], atol=1e-9), f"For p = 0.8 expected about [0, 0.5882, 0.1765, 0.2353, 0], got {_np.round(_r, 4)}. Sort, keep tokens while the total before them is below p, then divide by the kept total."
assert _np.allclose(_np.asarray(top_p_filter(_p.copy(), 0.3), dtype=float), [0, 1, 0, 0, 0]), "With p = 0.3 only the top token (0.50) is needed, so it should get probability 1."
assert _np.allclose(_np.asarray(top_p_filter(_p.copy(), 1.0), dtype=float), _p), "With p = 1.0 every token is kept, so nothing changes."
_q = _np.array([0.1, 0.3, 0.25, 0.35])
assert _np.allclose(_np.asarray(top_p_filter(_q.copy(), 0.6), dtype=float), [0, 0.3/0.65, 0, 0.35/0.65]), "Second test (0.35 and 0.30 reach 0.6): keep those two and renormalise."
print("Correct: your top-p filter keeps the nucleus and renormalises it.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What does lowering the temperature from 1 to 0.5 do to the next-token probabilities?',
          options: ['It changes which token is most likely', 'It makes the most likely tokens even more likely and the rest less likely', 'It makes all tokens equally likely', 'It removes tokens from the vocabulary'],
          answer: 1,
          why: 'Dividing the logits by 0.5 doubles every gap between them, so softmax gives the leaders even more. The order of the tokens never changes, and nothing is removed: that is what top-k and top-p do.',
        },
        {
          q: 'The probabilities are 60%, 25%, 10%, 5%. Which tokens does top-p with p = 0.8 keep?',
          options: ['Only the first', 'The first and second', 'The first three', 'All four'],
          answer: 1,
          why: 'Running total: 60% (below 80%), then 85%, which reaches 80%. So the smallest set is the first two tokens, and they are renormalised to 60/85 and 25/85.',
        },
        {
          q: 'Why are the kept probabilities divided by their total after top-k or top-p?',
          options: ['So they add up to 1 again and can be used to draw a token', 'To make the top token less likely', 'To undo the temperature', 'Because softmax needs negative numbers'],
          answer: 0,
          why: 'Cutting tokens removes some probability, so the rest adds up to less than 1. Dividing by the kept total rescales them to a proper distribution while keeping their ratios.',
        },
        {
          q: 'Why do chat models usually sample instead of always taking the most likely token?',
          options: ['Greedy decoding is much slower', 'Sampling makes the model more accurate on arithmetic', 'Greedy decoding needs a larger vocabulary', 'Greedy text is always the same and can get stuck repeating itself; sampling gives varied, more natural text'],
          answer: 3,
          why: 'Both rules cost about the same. Greedy is deterministic and can loop; sampling with sensible settings gives variety. For exact tasks like arithmetic, a low temperature or greedy is usually the safer choice.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Logits → softmax → probabilities</b> for every token. <b>Greedy</b> takes the top one; <b>sampling</b> draws at random by the probabilities.</p>
<p><b>Temperature</b> divides the logits by T: below 1 sharpens, above 1 flattens, the order never changes.</p>
<p><b>Top-k</b> keeps the k best tokens, <b>top-p</b> the smallest set reaching p; then the kept probabilities are <b>renormalised</b> to add up to 1.</p>
<p>Next: 9.8 — the picked token is appended and the model runs again, and the KV cache makes that fast. Try more prompts in the <a href="../../llm-sampling-playground/">sampling playground</a>.</p>`,
    },
  ],
};
