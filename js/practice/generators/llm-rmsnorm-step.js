/* 9.5 — RMSNorm of a 4-number vector: rms = √(mean of squares), n = x / rms (⊙ g at level 3). ε is taken as 0.
   Vectors are chosen so the rms is a whole number. verify() rebuilds x from the answer (n / g · rms) and checks
   that the normalised vector has mean square 1 (before the gains). */
import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* all integer vectors in [−9, 9]⁴ whose squares add up to 4r² (so rms = r is whole), r ≥ 2, not all the same size;
   grouped by r so each rms is equally likely */
const BY_R = new Map();
for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c++) for (let d = -9; d <= 9; d++) {
  const s = a * a + b * b + c * c + d * d, r = Math.sqrt(s / 4);
  if (s > 0 && Number.isInteger(r) && r >= 2 && new Set([a, b, c, d].map(Math.abs)).size >= 2) {
    if (!BY_R.has(r)) BY_R.set(r, []);
    BY_R.get(r).push([a, b, c, d]);
  }
}
const RS = [...BY_R.keys()].sort((p, q) => p - q);

export default {
  id: 'llm-rmsnorm-step',
  skill: 'llm.rmsnorm',
  title: 'RMSNorm by hand',
  levels: 3,
  make(rng, level) {
    const x = rng.pick(BY_R.get(rng.pick(RS)));
    const ss = x.reduce((s, v) => s + v * v, 0), ms = ss / 4, r = Math.sqrt(ms);
    const g = level === 3 ? [rng.pick([1, 2, 3]), rng.pick([1, 2, 3]), rng.pick([1, 2, 3]), rng.pick([1, 2, 3])] : [1, 1, 1, 1];
    const n = x.map((v, i) => (v / r) * g[i]);
    const st = [
      step(`squares: ${x.map(v => `${pn(v)}²`).join(' + ')} = ${num(ss)}`, 'square every entry and add'),
      step(`mean of squares = ${num(ss)} / 4 = ${num(ms)}`),
      step(`rms = √${num(ms)} = ${num(r)}`, 'ε is so small that we leave it out here'),
    ];
    if (level >= 2) st.push(step(`x / rms = ${vecStr(x.map(v => v / r))}`, 'divide every entry by the rms'));
    if (level === 3) st.push(step(`⊙ g = ${vecStr(x.map(v => v / r))} ⊙ ${vecStr(g)} = ${vecStr(n)}`, 'multiply entry by entry by the gains'));
    const base = `Apply RMSNorm (take ${m('ε = 0')}) to the token vector ${m(`x = ${vecStr(x)}`)}`;
    const prompt = level === 1 ? `${base}. First step: what is its ${m('rms = √((x₁² + x₂² + x₃² + x₄²) / 4)')}?`
      : level === 2 ? `${base} with all gains equal to 1. What is the normalised vector ${m('n = x / rms')}? Fractions are fine.`
      : `${base} with learned gains ${m(`g = ${vecStr(g)}`)}. What is ${m('n = (x / rms) ⊙ g')} (multiply entry by entry)? Fractions are fine.`;
    return {
      prompt,
      answerType: level === 1 ? 'number' : 'vector',
      answer: level === 1 ? r : n,
      labels: level === 1 ? undefined : ['n₁', 'n₂', 'n₃', 'n₄'],
      data: { x, g, level },
      hint: level === 1 ? 'Square the 4 entries, add them, divide by 4, then take the square root.' : 'Find the rms first (square, average, square root), then divide every entry by it.',
      solution: steps(...st) + ans(level === 1 ? num(r) : vecStr(n)),
    };
  },
  verify(p) {
    const { x, g, level } = p.data;
    const r = Math.hypot(...x) / 2; // √(Σx²) / √4
    if (level === 1) return Math.abs(r - p.answer) < 1e-9;
    const raw = p.answer.map((v, i) => v / g[i]);                       // undo the gains
    const msq = raw.reduce((s, v) => s + v * v, 0) / 4;                  // must be 1 after the norm
    return Math.abs(msq - 1) < 1e-9 && raw.every((v, i) => Math.abs(v * r - x[i]) < 1e-9);
  },
};
