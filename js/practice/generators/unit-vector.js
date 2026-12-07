import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Lesson 2.3: normalising. Integer vectors with whole-number length, so the answers are exact fractions. */
const T2 = [[3, 4], [6, 8], [5, 12], [8, 15], [0, 5], [0, 2], [12, 16], [9, 12]];
const T3 = [[1, 2, 2], [2, 3, 6], [2, 6, 9], [4, 4, 7], [1, 4, 8], [2, 1, 2], [0, 3, 4]];
const signed = (rng, t) => rng.shuffle(t).map(x => x * rng.sign());
const len = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));

export default {
  id: 'unit-vector',
  skill: 'vectors.unit',
  title: 'Unit vectors',
  levels: 3,
  make(rng, level) {
    const v = signed(rng, level === 2 ? rng.pick(T3) : rng.pick(T2));
    const L = Math.round(len(v));
    const k = level === 3 ? rng.pick([1, 2, 3, 5, 10, 26]) * (rng.bool(0.5) ? 1 : 2) : 1;
    const answer = v.map(x => (k * x) / L);
    const sqs = v.map(x => `${pn(x)}²`).join(' + ');
    const s1 = step(`|v| = √(${sqs}) = √${L * L} = ${L}`, 'length first');
    const s2 = step(`v / |v| = ${vecStr(v)} / ${L} = ${vecStr(v.map(x => x / L))}`, 'divide every entry by the length');
    return {
      prompt: level === 3
        ? `Find the vector of length ${m(num(k))} that points the same way as ${m(`v = ${vecStr(v)}`)}. Fractions are fine.`
        : `Find the unit vector in the direction of ${m(`v = ${vecStr(v)}`)}. Fractions are fine.`,
      answerType: 'vector', answer, data: { v, k },
      hint: level === 3
        ? `First make a unit vector (divide v by its length), then multiply it by ${num(k)}.`
        : 'Find the length |v| first, then divide every entry of v by it.',
      solution: steps(s1, s2, ...(level === 3 ? [step(`${num(k)} · ${vecStr(v.map(x => x / L))} = ${vecStr(answer)}`, `stretch the unit vector to length ${num(k)}`)] : []))
        + ans(vecStr(answer)),
    };
  },
  verify(p) {
    const { v, k } = p.data, a = p.answer;
    // independent: the answer must have length k and point exactly the same way as v (Cauchy–Schwarz equality, a·v = |a||v| > 0)
    const la = Math.hypot(...a), lv = Math.hypot(...v), dot = a.reduce((s, x, i) => s + x * v[i], 0);
    return Math.abs(la - k) < 1e-9 && dot > 0 && Math.abs(dot - la * lv) < 1e-9 * Math.max(1, la * lv);
  },
};
