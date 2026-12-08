import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Attention score q·k (lesson 8.2). Level 3 adds the scaling by √d with d = 4, so √d = 2. */
const dotv = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);

export default {
  id: 'attention-score',
  skill: 'ai.attention-score',
  title: 'Attention score q·k',
  levels: 3,
  make(rng, level) {
    const n = level === 1 ? 2 : level === 2 ? 3 : 4, lim = level === 1 ? 4 : 3;
    const g = () => Array.from({ length: n }, () => rng.int(-lim, lim));
    let q, k;
    do { q = g(); k = g(); } while (dotv(q, q) === 0 || dotv(k, k) === 0);
    const d = dotv(q, k), scaled = level === 3;
    const answer = scaled ? d / 2 : d;
    const work = [step(`q·k = ${q.map((x, i) => `${pn(x)}·${pn(k[i])}`).join(' + ')} = ${num(d)}`, 'multiply position by position, then add')];
    if (scaled) work.push(step(`score = ${num(d)} / √4 = ${num(d)} / 2 = ${num(answer)}`, 'divide by √d, where d = 4 is the length of each vector'));
    return {
      prompt: scaled
        ? `A query ${m(`q = ${vecStr(q)}`)} and a key ${m(`k = ${vecStr(k)}`)} have d = 4 entries. Find the <b>scaled</b> attention score ${m('q·k / √d')}.`
        : `Find the attention score ${m('q·k')} for the query ${m(`q = ${vecStr(q)}`)} and the key ${m(`k = ${vecStr(k)}`)}.`,
      answerType: 'number', answer, data: { q, k, scaled },
      hint: scaled ? 'Compute the dot product first, then divide by √4 = 2.' : 'The score is the dot product: multiply matching entries and add.',
      solution: steps(...work) + ans(num(answer)),
    };
  },
  verify(p) {
    // independent: polarisation identity q·k = (|q + k|² − |q − k|²) / 4
    const { q, k, scaled } = p.data;
    const sq = v => v.reduce((s, x) => s + x * x, 0);
    const d = (sq(q.map((x, i) => x + k[i])) - sq(q.map((x, i) => x - k[i]))) / 4;
    return Math.abs((scaled ? d / 2 : d) - p.answer) < 1e-9;
  },
};
