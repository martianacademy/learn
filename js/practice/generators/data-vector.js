import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.1: data as vectors. Toy houses described in words → a vector in a stated order. */
const FIELDS = {
  size: { lo: 40, hi: 200, say: v => `size ${v} m²`, diff: d => `B is ${Math.abs(d)} m² ${d > 0 ? 'larger' : 'smaller'}` },
  rooms: { lo: 1, hi: 6, say: v => `${v} room${v === 1 ? '' : 's'}`, diff: d => `B has ${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} room${Math.abs(d) === 1 ? '' : 's'}` },
  age: { lo: 0, hi: 60, say: v => `${v} year${v === 1 ? '' : 's'} old`, diff: d => `B is ${Math.abs(d)} year${Math.abs(d) === 1 ? '' : 's'} ${d > 0 ? 'older' : 'younger'}` },
};
const KEYS = ['size', 'rooms', 'age'];
const house = rng => ({ size: 5 * rng.int(FIELDS.size.lo / 5, FIELDS.size.hi / 5), rooms: rng.int(1, 6), age: rng.int(0, 60) });
const order = keys => `(${keys.join(', ')})`;

export default {
  id: 'data-vector',
  skill: 'vectors.data',
  title: 'Data as vectors',
  levels: 3,
  make(rng, level) {
    const keys = level === 1 ? KEYS.slice() : rng.shuffle(KEYS);
    if (level <= 2) {
      const h = house(rng);
      const said = rng.shuffle(KEYS).map(k => FIELDS[k].say(h[k]));
      const answer = keys.map(k => h[k]);
      return {
        prompt: `A house listing says: ${said[0]}, ${said[1]}, ${said[2]}. Write it as a vector in the order ${m(order(keys))}.`,
        answerType: 'vector', answer, data: { h, keys },
        labels: keys.map(k => `${k}`),
        hint: 'Each position of the vector has a fixed meaning. Put each number in the position the order asks for.',
        solution: steps(...keys.map((k, i) => step(`position ${i + 1} = ${k} = ${num(h[k])}`))) + ans(vecStr(answer)),
      };
    }
    // level 3: the difference between two houses, B − A, in the given order
    const a = house(rng), b = house(rng);
    const A = keys.map(k => a[k]), B = keys.map(k => b[k]);
    const d = B.map((x, i) => x - A[i]);
    return {
      prompt: `Houses are stored as vectors ${m(order(keys))}. House A is ${m(vecStr(A))} and house B is ${m(vecStr(B))}. Find ${m('B − A')}, the vector that says how B differs from A.`,
      answerType: 'vector', answer: d, data: { A, B, keys },
      hint: 'Subtract position by position: each entry says how much more (or, if negative, less) of that feature B has.',
      solution: steps(...keys.map((k, i) => step(`${k}: ${num(B[i])} − ${pn(A[i])} = ${num(d[i])}`,
        d[i] === 0 ? 'the same' : FIELDS[k].diff(d[i])))) + ans(vecStr(d)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.h) {
      // independent: read each answer entry back by its label and compare with the house record
      return p.answer.length === 3 && p.labels.every((k, i) => d.h[k] === p.answer[i]);
    }
    return p.answer.every((x, i) => d.A[i] + x === d.B[i]);
  },
};
