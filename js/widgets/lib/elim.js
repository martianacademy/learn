/* Gaussian elimination and a step-by-step matrix calculator with exact fractions.
   Ported from reference/lab/calc.js — same maths, English text. Pure: every op returns an HTML string. */
import { esc } from './format.js';
import { Q, qp, matHTML } from './frac.js';

export function parseMatrix(text, label = 'A') {
  const lines = String(text).split(/\n|;/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) throw new Error(`Matrix ${label} is empty`);
  const bars = lines.map(l => l.split('|').length - 1);
  if (bars.some(b => b > 1)) throw new Error('Only one "|" per row');
  if (bars.some(b => b !== bars[0])) throw new Error('Either every row has a "|" or none does');
  let aug = -1;
  const M = lines.map((ln, i) => {
    const parts = ln.split('|').map(p => p.trim().split(/[\s,]+/).filter(Boolean));
    if (parts.length === 2) {
      if (aug === -1) aug = parts[0].length;
      else if (aug !== parts[0].length) throw new Error(`Row ${i + 1}: a different number of entries before "|"`);
    }
    return parts.flat().map(s => Q.parse(s));
  });
  const n = M[0].length;
  if (M.some(r => r.length !== n)) throw new Error(`Matrix ${label}: every row needs the same number of entries`);
  if (aug === 0 || aug === n) aug = -1;
  return { M, aug };
}
const clone = A => A.map(r => r.slice());
export const varNames = n => (n <= 4 ? ['x', 'y', 'z', 'w'].slice(0, n) : Array.from({ length: n }, (_, i) => `x${i + 1}`));
function qTerm(q, v, first) {
  if (q.isZero()) return '';
  const k = q.abs();
  let ks = k.isOne() && v ? '' : k.toString();
  if (v && ks.includes('/')) ks = `(${ks})`;
  return (q.sign() < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ')) + ks + v;
}
export function qPoly(terms) { let s = ''; for (const [q, v] of terms) s += qTerm(q, v, !s); return s || '0'; }
function rowOpStr(i, f, r) {
  const k = f.abs(), ks = k.isOne() ? '' : (k.d !== 1n ? `(${k})` : `${k}`) + '·';
  return `R${i + 1} → R${i + 1} ${f.sign() > 0 ? '−' : '+'} ${ks}R${r + 1}`;
}
export function matMul(A, B) {
  return A.map(row => B[0].map((_, j) => row.reduce((s, v, k) => s.add(v.mul(B[k][j])), Q.int(0))));
}

/* Gauss–Jordan elimination on the first ncoef columns; every row move is recorded */
export function gaussJordan(M, ncoef) {
  const A = clone(M), m = A.length, steps = [], piv = [];
  let r = 0;
  for (let c = 0; c < ncoef && r < m; c++) {
    let p = -1;
    for (let i = r; i < m; i++) if (!A[i][c].isZero()) { p = i; break; }
    if (p < 0) continue;
    if (p !== r) {
      [A[r], A[p]] = [A[p], A[r]];
      steps.push({ op: `R${r + 1} ↔ R${p + 1}`, why: `The pivot of column ${c + 1} needs a non-zero number on top, so the rows were swapped.`, M: clone(A), hl: [r, p], piv: [r, c] });
    }
    const k = A[r][c];
    if (!k.isOne()) {
      A[r] = A[r].map(v => v.div(k));
      steps.push({ op: `R${r + 1} → R${r + 1} ÷ ${qp(k)}`, why: 'Made the pivot 1 (divided the whole row by that number).', M: clone(A), hl: [r], piv: [r, c] });
    }
    for (let i = 0; i < m; i++) {
      if (i === r || A[i][c].isZero()) continue;
      const f = A[i][c];
      A[i] = A[i].map((v, j) => v.sub(f.mul(A[r][j])));
      steps.push({ op: rowOpStr(i, f, r), why: `Made the entry ${i > r ? 'below' : 'above'} the pivot 0 (column ${c + 1}).`, M: clone(A), hl: [i], piv: [r, c] });
    }
    piv.push([r, c]);
    r++;
  }
  return { R: A, steps, piv, rank: r };
}
export function interpret(R, ncoef, piv, rank, names) {
  for (let i = rank; i < R.length; i++) {
    if (!R[i][ncoef].isZero()) return { kind: 'none', text: `No solution (inconsistent) ✗\nRow ${i + 1} says: 0 = ${R[i][ncoef]} — that is never true.\nOn a graph: the lines/planes never meet at one common point.` };
  }
  if (rank === ncoef) {
    const vals = piv.map(([r, c]) => `${names[c]} = ${R[r][ncoef]}`);
    return { kind: 'unique', text: `One solution ✓\n${vals.join('     ')}\nEvery variable's column has a pivot → every variable is fixed.`, values: piv.map(([r]) => R[r][ncoef]) };
  }
  const pivCols = new Map(piv.map(([r, c]) => [c, r])), free = [];
  for (let c = 0; c < ncoef; c++) if (!pivCols.has(c)) free.push(c);
  const pname = {};
  free.forEach((c, i) => (pname[c] = free.length === 1 ? 't' : `t${i + 1}`));
  const lines = [];
  for (let c = 0; c < ncoef; c++) {
    if (pivCols.has(c)) {
      const r = pivCols.get(c), terms = [[R[r][ncoef], '']];
      for (const f of free) terms.push([R[r][f].neg(), pname[f]]);
      lines.push(`${names[c]} = ${qPoly(terms)}`);
    } else lines.push(`${names[c]} = ${pname[c]}   (free: any number)`);
  }
  return { kind: 'inf', text: `Infinitely many solutions ∞  (${free.length} free variable${free.length > 1 ? 's' : ''})\n${lines.join('\n')}\n${free.map(f => names[f]).join(', ')} ${free.length > 1 ? 'have' : 'has'} no pivot in ${free.length > 1 ? 'their columns' : 'its column'} → free. Each value of ${Object.values(pname).join(', ')} gives a different solution.` };
}
export function detSteps(M) {
  const n = M.length, A = clone(M), steps = [];
  let sign = 1;
  for (let c = 0; c < n; c++) {
    let p = -1;
    for (let i = c; i < n; i++) if (!A[i][c].isZero()) { p = i; break; }
    if (p < 0) {
      steps.push({ op: `Column ${c + 1}: no pivot found`, why: 'A 0 landed on the diagonal → det = 0 (the columns are dependent).', M: clone(A), hl: [] });
      return { det: Q.int(0), steps, U: A, sign, early: true };
    }
    if (p !== c) {
      [A[c], A[p]] = [A[p], A[c]];
      sign = -sign;
      steps.push({ op: `R${c + 1} ↔ R${p + 1}`, why: 'Swapping two rows flips the sign of det (× −1).', M: clone(A), hl: [c, p], piv: [c, c] });
    }
    for (let i = c + 1; i < n; i++) {
      if (A[i][c].isZero()) continue;
      const f = A[i][c].div(A[c][c]);
      A[i] = A[i].map((v, j) => v.sub(f.mul(A[c][j])));
      steps.push({ op: rowOpStr(i, f, c), why: 'Adding a multiple of one row to another does NOT change det.', M: clone(A), hl: [i], piv: [c, c] });
    }
  }
  let det = Q.int(sign);
  for (let i = 0; i < n; i++) det = det.mul(A[i][i]);
  return { det, steps, U: A, sign, early: false };
}
/* inverse via [A | I] → [I | A⁻¹]; inv is null when singular */
export function inverseOf(M) {
  const n = M.length;
  const big = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => Q.int(i === j ? 1 : 0))]);
  const { R, steps, rank } = gaussJordan(big, n);
  return { big, steps, rank, inv: rank < n ? null : R.map(r => r.slice(n)) };
}

function stepsHTML(M0, steps, aug) {
  let h = `<div class="mal-step"><div class="sn">0</div><div><div class="op">Start</div><div class="why">The matrix you gave.</div>${matHTML(M0, { aug })}</div></div>`;
  steps.forEach((s, i) => {
    h += `<div class="mal-step"><div class="sn">${i + 1}</div><div><div class="op">${esc(s.op)}</div><div class="why">${esc(s.why)}</div>${matHTML(s.M, { aug, hl: s.hl, piv: s.piv })}</div></div>`;
  });
  return `<div class="mal-steps">${h}</div>`;
}
const section = t => `<div class="mal-section">${esc(t)}</div>`;
const result = (kind, text) => `<div class="mal-result ${kind}">${esc(text)}</div>`;

export const CALC_EX = [
  { label: 'one solution (3×3)', a: '2 1 -1 | 8\n-3 -1 2 | -11\n-2 1 2 | -3', op: 'solve' },
  { label: 'infinitely many', a: '1 2 -1 | 3\n2 4 -2 | 6\n1 1 1 | 2', op: 'solve' },
  { label: 'no solution', a: '1 1 | 5\n2 2 | 12', op: 'solve' },
  { label: 'x+y=5, x−y=10', a: '1 1 | 5\n1 -1 | 10', op: 'solve' },
  { label: 'det (3×3)', a: '2 0 1\n1 3 2\n1 1 2', op: 'det' },
  { label: 'inverse (2×2)', a: '4 7\n2 6', op: 'inverse' },
  { label: 'inverse (3×3)', a: '1 2 3\n0 1 4\n5 6 0', op: 'inverse' },
  { label: 'A × B', a: '1 2\n3 4', b: '5 6\n7 8', op: 'mul' },
  { label: 'rank', a: '1 2 3\n2 4 6\n1 0 1', op: 'rank' },
];
export const OP_LABELS = {
  solve: 'Solve / RREF steps', det: 'det(A)', inverse: 'A⁻¹ (inverse)', rank: 'rank(A)',
  transpose: 'Aᵀ (transpose)', mul: 'A × B', add: 'A + B', sub: 'A − B',
};
export const NEEDS_B = new Set(['mul', 'add', 'sub']);

function coef(aText, label = 'A') {
  let { M, aug } = parseMatrix(aText, label);
  const note = aug >= 0 ? `(The part after "|" was ignored — only the coefficient matrix ${label} is used here.)\n` : '';
  if (aug >= 0) M = M.map(r => r.slice(0, aug));
  return { M, note };
}
function square(M, what) { if (M.some(r => r.length !== M.length)) throw new Error(`${what} only exists for a square matrix (n × n) — this one is ${M.length} × ${M[0].length}`); }

/* opts.toGraphButton: show a "show these lines on the graph" button (data-act="tograph") for 2-variable systems */
export const calcOps = {
  solve(aText, bText, opts = {}) {
    const { M, aug } = parseMatrix(aText);
    const ncoef = aug >= 0 ? aug : M[0].length, names = varNames(ncoef);
    const { R, steps, piv, rank } = gaussJordan(M, ncoef);
    let h = '';
    if (aug >= 0 && M[0].length - aug === 1) {
      const res = interpret(R, ncoef, piv, rank, names);
      h += result(res.kind, res.text);
      h += section('System') + `<div class="mal-math">${M.map(r => esc(`${qPoly(r.slice(0, ncoef).map((q, j) => [q, names[j]]))} = ${r[ncoef]}`)).join('\n')}</div>`;
      h += `<div class="mal-muted">rank(A) = ${rank}, unknowns = ${ncoef}</div>`;
      if (ncoef === 2 && opts.toGraphButton) h += '<button class="mal-btn small" data-act="tograph">Show these lines on the graph →</button>';
      if (ncoef === 3) h += '<div class="mal-muted" style="margin-top:6px">3 variables = planes in 3D. Each equation is a plane; the solution is where all the planes meet.</div>';
    } else if (aug >= 0) {
      h += result('', `Several right-hand sides → the RREF is below. rank = ${rank}`);
    } else {
      h += result('', `RREF ready · rank = ${rank} · pivot columns: ${piv.map(p => p[1] + 1).join(', ') || '—'}\nTo solve a system, write b after "|" in each row, like: 1 1 | 5`);
    }
    h += section('Steps — Gauss–Jordan elimination') + stepsHTML(M, steps, aug);
    if (!steps.length) h += '<div class="mal-muted">No moves needed — the matrix is already in RREF.</div>';
    h += section('Final (RREF)') + matHTML(R, { aug });
    return h;
  },
  det(aText) {
    const { M, note } = coef(aText);
    square(M, 'det');
    const n = M.length, { det, steps, U, sign, early } = detSteps(M);
    const extra = n === 2 ? `\nArea factor: in 2D every area is scaled ${det.abs()}×.` : n === 3 ? `\nVolume factor: in 3D every volume is scaled ${det.abs()}×.` : '';
    let h = result(det.isZero() ? 'none' : 'unique', `${note}det(A) = ${det}\n${det.isZero() ? 'det = 0 → the columns are dependent → A⁻¹ does NOT exist, and Ax = b has no unique solution.' : 'det ≠ 0 → A is invertible, and Ax = b has exactly one solution.'}${extra}`);
    if (n === 2) {
      const [[a, b], [c, d]] = M;
      h += section('Formula (2 × 2)') + `<div class="mal-math">det = ad − bc = ${qp(a)}·${qp(d)} − ${qp(b)}·${qp(c)} = ${qp(a.mul(d))} − ${qp(b.mul(c))} = <b>${det}</b></div>`;
    }
    if (n === 3) {
      const [[a, b, c], [d, e, f], [g, hh, i]] = M;
      const m1 = e.mul(i).sub(f.mul(hh)), m2 = d.mul(i).sub(f.mul(g)), m3 = d.mul(hh).sub(e.mul(g));
      h += section('Formula (3 × 3, expand along the first row)') + `<div class="mal-math">det = a(ei − fh) − b(di − fg) + c(dh − eg)\n    = ${qp(a)}·(${qp(e)}·${qp(i)} − ${qp(f)}·${qp(hh)}) − ${qp(b)}·(${qp(d)}·${qp(i)} − ${qp(f)}·${qp(g)}) + ${qp(c)}·(${qp(d)}·${qp(hh)} − ${qp(e)}·${qp(g)})\n    = ${qp(a)}·${qp(m1)} − ${qp(b)}·${qp(m2)} + ${qp(c)}·${qp(m3)} = <b>${det}</b></div>`;
    }
    h += section('By elimination: make it upper-triangular → multiply the diagonal') + stepsHTML(M, steps, -1);
    if (!early) h += `<div class="mal-math">det = ${sign < 0 ? '(−1) × ' : ''}${U.map((r, k) => qp(r[k])).join(' · ')} = <b>${det}</b>${sign < 0 ? '   (one row swap happened, hence −1)' : ''}</div>`;
    return h;
  },
  inverse(aText) {
    const { M, note } = coef(aText);
    square(M, 'An inverse');
    const n = M.length, { big, steps, rank, inv } = inverseOf(M);
    let h;
    if (!inv) {
      h = result('none', `${note}A⁻¹ does not exist ✗ — rank ${rank} < ${n}, so det = 0.\nThe left side could not become the identity (a row turned into all zeros).`);
    } else {
      h = result('unique', `${note}Found A⁻¹ ✓`) + `<div class="mal-axb">A⁻¹ = ${matHTML(inv)}</div>`;
      h += section('Check: A × A⁻¹ = I') + `<div class="mal-axb">${matHTML(M)}<span class="eqs">×</span>${matHTML(inv)}<span class="eqs">=</span>${matHTML(matMul(M, inv))}</div>`;
      if (n === 2) {
        const [[a, b], [c, d]] = M, det = a.mul(d).sub(b.mul(c));
        h += section('Shortcut (2 × 2)') + `<div class="mal-math">A⁻¹ = (1/det)·[d  −b; −c  a],   det = ${det}</div>`;
      }
    }
    h += section('Method: eliminate on [A | I] → [I | A⁻¹]') + stepsHTML(big, steps, n);
    return h;
  },
  rank(aText) {
    const { M, aug } = parseMatrix(aText);
    if (aug >= 0) {
      const rA = gaussJordan(M.map(r => r.slice(0, aug)), aug).rank, full = gaussJordan(M, M[0].length);
      return result(rA === full.rank ? 'unique' : 'none', `rank(A) = ${rA},  rank([A | b]) = ${full.rank}\n${rA === full.rank ? 'Equal → the system is consistent (it has a solution).' : "The rank went up → b is not in the span of A's columns → no solution."}`)
        + section('Steps (on [A | b])') + stepsHTML(M, full.steps, aug) + section('Final') + matHTML(full.R, { aug });
    }
    const { R, steps, rank, piv } = gaussJordan(M, M[0].length);
    return result('unique', `rank(A) = ${rank}\n${rank} rows/columns are truly independent (pivot columns: ${piv.map(p => p[1] + 1).join(', ') || '—'}).\nThe other rows are combinations of these → they became 0 during elimination.`)
      + section('Steps') + stepsHTML(M, steps, -1) + section('Final (RREF)') + matHTML(R);
  },
  transpose(aText) {
    const { M } = parseMatrix(aText);
    const T = M[0].map((_, j) => M.map(r => r[j]));
    return result('unique', `Aᵀ: rows ↔ columns (${M.length} × ${M[0].length} → ${T.length} × ${T[0].length})`) + `<div class="mal-axb">${matHTML(M)}<span class="eqs">→</span>${matHTML(T)}</div><p class="mal-muted">Row i of A = column i of Aᵀ.</p>`;
  },
  add(aText, bText) { return addsub(aText, bText, 1); },
  sub(aText, bText) { return addsub(aText, bText, -1); },
  mul(aText, bText) {
    const A = parseMatrix(aText, 'A').M, B = parseMatrix(bText, 'B').M;
    if (A[0].length !== B.length) throw new Error(`For A × B, the number of columns of A (${A[0].length}) must equal the number of rows of B (${B.length})`);
    const C = matMul(A, B);
    let h = result('unique', `A (${A.length}×${A[0].length}) × B (${B.length}×${B[0].length}) = C (${C.length}×${C[0].length})`);
    h += `<div class="mal-axb">${matHTML(A)}<span class="eqs">×</span>${matHTML(B)}<span class="eqs">=</span>${matHTML(C)}</div>`;
    const lines = [];
    for (let i = 0; i < C.length && lines.length < 16; i++) for (let j = 0; j < C[0].length && lines.length < 16; j++) {
      lines.push(`c${i + 1}${j + 1} = (row ${i + 1})·(col ${j + 1}) = ${A[i].map((v, k) => `${qp(v)}·${qp(B[k][j])}`).join(' + ')} = <b>${esc(C[i][j].toString())}</b>`);
    }
    h += section('Each entry = a row of A · a column of B (dot product)') + `<div class="mal-math">${lines.join('\n')}</div>`;
    h += '<p class="mal-muted">Careful: A × B and B × A are usually different — order matters. (As transformations: first B, then A.)</p>';
    return h;
  },
};
function addsub(aText, bText, sign) {
  const A = parseMatrix(aText, 'A').M, B = parseMatrix(bText, 'B').M;
  if (A.length !== B.length || A[0].length !== B[0].length) throw new Error(`A (${A.length}×${A[0].length}) and B (${B.length}×${B[0].length}) must be the same size`);
  const C = A.map((r, i) => r.map((v, j) => (sign > 0 ? v.add(B[i][j]) : v.sub(B[i][j]))));
  return result('unique', `A ${sign > 0 ? '+' : '−'} B: ${sign > 0 ? 'add' : 'subtract'} the numbers in the same positions`) + `<div class="mal-axb">${matHTML(A)}<span class="eqs">${sign > 0 ? '+' : '−'}</span>${matHTML(B)}<span class="eqs">=</span>${matHTML(C)}</div>`;
}
/* runs an op; errors become a red result box */
export function runCalc(op, aText, bText, opts) {
  try { return calcOps[op](aText, bText, opts); } catch (e) { return result('err', e.message); }
}
