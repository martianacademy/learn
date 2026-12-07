/* Track 4.5 — how many numbers a rank-k factorisation B·C (B: m×k, C: k×n) stores, compared with the full m×n matrix. */
import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'low-rank-storage',
  skill: 'svd.lowrank',
  title: 'Low-rank storage count',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const mm = rng.int(4, 12), n = rng.int(4, 12), k = rng.int(1, 3);
      const ans1 = k * (mm + n);
      return {
        prompt: `A ${m(`${mm} × ${n}`)} matrix is replaced by a rank-${k} approximation ${m('B·C')}, where ${m(`B`)} is ${m(`${mm} × ${k}`)} and ${m('C')} is ${m(`${k} × ${n}`)}. How many numbers do ${m('B')} and ${m('C')} hold together?`,
        answerType: 'number', answer: ans1, data: { mm, n, k, kind: 'count' },
        hint: 'Count the entries of each matrix (rows × columns) and add.',
        solution: steps(step(`B: ${mm}·${k} = ${mm * k}`), step(`C: ${k}·${n} = ${k * n}`), step(`total = ${mm * k} + ${k * n} = ${ans1}`, `the full matrix has ${mm}·${n} = ${mm * n}`)) + ans(num(ans1)),
      };
    }
    if (level === 2) {
      const mm = rng.pick([50, 100, 200, 300]), n = rng.pick([50, 100, 200, 400]), k = rng.pick([2, 5, 10, 20]);
      const full = mm * n, low = k * (mm + n), saved = full - low;
      return {
        prompt: `An image is stored as a ${m(`${mm} × ${n}`)} matrix of brightness values. Its rank-${k} SVD approximation keeps ${m(`${k}`)} columns of ${m('U')} (length ${mm}), ${m(`${k}`)} rows of ${m('Vᵀ')} (length ${n}) and ${m(`${k}`)} singular values. How many fewer numbers is that than the full image?`,
        answerType: 'number', answer: full - k * (mm + n + 1), data: { mm, n, k, kind: 'svd' },
        hint: 'Full image: rows × columns. Rank-k version: k·(rows) + k·(columns) + k. Subtract.',
        solution: steps(step(`full: ${mm}·${n} = ${full}`), step(`rank ${k}: ${k}·${mm} + ${k}·${n} + ${k} = ${low + k}`), step(`difference = ${full} − ${low + k} = ${full - low - k}`)) + ans(num(full - low - k)),
      };
    }
    const d = rng.pick([512, 768, 1024, 2048, 4096]), r = rng.pick([4, 8, 16, 32]);
    const lo = 2 * d * r;
    return {
      prompt: `A layer has a ${m(`${d} × ${d}`)} weight matrix ${m('W')}. A low-rank update ${m('ΔW = B·A')} uses ${m('B')} of shape ${m(`${d} × ${r}`)} and ${m('A')} of shape ${m(`${r} × ${d}`)}. How many numbers are in ${m('B')} and ${m('A')} together?`,
      answerType: 'number', answer: lo, data: { mm: d, n: d, k: r, kind: 'count' },
      hint: 'Rows × columns for each of the two thin matrices, then add.',
      solution: steps(step(`B: ${d}·${r} = ${d * r}`), step(`A: ${r}·${d} = ${d * r}`), step(`total = ${lo}`, `the full ${d} × ${d} matrix has ${d * d} numbers, about ${num(Math.round((d * d) / lo))} times more`)) + ans(num(lo)),
    };
  },
  verify(p) {
    // independent: count entries one row of each factor at a time
    const { mm, n, k, kind } = p.data;
    let cnt = 0;
    for (let i = 0; i < mm; i++) cnt += k;      // rows of B (or U_k)
    for (let i = 0; i < k; i++) cnt += n;       // rows of C (or V_kᵀ)
    if (kind === 'svd') { cnt += k; return p.answer === mm * n - cnt; }
    return p.answer === cnt;
  },
};
