import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Supervised fine-tuning loss on the answer tokens only (lesson 9.10).
   A chat example is one token sequence; the loss is the same next-token loss as in pretraining, but averaged only
   over the assistant's answer tokens (the prompt tokens are given, not learned).
   Level 1: 2 answer tokens.  Level 2: 3 answer tokens incl. <|im_end|>.  Level 3: 4 answer tokens incl. <|im_end|>. */
const PS = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];
const ANSWERS = [['Paris', '.'], ['Mars', '.'], ['4', '.'], ['Yes', '!'], ['Jupiter', '.']];
const PROMPTS = ['What is the capital of France?', 'Name a red planet.', 'What is 2 + 2?', 'Is Io a moon?', 'Which planet does Io go around?'];
const f3 = x => fmt(x, 3);

export default {
  id: 'llm-answer-only-loss',
  skill: 'llm.sft-loss',
  title: 'Fine-tuning loss on the answer',
  levels: 3,
  make(rng, level) {
    const qi = rng.int(0, PROMPTS.length - 1);
    const words = level === 1 ? ANSWERS[qi] : level === 2 ? [...ANSWERS[qi], '<|im_end|>'] : ['The', ...ANSWERS[qi], '<|im_end|>'];
    const ps = words.map(() => rng.pick(PS));
    const nPrompt = rng.int(3, 6);
    const pPrompt = Array.from({ length: 2 }, () => rng.pick([0.01, 0.02, 0.05, 0.1]));
    const ls = ps.map(p => -Math.log(p)), S = ls.reduce((a, b) => a + b, 0), L = S / ps.length;
    const shown = words.map((w, i) => `“${w.replace(/</g, '&lt;').replace(/>/g, '&gt;')}”: ${num(ps[i])}`).join(', ');
    return {
      prompt: `A fine-tuning example: the user asks ${m(`“${PROMPTS[qi]}”`)} and the answer to learn is ${m(`“${words.map(w => w.replace(/</g, '&lt;').replace(/>/g, '&gt;')).join(' ')}”`)}. For the prompt tokens the model gives the next token tiny probabilities such as ${m(pPrompt.map(num).join(', '))} (there are ${nPrompt} more like them). For the answer tokens it gives ${m(shown)}. With the loss computed on the <b>answer tokens only</b>, what is the average loss? Round to 2 decimal places.`,
      answerType: 'number', answer: L, tol: 0.005, data: { ps },
      hint: 'Ignore every prompt token. Take −ln p for each answer token only, then average over the answer tokens.',
      solution: steps(
        step('prompt tokens: skipped', 'the question is given; the model is not graded on predicting it'),
        step(ps.map(p => `−ln(${num(p)})`).join(' + ') + ` = ${f3(S)}`, 'answer tokens only'),
        step(`${f3(S)} / ${ps.length} ≈ ${f3(L)}`, 'average over the answer tokens'),
      ) + ans(L.toFixed(2)),
    };
  },
  verify(p) {
    const ps = p.data.ps, prod = ps.reduce((a, b) => a * b, 1);
    return Math.abs(-Math.log(prod) / ps.length - p.answer) < 1e-9;
  },
};
