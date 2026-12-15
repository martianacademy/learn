/* Lesson 9.10 — From base model to assistant.
   Real data (checked 2026-12-14 with the local Qwen/Qwen2.5-0.5B-Instruct, revision 7ae5576…, HF_HUB_OFFLINE=1):
   - chat_template and eos_token '<|im_end|>' read from its tokenizer_config.json; apply_chat_template outputs below
     copied exactly (the 1-message example is 36 tokens; <|im_start|> = id 151644, <|im_end|> = id 151645).
   - greedy generation (do_sample=False, 30 new tokens, float32, CPU) of "What is the capital of France?" as raw text vs
     through the chat template; outputs quoted verbatim (greedy is deterministic, one run each).
   Public facts only: InstructGPT (Ouyang et al., 2022) and DPO (Rafailov et al., 2023). */
export default {
  id: 'llm-9-10-assistants',
  title: 'From base model to assistant',
  minutes: 20,
  seo: {
    description: 'How a base LLM becomes a chat assistant: supervised fine-tuning, chat templates and special tokens, RLHF and DPO, and why assistants still hallucinate.',
    teaches: ['Base models versus instruction-tuned models', 'Supervised fine-tuning on instruction and answer pairs', 'Chat templates and special tokens', 'Preference tuning with RLHF and DPO', 'Why chat assistants still hallucinate'],
  },
  summary: 'A pretrained model only continues text. Three more steps turn it into an assistant: fine-tuning on example conversations, a chat template that marks who is speaking, and preference tuning that pushes it towards answers people prefer. You will read the real template of Qwen2.5 and rebuild it in Python.',
  objectives: [
    'explain why a base model continues a question instead of answering it',
    'describe supervised fine-tuning and compute its loss on the answer tokens',
    'read a real chat template with its special tokens and rebuild it in code',
    'explain the idea of preference tuning (RLHF, DPO) and why assistants still make things up',
  ],
  blocks: [
    {
      type: 'text',
      html: `
<h2>A base model only continues text</h2>
<p>After pretraining (lesson 9.9) you have a <b>base model</b>: it is very good at continuing text in the style of its training data. That is not the same as answering. On the web, a line like “What is the capital of France?” is often followed by another quiz question, an exam heading or a forum reply, so a base model may continue in any of those ways.</p>
<p>Here is a real, small demonstration with Qwen2.5-0.5B-<b>Instruct</b>, a model that <em>has</em> been turned into an assistant. We fed it the same question twice, with greedy decoding (always the top token, so the output is fixed):</p>
<ul>
  <li><b>As plain text</b>, it continued with “The capital of France is Paris.”, then a blank line, then “To verify this, I will use a simple Python code snippet to confirm that Paris is indeed the capital city of”, and it was still going when our 30-token limit cut it off.</li>
  <li><b>Wrapped in its chat template</b> (below), it answered <span class="m">“The capital of France is Paris.”</span> and then wrote its end-of-turn token, so generation stopped.</li>
</ul>
<p>Same weights, different text around the question. The assistant behaviour lives in a learned format: the model was trained to answer and stop <em>inside</em> that format. This lesson shows how.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Step 1: supervised fine-tuning</h2>
<p><b>Supervised fine-tuning</b> (SFT) continues training the base model on a much smaller set of example conversations: an instruction and a good answer, usually written or checked by people. Examples: “Summarise this paragraph” → a summary; “Translate to French” → the translation.</p>
<p>Nothing new is needed in the maths. It is the same next-token loss as pretraining, with one change: the loss is averaged over the <b>answer tokens only</b>. The instruction is given, so the model is not graded on predicting it. The end-of-turn token counts as part of the answer, and learning to produce it is how the model learns to stop.</p>`,
    },
    {
      type: 'math',
      formula: 'L<sub>SFT</sub> = −(1/|A|) · Σ<sub>t ∈ A</sub> ln p( token<sub>t</sub> | everything before t )',
      caption: 'fine-tuning loss: next-token cross-entropy on the answer tokens',
      explain: [
        ['A', 'the positions of the answer tokens (including the end-of-turn token)'],
        ['|A|', 'how many answer tokens there are'],
        ['everything before t', 'the instruction and the earlier answer tokens: the model still reads the instruction, it is just not scored on it'],
      ],
    },
    { type: 'practice', generator: 'llm-answer-only-loss', count: 3, intro: 'Skip the prompt tokens; average −ln p over the answer tokens only.' },
    {
      type: 'text',
      html: `
<h2>Step 2: a chat template with special tokens</h2>
<p>A conversation has roles: a <b>system</b> message (instructions for the assistant), <b>user</b> messages and <b>assistant</b> replies. The model only reads one flat sequence of tokens, so the roles are marked with <b>special tokens</b>: tokens that never appear in normal text and are each a single entry in the vocabulary.</p>
<p>Qwen2.5's template comes with the model (in its <span class="m">tokenizer_config.json</span>). Each message becomes <span class="m">&lt;|im_start|&gt;role</span>, a new line, the text, and <span class="m">&lt;|im_end|&gt;</span>. For the single user question above, the exact text the model reads is:</p>
<pre class="m" style="white-space:pre-wrap">&lt;|im_start|&gt;system
You are Qwen, created by Alibaba Cloud. You are a helpful assistant.&lt;|im_end|&gt;
&lt;|im_start|&gt;user
What is the capital of France?&lt;|im_end|&gt;
&lt;|im_start|&gt;assistant
</pre>
<p>Three details to notice:</p>
<ul>
  <li><b>A default system message</b> was added, because the conversation did not start with one. That is written into Qwen's template.</li>
  <li><b>The last line is a generation prompt</b>: <span class="m">&lt;|im_start|&gt;assistant</span> plus a new line, with no end. It tells the model “your turn”. Everything it generates from here is its answer.</li>
  <li><b>The model stops by writing <span class="m">&lt;|im_end|&gt;</span></b> (token id 151645; <span class="m">&lt;|im_start|&gt;</span> is 151644). The model's configuration lists <span class="m">&lt;|im_end|&gt;</span> as its end token, so the generation loop of lesson 9.8 stops there.</li>
</ul>
<p>This text is 36 tokens. During SFT every training conversation was written in exactly this format, which is why the plain-text question above did not trigger the same behaviour. Other model families use different special tokens, so each model must be used with its own template.</p>`,
    },
    {
      type: 'widget', name: 'llm-xray',
      config: { prompt: 'the earth is a', stage: 'kv', focus: true, temperature: 0, height: 520, alt: 'The tiny transformer generating text word by word from “the earth is a” until it writes its special end token <eos>.' },
      caption: 'The tiny X-ray model has its own special tokens, &lt;bos&gt; and &lt;eos&gt;. Press “Generate next word” a few times: it writes blue, planet, ., and then &lt;eos&gt;, which ends generation. A chat model stops at &lt;|im_end|&gt; in exactly the same way.',
    },
    { type: 'practice', generator: 'llm-chat-template-count', count: 3, intro: 'One &lt;|im_start|&gt; … &lt;|im_end|&gt; pair per message; the generation prompt adds only &lt;|im_start|&gt;assistant. No system message → a default one is added.' },
    {
      type: 'text',
      html: `
<h2>Step 3: preference tuning</h2>
<p>SFT teaches the format and a style, but it can only copy the examples it is shown. Many questions have several acceptable answers, some clearly better than others: more correct, clearer, safer. Writing the perfect answer is hard; <b>comparing</b> two answers is much easier for people. Preference tuning uses those comparisons.</p>
<p><b>RLHF</b> (reinforcement learning from human feedback) was used for instruction following in OpenAI's InstructGPT paper (Ouyang et al., 2022). The recipe in plain words:</p>
<ol>
  <li>The SFT model writes several answers to the same prompt; people rank them.</li>
  <li>A separate <b>reward model</b> is trained on those rankings to give a higher score to the answers people preferred.</li>
  <li>The assistant is then trained with reinforcement learning to write answers that get high reward scores, with a penalty for drifting too far from the SFT model, so it does not find strange text that fools the reward model.</li>
</ol>
<p>In that paper, people preferred the answers of a 1.3-billion-parameter InstructGPT model over those of the 175-billion-parameter GPT-3, which had only been pretrained.</p>
<p><b>DPO</b> (direct preference optimisation, Rafailov et al., 2023) reaches a similar goal without a separate reward model. For each pair it directly raises the log-probability of the <b>chosen</b> answer and lowers that of the <b>rejected</b> one, measured relative to a frozen copy of the starting model so the model changes no more than needed. It is simpler to run, and many open models are tuned this way or with variants of it.</p>`,
    },
    {
      type: 'text',
      html: `
<h2>Why assistants still make things up</h2>
<p>After all three steps the core is unchanged: a next-token predictor. That explains <b>hallucination</b>, a fluent answer that is false:</p>
<ul>
  <li>Pretraining rewards <em>likely</em> text, not <em>true</em> text. A confident wrong sentence can be very likely.</li>
  <li>SFT shows the model thousands of confident, well-formed answers. If it is asked about something it never learned, the format still pushes it to produce a confident answer.</li>
  <li>The model has no built-in check against the world. It cannot look anything up unless a tool or retrieved documents are placed into its prompt.</li>
</ul>
<p>Preference tuning can reward “I am not sure” when people prefer it, and giving the model relevant documents in the prompt helps a lot, but neither removes the problem. Treat a chat model's facts as a draft to verify.</p>`,
    },
    {
      type: 'ai',
      html: `
<p>Every chat model you use was built with these three stages, though each lab uses its own data and variations. The practical lessons for you as a user or developer are direct:</p>
<ul>
  <li>Always use the model's own chat template (libraries apply it for you, for example <span class="m">apply_chat_template</span> in Hugging Face Transformers). A wrong template silently makes an assistant worse.</li>
  <li>The system message is just more text in the prompt. It steers the model, but it is not a hard rule the model must obey.</li>
  <li>Fine-tuning your own model on your own conversations uses exactly the SFT loss from this lesson.</li>
</ul>`,
    },
    {
      type: 'code',
      title: 'Rebuild Qwen2.5’s chat template',
      intro: `<p>This function turns a list of messages into the text the model reads. It already wraps each message as <span class="m">&lt;|im_start|&gt;role\\ncontent&lt;|im_end|&gt;\\n</span>.</p>
<p><b>Task:</b> make it match Qwen2.5's real template: (1) if the first message is not a system message, start with the default system message <span class="m">DEFAULT_SYSTEM</span>, wrapped the same way; (2) if <span class="m">add_generation_prompt</span> is true, end with <span class="m">"&lt;|im_start|&gt;assistant\\n"</span>. The check compares your output with the real tokenizer's output for three conversations.</p>`,
      code: String.raw`DEFAULT_SYSTEM = "You are Qwen, created by Alibaba Cloud. You are a helpful assistant."

def format_chat(messages, add_generation_prompt=True):
    text = ""
    # TODO 1: if the first message is not a system message, add the default system message first
    for m in messages:
        text += "<|im_start|>" + m["role"] + "\n" + m["content"] + "<|im_end|>\n"
    # TODO 2: if add_generation_prompt is True, add the start of the assistant's turn
    return text

chat = [{"role": "user", "content": "What is the capital of France?"}]
print(format_chat(chat))
`,
      check: String.raw`_cases = [
    ([{"role": "user", "content": "What is the capital of France?"}], True,
     "<|im_start|>system\nYou are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>\n<|im_start|>user\nWhat is the capital of France?<|im_end|>\n<|im_start|>assistant\n"),
    ([{"role": "system", "content": "You are a pirate."}, {"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Arr!"}, {"role": "user", "content": "Bye"}], True,
     "<|im_start|>system\nYou are a pirate.<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\nArr!<|im_end|>\n<|im_start|>user\nBye<|im_end|>\n<|im_start|>assistant\n"),
    ([{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello! How can I help?"}], False,
     "<|im_start|>system\nYou are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\nHello! How can I help?<|im_end|>\n"),
]
for _msgs, _gen, _want in _cases:
    _got = format_chat(_msgs, add_generation_prompt=_gen)
    if _got != _want:
        _first = _msgs[0]["role"]
        _tip = ("This chat has no system message: start with the default one." if _first != "system" and not _got.startswith("<|im_start|>system") else
                "This chat already has a system message: do not add the default one." if _first == "system" and _got.count("<|im_start|>system") > 1 else
                "With add_generation_prompt=True, end with '<|im_start|>assistant\\n'; with False, add nothing." )
        assert False, "Not yet equal to Qwen's template for " + repr([m["role"] for m in _msgs]) + " (generation prompt " + str(_gen) + "). " + _tip
print("Correct: your format_chat matches the real Qwen2.5 template on all three conversations.")`,
    },
    {
      type: 'quiz',
      questions: [
        {
          q: 'Why might a base model answer “What is the capital of France?” with another question?',
          options: ['Base models cannot store facts', 'It was trained to continue text, and in its training data such a line is often followed by more questions', 'Its temperature is too high', 'Questions are not in its vocabulary'],
          answer: 1,
          why: 'Pretraining only teaches “what usually comes next”. Answering is one possible continuation among many until fine-tuning makes it the expected one.',
        },
        {
          q: 'In supervised fine-tuning, why is the loss computed only on the answer tokens?',
          options: ['The instruction is given input; we want to teach the model to produce good answers, not to predict users’ questions', 'Instruction tokens have no gradients', 'It makes the model forget pretraining', 'The chat template hides the instruction from the model'],
          answer: 0,
          why: 'The model still reads the instruction (it is in the context), but it is only graded on what it should write: the answer and the end-of-turn token.',
        },
        {
          q: 'How does a Qwen2.5 chat model know when its reply is finished?',
          options: ['It stops after a fixed number of words', 'Softmax probabilities reach zero', 'The user presses Enter', 'It generates the special token &lt;|im_end|&gt;, and the generation loop stops at that token'],
          answer: 3,
          why: 'During fine-tuning every answer ended with &lt;|im_end|&gt;, so the model learned to produce it; &lt;|im_end|&gt; is set as its end token, which stops generation.',
        },
        {
          q: 'What is the main difference between RLHF and DPO?',
          options: ['RLHF uses human preferences, DPO does not', 'DPO is only for images', 'RLHF trains a separate reward model and then uses reinforcement learning; DPO adjusts the model directly from chosen/rejected pairs', 'RLHF is done before pretraining'],
          answer: 2,
          why: 'Both learn from comparisons between answers. DPO skips the reward model and pushes up the chosen answer relative to the rejected one, compared with a frozen copy of the starting model.',
        },
      ],
    },
    {
      type: 'note',
      title: 'Summary',
      html: `
<p>A <b>base model</b> only continues text; an assistant is a base model trained further.</p>
<p><b>SFT</b> uses the same next-token loss on example conversations, scored on the answer tokens only (end token included).</p>
<p>A <b>chat template</b> marks roles with special tokens; Qwen2.5 uses <span class="m">&lt;|im_start|&gt;role … &lt;|im_end|&gt;</span> and stops at <span class="m">&lt;|im_end|&gt;</span>.</p>
<p><b>Preference tuning</b> (RLHF with a reward model, or DPO directly) learns from people’s comparisons. None of this adds a truth check, so assistants can still hallucinate.</p>
<p>Next: 9.11 — looking inside a model with the logit lens and attention patterns.</p>`,
    },
  ],
};
