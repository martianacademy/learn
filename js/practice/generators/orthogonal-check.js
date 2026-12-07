/* Track 4.1 — is this matrix orthogonal (QᵀQ = I)? Integer matrices with an optional common factor 1/k. */
import { num, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const T = M => M[0].map((_, j) => M.map(r => r[j]));
const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const isI = M => M.every((r, i) => r.every((x, j) => Math.abs(x - (i === j ? 1 : 0)) < 1e-9));
const showQ = (N, k) => (k === 1 ? `Q = ${matHTML(N)}` : `Q = (1/${k})·${matHTML(N)}`);

/* integer "numerator" matrices N with factor 1/k; flags say whether N/k is orthogonal */
function signedPerm(rng, n) {
  const p = rng.shuffle([...Array(n).keys()]);
  return p.map(j => Array.from({ length: n }, (_, c) => (c === j ? rng.sign() : 0)));
}
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];

export default {
  id: 'orthogonal-check',
  skill: 'ortho.check',
  title: 'Orthogonal matrix check',
  levels: 3,
  make(rng, level) {
    let N, k = 1;
    const want = rng.bool(0.5);
    if (level === 1) {
      if (want) N = signedPerm(rng, 2);
      else {
        const a = rng.nz(1, 3), b = rng.nz(1, 3);
        N = rng.pick([[[a, -b], [b, a]], [[1, 1], [0, 1]], [[a, b], [b, a]], [[2, 0], [0, 1]]]);
      }
    } else if (level === 2) {
      const [a, b, c] = rng.pick(TRIPLES), s = rng.sign();
      if (want) { N = [[a, -s * b], [b, s * a]]; k = c; if (rng.bool()) N = T(N); }
      else {
        const kind = rng.int(0, 2);
        if (kind === 0) { N = [[a, -b], [b, a]]; k = 1; }            // perpendicular columns, but length c, not 1
        else if (kind === 1) { N = [[a, b], [b, a]]; k = c; }        // unit columns, not perpendicular
        else { N = [[a, a], [b, -b]]; k = c; }                       // unit columns, dot product a² − b² ≠ 0
      }
    } else {
      if (want) {
        if (rng.bool(0.4)) N = signedPerm(rng, 3);
        else {
          const base = [[1, 2, 2], [2, 1, -2], [2, -2, 1]];
          const p = rng.shuffle([0, 1, 2]), q = rng.shuffle([0, 1, 2]);
          N = p.map(i => q.map(j => base[i][j]));
          const sr = [rng.sign(), rng.sign(), rng.sign()];
          N = N.map((r, i) => r.map(x => x * sr[i]));
          k = 3;
        }
      } else {
        const base = [[1, 2, 2], [2, 1, -2], [2, -2, 1]].map(r => r.slice());
        const i = rng.int(0, 2), j = rng.int(0, 2);
        base[i][j] = -base[i][j];                                   // one sign flipped → columns no longer perpendicular
        N = base; k = rng.bool(0.3) ? 1 : 3;
      }
    }
    const Q = N.map(r => r.map(x => x / k));
    const QtQ = mul(T(Q), Q), ok = isI(QtQ);
    return {
      prompt: `Is ${m(showQ(N, k))} an <b>orthogonal matrix</b>, that is, is ${m('QᵀQ = I')}?`,
      answerType: 'choice', choices: ['Yes', 'No'], answer: ok ? 'Yes' : 'No',
      data: { N, k },
      hint: 'Check the columns: each must have length 1, and every two different columns must have dot product 0.',
      solution: steps(
        step(`QᵀQ = ${matHTML(QtQ)}`, 'entry (i, j) of QᵀQ = column i · column j'),
        step(ok ? 'QᵀQ = I' : 'QᵀQ ≠ I', ok ? 'every column has length 1 and the columns are perpendicular' : 'a diagonal entry is not 1 (a column is not unit length) or an off-diagonal entry is not 0 (two columns are not perpendicular)'),
      ) + ans(ok ? 'Yes' : 'No'),
    };
  },
  verify(p) {
    // independent: rows instead of columns (for a square matrix, QQᵀ = I ⇔ QᵀQ = I), exact integers: N·Nᵀ = k²·I
    const { N, k } = p.data;
    const n = N.length;
    let ok = true;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      let s = 0;
      for (let c = 0; c < n; c++) s += N[i][c] * N[j][c];
      if (s !== (i === j ? k * k : 0)) ok = false;
    }
    return p.answer === (ok ? 'Yes' : 'No');
  },
};
