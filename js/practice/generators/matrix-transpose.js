/* 3.5 — transpose, identity, diagonal and symmetric matrices, (AB)ᵀ = BᵀAᵀ. */
import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const mat = (rng, r, c, lo, hi) => Array.from({ length: r }, () => Array.from({ length: c }, () => rng.int(lo, hi)));
const T = M => M[0].map((_, j) => M.map(row => row[j]));
const mul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const mStr = M => `[${M.map(r => r.map(num).join(', ')).join('; ')}]`;
const KINDS = ['the identity matrix', 'diagonal, but not the identity', 'symmetric, but not diagonal', 'not symmetric'];

export default {
  id: 'matrix-transpose',
  skill: 'matrices.special',
  title: 'Transpose and special matrices',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const [r, c] = rng.pick([[2, 3], [3, 2], [2, 2], [3, 3], [1, 3], [3, 1], [2, 4]]);
      const A = mat(rng, r, c, -9, 9), At = T(A);
      return {
        prompt: `Write the transpose ${m('Aᵀ')} of<div style="margin:8px 0">${m('A =')} ${matHTML(A)}</div>`,
        answerType: 'matrix', answer: At, data: { A },
        hint: 'Row 1 of A becomes column 1 of Aᵀ, row 2 becomes column 2, and so on.',
        solution: steps(
          step(`A is ${r} × ${c}, so Aᵀ is ${c} × ${r}`, 'rows and columns swap'),
          ...A.map((row, i) => step(`row ${i + 1} of A = (${row.map(num).join(', ')}) → column ${i + 1} of Aᵀ`)),
        ) + ans(mStr(At)),
      };
    }
    if (level === 2) {
      if (rng.bool(0.5)) {
        // fill the missing entry so that the matrix is symmetric
        const S = mat(rng, 3, 3, -9, 9);
        for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) S[i][j] = S[j][i];
        const [i, j] = rng.pick([[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]]);
        const shown = S.map((row, a) => row.map((v, b) => (a === i && b === j ? '?' : v)));
        return {
          prompt: `This matrix is <b>symmetric</b>. What number is hidden behind the ${m('?')}<div style="margin:8px 0">${matHTML(shown)}</div>`,
          answerType: 'number', answer: S[i][j], data: { shown, i, j },
          hint: 'Symmetric means Aᵀ = A: the entry in row i, column j equals the entry in row j, column i (mirror across the main diagonal).',
          solution: steps(step(`the ? is in row ${i + 1}, column ${j + 1}; its mirror is row ${j + 1}, column ${i + 1}`), step(`that entry is ${num(S[j][i])}`)) + ans(num(S[i][j])),
        };
      }
      const n = rng.pick([2, 3]);
      const kind = rng.int(0, 3);
      let A;
      if (kind === 0) A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
      else if (kind === 1) { A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? rng.nz(-5, 5) : 0))); if (A.every((r, i) => r[i] === 1)) A[0][0] = 2; }
      else {
        A = mat(rng, n, n, -5, 5);
        for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) A[i][j] = A[j][i];
        if (A[0][1] === 0) { A[0][1] = rng.nz(-5, 5); A[1][0] = A[0][1]; }
        if (kind === 3) A[1][0] = A[0][1] + rng.nz(-3, 3);
      }
      return {
        prompt: `Which description fits this matrix best?<div style="margin:8px 0">${matHTML(A)}</div>`,
        answerType: 'choice', choices: KINDS, answer: KINDS[kind], data: { A },
        hint: 'Check in this order: is it the identity (1s on the diagonal, 0 elsewhere)? Are all entries off the diagonal 0? Is it equal to its transpose?',
        solution: steps(step(['1s on the diagonal and 0 everywhere else', 'only the diagonal has non-zero entries, and they are not all 1', 'Aᵀ = A (mirror image across the diagonal), with non-zero entries off the diagonal', 'some entry differs from its mirror entry, so Aᵀ ≠ A'][kind])) + ans(KINDS[kind]),
      };
    }
    // (AB)ᵀ = BᵀAᵀ
    const A = mat(rng, 2, 2, -4, 4), B = mat(rng, 2, 2, -4, 4);
    const AB = mul(A, B), ABt = T(AB);
    return {
      prompt: `Compute ${m('(A·B)ᵀ')}.<div style="margin:8px 0">${m('A =')} ${matHTML(A)} &nbsp; ${m('B =')} ${matHTML(B)}</div>`,
      answerType: 'matrix', answer: ABt, data: { A, B },
      hint: 'Multiply A·B first (row · column), then swap rows and columns. Or use the rule (A·B)ᵀ = Bᵀ·Aᵀ.',
      solution: steps(
        step(`A·B = ${mStr(AB)}`, `e.g. top-left: ${pn(A[0][0])}·${pn(B[0][0])} + ${pn(A[0][1])}·${pn(B[1][0])} = ${num(AB[0][0])}`),
        step(`(A·B)ᵀ = ${mStr(ABt)}`, 'swap rows and columns'),
      ) + ans(mStr(ABt)),
    };
  },
  verify(p) {
    const d = p.data, eq = (X, Y) => X.length === Y.length && X.every((r, i) => r.length === Y[i].length && r.every((v, j) => v === Y[i][j]));
    if (d.shown) return d.shown[d.j][d.i] === p.answer;
    if (d.B) return eq(mul(T(d.B), T(d.A)), p.answer); // the rule Bᵀ·Aᵀ
    if (p.answerType === 'choice') {
      const A = d.A, n = A.length;
      let sym = true, diag = true, ident = true;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (A[i][j] !== A[j][i]) sym = false;
        if (i !== j && A[i][j] !== 0) diag = false;
        if (A[i][j] !== (i === j ? 1 : 0)) ident = false;
      }
      const k = ident ? 0 : diag ? 1 : sym ? 2 : 3;
      return p.answer === KINDS[k];
    }
    // transpose: read A column by column and compare with the answer read row by row
    const colMajor = [];
    for (let j = 0; j < d.A[0].length; j++) for (let i = 0; i < d.A.length; i++) colMajor.push(d.A[i][j]);
    const flat = p.answer.flat();
    return p.answer.length === d.A[0].length && flat.length === colMajor.length && flat.every((v, k) => v === colMajor[k]);
  },
};
