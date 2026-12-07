/* Graph items (lines, inequalities, points, curves, reciprocal substitution) and 2-variable system analysis.
   Ported from reference/lab/graph.js — same maths, English messages. Pure (no DOM, no globals):
   the denominator table that the reference kept in a global Map now travels with each item (item.dens). */
import { num, polyStr, satOp, OPS, FLIP } from './format.js';
import { tokenize, parseTokens, linEval, compileAst, astHas, constEval, splitTop, LIN_FUNCS, NonLinearError } from './parse.js';
import { intersect, rankNum, lstsq2, sameLine } from './geom.js';

export const RNAMES = ['u', 'v', 'w', 'p', 'q', 'r', 's'];

/* text → { kind: 'point' | 'line' | 'ineq' | 'subst' | 'curve', … }; throws Error with a friendly message */
export function parseGraphItem(text) {
  // point: (2, 3) or A = (2, 3)
  const pm = text.match(/^\s*(?:([A-Za-z]\w*)\s*=\s*)?\((.*)\)\s*$/);
  if (pm && !/^[xyXY]$/.test(pm[1] || '')) {
    const parts = splitTop(pm[2]);
    if (parts.length === 2) return { kind: 'point', name: pm[1] || null, x: constEval(parts[0]), y: constEval(parts[1]) };
    if (parts.length > 2) throw new Error('A 2D point needs exactly 2 numbers: (x, y)');
  }
  const toks = tokenize(text, LIN_FUNCS);
  if (!toks.length) throw new Error('Type something, like x + y = 5');
  const rels = [];
  toks.forEach((t, i) => { if (t.t === 'rel') rels.push(i); });
  if (rels.length > 1) throw new Error('Use only one "=", "<" or "≤"');
  let lhs, rhs, op = '=';
  if (!rels.length) {
    const ast = parseTokens(toks);
    if (!astHas(ast, 'x') && !astHas(ast, 'y')) throw new Error('This is just a number — write an equation, like y = 2x + 1');
    if (astHas(ast, 'y')) { lhs = ast; rhs = { k: 'num', v: 0 }; } // "x + y" alone means x + y = 0
    else { lhs = { k: 'id', name: 'y' }; rhs = ast; }               // "2x + 1" alone means y = 2x + 1
  } else {
    const i = rels[0];
    op = toks[i].v;
    if (i === 0 || i === toks.length - 1) throw new Error(`"${OPS[op]}" needs something on both sides`);
    lhs = parseTokens(toks.slice(0, i)); rhs = parseTokens(toks.slice(i + 1));
  }
  let A, B;
  try { A = linEval(lhs); B = linEval(rhs); }
  catch (e) {
    if (!(e instanceof NonLinearError)) throw e;
    if (op !== '=') throw new Error(`${e.message} — non-linear inequalities aren't supported yet`);
    const lhsF = compileAst(lhs), rhsF = compileAst(rhs);
    const dens = new Map();
    const sub = substForm(lhs, rhs, dens);
    if (sub && sub.atoms.length === 1) return substToLine(sub, dens);
    if (sub) return { kind: 'subst', ...sub, dens, lhsF, rhsF, why: e.message };
    return { kind: 'curve', lhsF, rhsF, why: e.message };
  }
  return finishLine(A[0] - B[0], A[1] - B[1], -(A[2] - B[2]), op);
}

/* a x + b y (op) c, cleaned and sign-normalised */
export function finishLine(a, b, c, op, note) {
  [a, b, c] = [a, b, c].map(v => (Math.abs(v) < 1e-12 ? 0 : v));
  if (a === 0 && b === 0) {
    const ok = satOp(0, op, c);
    throw new Error(`x and y cancel out → "0 ${OPS[op]} ${num(c)}" — ${ok ? 'this is true for every point (the whole plane), not a line' : 'this is never true, so no point fits'}`);
  }
  if (a < 0 || (a === 0 && b < 0)) { a = -a; b = -b; c = -c; op = FLIP[op]; }
  return { kind: op === '=' ? 'line' : 'ineq', a, b, c: c === 0 ? 0 : c, op, note };
}

/* ---- substitution: 1/(linear) pieces become new variables u, v ---- */
const rz = () => ({ x: 0, y: 0, k: 0, r: {} });
const rIsConst = v => v.x === 0 && v.y === 0 && !Object.keys(v.r).length;
const rIsLin = v => !Object.keys(v.r).length;
function rAdd(a, b, s = 1) {
  const o = { x: a.x + s * b.x, y: a.y + s * b.y, k: a.k + s * b.k, r: { ...a.r } };
  for (const key in b.r) o.r[key] = (o.r[key] || 0) + s * b.r[key];
  return o;
}
function rScale(a, s) { const o = { x: a.x * s, y: a.y * s, k: a.k * s, r: {} }; for (const key in a.r) o.r[key] = a.r[key] * s; return o; }
/* 1/(den) where den is linear in x, y → one reciprocal atom, keyed by den up to a scale factor */
function rRecip(den, coef, dens) {
  const s = den.x !== 0 ? den.x : den.y;
  const norm = [den.x / s, den.y / s, den.k / s];
  const key = norm.map(v => +v.toFixed(9)).join(',');
  if (!dens.has(key)) dens.set(key, norm);
  const o = rz(); o.r[key] = coef / s; return o;
}
function recEval(n, dens) {
  switch (n.k) {
    case 'num': { const o = rz(); o.k = n.v; return o; }
    case 'id': {
      const nm = n.name.toLowerCase(), o = rz();
      if (nm === 'pi') { o.k = Math.PI; return o; }
      if (nm === 'x') { o.x = 1; return o; }
      if (nm === 'y') { o.y = 1; return o; }
      throw new NonLinearError('x·y is not linear');
    }
    case 'neg': return rScale(recEval(n.a, dens), -1);
    case 'bin': {
      const A = recEval(n.a, dens), B = recEval(n.b, dens);
      if (n.op === '+') return rAdd(A, B);
      if (n.op === '-') return rAdd(A, B, -1);
      if (n.op === '*') { if (rIsConst(A)) return rScale(B, A.k); if (rIsConst(B)) return rScale(A, B.k); throw new NonLinearError('product'); }
      if (n.op === '/') {
        if (rIsConst(B)) { if (B.k === 0) throw new Error("Can't divide by 0"); return rScale(A, 1 / B.k); }
        if (rIsConst(A) && rIsLin(B)) return rRecip(B, A.k, dens);
        throw new NonLinearError('division');
      }
      if (n.op === '^' && rIsConst(B)) {
        if (rIsConst(A)) { const o = rz(); o.k = Math.pow(A.k, B.k); return o; }
        if (B.k === 1) return A;
        if (B.k === -1 && rIsLin(A)) return rRecip(A, 1, dens);
      }
      throw new NonLinearError('power');
    }
    case 'call': { const o = rz(); o.k = linEval(n)[2]; return o; }
  }
  throw new NonLinearError('?');
}
/* lhs = rhs is linear in the reciprocal atoms (and has no plain x, y left)? → { atoms, coef, c } */
function substForm(lhs, rhs, dens) {
  let D;
  try { D = rAdd(recEval(lhs, dens), recEval(rhs, dens), -1); } catch (e) { return null; }
  const atoms = Object.keys(D.r).filter(key => Math.abs(D.r[key]) > 1e-12);
  if (!atoms.length || atoms.length > 2 || Math.abs(D.x) > 1e-12 || Math.abs(D.y) > 1e-12) return null;
  return { atoms, coef: atoms.map(key => D.r[key]), c: -D.k };
}
export const denPoly = (key, dens) => { const [a, b, k] = dens.get(key); return polyStr([[a, 'x'], [b, 'y'], [k, '']]); };
export const denStr = (key, dens) => { const p = denPoly(key, dens); return /^[xy]$/.test(p) ? `1/${p}` : `1/(${p})`; };
/* only one atom:  coef/(den) = c  →  den = coef/c, which is just a line */
function substToLine({ atoms: [key], coef: [k], c }, dens) {
  if (Math.abs(c) < 1e-12) throw new Error(`${Math.abs(k - 1) < 1e-12 ? '' : num(k) + '·'}${denStr(key, dens)} = 0 is never true (1/… is never 0)`);
  const [a, b, d] = dens.get(key), val = k / c;
  const note = `substitution: u = ${denStr(key, dens)} → ${polyStr([[k, 'u']])} = ${num(c)} → u = ${num(c / k)} → ${denPoly(key, dens)} = ${num(val)} (a straight line!)`;
  return finishLine(a, b, val - d, '=', note);
}

/* Two substitution equations sharing the same two reciprocal atoms → solve for u, v, then go back to x, y.
   S: visible 'subst' items. dens: Map key → [a, b, k] covering all their atoms.
   Returns { status: 'none' | 'one' | 'mismatch' | 'det0' | 'zero' | 'parallel' | 'ok', … }. */
export function substPair(S, dens) {
  if (!S.length) return { status: 'none' };
  let pair = null;
  for (let i = 0; i < S.length && !pair; i++) for (let j = i + 1; j < S.length && !pair; j++) {
    const A = S[i], B = S[j];
    if (A.atoms.length === 2 && B.atoms.length === 2 && A.atoms.every(k => B.atoms.includes(k))) pair = [A, B];
  }
  if (!pair) return { status: S.length === 1 ? 'one' : 'mismatch' };
  const [p, q] = pair, keys = p.atoms;
  const a1 = p.coef[0], b1 = p.coef[1], c1 = p.c;
  const a2 = q.coef[q.atoms.indexOf(keys[0])], b2 = q.coef[q.atoms.indexOf(keys[1])], c2 = q.c;
  const det = a1 * b2 - a2 * b1;
  const R = { p, q, keys, a1, b1, c1, a2, b2, c2, det };
  if (Math.abs(det) < 1e-12 * (Math.abs(a1) + Math.abs(b1)) * (Math.abs(a2) + Math.abs(b2))) return { ...R, status: 'det0' };
  const U = (c1 * b2 - c2 * b1) / det, V = (a1 * c2 - a2 * c1) / det;
  Object.assign(R, { U, V });
  if (Math.abs(U) < 1e-12 || Math.abs(V) < 1e-12) return { ...R, status: 'zero' };
  const back = (key, val) => { const [a, b, k] = dens.get(key); return { a, b, c: 1 / val - k }; };
  const pt = intersect(back(keys[0], U), back(keys[1], V));
  if (!pt) return { ...R, status: 'parallel' };
  return { ...R, status: 'ok', x: pt[0], y: pt[1] };
}

/* L: lines {a, b, c} (a x + b y = c). Classifies the system A·[x, y] = b. */
export function analyzeLines(L) {
  const n = L.length;
  if (!n) return { n, kind: 'empty' };
  if (n === 1) return { n, kind: 'inf1' };
  if (n === 2) {
    const [p, q] = L, det = p.a * q.b - q.a * p.b;
    if (Math.abs(det) > 1e-12 * (Math.abs(p.a) + Math.abs(p.b)) * (Math.abs(q.a) + Math.abs(q.b))) {
      const dx = p.c * q.b - q.c * p.b, dy = p.a * q.c - q.a * p.c;
      return { n, kind: 'unique', det, dx, dy, x: dx / det, y: dy / det };
    }
    return { n, det, kind: sameLine(p, q) ? 'same' : 'parallel' };
  }
  const rA = rankNum(L.map(l => [l.a, l.b])), rAb = rankNum(L.map(l => [l.a, l.b, l.c]));
  const ls = lstsq2(L);
  if (rA === 2 && rAb === 2 && ls) return { n, rA, rAb, kind: 'unique', x: ls.x, y: ls.y };
  if (rA === rAb) return { n, rA, rAb, kind: 'same' };
  if (rA === 2 && ls) {
    const res = Math.sqrt(L.reduce((s, l) => s + (l.a * ls.x + l.b * ls.y - l.c) ** 2, 0));
    return { n, rA, rAb, kind: 'lstsq', ls, x: ls.x, y: ls.y, res };
  }
  return { n, rA, rAb, kind: 'parallel' };
}
