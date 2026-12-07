/* 3.2 — matrix times vector (row view in the solution; verify() uses the column view). */
import { num, pn, vecStr, matHTML, colHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const mat = (rng, r, c, lo, hi) => Array.from({ length: r }, () => Array.from({ length: c }, () => rng.int(lo, hi)));

export default {
  id: 'matrix-vector-product',
  skill: 'matrices.matvec',
  title: 'Matrix times vector',
  levels: 3,
  make(rng, level) {
    let r, c;
    if (level === 1) { r = 2; c = 2; } else { [r, c] = rng.pick([[2, 3], [3, 2], [3, 3]]); }
    const lo = level === 1 ? -4 : -5, hi = level === 1 ? 5 : 5;
    const A = mat(rng, r, c, lo, hi), x = Array.from({ length: c }, () => rng.int(-4, 4));
    if (x.every(v => v === 0)) x[0] = rng.nz(-4, 4);
    const bias = level === 3 ? Array.from({ length: r }, () => rng.int(-5, 5)) : null;
    const Ax = A.map(row => row.reduce((s, a, k) => s + a * x[k], 0));
    const y = bias ? Ax.map((v, i) => v + bias[i]) : Ax;
    const rowSteps = A.map((row, i) => step(`row ${i + 1}: ${row.map((a, k) => `${pn(a)}·${pn(x[k])}`).join(' + ')} = ${num(Ax[i])}`));
    const what = bias ? `${m('y = W·x + b')} for` : `${m('A·x')} for`;
    const name = bias ? 'W' : 'A';
    return {
      prompt: `Compute ${what}<div style="margin:8px 0">${m(name + ' =')} ${matHTML(A)} &nbsp; ${m('x =')} ${colHTML(x)}${bias ? ` &nbsp; ${m('b =')} ${colHTML(bias)}` : ''}</div>`,
      answerType: 'vector', answer: y, data: { A, x, bias },
      hint: bias ? 'First W·x: each entry is one row of W dotted with x. Then add b entry by entry.' : 'Each entry of the answer is one row of the matrix dotted with x.',
      solution: steps(
        ...rowSteps,
        ...(bias ? [step(`W·x + b = ${vecStr(Ax)} + ${vecStr(bias)} = ${vecStr(y)}`, 'add the bias entry by entry')] : []),
      ) + ans(vecStr(y)),
    };
  },
  verify(p) {
    // column view: x₁·(column 1) + x₂·(column 2) + …
    const { A, x, bias } = p.data;
    const out = A.map(() => 0);
    for (let k = x.length - 1; k >= 0; k--) A.forEach((row, i) => { out[i] += x[k] * row[k]; });
    if (bias) bias.forEach((b, i) => { out[i] += b; });
    return out.length === p.answer.length && out.every((v, i) => v === p.answer[i]);
  },
};
