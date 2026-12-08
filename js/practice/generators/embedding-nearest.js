import { num, vecStr, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Nearest neighbour of a toy word vector by cosine similarity (lesson 8.1).
   Level 1: 2-D, three candidates. Level 2: 2-D, the nearest by distance is a different word (cosine ≠ distance).
   Level 3: 3-D, three candidates. The best cosine beats the runner-up by at least 0.05. */
const QUERY = ['cat', 'king', 'apple', 'car', 'river', 'happy'];
const POOL = ['dog', 'tiger', 'queen', 'bread', 'bus', 'lake', 'glad', 'chair', 'music', 'stone', 'cloud', 'book'];
const dotv = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
const len = u => Math.sqrt(dotv(u, u));
const cosv = (u, v) => dotv(u, v) / (len(u) * len(v));
const dist = (u, v) => len(u.map((x, i) => x - v[i]));

export default {
  id: 'embedding-nearest',
  skill: 'ai.embedding-nearest',
  title: 'Nearest word by cosine',
  levels: 3,
  make(rng, level) {
    const n = level === 3 ? 3 : 2, k = level === 2 ? 4 : 3;
    const g = () => Array.from({ length: n }, () => rng.int(-4, 5));
    let q, cands, cs, best;
    for (let tries = 0; ; tries++) {
      do q = g(); while (dotv(q, q) === 0);
      cands = [];
      while (cands.length < k) { const v = g(); if (dotv(v, v) > 0 && !cands.some(c => c.join() === v.join())) cands.push(v); }
      cs = cands.map(v => cosv(q, v));
      const order = cs.map((c, i) => i).sort((a, b) => cs[b] - cs[a]);
      best = order[0];
      if (cs[order[0]] - cs[order[1]] < 0.05) continue;
      if (level === 2) {
        const ds = cands.map(v => dist(q, v)), near = ds.indexOf(Math.min(...ds));
        if (near === best && tries < 400) continue;
      }
      break;
    }
    const qw = rng.pick(QUERY), names = rng.shuffle(POOL).slice(0, k);
    const answer = names[best];
    const list = cands.map((v, i) => `${names[i]} = ${vecStr(v)}`).join(', &nbsp; ');
    return {
      prompt: `Toy embeddings: ${m(`${qw} = ${vecStr(q)}`)} and ${m(list)}. Which word is the nearest neighbour of <b>${qw}</b> by cosine similarity?` +
        (level === 2 ? ' (Careful: the closest point is not always the most similar direction.)' : ''),
      answerType: 'choice', choices: names.slice(), answer, data: { q, cands, names },
      hint: 'For each word compute (q·v) / (|q|·|v|). The largest cosine wins; length does not matter.',
      solution: steps(
        ...cands.map((v, i) => step(`cos(${qw}, ${names[i]}) = ${num(dotv(q, v))} / (${fmt(len(q), 3)}·${fmt(len(v), 3)}) ≈ ${fmt(cs[i], 3)}`)),
        step(`largest: ${names[best]} (${fmt(cs[best], 3)})`, level === 2 ? 'the nearest by straight-line distance is a different word: cosine compares directions, not positions' : 'highest cosine = most similar direction'),
      ) + ans(answer),
    };
  },
  verify(p) {
    // independent: law of cosines cos θ = (|a|² + |b|² − |a − b|²) / (2|a||b|), then compare with the chosen answer
    const { q, cands, names } = p.data;
    const sq = u => u.reduce((s, x) => s + x * x, 0);
    const c = cands.map(v => (sq(q) + sq(v) - sq(q.map((x, i) => x - v[i]))) / (2 * Math.sqrt(sq(q) * sq(v))));
    const i = names.indexOf(p.answer);
    return i >= 0 && c.every((x, j) => j === i || c[i] - x >= 0.05 - 1e-9);
  },
};
