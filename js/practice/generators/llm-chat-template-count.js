import { esc } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Reading Qwen2.5's chat template (lesson 9.10). The template (from the model's tokenizer_config.json, tool-free
   branch) wraps every message as  <|im_start|>ROLE\nCONTENT<|im_end|>\n , inserts a default system message when the
   conversation does not start with one, and with a generation prompt ends with  <|im_start|>assistant\n .
   Level 1: the formatted text is shown — count a special token.
   Level 2: a conversation that starts with a system message — count without seeing the text.
   Level 3: a conversation with NO system message (the default one is added) — count. */
const DEFAULT_SYS = 'You are Qwen, created by Alibaba Cloud. You are a helpful assistant.';
const PAIRS = [['Hi', 'Hello!'], ['What is 2 + 2?', '4'], ['Name a red planet.', 'Mars.'], ['Thanks', 'You are welcome.'],
  ['Is Io a moon?', 'Yes, of Jupiter.'], ['What is the capital of France?', 'Paris.']];
const TOK = { s: '<|im_start|>', e: '<|im_end|>' };

/* conversation: question/answer pairs (user, assistant, …), n messages; odd n ends with a user question */
function convo(rng, n) {
  const msgs = [];
  for (let i = 0; i < n; i += 2) {
    const [q, a] = rng.pick(PAIRS);
    msgs.push({ role: 'user', content: q });
    if (i + 1 < n) msgs.push({ role: 'assistant', content: a });
  }
  return msgs;
}
function render(msgs, gen) {
  let s = msgs[0].role === 'system' ? '' : `${TOK.s}system\n${DEFAULT_SYS}${TOK.e}\n`;
  for (const x of msgs) s += `${TOK.s}${x.role}\n${x.content}${TOK.e}\n`;
  if (gen) s += `${TOK.s}assistant\n`;
  return s;
}
const show = msgs => msgs.map(x => `${x.role}: “${esc(x.content)}”`).join('<br>');

export default {
  id: 'llm-chat-template-count',
  skill: 'llm.chat-template',
  title: 'Reading a chat template',
  levels: 3,
  make(rng, level) {
    const which = rng.pick(['s', 'e']);
    const name = which === 's' ? '&lt;|im_start|&gt;' : '&lt;|im_end|&gt;';
    const gen = level === 1 ? true : rng.bool(0.6);
    /* with a generation prompt the chat ends with a user message (odd count); without one it ends with an answer */
    let msgs = convo(rng, level === 1 ? rng.pick([1, 3]) : gen ? rng.pick([1, 3]) : rng.pick([2, 4]));
    if (level <= 2) msgs = [{ role: 'system', content: rng.pick(['You are a pirate.', 'Answer in one word.', 'You are a kind tutor.']) }, ...msgs];
    const n = msgs.length + (msgs[0].role === 'system' ? 0 : 1);       // messages incl. the default system one
    const answer = which === 's' ? n + (gen ? 1 : 0) : n;
    const genTxt = gen ? 'with the generation prompt added at the end (so the model can start its answer)' : 'without a generation prompt';
    const prompt = level === 1
      ? `This is the exact text Qwen2.5 reads for a short chat:<pre class="m" style="white-space:pre-wrap">${esc(render(msgs, gen))}</pre>How many ${m(name)} tokens does it contain?`
      : `Qwen2.5's chat template turns this conversation into one text, ${genTxt}:<br>${show(msgs)}<br>How many ${m(name)} tokens are in that text?${level === 3 ? ' (Careful: look at how the conversation starts.)' : ''}`;
    const sol = [];
    if (msgs[0].role !== 'system') sol.push(step('no system message → the template adds the default one', `“${DEFAULT_SYS}”`));
    sol.push(step(`messages wrapped: ${n}`, `each is ${esc(TOK.s)}role … ${esc(TOK.e)}`));
    if (which === 's') sol.push(step(gen ? `${n} + 1 = ${answer}` : `${answer}`, gen ? `the generation prompt adds one more ${esc(TOK.s)}assistant` : 'no generation prompt, nothing extra'));
    else sol.push(step(`${answer}`, `one ${esc(TOK.e)} per message; the generation prompt has none (the model must write it)`));
    return {
      prompt, answerType: 'number', answer, data: { msgs, gen, which },
      hint: 'Every message is wrapped in one &lt;|im_start|&gt; … &lt;|im_end|&gt; pair. A generation prompt adds only &lt;|im_start|&gt;assistant. With no system message, a default one is added.',
      solution: steps(...sol) + ans(String(answer)),
    };
  },
  verify(p) {
    // independent: build the real text and count the token strings in it
    const { msgs, gen, which } = p.data;
    const s = render(msgs, gen), t = which === 's' ? TOK.s : TOK.e;
    return s.split(t).length - 1 === p.answer;
  },
};
