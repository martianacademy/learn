/* 2D vector expressions (u + v, 2u, dot, proj, rot …) and 2×2 eigen-decomposition.
   Ported from reference/lab/vectors.js + matrix.js — same maths, English messages. Pure. */
import { EPS, clamp } from './format.js';

export const VNAMES = ['u', 'v', 'w', 'a', 'b', 'c', 'd', 'p', 'q', 'r', 'm', 'n', 'k', 'g', 'h'];
export const VFUNCS = new Set(['dot', 'len', 'norm', 'mag', 'angle', 'proj', 'unit', 'perp', 'rot', 'det', 'sqrt', 'sin', 'cos', 'tan', 'abs']);
export const isV = Array.isArray;
export const NAME_RE = /^\s*([A-Za-z]\w*)\s*=(.*)$/;

export function vecEval(n, env) {
  switch (n.k) {
    case 'num': return n.v;
    case 'id':
      if (n.name === 'pi') return Math.PI;
      if (env.has(n.name)) return env.get(n.name);
      throw new Error(`"${n.name}" isn't defined yet — define it first, e.g. ${n.name} = (2, 1)`);
    case 'neg': { const v = vecEval(n.a, env); return isV(v) ? [-v[0], -v[1]] : -v; }
    case 'tuple': {
      if (n.items.length !== 2) throw new Error('A 2D vector needs 2 numbers: (x, y)');
      const [x, y] = n.items.map(it => vecEval(it, env));
      if (isV(x) || isV(y)) throw new Error('Inside ( , ) use numbers only');
      return [x, y];
    }
    case 'bin': {
      const A = vecEval(n.a, env), B = vecEval(n.b, env);
      if (n.op === '+' || n.op === '-') {
        if (isV(A) !== isV(B)) throw new Error("Can't add or subtract a vector and a number");
        const s = n.op === '+' ? 1 : -1;
        return isV(A) ? [A[0] + s * B[0], A[1] + s * B[1]] : A + s * B;
      }
      if (n.op === '*') {
        if (isV(A) && isV(B)) return A[0] * B[0] + A[1] * B[1]; // u*v = dot product
        if (isV(A)) return [A[0] * B, A[1] * B];
        if (isV(B)) return [A * B[0], A * B[1]];
        return A * B;
      }
      if (n.op === '/') {
        if (isV(B)) throw new Error("Can't divide by a vector");
        if (B === 0) throw new Error("Can't divide by 0");
        return isV(A) ? [A[0] / B, A[1] / B] : A / B;
      }
      if (n.op === '^') {
        if (isV(A) || isV(B)) throw new Error("Vectors can't be raised to a power");
        return Math.pow(A, B);
      }
      break;
    }
    case 'call': return vecCall(n.name, n.args.map(a => vecEval(a, env)));
  }
  throw new Error("I couldn't understand this");
}
export function vecCall(f, args) {
  const sig = args.map(a => (isV(a) ? 'V' : 'N')).join('');
  const need = (s, usage) => { if (sig !== s) throw new Error(`Write it like: ${usage}`); };
  const D = Math.PI / 180;
  switch (f) {
    case 'dot': need('VV', 'dot(u, v)'); return args[0][0] * args[1][0] + args[0][1] * args[1][1];
    case 'len': case 'norm': case 'mag': need('V', `${f}(u)`); return Math.hypot(...args[0]);
    case 'angle': {
      need('VV', 'angle(u, v)');
      const [a, b] = args, la = Math.hypot(...a), lb = Math.hypot(...b);
      if (la < EPS || lb < EPS) throw new Error('A zero vector has no angle');
      return Math.acos(clamp((a[0] * b[0] + a[1] * b[1]) / (la * lb), -1, 1)) / D;
    }
    case 'proj': {
      need('VV', 'proj(u, v) — the shadow of u on v');
      const [a, b] = args, bb = b[0] * b[0] + b[1] * b[1];
      if (bb < EPS) throw new Error("Can't project onto a zero vector");
      const k = (a[0] * b[0] + a[1] * b[1]) / bb;
      return [k * b[0], k * b[1]];
    }
    case 'unit': {
      need('V', 'unit(u)');
      const l = Math.hypot(...args[0]);
      if (l < EPS) throw new Error('A zero vector has no unit vector');
      return [args[0][0] / l, args[0][1] / l];
    }
    case 'perp': need('V', 'perp(u)'); return [-args[0][1], args[0][0]];
    case 'rot': {
      need('VN', 'rot(u, 90)');
      const [[x, y], t] = args, c = Math.cos(t * D), s = Math.sin(t * D);
      return [x * c - y * s, x * s + y * c];
    }
    case 'det': need('VV', 'det(u, v)'); return args[0][0] * args[1][1] - args[0][1] * args[1][0];
    case 'sqrt': need('N', 'sqrt(2)'); return Math.sqrt(args[0]);
    case 'sin': need('N', 'sin(30)'); return Math.sin(args[0] * D);
    case 'cos': need('N', 'cos(30)'); return Math.cos(args[0] * D);
    case 'tan': need('N', 'tan(45)'); return Math.tan(args[0] * D);
    case 'abs': need('N', 'abs(-2)'); return Math.abs(args[0]);
  }
  throw new Error(`Unknown function "${f}()"`);
}

/* eigen-decomposition of [[a, b], [c, d]] */
export function eig2([a, b, c, d]) {
  const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
  if (disc < -1e-12 * Math.max(1, tr * tr)) return { complex: true, re: tr / 2, im: Math.sqrt(-disc) / 2 };
  const s = Math.sqrt(Math.max(0, disc)), l1 = (tr + s) / 2, l2 = (tr - s) / 2;
  const vec = l => {
    let v;
    if (Math.abs(b) > EPS) v = [b, l - a];
    else if (Math.abs(c) > EPS) v = [l - d, c];
    else v = Math.abs(l - a) < EPS ? [1, 0] : [0, 1];
    const n = Math.hypot(v[0], v[1]);
    return n < EPS ? null : [v[0] / n, v[1] / n];
  };
  const scalar = Math.abs(b) < EPS && Math.abs(c) < EPS && Math.abs(a - d) < EPS;
  const rep = Math.abs(l1 - l2) < 1e-9;
  return { complex: false, l1, l2, v1: scalar ? null : vec(l1), v2: scalar || rep ? null : vec(l2), scalar, rep };
}
/* scale a direction so its smallest non-zero part is 1, first non-zero part positive */
export function niceDir(v) {
  const nz = v.filter(x => Math.abs(x) > 1e-6), m = Math.min(...nz.map(Math.abs));
  let r = v.map(x => (Math.abs(x) > 1e-6 ? x / m : 0));
  if ((r[0] || r[1]) < 0) r = r.map(x => -x || 0);
  return r;
}
