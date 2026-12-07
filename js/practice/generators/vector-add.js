import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const vec = (rng, n, lo, hi) => Array.from({ length: n }, () => rng.int(lo, hi));

export default {
  id: 'vector-add',
  skill: 'vectors.add',
  title: 'Add and scale vectors',
  levels: 3,
  make(rng, level) {
    const n = level >= 3 && rng.bool(0.4) ? 3 : 2;
    const u = vec(rng, n, -6, 6), v = vec(rng, n, -6, 6);
    let a, b, expr;
    if (level === 1) { a = 1; b = 1; expr = 'u + v'; }
    else if (level === 2) {
      if (rng.bool()) { a = 1; b = -1; expr = 'u − v'; }
      else { a = rng.pick([-3, -2, 2, 3, 4]); b = 0; expr = `${num(a)}u`; }
    } else {
      a = rng.pick([-3, -2, -1, 2, 3]); b = rng.pick([-3, -2, -1, 1, 2, 3]);
      expr = `${a === -1 ? '−' : num(a)}u ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : num(Math.abs(b))}v`;
    }
    const answer = u.map((ui, i) => a * ui + b * v[i]);
    const comp = i => {
      const parts = [];
      if (a !== 0) parts.push(a === 1 ? pn(u[i]) : `${pn(a)}·${pn(u[i])}`);
      if (b !== 0) parts.push(b === 1 ? pn(v[i]) : `${pn(b)}·${pn(v[i])}`);
      return `${parts.join(' + ')} = ${num(answer[i])}`;
    };
    const names = ['first', 'second', 'third'];
    const uses = b !== 0;
    return {
      prompt: `Let ${m(`u = ${vecStr(u)}`)}${uses ? ` and ${m(`v = ${vecStr(v)}`)}` : ''}. Find ${m(expr)}.`,
      answerType: 'vector', answer, data: { u, v, a, b },
      hint: b === 0
        ? 'Multiply every number inside u by the scalar.'
        : 'Work one position at a time: combine the first numbers, then the second numbers' + (n === 3 ? ', then the third.' : '.') + (b < 0 ? ' Subtracting is adding the negative.' : ''),
      solution: steps(...answer.map((_, i) => step(comp(i), `${names[i]} component`))) + ans(vecStr(answer)),
    };
  },
  verify(p) {
    const { u, v, a, b } = p.data;
    // independent: build a·u and b·v separately, then add
    const au = [], bv = [];
    for (const x of u) au.push(x * a);
    for (const x of v) bv.push(x * b);
    const sum = au.map((x, i) => x + bv[i]);
    return sum.length === p.answer.length && sum.every((x, i) => x === p.answer[i]);
  },
};
