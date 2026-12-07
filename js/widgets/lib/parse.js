/* Expression tokenizer + parser (implicit multiplication), linear forms, compiled curves,
   marching-squares contour. Ported from reference/lab/core.js — same maths, English messages. */

/* Thrown when an expression is valid maths but not linear in x, y (x², x·y, 1/(x+y) …) */
export class NonLinearError extends Error {}

export function tokenize(src, funcs) {
  const s = String(src)
    .replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/')
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/π/g, 'pi');
  const raw = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const str = s.slice(i, j);
      if (!/^(\d+\.?\d*|\.\d+)$/.test(str)) throw new Error(`I can't read the number "${str}"`);
      raw.push({ t: 'num', v: parseFloat(str) });
      i = j; continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < s.length && /\w/.test(s[j])) j++;
      raw.push({ t: 'id', v: s.slice(i, j) });
      i = j; continue;
    }
    const two = s.slice(i, i + 2);
    if (two === '<=' || two === '>=') { raw.push({ t: 'rel', v: two }); i += 2; continue; }
    if (ch === '<' || ch === '>' || ch === '=') { raw.push({ t: 'rel', v: ch }); i++; continue; }
    if ('+-*/^(),'.includes(ch)) { raw.push({ t: ch }); i++; continue; }
    throw new Error(`I don't know the symbol "${ch}"`);
  }
  // implicit multiplication: 2x, 3(x+1), (x+1)(2), but not dot(u, v)
  const out = [];
  for (const b of raw) {
    const a = out[out.length - 1];
    if (a && (a.t === 'num' || a.t === 'id' || a.t === ')') && (b.t === 'num' || b.t === 'id' || b.t === '(')) {
      if (!(a.t === 'id' && b.t === '(' && funcs && funcs.has(a.v.toLowerCase()))) out.push({ t: '*' });
    }
    out.push(b);
  }
  return out;
}

export function parseTokens(toks) {
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const is = t => peek() && peek().t === t;
  const expect = t => { const k = next(); if (!k || k.t !== t) throw new Error(`Expected "${t}" here`); return k; };
  function expr() {
    let n = term();
    while (is('+') || is('-')) { const op = next().t; n = { k: 'bin', op, a: n, b: term() }; }
    return n;
  }
  function term() {
    let n = unary();
    while (is('*') || is('/')) { const op = next().t; n = { k: 'bin', op, a: n, b: unary() }; }
    return n;
  }
  function unary() {
    if (is('-')) { next(); return { k: 'neg', a: unary() }; }
    if (is('+')) { next(); return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (is('^')) { next(); return { k: 'bin', op: '^', a: base, b: unary() }; }
    return base;
  }
  function primary() {
    const t = next();
    if (!t) throw new Error('The expression is incomplete');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'id') {
      if (is('(')) {
        next();
        const args = [];
        if (!is(')')) { args.push(expr()); while (is(',')) { next(); args.push(expr()); } }
        expect(')');
        return { k: 'call', name: t.v.toLowerCase(), args };
      }
      return { k: 'id', name: t.v };
    }
    if (t.t === '(') {
      const items = [expr()];
      while (is(',')) { next(); items.push(expr()); }
      expect(')');
      return items.length === 1 ? items[0] : { k: 'tuple', items };
    }
    throw new Error(`"${t.v ?? t.t}" can't go here`);
  }
  const n = expr();
  if (p < toks.length) throw new Error(`Unexpected extra "${toks[p].v ?? toks[p].t}"`);
  return n;
}

export function hasId(n) {
  if (!n) return false;
  if (n.k === 'id') return n.name !== 'pi';
  if (n.k === 'num') return false;
  return [n.a, n.b, ...(n.items || []), ...(n.args || [])].some(hasId);
}

/* Linear forms: [cx, cy, c] meaning cx·x + cy·y + c */
export const LIN_FUNCS = new Set(['sqrt', 'sin', 'cos', 'tan', 'abs']);
export const isConstL = L => L[0] === 0 && L[1] === 0;
function linMul(A, B) {
  if (isConstL(A)) return B.map(v => v * A[2]);
  if (isConstL(B)) return A.map(v => v * B[2]);
  throw new NonLinearError('x·y or x² is not linear');
}
export function linEval(n) {
  switch (n.k) {
    case 'num': return [0, 0, n.v];
    case 'id': {
      const nm = n.name;
      if (nm === 'pi') return [0, 0, Math.PI];
      if (/^[xyXY]+$/.test(nm)) {
        let r = [0, 0, 1];
        for (const ch of nm.toLowerCase()) r = linMul(r, ch === 'x' ? [1, 0, 0] : [0, 1, 0]);
        return r;
      }
      throw new Error(`What is "${nm}"? Only the variables x and y can be used here`);
    }
    case 'neg': return linEval(n.a).map(v => -v);
    case 'bin': {
      const A = linEval(n.a), B = linEval(n.b);
      if (n.op === '+') return [A[0] + B[0], A[1] + B[1], A[2] + B[2]];
      if (n.op === '-') return [A[0] - B[0], A[1] - B[1], A[2] - B[2]];
      if (n.op === '*') return linMul(A, B);
      if (n.op === '/') {
        if (!isConstL(B)) throw new NonLinearError("Can't divide by x or y in a linear equation — x and y are in a denominator");
        if (B[2] === 0) throw new Error("Can't divide by 0");
        return A.map(v => v / B[2]);
      }
      if (n.op === '^') {
        if (!isConstL(B)) throw new NonLinearError('x or y in an exponent is not linear');
        const e = B[2];
        if (isConstL(A)) return [0, 0, Math.pow(A[2], e)];
        if (e === 1) return A;
        if (e === 0) return [0, 0, 1];
        throw new NonLinearError('A power like x² is not linear');
      }
      break;
    }
    case 'call': {
      if (!LIN_FUNCS.has(n.name)) throw new Error(`"${n.name}()" can't be used here`);
      if (n.args.length !== 1) throw new Error(`${n.name}() takes exactly one number`);
      const v = linEval(n.args[0]);
      if (!isConstL(v)) throw new NonLinearError(`x or y inside ${n.name}() is not linear`);
      const D = Math.PI / 180, x = v[2];
      return [0, 0, { sqrt: Math.sqrt(x), sin: Math.sin(x * D), cos: Math.cos(x * D), tan: Math.tan(x * D), abs: Math.abs(x) }[n.name]];
    }
    case 'tuple': throw new Error('(a, b) is a point — an equation is needed here');
  }
  throw new Error("I couldn't understand this");
}

/* compile any expression tree into a fast (x, y) => number function (for drawing curves) */
export function compileAst(n) {
  const D = Math.PI / 180;
  switch (n.k) {
    case 'num': { const v = n.v; return () => v; }
    case 'id': {
      const nm = n.name.toLowerCase();
      if (nm === 'pi') return () => Math.PI;
      if (/^[xy]+$/.test(nm)) {
        const px = (nm.match(/x/g) || []).length, py = (nm.match(/y/g) || []).length;
        return (x, y) => Math.pow(x, px) * Math.pow(y, py);
      }
      throw new Error(`What is "${n.name}"? Only the variables x and y can be used here`);
    }
    case 'neg': { const a = compileAst(n.a); return (x, y) => -a(x, y); }
    case 'bin': {
      const a = compileAst(n.a), b = compileAst(n.b);
      switch (n.op) {
        case '+': return (x, y) => a(x, y) + b(x, y);
        case '-': return (x, y) => a(x, y) - b(x, y);
        case '*': return (x, y) => a(x, y) * b(x, y);
        case '/': return (x, y) => a(x, y) / b(x, y);
        case '^': return (x, y) => Math.pow(a(x, y), b(x, y));
      }
      break;
    }
    case 'call': {
      const f = { sqrt: Math.sqrt, abs: Math.abs, sin: v => Math.sin(v * D), cos: v => Math.cos(v * D), tan: v => Math.tan(v * D) }[n.name];
      if (!f) throw new Error(`"${n.name}()" can't be used here`);
      if (n.args.length !== 1) throw new Error(`${n.name}() takes exactly one input`);
      const a = compileAst(n.args[0]);
      return (x, y) => f(a(x, y));
    }
    case 'tuple': throw new Error('(a, b) is a point — an equation is needed here');
  }
  throw new Error("I couldn't understand this");
}
export function astHas(n, ch) {
  if (!n) return false;
  if (n.k === 'id') return n.name.toLowerCase() !== 'pi' && n.name.toLowerCase().includes(ch);
  return [n.a, n.b, ...(n.items || []), ...(n.args || [])].some(c => astHas(c, ch));
}

/* zero-contour of F inside box B (marching squares). Pole jumps (sign change through ±∞) are rejected. */
export function contour(F, B, W, H, cell) {
  const nx = Math.max(2, Math.ceil(W / cell) + 1), ny = Math.max(2, Math.ceil(H / cell) + 1);
  const dx = (B.xmax - B.xmin) / (nx - 1), dy = (B.ymax - B.ymin) / (ny - 1);
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const f = F(B.xmin + i * dx, B.ymin + j * dy); v[j * nx + i] = isFinite(f) ? f : NaN; }
  // sign change on an edge → bisect it; a real root makes |F| → 0, a pole (1/0 jump) makes |F| blow up
  const cross = (x1, y1, f1, x2, y2, f2) => {
    if (!(isFinite(f1) && isFinite(f2)) || (f1 > 0) === (f2 > 0)) return null;
    let lo = 0, hi = 1;
    const slo = f1 > 0;
    for (let k = 0; k < 18; k++) {
      const m = (lo + hi) / 2, fm = F(x1 + m * (x2 - x1), y1 + m * (y2 - y1));
      if (!isFinite(fm)) return null;
      if ((fm > 0) === slo) lo = m; else hi = m;
    }
    const t = (lo + hi) / 2, px = x1 + t * (x2 - x1), py = y1 + t * (y2 - y1), fp = F(px, py);
    if (!isFinite(fp) || Math.abs(fp) > 1e-2 * Math.max(Math.abs(f1), Math.abs(f2))) return null;
    return [px, py];
  };
  const segs = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const x0 = B.xmin + i * dx, y0 = B.ymin + j * dy, x1 = x0 + dx, y1 = y0 + dy;
    const f00 = v[j * nx + i], f10 = v[j * nx + i + 1], f01 = v[(j + 1) * nx + i], f11 = v[(j + 1) * nx + i + 1];
    const p = [cross(x0, y0, f00, x1, y0, f10), cross(x1, y0, f10, x1, y1, f11), cross(x0, y1, f01, x1, y1, f11), cross(x0, y0, f00, x0, y1, f01)].filter(Boolean);
    if (p.length >= 2) segs.push([p[0][0], p[0][1], p[1][0], p[1][1]]);
    if (p.length === 4) segs.push([p[2][0], p[2][1], p[3][0], p[3][1]]);
  }
  return segs;
}

export function constEval(src) {
  const v = linEval(parseTokens(tokenize(src, LIN_FUNCS)));
  if (!isConstL(v)) throw new Error(`"${String(src).trim()}" must be a plain number — no x or y`);
  if (!isFinite(v[2])) throw new Error('The number came out infinite or undefined');
  return v[2];
}
export function splitTop(s) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}
