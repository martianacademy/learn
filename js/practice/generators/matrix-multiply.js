/* 3.4 — matrix times matrix: entry = row · column, the shape rule (m×n)(n×p) = m×p. */
import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const mat = (rng, r, c, lo, hi) => Array.from({ length: r }, () => Array.from({ length: c }, () => rng.int(lo, hi)));
const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const mStr = M => `[${M.map(r => r.map(num).join(', ')).join('; ')}]`;
const YES = 'Yes, it is defined', NO = 'No, the shapes do not fit';

export default {
  id: 'matrix-multiply',
  skill: 'matrices.matmul',
  title: 'Matrix times matrix',
  levels: 3,
  make(rng, level) {
    if (level === 2) {
      const kind = rng.pick(['entry', 'shape', 'defined']);
      if (kind === 'entry') {
        const [r, n, c] = rng.pick([[2, 3, 2], [3, 2, 3], [2, 3, 3], [3, 3, 2], [3, 3, 3]]);
        const A = mat(rng, r, n, -5, 5), B = mat(rng, n, c, -5, 5);
        const i = rng.int(1, r), j = rng.int(1, c);
        const colj = B.map(row => row[j - 1]);
        const v = A[i - 1].reduce((s, a, k) => s + a * colj[k], 0);
        return {
          prompt: `Let ${m('C = A·B')}. Find only the entry ${m(`c in row ${i}, column ${j}`)}.<div style="margin:8px 0">${m('A =')} ${matHTML(A)} &nbsp; ${m('B =')} ${matHTML(B)}</div>`,
          answerType: 'number', answer: v, data: { A, B, i, j },
          hint: `Take row ${i} of A and column ${j} of B, and compute their dot product.`,
          solution: steps(
            step(`row ${i} of A = (${A[i - 1].map(num).join(', ')}), column ${j} of B = (${colj.map(num).join(', ')})`),
            step(`${A[i - 1].map((a, k) => `${pn(a)}·${pn(colj[k])}`).join(' + ')} = ${num(v)}`, 'dot product'),
          ) + ans(num(v)),
        };
      }
      const a = rng.int(1, 6), b = rng.int(1, 6);
      if (kind === 'shape') {
        const c = rng.int(1, 6);
        return {
          prompt: `${m('A')} has shape ${m(`${a} × ${b}`)} and ${m('B')} has shape ${m(`${b} × ${c}`)}. What is the shape of ${m('A·B')}?`,
          answerType: 'vector', labels: ['rows', 'columns'], answer: [a, c], data: { a, b, b2: b, c },
          hint: 'The inside numbers must match and disappear; the outside numbers give the shape.',
          solution: steps(step(`(${a} × ${b})·(${b} × ${c})`, `inside numbers ${b} and ${b} match`), step(`result: ${a} × ${c}`, 'keep the outside numbers')) + ans(`${a} × ${c}`),
        };
      }
      const fits = rng.bool(0.5);
      let b2 = fits ? b : rng.int(1, 6);
      if (!fits && b2 === b) b2 = b === 6 ? 1 : b + 1;
      const c = rng.int(1, 6);
      return {
        prompt: `${m('A')} has shape ${m(`${a} × ${b}`)} and ${m('B')} has shape ${m(`${b2} × ${c}`)}. Can you compute ${m('A·B')}?`,
        answerType: 'choice', choices: [YES, NO], answer: b === b2 ? YES : NO, data: { a, b, b2, c },
        hint: 'A·B needs: number of columns of A = number of rows of B.',
        solution: steps(step(`columns of A = ${b}, rows of B = ${b2}`, b === b2 ? 'equal, so every row of A can be dotted with every column of B' : 'not equal, so a row of A and a column of B have different lengths')) + ans(b === b2 ? `yes, shape ${a} × ${c}` : 'no'),
      };
    }
    const [r, n, c] = level === 1 ? [2, 2, 2] : rng.pick([[2, 3, 2], [3, 2, 3], [2, 2, 3], [3, 2, 2], [2, 3, 3]]);
    const lim = level === 1 ? 4 : 3;
    const A = mat(rng, r, n, -lim, lim), B = mat(rng, n, c, -lim, lim);
    const C = mul(A, B);
    const lines = [];
    C.forEach((row, i) => row.forEach((v, j) => lines.push(step(`c${i + 1}${j + 1} = ${A[i].map((a, k) => `${pn(a)}·${pn(B[k][j])}`).join(' + ')} = ${num(v)}`))));
    return {
      prompt: `Compute ${m('A·B')}.<div style="margin:8px 0">${m('A =')} ${matHTML(A)} &nbsp; ${m('B =')} ${matHTML(B)}</div>`,
      answerType: 'matrix', answer: C, data: { A, B },
      hint: 'Entry in row i, column j = (row i of A) · (column j of B). The answer has as many rows as A and as many columns as B.',
      solution: steps(step(`shape: (${r} × ${n})·(${n} × ${c}) = ${r} × ${c}`), ...lines) + ans(mStr(C)),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.b2 !== undefined && !Array.isArray(p.answer)) return (p.answer === YES) === (d.b === d.b2);
    if (d.b2 !== undefined) {
      // multiply two all-ones matrices of the given shapes and read the shape of the result
      const ones = (r, c) => Array.from({ length: r }, () => Array(c).fill(1));
      const A = ones(d.a, d.b), B = ones(d.b2, d.c), C = A.map(row => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)));
      return d.b === d.b2 && C.length === p.answer[0] && C[0].length === p.answer[1] && C[0][0] === d.b;
    }
    // sum of (column k of A) × (row k of B) — the "outer product" view, different from row·column
    const { A, B } = d, C = A.map(() => B[0].map(() => 0));
    for (let k = 0; k < B.length; k++) A.forEach((row, i) => B[k].forEach((bkj, j) => { C[i][j] += row[k] * bkj; }));
    if (d.i) return C[d.i - 1][d.j - 1] === p.answer;
    return C.length === p.answer.length && C.every((row, i) => row.length === p.answer[i].length && row.every((v, j) => v === p.answer[i][j]));
  },
};
