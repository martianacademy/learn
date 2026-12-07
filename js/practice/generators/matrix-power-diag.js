/* Track 4.4 — Aᵏ = P·Dᵏ·P⁻¹ for a diagonalised 2×2 matrix (det P = 1, so everything stays integer). */
import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));

export default {
  id: 'matrix-power-diag',
  skill: 'eigen.power',
  title: 'Matrix powers by diagonalization',
  levels: 3,
  make(rng, level) {
    let s, t, l1, l2, k, P, Pi, Dk, Ak;
    for (;;) {
      s = rng.int(-2, 2); t = rng.int(-1, 1);
      if (s === 0 && t === 0) continue;
      const L = level === 1 ? [-1, 0, 1, 2] : [-2, -1, 0, 1, 2, 3];
      l1 = rng.pick(L); l2 = rng.pick(L);
      if (l1 === l2) continue;
      k = level === 1 ? 2 : level === 2 ? rng.int(3, 4) : rng.int(4, 6);
      P = [[1, s], [t, s * t + 1]]; Pi = [[s * t + 1, -s], [-t, 1]];
      Dk = [[l1 ** k, 0], [0, l2 ** k]];
      Ak = mul(mul(P, Dk), Pi);
      if (Ak.flat().every(x => Math.abs(x) <= 999)) break;
    }
    const A = mul(mul(P, [[l1, 0], [0, l2]]), Pi);
    return {
      prompt: `${m(`A = ${matHTML(A)}`)} is diagonalised as ${m(`A = P·D·P⁻¹`)} with ${m(`P = ${matHTML(P)}`)}, ${m(`D = ${matHTML([[l1, 0], [0, l2]])}`)}, ${m(`P⁻¹ = ${matHTML(Pi)}`)}. Find ${m(`A<sup>${k}</sup>`)}.`,
      answerType: 'matrix', answer: Ak, data: { A, k },
      hint: `Aᵏ = P·Dᵏ·P⁻¹, and a diagonal matrix is raised to a power entry by entry: Dᵏ has ${pn(l1)}ᵏ and ${pn(l2)}ᵏ on its diagonal.`,
      solution: steps(
        step(`D<sup>${k}</sup> = ${matHTML(Dk)}`, `${pn(l1)}<sup>${k}</sup> = ${num(l1 ** k)} and ${pn(l2)}<sup>${k}</sup> = ${num(l2 ** k)}`),
        step(`P·D<sup>${k}</sup> = ${matHTML(mul(P, Dk))}`),
        step(`A<sup>${k}</sup> = (P·D<sup>${k}</sup>)·P⁻¹ = ${matHTML(Ak)}`),
      ) + ans(`A<sup>${k}</sup>`),
    };
  },
  verify(p) {
    // independent: multiply A by itself k times
    const { A, k } = p.data;
    let R = [[1, 0], [0, 1]];
    for (let i = 0; i < k; i++) R = mul(R, A);
    return R.every((r, i) => r.every((x, j) => x === p.answer[i][j]));
  },
};
