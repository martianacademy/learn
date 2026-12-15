/* Lesson 9.1 — Text to tokens: how tokenizers work. Real token splits measured offline with the Qwen2.5-0.5B-Instruct
   tokenizer (tokenizer.json, `tokenizers` library); playground numbers from js/widgets/lib/bpe.js on its built-in
   corpus; tiny-model ids from js/llm/tiny-transformer.js. Every number was recomputed (see the author's report). */
export default {
  id: 'llm-9-1-tokenization',
  title: 'Text to tokens: how tokenizers work',
  minutes: 20,
  seo: {
    description: 'How LLM tokenizers work: byte-pair encoding (BPE) merges step by step, real Qwen2.5 token splits, and why digits and some languages cost more tokens.',
    teaches: ['Tokens, token IDs and the vocabulary', 'Byte-pair encoding (BPE): training merges and applying them', 'Why numbers, rare words and some languages cost more tokens', 'Context windows are counted in tokens'],
  },
  summary: 'A language model never sees letters. A <b>tokenizer</b> first cuts the text into pieces called tokens and replaces each piece by its ID number. Most LLMs build their pieces with <b>byte-pair encoding</b> (BPE): start from single bytes and keep gluing the most common neighbouring pair into a new piece.',
  objectives: [
    'explain what tokens, token IDs and a vocabulary are',
    'apply a list of BPE merges to a word and count the tokens',
    'describe how BPE training picks its merges from pair counts',
    'explain why digits, rare words and some languages cost more tokens, and why that matters for context and cost',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>Pieces, not letters</h2>
<p>Think of a box of building bricks. A few common shapes come pre-assembled, so a simple house needs only a handful of pieces. An unusual sculpture has to be built from many small bricks. A tokenizer works the same way with text: common words are single pieces, rare words are built from several smaller pieces.</p>
<p>Every model has a fixed list of pieces, its <b>vocabulary</b>. Each piece is called a <b>token</b> and has an ID number: its position in the list. Cutting text into tokens and replacing them by IDs is called <b>tokenization</b>, and it is the very first step of every LLM. From here on, the model only ever sees the ID numbers.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'mars is a', stage: 'tokens', focus: true, alt: 'Tokens stage of the LLM X-ray: the prompt “mars is a” becomes the tokens <bos>, mars, is, a with IDs 0, 2, 3, 4, and the whole 24-word vocabulary is listed.' },
      caption: 'The tiny X-ray model uses whole words and knows only 24 of them. “mars is a” becomes 4 tokens: a start marker &lt;bos&gt; (“beginning of sequence”) and three words, with IDs 0, 2, 3 and 4.',
    },
    {
      type: 'text',
      html: `
<p>A real model cannot list every word of every language. Qwen2.5-0.5B, a small open model we will use throughout this track, has a tokenizer with 151,665 tokens, and most of them are <b>pieces of words</b>. For example (measured with its real tokenizer):</p>
<ul>
  <li><span class="m">"hello world"</span> → 2 tokens: <span class="m">hello</span> and <span class="m">␣world</span> (␣ marks a space). The space belongs to the word after it.</li>
  <li><span class="m">" unhappiness"</span> → 2 tokens: <span class="m">␣unh</span> + <span class="m">appiness</span>.</li>
  <li><span class="m">" xylophone"</span> → 3 tokens: <span class="m">␣xy</span> + <span class="m">lo</span> + <span class="m">phone</span>.</li>
</ul>
<p>Because the smallest pieces are single bytes, any text can be written with these tokens, even a word the model has never seen.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Applying merges: byte-pair encoding</h2>
<p>Most LLMs use <b>byte-pair encoding</b> (BPE). A BPE tokenizer is just an ordered list of <b>merges</b>, rules like "a + n → an". To tokenize a word:</p>
<ol>
  <li>start with its single characters (really its bytes);</li>
  <li>take the first merge and join <b>every</b> place where those two pieces stand side by side, going from left to right;</li>
  <li>then the second merge on the result, and so on, in the order the merges were learned.</li>
</ol>
<p><b>Example</b> with two merges, on the word "banana":</p>
<table>
  <thead><tr><th>step</th><th>tokens</th><th>count</th></tr></thead>
  <tbody>
    <tr><td>start</td><td><span class="m">b · a · n · a · n · a</span></td><td>6</td></tr>
    <tr><td>merge 1: a + n → an</td><td><span class="m">b · an · an · a</span></td><td>4</td></tr>
    <tr><td>merge 2: an + a → ana</td><td><span class="m">b · an · ana</span></td><td>3</td></tr>
  </tbody>
</table>
<p>Merge 1 matched twice, so it saved two tokens. Merge 2 matched only the last "an", because the first "an" is followed by another "an", not by "a".</p>`,
    },
    { type: 'practice', generator: 'llm-bpe-merge', level: 1, count: 3, title: 'Apply one merge', intro: 'Write the word as single letters, then join every place where the two pieces stand side by side.' },
    {
      type: 'text',
      html: `
<h2>Learning the merges</h2>
<p>Where does the merge list come from? It is learned once, from a large amount of training text, before the model itself is trained:</p>
<ol>
  <li>start with the 256 possible bytes as the first 256 tokens;</li>
  <li>count every pair of neighbouring tokens in the training text;</li>
  <li>turn the most frequent pair into a new token (that is the next merge) and replace it everywhere;</li>
  <li>repeat until the vocabulary has the size you want.</li>
</ol>
<p>Frequent pieces therefore get their own token early. In the playground below, trained on its short built-in English text, the most frequent pair is a space followed by "t" (33 times, from words like " the", " to" and " tokens"), so the first merge is "␣ + t". The next two are "i + n" (21 times) and "e + r" (19 times).</p>`,
    },
    {
      type: 'widget', name: 'tokenizer-playground',
      config: { merges: 40, alt: 'BPE tokenizer playground: a sentence split into coloured tokens, with a slider for the number of merges learned from a small English corpus, the list of merges, and token and character counts.' },
      caption: 'A real BPE tokenizer trained in your browser. Move the merges slider to 0: every byte is a token, 71 tokens for this sentence. At 40 merges it takes 51 tokens. At the maximum, 145 merges (the most this short corpus allows), 33. Watch which words become single tokens first, and how “2026” and the emoji stay in small pieces.',
    },
    { type: 'practice', generator: 'llm-bpe-merge', level: 3, count: 3, title: 'Three merges in a row', intro: 'Later merges can join pieces that earlier merges made. Do the merges strictly in order.' },
    {
      type: 'text',
      html: `
<h2>Why some text costs more tokens</h2>
<p>A piece gets its own token only if it was common in the tokenizer's training text. That has visible effects. Here is the same sentence in three languages, measured with the Qwen2.5 tokenizer:</p>
<table>
  <thead><tr><th>text</th><th>characters</th><th>tokens</th></tr></thead>
  <tbody>
    <tr><td><span class="m">The cat sat on the mat.</span></td><td>23</td><td>7</td></tr>
    <tr><td><span class="m">猫坐在垫子上。</span> (Chinese)</td><td>7</td><td>6</td></tr>
    <tr><td><span class="m">बिल्ली चटाई पर बैठी।</span> (Hindi)</td><td>20</td><td>20</td></tr>
  </tbody>
</table>
<p>English words are mostly one token each. Chinese is also cheap for this tokenizer. The Hindi sentence needs almost three times as many tokens as the English one: Devanagari letters take 3 bytes each, and fewer of their combinations became merges.</p>
<p><b>Numbers</b> are another case. The Qwen2.5 tokenizer splits every digit into its own token, so <span class="m">" 3.14159"</span> becomes 8 tokens: the space, 3, the dot, and one token for each of the five digits after it.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Everything is counted in tokens</h2>
<p>A model's limits are measured in tokens, not words or characters. Qwen2.5-0.5B can work with at most 32,768 positions at once: its <b>context window</b>. The prompt and the answer it writes share this window, so a 25,000-token prompt leaves room for 7,768 tokens of answer.</p>
<p>The compute a model spends also grows with the number of tokens: every token goes through every layer (you will follow one in 9.2 to 9.8). So text that needs more tokens is slower and, on paid services that bill per token, costs more.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Tokenization decides what a model can "see". The model never sees the letters inside a token, which is one reason LLMs can struggle with tasks like counting the letters in a word or doing long arithmetic digit by digit.</p>
<p>It also has a fairness side. With the Qwen2.5 tokenizer, the Hindi sentence above uses 20 tokens where English uses 7. A Hindi speaker therefore fits less text into the same context window and, on a service that bills per token, pays more for the same message. Tokenizer designers try to reduce this by training on more balanced text and using larger vocabularies.</p>`,
    },
    {
      type: 'code',
      title: 'BPE merges in Python',
      intro: `<p>The heart of BPE is one small function: apply a merge to a list of tokens. The cell then uses it to learn 4 merges from a tiny corpus of words with counts.</p>
<p><b>Task:</b> finish <span class="m">apply_merge(tokens, a, b)</span>. Go through the list from the left; wherever <span class="m">tokens[i] == a</span> and <span class="m">tokens[i + 1] == b</span>, put <span class="m">a + b</span> in the output and skip both; otherwise copy <span class="m">tokens[i]</span>. Expected: <span class="m">['b', 'an', 'an', 'a']</span>, and after 4 learned merges (e + s, es + t, l + o, lo + w) the word “low” is a single token and “newest” ends in the piece “est”.</p>`,
      code: `from collections import Counter

def apply_merge(tokens, a, b):
    # TODO: join every a that is directly followed by b (left to right, no overlaps)
    return tokens

print(apply_merge(list("banana"), "a", "n"))

# Learn merges from a tiny corpus: each word with how often it occurs
corpus = {"low": 5, "lower": 2, "newest": 6, "widest": 3}
words = {w: list(w) for w in corpus}

def most_common_pair():
    counts = Counter()
    for w, toks in words.items():
        for x, y in zip(toks, toks[1:]):
            counts[(x, y)] += corpus[w]
    return counts.most_common(1)[0][0]

for n in range(4):
    a, b = most_common_pair()
    words = {w: apply_merge(t, a, b) for w, t in words.items()}
    print(f"merge {n + 1}: {a} + {b} -> {a + b}   ", words)
`,
      check: `assert apply_merge(list("banana"), "a", "n") == ["b", "an", "an", "a"], f"apply_merge(banana, a, n) should be ['b', 'an', 'an', 'a'], got {apply_merge(list('banana'), 'a', 'n')}."
assert apply_merge(["b", "an", "an", "a"], "an", "a") == ["b", "an", "ana"], "Merges work on pieces too: ['b','an','an','a'] with an + a should give ['b', 'an', 'ana']."
assert apply_merge(list("aaa"), "a", "a") == ["aa", "a"], "No overlaps: 'aaa' with a + a gives ['aa', 'a'] (join, then skip both)."
assert apply_merge(list("cat"), "x", "y") == ["c", "a", "t"], "A merge that never matches leaves the tokens unchanged."
_w = {w: list(w) for w in corpus}
for _ in range(4):
    _c = Counter()
    for _wd, _t in _w.items():
        for _x, _y in zip(_t, _t[1:]):
            _c[(_x, _y)] += corpus[_wd]
    _a, _b = _c.most_common(1)[0][0]
    _w = {k: apply_merge(t, _a, _b) for k, t in _w.items()}
assert _w["low"] == ["low"] and _w["newest"] == ["n", "e", "w", "est"], f"After 4 merges, 'low' should be one token and 'newest' should be ['n', 'e', 'w', 'est'], got {_w['low']} and {_w['newest']}."
print("Correct: apply_merge joins every matching pair. After 4 merges:", _w)`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'What does a language model actually receive as input?',
          options: ['The letters of the text', 'A list of token ID numbers', 'One number per word in an English dictionary', 'An image of the text'],
          answer: 1,
          why: 'The tokenizer turns text into token IDs before the model runs. The model never sees letters, and its tokens are pieces chosen by BPE, not dictionary words.',
        },
        {
          q: 'A tokenizer has the merges “a + n → an”, then “an + a → ana”. How many tokens is “banana”?',
          options: ['6', '4', '2', '3'],
          answer: 3,
          why: 'b·a·n·a·n·a → (a + n everywhere) b·an·an·a → (an + a) b·an·ana: 3 tokens. Only the last “an” is followed by “a”.',
        },
        {
          q: 'During BPE training, which pair becomes the next merge?',
          options: ['The most frequent pair of neighbouring tokens in the training text', 'The longest word in the training text', 'A pair chosen at random', 'The pair the model finds hardest to predict'],
          answer: 0,
          why: 'BPE counts all neighbouring pairs and merges the most frequent one, again and again. That is why common words become single tokens early and rare words stay in pieces.',
        },
        {
          q: 'A model has a context window of 32,768 tokens. Your prompt is 25,000 tokens and you ask for a 10,000-token answer. What happens?',
          options: ['It fits, because only the prompt counts', 'It fits, because the answer is shorter than the prompt', 'It does not fit: prompt and answer share the window, and 35,000 is more than 32,768', 'The tokenizer compresses the text until it fits'],
          answer: 2,
          why: 'The prompt and the generated answer both occupy positions in the same window. 25,000 + 10,000 = 35,000 > 32,768, so the prompt must be shortened or the answer limited to 7,768 tokens.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Tokens</b> are the pieces a model reads; each has an ID in a fixed <b>vocabulary</b> (151,665 tokens for Qwen2.5).</p>
<p><b>BPE</b> applies an ordered list of merges: each merge joins every matching neighbour pair. The merges are learned by repeatedly gluing the most frequent pair.</p>
<p>Common words are one token; rare words, digits and some languages need more. Context windows and costs are counted in tokens.</p>
<p>Next: 9.2 — each token ID picks one row of the embedding table. Try your own text in the <a href="../../tokenizer-playground/">tokenizer playground</a>.</p>`,
    },
  ],
};
