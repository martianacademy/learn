/* 9.1 — applying learned BPE merges to a word. A word starts as single letters; each merge "a + b → ab" is applied
   to EVERY place where a stands directly before b, scanning left to right without overlaps (as BPE encoders do).
   Level 1: one merge.  Level 2: two merges.  Level 3: three merges (later merges can use earlier merged pieces).
   The question asks for the number of tokens at the end.
   make() applies merges on token arrays; verify() redoes them with a string search on a space-separated form. */
import { m, step, steps, ans } from './util.js';

const WORDS = ['banana', 'balloon', 'cocoa', 'papaya', 'assess', 'bookkeeper', 'committee', 'reread', 'lollipop',
  'mississippi', 'tomato', 'coconut', 'pepper', 'letter', 'raccoon', 'kangaroo', 'yellow', 'success', 'cancan', 'tattoo'];

function applyMerge(tokens, a, b) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    if (i < tokens.length - 1 && tokens[i] === a && tokens[i + 1] === b) { out.push(a + b); i++; }
    else out.push(tokens[i]);
  }
  return out;
}
const pairsOf = tokens => {
  const seen = new Map();
  for (let i = 0; i < tokens.length - 1; i++) seen.set(tokens[i] + '\u0000' + tokens[i + 1], [tokens[i], tokens[i + 1]]);
  return [...seen.values()];
};
const show = tokens => `[${tokens.map(x => `'${x}'`).join(', ')}]`;

export default {
  id: 'llm-bpe-merge',
  skill: 'llm.tokenization.bpe',
  title: 'BPE merges: tokenize a word',
  levels: 3,
  make(rng, level) {
    const word = rng.pick(WORDS);
    let tokens = word.split('');
    const merges = [], states = [];
    for (let k = 0; k < level; k++) {
      const pairs = pairsOf(tokens);
      /* later merges prefer a pair that uses an already-merged piece, so the merges build on each other */
      const built = pairs.filter(([a, b]) => a.length > 1 || b.length > 1);
      const [a, b] = rng.pick(k > 0 && built.length && rng.bool(0.7) ? built : pairs);
      tokens = applyMerge(tokens, a, b);
      merges.push([a, b]); states.push(tokens);
    }
    const answer = tokens.length;
    const list = merges.map(([a, b], k) => `${k + 1}. ${m(`'${a}' + '${b}' → '${a + b}'`)}`).join('<br>');
    return {
      prompt: `The word ${m(`"${word}"`)} starts as ${word.length} single-letter tokens. Apply ${level === 1 ? 'this learned merge' : `these ${level} learned merges, in order`} (each merge joins <b>every</b> place where the two pieces stand side by side, left to right):<br>${list}<br>How many tokens are left?`,
      answerType: 'number', answer, data: { word, merges },
      hint: 'Write the word as letters, then go through it from the left and join every matching neighbour pair. Do the next merge on the result.',
      solution: steps(
        step(`start: ${m(show(word.split('')))}`, `${word.length} tokens`),
        ...merges.map(([a, b], k) => step(`'${a}' + '${b}': ${m(show(states[k]))}`, `${states[k].length} tokens`)),
      ) + ans(String(answer)),
    };
  },
  verify(p) {
    // independent: keep the tokens in a space-separated string and replace " a b " by " ab " with a regex
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let s = ' ' + p.data.word.split('').join(' ') + ' ';
    for (const [a, b] of p.data.merges) s = s.replace(new RegExp(` ${esc(a)} ${esc(b)}(?= )`, 'g'), ` ${a}${b}`);
    return s.trim().split(' ').length === p.answer;
  },
};
