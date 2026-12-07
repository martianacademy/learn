import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.3: nearest-neighbour search by distance. Squared distances are compared (same order as distances). */
const NAMES = ['A', 'B', 'C', 'D'];
const sqd = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
const rootStr = k => (Number.isInteger(Math.sqrt(k)) ? num(Math.sqrt(k)) : `√${k} ≈ ${Math.sqrt(k).toFixed(2)}`);

export default {
  id: 'nearest-neighbour',
  skill: 'vectors.nearest',
  title: 'Nearest neighbour',
  levels: 3,
  make(rng, level) {
    const n = level === 3 ? 3 : 2, count = level === 2 ? 4 : 3;
    const pt = () => Array.from({ length: n }, () => rng.int(-5, 5));
    const q = pt();
    let P, d2;
    do {
      P = Array.from({ length: count }, pt);
      d2 = P.map(p => sqd(p, q));
      // distinct distances and no point on top of q; at level 2+ make the race close (gap ≤ 6)
    } while (new Set(d2).size < count || d2.includes(0) || (level >= 2 && Math.min(...d2.filter(x => x !== Math.min(...d2))) - Math.min(...d2) > 6));
    const best = d2.indexOf(Math.min(...d2));
    const names = NAMES.slice(0, count);
    return {
      prompt: `A search engine stores the points ${names.map((nm, i) => m(`${nm} = ${vecStr(P[i])}`)).join(', ')}. Which one is nearest to the query ${m(`q = ${vecStr(q)}`)}?`,
      answerType: 'choice', choices: names, answer: names[best], data: { q, P },
      hint: 'Find the distance from q to each point: subtract, square, add, take the root. You can compare the squared distances directly — the smallest one wins.',
      solution: steps(...P.map((p, i) => step(
        `|${names[i]} − q|² = ${p.map((x, j) => `${pn(x - q[j])}²`).join(' + ')} = ${d2[i]}`,
        `distance ${rootStr(d2[i])}${i === best ? ' — the smallest' : ''}`))) + ans(names[best]),
    };
  },
  verify(p) {
    // independent: real distances with Math.hypot, then pick the smallest
    const { q, P } = p.data;
    const dist = P.map(pt => Math.hypot(...pt.map((x, i) => x - q[i])));
    let k = 0;
    for (let i = 1; i < dist.length; i++) if (dist[i] < dist[k]) k = i;
    return p.answer === NAMES[k] && dist.filter(x => Math.abs(x - dist[k]) < 1e-9).length === 1;
  },
};
