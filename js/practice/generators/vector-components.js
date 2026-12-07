import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans, gridSVG } from './util.js';

/* Lesson 2.1: the components of an arrow = tip − tail. */
const pt = (rng, lo, hi) => [rng.int(lo, hi), rng.int(lo, hi)];
const sub = (a, b) => a.map((x, i) => x - b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const isZero = v => v.every(x => x === 0);
const move = (d) => {
  const [x, y] = d;
  const h = x === 0 ? 'no steps across' : `${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`;
  const v = y === 0 ? 'no steps up or down' : `${Math.abs(y)} ${y > 0 ? 'up' : 'down'}`;
  return `${h}, ${v}`;
};

export default {
  id: 'vector-components',
  skill: 'vectors.components',
  title: 'Components of a vector',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // read the arrow from the origin to a point on a grid
      let P; do P = pt(rng, -5, 5); while (isZero(P));
      return {
        prompt: `An arrow starts at the origin O and ends at the point P on the grid. Write the arrow as a vector.<br>${gridSVG([{ x: 0, y: 0, label: 'O' }, { x: P[0], y: P[1], label: 'P' }])}`,
        answerType: 'vector', answer: P.slice(), data: { A: [0, 0], B: P },
        hint: 'Count how many steps across (right is +, left is −) and how many steps up (up is +, down is −) it takes to go from O to P.',
        solution: steps(step(`from O = (0, 0) to P = ${vecStr(P)}`, move(P))) + ans(vecStr(P)),
      };
    }
    if (level === 2) {
      // arrow from A to B: components = B − A
      let A, B; do { A = pt(rng, -5, 5); B = pt(rng, -5, 5); } while (isZero(sub(B, A)));
      const d = sub(B, A);
      return {
        prompt: `An arrow starts at ${m(`A = ${vecStr(A)}`)} and ends at ${m(`B = ${vecStr(B)}`)}. Which vector is this arrow?`,
        answerType: 'vector', answer: d, data: { A, B },
        hint: 'A vector only records the move, not where it starts: subtract the start from the end, tip minus tail.',
        solution: steps(
          step(`B − A = (${num(B[0])} − ${pn(A[0])}, ${num(B[1])} − ${pn(A[1])})`, 'tip minus tail, position by position'),
          step(`= ${vecStr(d)}`, move(d)),
        ) + ans(vecStr(d)),
      };
    }
    // level 3: find the tip from the tail and the vector, or the tail from the tip and the vector
    let v; do v = pt(rng, -5, 5); while (isZero(v));
    const A = pt(rng, -5, 5), B = add(A, v);
    if (rng.bool()) {
      return {
        prompt: `You start at ${m(`A = ${vecStr(A)}`)} and move by the vector ${m(`v = ${vecStr(v)}`)}. At which point do you end?`,
        answerType: 'vector', answer: B, data: { find: 'tip', A, v },
        hint: 'Moving by a vector adds its components to your position.',
        solution: steps(step(`A + v = (${num(A[0])} + ${pn(v[0])}, ${num(A[1])} + ${pn(v[1])})`, move(v)), step(`= ${vecStr(B)}`)) + ans(vecStr(B)),
      };
    }
    return {
      prompt: `An arrow ${m(`v = ${vecStr(v)}`)} ends at ${m(`B = ${vecStr(B)}`)}. Where does it start?`,
      answerType: 'vector', answer: A, data: { find: 'tail', B, v },
      hint: 'Go backwards from the tip: subtract the vector from the end point.',
      solution: steps(step(`B − v = (${num(B[0])} − ${pn(v[0])}, ${num(B[1])} − ${pn(v[1])})`, 'undo the move'), step(`= ${vecStr(A)}`)) + ans(vecStr(A)),
    };
  },
  verify(p) {
    const d = p.data, a = p.answer;
    // independent: walk from the start by the answer (or by the vector) and check you land on the end
    if (d.find === 'tip') return a.every((x, i) => x - d.A[i] === d.v[i]);
    if (d.find === 'tail') return a.every((x, i) => d.B[i] - x === d.v[i]);
    return a.length === 2 && a.every((x, i) => d.A[i] + x === d.B[i]) && a.some(x => x !== 0);
  },
};
