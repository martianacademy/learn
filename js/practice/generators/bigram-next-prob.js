import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Next-character probability from a bigram count table or short string (lesson 8.4).
   Level 1: read one row of a bigram count table (no smoothing), exact fraction.
   Level 2: count bigrams directly in a short 3-letter string, exact fraction.
   Level 3: add-1 (Laplace) smoothing (count + 1) / (row total + V). */
const ALPH = ['a', 'b', 'c', 'd'];

export default {
  id: 'bigram-next-prob',
  skill: 'ai.bigram-next-prob',
  title: 'Next-character probability (bigram)',
  levels: 3,
  make(rng, level) {
    if (level === 2) {
      const vocab = ['a', 'b', 'c'];
      let str = '', cur, nxt, total, hits;
      for (;;) {
        const len = rng.int(8, 12);
        str = Array.from({ length: len }, () => rng.pick(vocab)).join('');
        cur = rng.pick(vocab);
        nxt = rng.pick(vocab);
        total = 0; hits = 0;
        for (let i = 0; i < str.length - 1; i++) {
          if (str[i] === cur) {
            total++;
            if (str[i + 1] === nxt) hits++;
          }
        }
        if (total >= 2 && total <= 6) break;
      }
      const answer = hits / total;
      const pairs = [];
      for (let i = 0; i < str.length - 1; i++) {
        if (str[i] === cur) pairs.push(`${str[i]}${str[i + 1]}`);
      }
      return {
        prompt: `A bigram language model is trained on the tiny text ${m(`"${str}"`)} (no smoothing). Find ${m(`P(${nxt} | ${cur})`)}, the probability that ${m(`'${nxt}'`)} comes right after ${m(`'${cur}'`)}. Give a fraction or round to 2 decimal places.`,
        answerType: 'number', answer, tol: 0.005,
        data: { kind: 'string', str, cur, nxt, smooth: 0, V: vocab.length },
        hint: `Find every time '${cur}' appears before another character in "${str}". Count how many of those pairs are "${cur}${nxt}", then divide by the total.`,
        solution: steps(
          step(`pairs starting with '${cur}': ${pairs.join(', ')} (${total} total)`),
          step(`pairs equal to '${cur}${nxt}': ${hits}`),
          step(`P(${nxt} | ${cur}) = ${hits} / ${total}` + (Number.isInteger(answer) ? ` = ${num(answer)}` : ` ≈ ${fmt(answer, 3)}`)),
        ) + ans(num(answer)),
      };
    }

    // Level 1 (no smoothing) and Level 3 (add-1 smoothing) from a count row
    const V = level === 1 ? 3 : 4;
    const vocab = ALPH.slice(0, V);
    const cur = rng.pick(vocab);
    const counts = vocab.map(() => rng.int(0, 5));
    if (counts.reduce((a, b) => a + b, 0) < 2) counts[0] += 3;
    const askIdx = rng.int(0, V - 1);
    const nxt = vocab[askIdx];
    const smooth = level === 3 ? 1 : 0;
    const rowSum = counts.reduce((a, b) => a + b, 0);
    const numVal = counts[askIdx] + smooth;
    const denVal = rowSum + smooth * V;
    const answer = numVal / denVal;
    const tableStr = vocab.map((c, i) => `${c}: ${counts[i]}`).join(', &nbsp; ');

    const prompt = smooth
      ? `In a corpus over the ${V}-character alphabet ${m(`{${vocab.join(', ')}}`)}, the characters following ${m(`'${cur}'`)} occurred with counts ${m(tableStr)}. Using <b>add-1 smoothing</b>, find ${m(`P(${nxt} | ${cur})`)}. Give a fraction or round to 2 decimal places.`
      : `In a bigram table, the characters following ${m(`'${cur}'`)} occurred with counts ${m(tableStr)} (no smoothing). Find ${m(`P(${nxt} | ${cur})`)}. Give a fraction or round to 2 decimal places.`;

    const work = smooth
      ? [
          step(`add 1 to every count: ${vocab.map((c, i) => `${c}: ${counts[i] + 1}`).join(', ')}`, 'add-1 smoothing prevents zero probabilities'),
          step(`smoothed total = ${counts.map(c => c + 1).join(' + ')} = ${denVal}`, `same as ${rowSum} + ${V}`),
          step(`P(${nxt} | ${cur}) = ${numVal} / ${denVal} ≈ ${fmt(answer, 3)}`),
        ]
      : [
          step(`row total = ${counts.join(' + ')} = ${denVal}`),
          step(`P(${nxt} | ${cur}) = ${numVal} / ${denVal}` + (Number.isInteger(answer) ? ` = ${num(answer)}` : ` ≈ ${fmt(answer, 3)}`)),
        ];

    return {
      prompt,
      answerType: 'number', answer, tol: 0.005,
      data: { kind: 'row', vocab, counts, askIdx, smooth, V },
      hint: smooth
        ? `Add 1 to every character's count (so the denominator increases by V = ${V}), then divide.`
        : `Divide the count for '${nxt}' by the sum of all counts in the row.`,
      solution: steps(...work) + ans(num(answer)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.kind === 'string') {
      const pairs = [...d.str].slice(0, -1).map((ch, i) => ch + d.str[i + 1]);
      const matching = pairs.filter(pair => pair[0] === d.cur);
      const hits = matching.filter(pair => pair[1] === d.nxt).length;
      if (matching.length === 0) return false;
      return Math.abs(hits / matching.length - p.answer) < 1e-12;
    }
    const smoothed = d.counts.map(c => c + d.smooth);
    const total = smoothed.reduce((a, b) => a + b, 0);
    if (total <= 0) return false;
    return Math.abs(smoothed[d.askIdx] / total - p.answer) < 1e-12 && p.answer >= 0 && p.answer <= 1;
  },
};
