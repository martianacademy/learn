/* Solve a 3×3 system by elimination, or say how many solutions it has.
   Also exports small exact-fraction helpers used by the other Track 3 part-B generators
   (det-3x3, inverse-exists, matrix-rank, null-column-space). Pure, Node-safe. */
import { num, polyStr, Q, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export const ONE = 'Exactly one solution', NONE = 'No solution', INF = 'Infinitely many solutions';
export const NAMES = ['x', 'y', 'z', 'w'];

export const toQ = M => M.map(r => r.map(v => (v instanceof Q ? v : new Q(v))));

/* determinant by cofactor expansion along the first row (exact) */
export function detQ(M) {
  const A = toQ(M), n = A.length;
  if (n === 1) return A[0][0];
  let s = new Q(0);
  for (let j = 0; j < n; j++) {
    if (A[0][j].isZero()) continue;
    const minor = A.slice(1).map(r => r.filter((_, k) => k !== j));
    const t = A[0][j].mul(detQ(minor));
    s = j % 2 ? s.sub(t) : s.add(t);
  }
  return s;
}

function combos(n, k, start = 0) {
  if (k === 0) return [[]];
  const out = [];
  for (let i = start; i <= n - k; i++) for (const rest of combos(n, k - 1, i + 1)) out.push([i, ...rest]);
  return out;
}
/* rank = size of the largest square sub-matrix with a non-zero determinant (independent of elimination) */
export function rankByMinors(M) {
  const A = toQ(M), r = A.length, c = A[0].length;
  for (let k = Math.min(r, c); k >= 1; k--) {
    for (const rows of combos(r, k)) for (const cols of combos(c, k)) {
      if (!detQ(rows.map(i => cols.map(j => A[i][j]))).isZero()) return k;
    }
  }
  return 0;
}

const qs = q => (q.toString().startsWith('−') || q.d !== 1n ? `(${q})` : q.toString());
function opStr(i, f, r) {
  const k = f.n < 0n ? f.neg() : f, ks = k.eq(1) ? '' : `${qs(k)}·`;
  return `R${i + 1} → R${i + 1} ${f.n > 0n ? '−' : '+'} ${ks}R${r + 1}`;
}

/* forward elimination (row echelon form) on the first ncoef columns, exact.
   steps = [{ ops: ['R2 → R2 − 2·R1', …], M }] — one entry per pivot column that needed work. */
export function forwardElim(M, ncoef = M[0].length) {
  const A = toQ(M).map(r => r.slice()), rows = A.length, out = [], piv = [];
  let r = 0;
  for (let c = 0; c < ncoef && r < rows; c++) {
    let p = -1;
    for (let i = r; i < rows; i++) if (!A[i][c].isZero()) { p = i; break; }
    if (p < 0) continue;
    const ops = [];
    if (p !== r) { [A[r], A[p]] = [A[p], A[r]]; ops.push(`R${r + 1} ↔ R${p + 1}`); }
    for (let i = r + 1; i < rows; i++) {
      if (A[i][c].isZero()) continue;
      const f = A[i][c].div(A[r][c]);
      A[i] = A[i].map((v, j) => v.sub(f.mul(A[r][j])));
      ops.push(opStr(i, f, r));
    }
    if (ops.length) out.push({ ops, M: A.map(row => row.slice()) });
    piv.push([r, c]);
    r++;
  }
  return { U: A, steps: out, piv, rank: r };
}

/* matrix as HTML; with aug ≥ 0 a bar is drawn before column aug */
export function augHTML(M, aug = -1) {
  return matHTML(toQ(M).map(r => (aug >= 0 ? [...r.slice(0, aug), '│', ...r.slice(aug)] : r)));
}
export function elimStepsHTML(M, steps0, aug = -1) {
  return steps0.map(s => step(`${s.ops.join('<br>')}<div style="margin-top:6px">${augHTML(s.M, aug)}</div>`)).join('');
}

/* "2x − (3/2)y + z" with exact fractions as coefficients */
export function qPoly(terms) {
  let out = '';
  for (const [q, v] of terms) {
    if (q.isZero()) continue;
    const neg = q.n < 0n, k = neg ? q.neg() : q;
    const ks = k.eq(1) ? '' : k.d !== 1n ? `(${k})` : k.toString();
    out += (neg ? (out ? ' − ' : '−') : (out ? ' + ' : '')) + ks + v;
  }
  return out || '0';
}

/* back substitution on an upper-triangular augmented [U | c] with non-zero diagonal */
export function backSubHTML(U, n) {
  const x = new Array(n), out = [];
  for (let r = n - 1; r >= 0; r--) {
    let rhs = U[r][n];
    const known = [];
    for (let j = r + 1; j < n; j++) if (!U[r][j].isZero()) { rhs = rhs.sub(U[r][j].mul(x[j])); known.push(j); }
    x[r] = rhs.div(U[r][r]);
    const eq = `${qPoly(U[r].slice(r, n).map((q, j) => [q, NAMES[r + j]]))} = ${U[r][n]}`;
    const sub = known.length ? ` → ${qPoly([[U[r][r], NAMES[r]]])} = ${U[r][n]} ${known.map(j => { const k = U[r][j].n < 0n ? U[r][j].neg() : U[r][j]; return `${U[r][j].n < 0n ? '+' : '−'} ${k.eq(1) ? '' : `${qs(k)}·`}${qs(x[j])}`; }).join(' ')} = ${rhs}` : '';
    out.push(step(`${eq}${sub} → <b>${NAMES[r]} = ${x[r]}</b>`, r === n - 1 ? 'start with the last row: it has only one unknown' : 'put the values you already know back in'));
  }
  return { html: out.join(''), x };
}

const sys3 = M => `<div class="sys">${M.map(r => `<div>${polyStr(r.slice(0, 3).map((v, j) => [v, NAMES[j]]))} = ${num(r[3])}</div>`).join('')}</div>`;

function randUnique(rng, cmax, smax) {
  let A;
  do A = [0, 1, 2].map(() => [0, 1, 2].map(() => rng.int(-cmax, cmax)));
  while (detQ(A).isZero() || A.some(r => r.every(v => v === 0)));
  const s = [0, 1, 2].map(() => rng.int(-smax, smax));
  return A.map(r => [...r, r[0] * s[0] + r[1] * s[1] + r[2] * s[2]]);
}

export default {
  id: 'solve-3x3',
  skill: 'systems.solve3',
  title: 'Solve three equations (elimination)',
  levels: 3,
  make(rng, level) {
    let M, kind = 'unique';
    if (level === 2) {
      kind = rng.pick(['unique', 'none', 'infinite']);
      if (kind === 'unique') M = randUnique(rng, 3, 4);
      else {
        let r1, r2;
        do {
          r1 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3), rng.int(-8, 8)];
          r2 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3), rng.int(-8, 8)];
        } while (rankByMinors([r1.slice(0, 3), r2.slice(0, 3)]) < 2);
        const p = rng.nz(-2, 2), q = rng.pick([-1, 1, 2]);
        const r3 = r1.map((v, j) => p * v + q * r2[j]);
        if (kind === 'none') r3[3] += rng.nz(-4, 4);
        M = rng.shuffle([r1, r2, r3]);
      }
    } else M = randUnique(rng, level === 1 ? 3 : 5, level === 1 ? 4 : 6);

    const { U, steps: st, rank } = forwardElim(M, 3);
    let body = step(augHTML(M, 3), 'write the system as an augmented matrix [A | b]') + elimStepsHTML(M, st, 3);
    let answerText, answer;
    if (kind === 'unique') {
      const bs = backSubHTML(U, 3);
      body += bs.html;
      answer = bs.x.map(q => q.toNumber());
      answerText = level === 2 ? ONE : `x = ${bs.x[0]}, y = ${bs.x[1]}, z = ${bs.x[2]}`;
    } else {
      const last = U[2];
      body += step(`last row: 0x + 0y + 0z = ${last[3]}`, kind === 'none'
        ? 'This says 0 equals a non-zero number, which is never true. The three planes have no common point.'
        : `0 = 0 is always true. Only ${rank} pivots for 3 unknowns, so one variable is free: infinitely many solutions.`);
      answerText = kind === 'none' ? NONE : INF;
    }
    if (level === 2) {
      answer = kind === 'unique' ? ONE : kind === 'none' ? NONE : INF;
      return {
        prompt: `How many solutions does this system have?${sys3(M)}`,
        answerType: 'choice', choices: [ONE, NONE, INF], answer, data: { M },
        hint: 'Eliminate down to a staircase. A row 0 0 0 | (non-zero) means no solution; a row of all zeros with fewer than 3 pivots means a free variable.',
        solution: steps(body) + ans(answerText),
      };
    }
    return {
      prompt: `Solve the system by elimination. Give ${m('x')}, ${m('y')} and ${m('z')}.${sys3(M)}`,
      answerType: 'vector', labels: ['x =', 'y =', 'z ='], answer, data: { M },
      hint: 'Use row 1 to clear x from rows 2 and 3, then use row 2 to clear y from row 3. Solve the last row for z and work upwards.',
      solution: steps(body) + ans(answerText),
    };
  },
  verify(p) {
    // independent: ranks by minors (classification) and Cramer's rule (values)
    const M = p.data.M, A = M.map(r => r.slice(0, 3)), rA = rankByMinors(A), rAb = rankByMinors(M);
    const kind = rA < rAb ? NONE : rA === 3 ? ONE : INF;
    if (p.answerType === 'choice') return p.answer === kind;
    if (kind !== ONE) return false;
    const D = detQ(A);
    return [0, 1, 2].every(j => {
      const Aj = M.map(r => r.slice(0, 3).map((v, k) => (k === j ? r[3] : v)));
      return Math.abs(detQ(Aj).div(D).toNumber() - p.answer[j]) < 1e-9;
    });
  },
};
