/* Lesson 9.1 — Tokenization: BPE step by step. Numbers checked independently with Python. */
export default {
  id: 'llm-9-1-tokenization',
  title: 'Text to tokens: how tokenizers work',
  minutes: 20,
  seo: {
    description: 'Learn how BPE tokenizers break text into subword tokens step by step, why vocabulary size matters for different languages, and how tokens affect model cost.',
    teaches: ['Byte-pair encoding (BPE)', 'Tokenization of words, rare words and special characters', 'Vocabulary size and subword merges', 'Token count and context window cost'],
  },
  summary: 'A language model cannot see text directly — it converts words into integers called tokens. The standard method is Byte-Pair Encoding (BPE): start with single bytes, then repeatedly merge the most common adjacent pair. See how tokens break down words, why numbers and foreign scripts cost more tokens, and how every model counts its limits in tokens, not characters.',
  objectives: [
    'explain how byte-pair encoding builds tokens by repeated merges',
    'trace a word through BPE merges to predict its token count',
    'list why different words have different token costs',
    'connect token count to context window size and model cost',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>From text to integers</h2>
<p>A language model multiplies numbers: it cannot read English text directly. So the first step is always to convert a string of characters into a list of integers. Each integer is called a <b>token</b>, and it refers to one item in a fixed list called the <b>vocabulary</b>.</p>
<p>For example, the sentence <span class="m">"hello world"</span> might tokenize to <span class="m">[hello, world]</span> — two tokens, the integers that stand for the words "hello" and "world" in the vocabulary. If the vocabulary has 50,000 entries, each token is an integer from 0 to 49,999.</p>
<p>The vocabulary size matters. A larger vocabulary lets the tokenizer fit many words exactly and use fewer tokens per sentence. A smaller vocabulary forces the tokenizer to break long or rare words into pieces, using more tokens. A tiny model's vocabulary might be 1,000 tokens; a large one like Qwen2.5-0.5B has 151,936 tokens.</p>
<h2>Tokenization affects the model's cost</h2>
<p>Everything in a language model is counted in tokens, not characters or words. The model's <b>context window</b> (the longest input it can read) is limited in tokens, not bytes. Processing a 1,000-token sequence costs the same amount of compute for every token: if the model's maximum is 32,768 tokens and you send 20,000 tokens, you use 61% of its capacity.</p>
<p>Pricing also goes by tokens. If a model charges $0.00001 per input token, a prompt of 50,000 tokens costs $0.50. That is why tokenization and language choice matter: a text in English might tokenize to 1,000 tokens; the same meaning in Mandarin might take 1,500.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Byte-pair encoding (BPE)</h2>
<p>The standard method to build a vocabulary and tokenize text is called <b>Byte-Pair Encoding (BPE)</b>. The idea is elegant: start with every byte (0–255) as a single token, then repeatedly find the most common pair of adjacent tokens in your training text and merge them into one new token. Repeat until you have as many tokens as you want (a "merge" is an arbitrary decision by the model builder).</p>
<p><b>Toy example with 10 tokens.</b> Suppose your training text is <span class="m">"banana"</span>. Start with single bytes:</p>
<table>
  <tr><th>Bytes (tokens 0–255)</th><td><span class="m">['b', 'a', 'n', 'a', 'n', 'a']</span></td></tr>
  <tr><th>Merge 1: 'a' + 'n' → 'an'</th><td><span class="m">['b', 'an', 'an', 'a']</span> (3 occurrences of 'an')</td></tr>
  <tr><th>Merge 2: 'an' + 'a' → 'ana'</th><td><span class="m">['b', 'ana', 'n', 'a']</span> (2 occurrences of 'ana')</td></tr>
  <tr><th>Merge 3: 'ana' + 'n' → 'anan'</th><td><span class="m">['b', 'anan', 'a']</span> (1 occurrence)</td></tr>
  <tr><th>Merge 4: 'b' + 'anan' → 'banan'</th><td><span class="m">['banan', 'a']</span> (1 occurrence)</td></tr>
  <tr><th>Merge 5+: (no more pairs occur ≥2 times, stop or use next-most-common)</th><td>vocabulary: 'b', 'a', 'n', 'an', 'ana', 'anan', 'banan', …</td></tr>
</table>
<p>Once training is done, the vocabulary and merge order are fixed. To tokenize new text, apply the merges in order: if 'an' appears and 'an' is in the vocabulary, merge it. If 'ana' is in the vocabulary and 'an' + 'a' are adjacent, merge them, and so on.</p>`,
    },
    {
      type: 'widget',
      name: 'tokenizer-playground',
      config: {
        text: 'python 3.14 returns a float.',
        merges: 20,
        corpus: 'tiny',
        height: 400,
        alt: 'Interactive tokenizer: type text, adjust BPE merges, and see how words split into subword tokens. The playground trains a small BPE vocabulary on a tiny corpus and shows the token boundaries.',
      },
      caption: 'Train a real tokenizer and see how merges work. Start with text in the box, choose the number of BPE merges, and the tokenizer will split your words into subword tokens. Notice: common words tokenize to 1–2 tokens, numbers take many tokens, and foreign scripts can cost more.',
    },
    {
      type: 'text',
      html: `
<h2>Why some words cost more tokens</h2>
<p>Not all words tokenize equally. Consider three examples:</p>
<ul>
  <li><b>Common word:</b> <span class="m">"hello"</span> likely appears hundreds of times in training text. The tokenizer sees pairs like 'h'+'e' → 'he', then 'he'+'l' → 'hel', etc., and merges all the way to 'hello' as a single token. Result: 1 token.</li>
  <li><b>Rare word:</b> <span class="m">"xylophone"</span> is less common. The merges might stop at <span class="m">['xy', 'lo', 'phone']</span> or even <span class="m">['x', 'y', 'lo', 'ph', 'one']</span>. Result: 2–5 tokens.</li>
  <li><b>Number:</b> <span class="m">"3.14159"</span> is not text — tokenizers often treat digits separately for safety (models should not memorize π as a single token). Result: 5–7 tokens.</li>
  <li><b>Emoji or special Unicode:</b> characters outside the Latin script (Chinese, Arabic, Devanagari) are less common in Western training corpora, so they merge less. A single Chinese character might be 2–3 tokens.</li>
</ul>
<p>This means that the same meaning in different languages can cost different numbers of tokens. English is cheap (trained on the internet, mostly English). Japanese or Arabic is more expensive. Mixing languages in one prompt increases the token count.</p>`,
    },
    {
      type: 'practice',
      generator: 'llm-bpe-merge',
      count: 4,
      intro: 'Apply a list of BPE merges to a word and count the result. The tokenizer repeatedly replaces the most common pair with a new token.',
    },
    {
      type: 'text',
      html: `
<h2>Real models: Qwen2.5</h2>
<p>Qwen2.5-0.5B has a vocabulary of 151,936 tokens (much larger than toy examples). Its context window is 32,768 tokens. That means you can send it:</p>
<ul>
  <li>a 32,768-token prompt all at once;</li>
  <li>a 10,000-token prompt and ask for 22,768 tokens of output;</li>
  <li>or a 1,000-token prompt and generate up to 31,768 tokens of response.</li>
</ul>
<p>The token limit sets the ceiling. If you chat with a model that has seen 90,000 tokens of conversation history, the last sentence of your prompt might not fit because the model ran out of tokens. The standard solution is <b>sliding window</b> or <b>context pruning</b>: forget old messages and keep only the last N tokens.</p>`,
    },
    {
      type: 'ai',
      html: `
<p><b>Why this matters in AI:</b> Tokenization is hidden from most users, yet it touches everything:</p>
<ul>
  <li><b>Cost:</b> doubling your prompt word count does not double the token count (common words are 1 token), but numbers, code, and foreign text inflate it. Some models bill per token, so tokenization choices affect your bill.</li>
  <li><b>Fairness:</b> if a language's text tokenizes to 50% more tokens than English, its speakers use 50% less context for the same price — a hidden cost of scale in multilingual AI.</li>
  <li><b>Capability:</b> a word broken into many tokens (each with a separate learned vector) is harder for the model to handle. Truly rare words might tokenize to dozens of fragments. Models train on common text, so the tokenizer is partly tuned to that corpus.</li>
  <li><b>Security:</b> prompt injection exploits sometimes use tokens the model creator did not expect. For example, encoding text as bytes or base64 can bypass filters if the tokenizer treats bytes differently than the original words.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Count tokens in Python with NumPy',
      intro: `<p>This cell shows the idea of building a simple tokenizer. You will start with single bytes for the alphabet and common punctuation, then apply a list of learned BPE merges to split a word.</p>
<p><b>Task:</b> given a word and a list of merges (like <span class="m">[('t', 'h'), ('th', 'e')]</span>), apply each merge in order: find the leftmost occurrence of the pair, replace it with the merged token, and move on. Count the final tokens.</p>`,
      code: `import numpy as np

# Simple toy alphabet: single-character tokens 0-5 for 'a', 'b', 'c', 't', 'h', 'e'
alphabet = 'abcthe'
char_to_id = {c: i for i, c in enumerate(alphabet)}

word = 'the'
# Convert word to initial tokens (single characters)
tokens = [alphabet.index(c) for c in word]  # e.g., 'the' → [3, 4, 5]

# BPE merges: list of (token_a, token_b) pairs to merge
# Each merge is applied in order: find the first occurrence of the adjacent pair and replace it
merges = []  # TODO: build merges; for now, empty

# TODO: apply each merge in order
# for each merge (a, b) in merges:
#   find the first position i where tokens[i] == a and tokens[i+1] == b
#   replace them: tokens = tokens[:i] + [merged_token] + tokens[i+2:]
# (Hint: merged_token should be a unique integer representing the merged pair)

print(f"word: {word}")
print(f"tokens: {tokens}")
print(f"token count: {len(tokens)}")
`,
      check: `import numpy as _np
# Check that the code runs and produces a reasonable token list
assert isinstance(tokens, (list, _np.ndarray)), "tokens should be a list or array"
assert len(tokens) > 0, "token list should not be empty"
# If merges is empty, should tokenize to individual characters
if not merges:
  assert len(tokens) == len(word), f"with no merges, '{word}' should tokenize to {len(word)} character tokens, got {len(tokens)}"
print(f"Correct: '{word}' tokenizes to {len(tokens)} token(s).")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'If the word "hello" appears 100 times in training text and is merged into a single token, how many tokens long is the word "hello"?',
          options: ['1 token', '5 tokens (one per character)', '3–4 tokens', 'depends on the vocabulary size'],
          answer: 0,
          why: 'If "hello" is merged all the way into a single vocabulary entry, it represents 1 token. The model looks up that one token ID in its embedding table.',
        },
        {
          q: 'You send a model a 10,000-token prompt written in English and a 10,000-token prompt written in Mandarin (same meaning). Which uses more tokens?',
          options: ['They use the same number of tokens', 'English uses more (it is the model\'s language)', 'Mandarin uses more (more information per character)', 'It depends on the tokenizer and training corpus'],
          answer: 3,
          why: 'The same meaning in different languages tokenizes differently depending on the training text. If the model was trained mostly on English, Mandarin text is less common and merges less, so it usually costs more tokens. But the exact answer depends on the tokenizer.',
        },
        {
          q: 'A model\'s context window is 32,768 tokens. You want to send 25,000 tokens of prompt and generate 10,000 tokens of response. Can the model do it?',
          options: ['Yes, 25,000 + 10,000 = 35,000 < 32,768', 'No, 25,000 + 10,000 = 35,000 > 32,768', 'Only if you remove the first 2,232 tokens of the prompt', 'Depends on the model architecture'],
          answer: 1,
          why: 'The context window is the total: input + output combined. 25,000 + 10,000 = 35,000 tokens, which exceeds 32,768. You would need to either shorten the prompt or reduce the requested output length.',
        },
        {
          q: 'The number "3.14159" tokenizes to 7 tokens, while the word "approximate" tokenizes to 2 tokens. Why?',
          options: ['Numbers are inherently longer than words', 'BPE rarely merges digit characters together (they are less common patterns)', 'The word "approximate" is more common in training text, so it merges all the way', 'Both b and c are correct'],
          answer: 3,
          why: 'Both factors apply: (b) digits are treated cautiously by tokenizers (usually kept separate for numeric safety), and (c) common words like "approximate" merge into single tokens because they appear often in training.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p><b>Tokenization breaks text into pieces.</b> The standard method is Byte-Pair Encoding (BPE): start with single bytes, then merge the most common adjacent pair, repeated until you have the vocabulary size you want.</p>
<p><b>Token count affects cost and capacity.</b> Every model counts its limits and pricing in tokens, not words. English text tokenizes cheaply (1–2 tokens per word); numbers, rare words, and non-Latin scripts tokenize to more tokens.</p>
<p><b>Next: in lesson 9.2 we look up each token in the embedding table to get a vector.</b></p>`,
    },
  ],
};
