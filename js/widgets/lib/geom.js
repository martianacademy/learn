/* Plane geometry helpers (lines, half-planes, intersections, rank, least squares).
   Ported from reference/lab/core.js + graph.js — same maths. Pure. */

export function niceStep(scale) {
  const target = 80 / scale;
  const p = Math.pow(10, Math.floor(Math.log10(target)));
  const m = target / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
/* the part of line a x + b y = c inside box B, as two end points (or null) */
export function lineSegInView(a, b, c, B) {
  const pts = [], e = 1e-9 * (B.xmax - B.xmin);
  if (Math.abs(b) > 1e-14) for (const x of [B.xmin, B.xmax]) { const y = (c - a * x) / b; if (y >= B.ymin - e && y <= B.ymax + e) pts.push([x, y]); }
  if (Math.abs(a) > 1e-14) for (const y of [B.ymin, B.ymax]) { const x = (c - b * y) / a; if (x >= B.xmin - e && x <= B.xmax + e) pts.push([x, y]); }
  if (pts.length < 2) return null;
  let best = null, bd = -1;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
  }
  return best;
}
/* keep the part of polygon where a x + b y <= c (Sutherland–Hodgman, one edge) */
export function clipHalf(poly, a, b, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length];
    const fp = a * P[0] + b * P[1] - c, fq = a * Q[0] + b * Q[1] - c;
    if (fp <= 0) out.push(P);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
  }
  return out;
}
/* Cramer's rule for two lines; null when parallel / same */
export function intersect(l1, l2) {
  const det = l1.a * l2.b - l2.a * l1.b;
  if (Math.abs(det) <= 1e-12 * Math.hypot(l1.a, l1.b) * Math.hypot(l2.a, l2.b)) return null;
  return [(l1.c * l2.b - l2.c * l1.b) / det, (l1.a * l2.c - l2.a * l1.c) / det];
}
export function rankNum(M, eps = 1e-9) {
  const A = M.map(r => r.slice()), m = A.length, n = m ? A[0].length : 0;
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let p = r;
    for (let i = r + 1; i < m; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    const scale = Math.max(1, ...A.map(row => Math.abs(row[c])));
    if (Math.abs(A[p][c]) <= eps * scale) continue;
    [A[r], A[p]] = [A[p], A[r]];
    for (let i = r + 1; i < m; i++) { const f = A[i][c] / A[r][c]; for (let j = c; j < n; j++) A[i][j] -= f * A[r][j]; }
    r++;
  }
  return r;
}
/* half-plane of an inequality written as a x + b y <= c */
export const halfLE = q => (q.op === '<' || q.op === '<=' ? [q.a, q.b, q.c] : [-q.a, -q.b, -q.c]);

/* a point on the line near (px, py) whose x (or y for steep lines) is a round number */
export function snapOnLine(l, px, py, inc) {
  if (Math.abs(l.b) >= Math.abs(l.a)) { const x = Math.round(px / inc) * inc; return [x, (l.c - l.a * x) / l.b]; }
  const y = Math.round(py / inc) * inc;
  return [(l.c - l.b * y) / l.a, y];
}
export function sameLine(p, q) {
  const s = (Math.abs(p.a) + Math.abs(p.b) + Math.abs(p.c)) * (Math.abs(q.a) + Math.abs(q.b) + Math.abs(q.c));
  return Math.abs(p.a * q.c - q.a * p.c) <= 1e-9 * s && Math.abs(p.b * q.c - q.b * p.c) <= 1e-9 * s;
}
export function lstsq2(rows) {
  let s11 = 0, s12 = 0, s22 = 0, t1 = 0, t2 = 0;
  for (const l of rows) { s11 += l.a * l.a; s12 += l.a * l.b; s22 += l.b * l.b; t1 += l.a * l.c; t2 += l.b * l.c; }
  const D = s11 * s22 - s12 * s12;
  if (Math.abs(D) < 1e-12 * (s11 * s22 + 1)) return null;
  return { x: (t1 * s22 - t2 * s12) / D, y: (s11 * t2 - s12 * t1) / D, AtA: [[s11, s12], [s12, s22]], Atb: [[t1], [t2]] };
}
