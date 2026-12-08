import { num, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'relu-forward',
  skill: 'ml.relu',
  title: 'ReLU activation',
  levels: 3,
  make(rng, level) {
    const n = level === 1 ? 3 : 4;
    const z = Array.from({ length: n }, () => rng.int(-8, 8));
    if (z.every(v => v >= 0)) z[rng.int(0, n - 1)] = -rng.int(1, 7);
    if (z.every(v => v <= 0)) z[rng.int(0, n - 1)] = rng.int(1, 7);

    if (level === 3) {
      // ReLU(z + b) where b is a bias vector
      const b = Array.from({ length: n }, () => rng.int(-4, 4));
      const pre = z.map((v, i) => v + b[i]);
      const out = pre.map(v => Math.max(0, v));
      return {
        prompt: `Compute ${m('ReLU(z + b)')} for ${m(`z = ${vecStr(z)}`)} and ${m(`b = ${vecStr(b)}`)}.`,
        answerType: 'vector', answer: out, data: { z, b },
        hint: 'Add z + b position by position first, then replace every negative entry with 0.',
        solution: steps(
          step(`z + b = ${vecStr(pre)}`, 'add bias position by position'),
          step(`ReLU(${vecStr(pre)}) = ${vecStr(out)}`, 'keep positive numbers, set negatives to 0'),
        ) + ans(vecStr(out)),
      };
    }

    const out = z.map(v => Math.max(0, v));
    return {
      prompt: `Apply ${m('ReLU(x) = max(0, x)')} entry by entry to ${m(`z = ${vecStr(z)}`)}.`,
      answerType: 'vector', answer: out, data: { z },
      hint: 'Keep every positive number as it is, and replace every negative number with 0.',
      solution: steps(
        step(z.map((v, i) => `max(0, ${num(v)}) = ${num(out[i])}`).join(',  '), 'apply ReLU to each entry'),
      ) + ans(vecStr(out)),
    };
  },
  verify(p) {
    // independent: ReLU(v) = (v + |v|) / 2
    const d = p.data;
    const pre = d.b ? d.z.map((v, i) => v + d.b[i]) : d.z;
    const check = pre.map(v => (v + Math.abs(v)) / 2);
    return check.length === p.answer.length && check.every((v, i) => Math.abs(v - p.answer[i]) < 1e-12);
  },
};
