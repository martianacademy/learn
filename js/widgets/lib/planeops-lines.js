/* Coordinate-plane step plans for lessons 1.3–1.5 (plane-steps modes added by the 1.3–1.5 visual audit).
   Pure, no DOM, exact maths with Q (BigInt fractions). Same plan format as lib/planeops.js.
   Extra prim fields used here (drawn by plane-steps.js):
     line: from: [p, q] (morphs from that line to this one), dash, w;   curve: param: s → [x, y] (s 0..1) or fy: y → x;
     seg/arrow: lp (label side), gap.
   Plan extras: answerAtEnd (the side card shows the answer only after the last step), grid: false (no grid at all),
     rows[i].d / rows[i].dat (the 'change' column of the table and the step that reveals it).
   1.3  planMapping(pairs)  planVLine(curve)  planDiffs(rule, xs)
   1.4  planOnLine([eq] or [eq1, eq2], p)  planMC(m, c)  planHV(h, v)  planConvert(eq)  planSimilar(m, c)
   1.5  planCases(eq1, eq2)  planElim(eq1, eq2)  planRecip(eq1, eq2)  planTwoPoints(a, b)
   Bad input throws an Error with a short English message the widget shows. */
import { Q } from './frac.js';
import { toQ, show } from './numops.js';
import { parsePair, parseRule, parseLinear, evalRule, fmtExpr, fmtLine, fmtStd, sqrtQ, ptxt, H } from './planeops.js';

const { mk, line, N, P, pr, subTxt, norm } = H;
const ZERO = Q.int(0), ONE = Q.int(1), TWO = Q.int(2);
const signed = q => (q.sign() > 0 ? `+${show(q)}` : show(q));
const ap2 = v => (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, '').replace('-', '−');
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const asLin = e => (typeof e === 'object' ? e : parseLinear(e));
const lhsTxt = L => fmtExpr([[L.a, 'x'], [L.b, 'y']]);
/* D = a1·b2 − a2·b1, and the text "1·(−1) − 1·1" */
export const det2 = (L1, L2) => L1.a.mul(L2.b).sub(L2.a.mul(L1.b));
const detTxt = (L1, L2) => `${pr(show(L1.a))}·${pr(show(L2.b))} − ${pr(show(L2.a))}·${pr(show(L1.b))}`;
function num(src, what, max = 20) {
  const t = String(src ?? '').trim();
  if (!t) throw new Error(`Type ${what}.`);
  let q;
  try { q = toQ(t); } catch { throw new Error(`Type ${what} as a number, like 2, −1.5 or 2/3 (you typed “${t}”).`); }
  if (Math.abs(N(q)) > max) throw new Error(`Keep ${what} between −${max} and ${max}.`);
  return q;
}
function pair(src, what, max = 20) {
  const [x, y] = typeof src === 'string' ? parsePair(src) : src.map(toQ);
  if (Math.abs(N(x)) > max || Math.abs(N(y)) > max) throw new Error(`Keep ${what} between −${max} and ${max}.`);
  return [x, y];
}
/* where two lines cross (exact), or null when D = 0 */
export function crossing(L1, L2) {
  const D = det2(L1, L2);
  if (D.isZero()) return null;
  return [L1.c.mul(L2.b).sub(L2.c.mul(L1.b)).div(D), L1.a.mul(L2.c).sub(L2.a.mul(L1.c)).div(D)];
}
/* two points of a·x + b·y = c in numbers: the foot of the perpendicular from the origin, and 4 units along the line
   (direction always to the right, or up for a vertical line) — so a line can morph smoothly into another one */
export function linePQ(L) {
  const a = N(L.a), b = N(L.b), c = N(L.c), n2 = a * a + b * b, p = [a * c / n2, b * c / n2];
  let dx = -b, dy = a;
  const len = Math.hypot(dx, dy);
  dx /= len; dy /= len;
  if (dx < -1e-12 || (Math.abs(dx) < 1e-12 && dy < 0)) { dx = -dx; dy = -dy; }
  return [p, [p[0] + 4 * dx, p[1] + 4 * dy]];
}
/* axis crossings of a line, if they are near the origin */
const icepts = L => [...(L.a.isZero() ? [] : [[N(L.c.div(L.a)), 0]]), ...(L.b.isZero() ? [] : [[0, N(L.c.div(L.b))]])];
/* a square view around the origin that holds the given points (those within ±12) */
function fitView(pts, min = 6) {
  const vals = pts.flat().filter(v => Number.isFinite(v) && Math.abs(v) <= 12).map(Math.abs);
  const R = Math.max(min, Math.ceil(Math.max(0, ...vals) + 1));
  return [-R, R, -R, R];
}
/* a·x + b·y worked out at a point: { text: "2·1 + 3·3 = 2 + 9 = 11", value } */
export function lhsAt(L, x, y) {
  const sub = subTxt([[L.a, show(x)], [L.b, show(y)]]);
  const parts = [[L.a, L.a.mul(x)], [L.b, L.b.mul(y)]].filter(([k]) => !k.isZero()).map(([, v]) => v);
  const mid = parts.map((v, i) => (i ? ` ${v.sign() < 0 ? '−' : '+'} ${show(v.abs())}` : show(v))).join('');
  const value = L.a.mul(x).add(L.b.mul(y));
  const chain = [sub, mid, show(value)].filter((s, i, arr) => i === 0 || s !== arr[i - 1]);
  return { text: chain.join(' = '), value };
}

/* ======================= 1.3 ======================= */

/* "(−2, 4), (−1, 1), (0, 0)" → [[Q, Q], …] */
export function parsePairs(src) {
  const s = String(src ?? '').trim().replace(/[−–]/g, '-');
  const groups = s.match(/\([^()]*\)/g);
  if (!groups || s.replace(/\([^()]*\)/g, '').replace(/[\s,;]/g, '')) throw new Error('Type pairs (input, output) in brackets, like (1, 2), (2, 4), (3, 6).');
  if (groups.length > 8) throw new Error('Use up to 8 pairs, so the picture stays readable.');
  return groups.map(g => pair(g, 'the numbers'));
}

/* mapping diagram: inputs on the left, outputs on the right, one arrow per pair; a function = one arrow per input */
export function planMapping(src) {
  const pairs = typeof src === 'string' ? parsePairs(src) : src.map(p => p.map(toQ));
  if (!pairs.length) throw new Error('Type at least one pair, like (1, 2).');
  const uniq = qs => [...new Map(qs.map(q => [q.toString(), q])).values()].sort((a, b) => N(b) - N(a));
  const ins = uniq(pairs.map(p => p[0])), outs = uniq(pairs.map(p => p[1]));
  const rows = Math.max(ins.length, outs.length, 2), XI = 2, XO = 8;
  const yAt = (i, k) => (k === 1 ? (rows + 1) / 2 : rows - i * (rows - 1) / (k - 1));
  const yIn = q => yAt(ins.findIndex(z => z.toString() === q.toString()), ins.length);
  const yOut = q => yAt(outs.findIndex(z => z.toString() === q.toString()), outs.length);
  const plan = mk('mapping', { view: [0, 10, 0, rows + 1.8], axes: false, grid: false, aspect: 'free', answerAtEnd: true });
  const col = (x, title) => [{ k: 'poly', pts: [[x - 1.2, 0.35], [x + 1.2, 0.35], [x + 1.2, rows + 0.65], [x - 1.2, rows + 0.65]], c: 'muted', fill: 0.07, stroke: 1.5, nob: true },
    { k: 'text', p: [x, rows + 1.25], t: title, c: 'muted', size: 12.5, at: 'c', fixed: true, bg: false }];
  plan.base.push(...col(XI, 'input x'), ...col(XO, 'output f(x)'));
  for (const q of ins) plan.base.push({ k: 'text', id: `in${q}`, p: [XI, yIn(q)], t: show(q), c: 'text', size: 14, bold: true, at: 'c', fixed: true });
  for (const q of outs) plan.base.push({ k: 'text', p: [XO, yOut(q)], t: show(q), c: 'text', size: 14, bold: true, at: 'c', fixed: true });
  line(plan, 'One arrow for each pair (input → output).', -1);
  const seen = new Map(), outBy = new Map();
  for (const [x, y] of pairs) {
    const kx = x.toString(), ky = y.toString(), prev = seen.get(kx) || [];
    if (prev.some(q => q.toString() === ky)) {
      plan.steps.push({ say: `${ptxt(x, y)} again: the same arrow, nothing new.`, prims: [], dur: 'read' });
      continue;
    }
    const twice = prev.length > 0, sharer = outBy.get(ky);
    const arrow = { k: 'arrow', a: [XI + 0.7, yIn(x)], b: [XO - 0.7, yOut(y)], c: twice ? 'mirror' : 'hop', w: twice ? 2.5 : 2 };
    const prims = [arrow];
    let say;
    if (twice) {
      say = `${show(x)} → ${show(y)}. But ${show(x)} already goes to ${prev.map(show).join(' and ')}: one input, two outputs ✗`;
      prims.push({ k: 'text', id: `in${x}`, p: [XI, yIn(x)], t: show(x), c: 'mirror', size: 14, bold: true, at: 'c', fixed: true });
    } else if (sharer && sharer.toString() !== kx) say = `${show(x)} → ${show(y)}. ${show(sharer)} also goes to ${show(y)}: two inputs may share an output, that is fine`;
    else say = `input ${show(x)} → output ${show(y)}`;
    if (twice || (sharer && sharer.toString() !== kx)) say = `input ${say}`;
    plan.steps.push({ say, prims, dur: 'move' });
    line(plan, `${show(x)} → ${show(y)}${twice ? '  ✗ second arrow' : ''}`);
    seen.set(kx, [...prev, y]);
    if (!outBy.has(ky)) outBy.set(ky, x);
  }
  const bad = ins.filter(q => (seen.get(q.toString()) || []).length > 1);
  if (bad.length) {
    const q = bad[0], n = seen.get(q.toString()).length;
    plan.steps.push({ say: `Input ${show(q)} has ${n} arrows, so this is NOT a function: a function sends each input to exactly one output.`, prims: bad.map(b => ({
      k: 'poly', pts: [[XI - 1, yIn(b) - 0.42], [XI + 1, yIn(b) - 0.42], [XI + 1, yIn(b) + 0.42], [XI - 1, yIn(b) + 0.42]], c: 'mirror', fill: 0, stroke: 2.5, nob: true })), dur: 'read' });
    plan.isFunction = false;
    plan.answer = `not a function: ${show(q)} has ${n} outputs`;
  } else {
    const shared = outs.some(o => pairs.filter(p => p[1].toString() === o.toString()).map(p => p[0].toString()).filter((v, i, a) => a.indexOf(v) === i).length > 1);
    plan.steps.push({ say: `Every input has exactly one arrow, so this is a function${shared ? ' (sharing an output is allowed)' : ''}.`, prims: [], dur: 'read' });
    plan.isFunction = true;
    plan.answer = 'a function: one output per input';
  }
  line(plan, plan.isFunction ? 'Each input: exactly one arrow → a function.' : 'An input with two arrows → not a function.');
  plan.summary = plan.isFunction ? 'one arrow leaves every input → a function' : 'an input with two arrows → not a function';
  plan.startMsg = 'Inputs on the left, outputs on the right. Draw one arrow per pair.';
  return plan;
}

/* a curve for the vertical line test: y = f(x), x = g(y) (g up to y²) or a circle x² + y² = r² */
export function parseCurve(src) {
  const s = norm(src).toLowerCase();
  if (!s) throw new Error('Type a curve, like y = x^2, x = y^2 or x^2 + y^2 = 25.');
  const sides = s.split('=');
  if (sides.length > 2) throw new Error('Use one = sign, like y = x^2.');
  if (sides.length === 1) return { kind: 'fx', rule: parseRule(s), text: `y = ${parseRule(s).text}` };
  let [l, r] = sides;
  const circ = /^(x\^2\+y\^2|y\^2\+x\^2)$/;
  if (circ.test(l) || circ.test(r)) {
    const k = circ.test(l) ? r : l;
    let r2;
    try { r2 = toQ(k); } catch { throw new Error('For a circle write x^2 + y^2 = 25 (a number on the other side).'); }
    const rt = r2.sign() > 0 ? sqrtQ(r2) : null;
    if (!rt || !rt.exact) throw new Error('For a circle use a square number like 25, 9 or 16 on the right.');
    if (N(rt.exact) > 10) throw new Error('Keep the circle small: up to x^2 + y^2 = 100.');
    return { kind: 'circle', r2, r: rt.exact, text: `x² + y² = ${show(r2)}` };
  }
  if ((r === 'y' || r === 'x') && l !== 'y' && l !== 'x') [l, r] = [r, l];
  if (l === 'y') {
    if (/y/.test(r)) throw new Error('With y = …, use only x on the right, like y = x^2.');
    const rule = parseRule(r);
    return { kind: 'fx', rule, text: `y = ${rule.text}` };
  }
  if (l === 'x') {
    if (/[a-xz]/.test(r)) throw new Error('With x = …, use only y on the right, like x = y^2.');
    const rule = parseRule(r.replace(/y/g, 'x'));
    if (rule.terms.some(t => t.pow > 2)) throw new Error('With x = …, use powers up to y^2.');
    let a = ZERO, b = ZERO, c = ZERO;
    for (const t of rule.terms) if (t.pow === 2) a = a.add(t.coef); else if (t.pow === 1) b = b.add(t.coef); else c = c.add(t.coef);
    return { kind: 'gy', a, b, c, text: `x = ${fmtExpr([[a, 'y²'], [b, 'y'], [c, '']])}` };
  }
  throw new Error('Write the curve as y = …, as x = … (with y only), or as x^2 + y^2 = 25.');
}
/* the outputs a vertical line at x0 meets: { n: 0|1|2|Infinity, ys: [Number], texts: [String] } (exact count) */
export function vHits(C, x0) {
  x0 = toQ(x0);
  if (C.kind === 'fx') { const y = evalRule(C.rule, x0); return { n: 1, ys: [N(y)], texts: [show(y)] }; }
  const two = (D, mid, half) => { // mid ± √D·half
    if (D.sign() < 0) return { n: 0, ys: [], texts: [] };
    if (D.isZero()) return { n: 1, ys: [N(mid)], texts: [show(mid)] };
    const r = sqrtQ(D);
    const hi = r.exact ? mid.add(r.exact.mul(half)) : null, lo = r.exact ? mid.sub(r.exact.mul(half)) : null;
    const v = r.approx * Math.abs(N(half));
    return { n: 2, ys: [N(mid) + v, N(mid) - v], texts: r.exact ? [show(hi), show(lo)] : [`≈ ${ap2(N(mid) + v)}`, `≈ ${ap2(N(mid) - v)}`] };
  };
  if (C.kind === 'circle') return two(C.r2.sub(x0.mul(x0)), ZERO, ONE);
  const { a, b, c } = C;
  if (a.isZero() && b.isZero()) return x0.sub(c).isZero() ? { n: Infinity, ys: [], texts: [] } : { n: 0, ys: [], texts: [] };
  if (a.isZero()) { const y = x0.sub(c).div(b); return { n: 1, ys: [N(y)], texts: [show(y)] }; }
  // a·y² + b·y + (c − x0) = 0 → y = −b/(2a) ± √(b² − 4a(c − x0)) / (2a)
  const D = b.mul(b).sub(Q.int(4).mul(a).mul(c.sub(x0)));
  return two(D, b.neg().div(TWO.mul(a)), ONE.div(TWO.mul(a)).abs());
}
export function planVLine(src) {
  const C = typeof src === 'object' ? src : parseCurve(src);
  let stops, isFn, draw;
  if (C.kind === 'fx') {
    stops = [-2, -1, 0, 1, 2].map(k => Q.int(k)); isFn = true;
    for (const x of stops) if (Math.abs(N(evalRule(C.rule, x))) > 40) throw new Error('That curve climbs too fast to draw here. Try smaller numbers.');
    draw = { k: 'curve', fn: x => C.rule.terms.reduce((s, t) => s + N(t.coef) * x ** t.pow, 0), c: 'line1', label: C.text };
  } else if (C.kind === 'circle') {
    stops = [-1, -0.6, 0, 0.6, 1].map(f => toQ(f).mul(C.r)); isFn = false;
    const R = N(C.r);
    draw = { k: 'curve', param: s => [R * Math.cos(2 * Math.PI * s), R * Math.sin(2 * Math.PI * s)], labelAt: 0.12, c: 'line1', label: C.text };
  } else if (C.a.isZero()) {
    const { b, c } = C;
    if (b.isZero()) { stops = [-2, -1, 0, 1, 2].map(k => c.add(Q.int(k))); isFn = false; draw = { k: 'line', p: [N(c), 0], q: [N(c), 1], c: 'line1', label: C.text }; }
    else { stops = [-2, -1, 0, 1, 2].map(k => c.add(Q.int(k))); isFn = true; draw = { k: 'line', p: [N(c), 0], q: [N(b.add(c)), 1], c: 'line1', label: C.text }; }
    if (Math.abs(N(c)) > 10) throw new Error('Keep the number in x = … between −10 and 10.');
  } else {
    const { a, b, c } = C, sg = Q.int(a.sign()), xv = c.sub(b.mul(b).div(Q.int(4).mul(a)));
    if (Math.abs(N(xv)) > 10) throw new Error('That curve is too far from the middle to draw. Try smaller numbers.');
    // one step before the tip (no hit), the tip (one hit), then two steps into the curve (two hits each)
    stops = [-1, 0, 1, 4].map(k => xv.add(sg.mul(Q.int(k)))); isFn = false;
    draw = { k: 'curve', fy: y => N(a) * y * y + N(b) * y + N(c), c: 'line1', label: C.text };
  }
  const hits = stops.map(x => vHits(C, x));
  const ys = hits.flatMap(h => h.ys).concat(C.kind === 'circle' ? [N(C.r), -N(C.r)] : []);
  const xs = stops.map(N);
  let x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(0, ...ys) - 1, y1 = Math.max(0, ...ys) + 1;
  if (x0 > -1) x0 = -1; if (x1 < 1) x1 = 1;
  const plan = mk('vline', { curve: C, stops, hits, isFunction: isFn, view: [x0, x1, y0, y1], answerAtEnd: true });
  plan.base.push(draw);
  line(plan, `${C.text}. Slide a vertical line across: how many times does it hit the graph?`, -1);
  let prev = null;
  stops.forEach((x, i) => {
    const h = hits[i], X = N(x);
    const vl = { k: 'line', id: 'vl', p: [X, 0], q: [X, 1], c: 'amber', w: 2, dash: true, ...(prev === null ? {} : { from: [[prev, 0], [prev, 1]] }) };
    const prims = [vl, { k: 'hide', id: 'h0' }, { k: 'hide', id: 'h1' }, { k: 'hide', id: 'hx' }];
    const bad = h.n > 1;
    h.ys.forEach((y, j) => prims.push({ k: 'dot', id: `h${j}`, p: [X, y], c: bad ? 'mirror' : 'land', big: true, label: `y = ${h.texts[j]}`, lp: j ? 'dr' : 'ur' }));
    let say;
    if (h.n === Infinity) {
      say = `x = ${show(x)}: the vertical line lies ON the graph — every y is a hit ✗`;
      prims.push({ k: 'text', id: 'hx', p: [X, (y0 + y1) / 2], t: 'every y!', c: 'mirror', at: 'r', size: 13, bold: true });
    } else if (h.n === 0) say = `x = ${show(x)}: no hit — no output here (that is allowed)`;
    else if (h.n === 1) say = `x = ${show(x)}: 1 hit, y = ${h.texts[0]} → one output ✓`;
    else say = `x = ${show(x)}: 2 hits, y = ${h.texts[0]} and y = ${h.texts[1]} → two outputs for one input ✗`;
    plan.steps.push({ say, prims, dur: prev === null ? 'read' : 'slide' });
    line(plan, `x = ${show(x)}: ${h.n === Infinity ? 'every y' : `${h.n} hit${h.n === 1 ? '' : 's'}`}${h.n > 1 ? ' ✗' : ''}`);
    prev = X;
  });
  const verdict = isFn ? 'Every vertical line hits at most once → this graph is a function: one output for each input.'
    : 'Some vertical line hits more than once → NOT a function: one input would have two outputs.';
  // a non-function ends on a stop with two (or more) hits — the picture that proves the verdict
  const w = hits.map((h, i) => (h.n > 1 ? i : -1)).filter(i => i >= 0).pop();
  const prims = [];
  if (!isFn && w !== undefined && w !== stops.length - 1) {
    const X = N(stops[w]), h = hits[w];
    prims.push({ k: 'line', id: 'vl', p: [X, 0], q: [X, 1], c: 'amber', w: 2, dash: true, from: [[prev, 0], [prev, 1]] }, { k: 'hide', id: 'h0' }, { k: 'hide', id: 'h1' }, { k: 'hide', id: 'hx' });
    h.ys.forEach((y, j) => prims.push({ k: 'dot', id: `h${j}`, p: [X, y], c: 'mirror', big: true, label: `y = ${h.texts[j]}`, lp: j ? 'dr' : 'ur' }));
    if (h.n === Infinity) prims.push({ k: 'text', id: 'hx', p: [X, (y0 + y1) / 2], t: 'every y!', c: 'mirror', at: 'r', size: 13, bold: true });
  }
  plan.witness = w;
  plan.steps.push({ say: verdict, prims, dur: prims.length ? 'slide' : 'read' });
  line(plan, verdict);
  plan.answer = isFn ? `${C.text}: a function` : `${C.text}: not a function`;
  plan.summary = isFn ? 'every vertical line hits once → a function' : 'a vertical line hits twice → not a function';
  plan.startMsg = 'The vertical line test: does any vertical line hit the graph twice?';
  return plan;
}

/* equal steps in x: the change in y from one input to the next (a stair per step) */
export function planDiffs(ruleSrc, xsSrc) {
  const rule = typeof ruleSrc === 'object' ? ruleSrc : parseRule(ruleSrc);
  const xs = Array.isArray(xsSrc) ? xsSrc.map(toQ) : String(xsSrc ?? '').split(/[,;]+/).map(s => s.trim()).filter(Boolean).map(s => {
    try { return toQ(s); } catch { throw new Error(`“${s}” is not a number. Type inputs like 0, 1, 2, 3.`); }
  });
  if (xs.length < 3) throw new Error('Type at least 3 inputs with equal steps, like 0, 1, 2, 3.');
  if (xs.length > 8) throw new Error('Use up to 8 inputs.');
  for (const x of xs) if (Math.abs(N(x)) > 10) throw new Error('Keep the inputs between −10 and 10.');
  const h = xs[1].sub(xs[0]);
  if (h.sign() <= 0 || xs.some((x, i) => i && !x.sub(xs[i - 1]).sub(h).isZero())) throw new Error('Use inputs that go up in equal steps, like 0, 1, 2, 3 or −2, −1, 0, 1, 2.');
  const ys = xs.map(x => evalRule(rule, x));
  if (ys.some(y => Math.abs(N(y)) > 60)) throw new Error('The outputs get too big to draw. Try smaller inputs.');
  const deg = Math.max(0, ...rule.terms.map(t => t.pow));
  const plan = mk('diffs', { rule, rows: [], aspect: 'free', answerAtEnd: true });
  line(plan, `f(x) = ${rule.text}, inputs in steps of ${show(h)}.`, -1);
  plan.steps.push({ say: `Work out f(x) for each input: ${xs.length} points ${ys.map((y, i) => ptxt(xs[i], y)).join(', ')}`,
    prims: xs.map((x, i) => ({ k: 'dot', p: P(x, ys[i]), c: 'land', label: ptxt(x, ys[i]), lp: 'ul', small: true })), dur: 'read' });
  xs.forEach((x, i) => plan.rows.push({ x, y: ys[i], at: 0 }));
  const ds = [];
  for (let i = 1; i < xs.length; i++) {
    const d = ys[i].sub(ys[i - 1]);
    ds.push(d);
    // the run is the same every time, so only the first stair carries its label
    const prims = [{ k: 'arrow', a: P(xs[i - 1], ys[i - 1]), b: P(xs[i], ys[i - 1]), c: 'hop', ...(i === 1 ? { label: show(h) } : {}), thin: true }];
    if (!d.isZero()) prims.push({ k: 'arrow', a: P(xs[i], ys[i - 1]), b: P(xs[i], ys[i]), c: 'amber', label: signed(d), bg: true });
    plan.steps.push({ say: `x ${show(xs[i - 1])} → ${show(xs[i])}: y ${show(ys[i - 1])} → ${show(ys[i])}, a change of ${signed(d)}`, prims, dur: 'move' });
    plan.rows[i].d = d; plan.rows[i].dat = plan.steps.length - 1;
  }
  const equal = ds.every(d => d.sub(ds[0]).isZero());
  plan.changes = ds; plan.equalChanges = equal;
  const list = ds.map(signed).join(', ');
  const fn = x => rule.terms.reduce((s, t) => s + N(t.coef) * x ** t.pow, 0);
  let say;
  if (equal && deg <= 1) say = `Every change is ${signed(ds[0])}: the same stair every time, so the points lie on a straight line → linear`;
  else if (equal) say = `On these inputs every change is ${signed(ds[0])}, but the rule has ${deg === 2 ? 'x²' : 'x³'}: it bends between them. Take more inputs`;
  else say = `The changes ${list} are not all the same: the stairs change, so the points bend → not linear`;
  plan.steps.push({ say, prims: [equal && deg <= 1 ? { k: 'line', p: P(xs[0], ys[0]), q: P(xs[1], ys[1]), c: 'line1', label: `y = ${rule.text}` } : { k: 'curve', fn, c: 'line1', label: `y = ${rule.text}` }], dur: 'read' });
  line(plan, `Changes: ${list} → ${equal && deg <= 1 ? 'all equal: linear (straight line)' : equal ? 'equal here, but x² or x³ bends: not linear' : 'not equal: not linear (curve)'}`);
  plan.answer = equal && deg <= 1 ? `linear: every change is ${signed(ds[0])}` : `not linear: changes ${list}`;
  plan.summary = equal && deg <= 1 ? `equal changes (${signed(ds[0])}) → a straight line` : equal ? 'equal changes on these inputs only: the rule still bends' : `changes ${list} → a curve`;
  plan.startMsg = `Equal steps in x. Does y change by the same amount each time?`;
  return plan;
}

/* ======================= 1.4 ======================= */

/* is P on the line(s)? put its numbers in and compare; when it is off, show how far */
export function planOnLine(eqs, pSrc) {
  const Ls = eqs.map(asLin), two = Ls.length > 1;
  const [x, y] = pair(pSrc, 'the point', 12);
  const X = two ? crossing(Ls[0], Ls[1]) : null;
  const view = fitView([[N(x), N(y)], ...Ls.flatMap(icepts), ...(X ? [P(...X)] : [])], 6);
  const plan = mk(two ? 'both' : 'online', { x, y, on: [], view, answerAtEnd: true });
  const cols = ['line1', 'line2'];
  Ls.forEach((L, i) => plan.base.push({ k: 'line', p: linePQ(L)[0], q: linePQ(L)[1], c: cols[i], label: L.text }));
  plan.base.push({ k: 'dot', id: 'P', p: P(x, y), c: 'text', big: true, label: `P ${ptxt(x, y)}`, lp: 'ul' });
  line(plan, two ? `Line 1: ${Ls[0].text}. Line 2: ${Ls[1].text}.` : `Line: ${Ls[0].text}.`, -1);
  Ls.forEach((L, i) => {
    const who = two ? `Line ${i + 1}` : 'The line', lt = lhsAt(L, x, y), on = lt.value.sub(L.c).isZero();
    plan.on.push(on);
    plan.steps.push({ say: `${two ? `Line ${i + 1}: put` : 'Put'} x = ${show(x)} and y = ${show(y)} into ${lhsTxt(L)}: ${lt.text}`, prims: [], dur: 'read' });
    const prims = [];
    let say;
    if (on) say = `${show(lt.value)} = ${show(L.c)} ✓ → P is on ${two ? `line ${i + 1}` : 'the line'}`;
    else {
      say = `${show(lt.value)} ≠ ${show(L.c)} ✗ → P is not on ${two ? `line ${i + 1}` : 'the line'}.`;
      if (!L.b.isZero()) {
        const yl = L.c.sub(L.a.mul(x)).div(L.b), gap = yl.sub(y);
        say += ` At x = ${show(x)} ${who.toLowerCase()} is at y = ${show(yl)}: P is ${show(gap.abs())} ${gap.sign() > 0 ? 'below' : 'above'} it`;
        prims.push({ k: 'arrow', a: P(x, y), b: P(x, yl), c: cols[i], dash: true, label: show(gap.abs()), bg: true }, { k: 'dot', p: P(x, yl), c: cols[i], small: true });
      } else {
        const xl = L.c.div(L.a), gap = xl.sub(x);
        say += ` The line is at x = ${show(xl)}: P is ${show(gap.abs())} to the ${gap.sign() > 0 ? 'left' : 'right'} of it`;
        prims.push({ k: 'arrow', a: P(x, y), b: P(xl, y), c: cols[i], dash: true, label: show(gap.abs()), bg: true }, { k: 'dot', p: P(xl, y), c: cols[i], small: true });
      }
    }
    if (!two) prims.push({ k: 'dot', id: 'P', p: P(x, y), c: on ? 'land' : 'mirror', big: true, label: `P ${ptxt(x, y)}`, lp: 'ul' });
    plan.steps.push({ say, prims, dur: 'read' });
    line(plan, `${two ? `Line ${i + 1}: ` : ''}${lt.text} ${on ? '✓' : `≠ ${show(L.c)} ✗`}`);
  });
  const all = plan.on.every(Boolean), none = !plan.on.some(Boolean);
  plan.bad = !all;
  if (two) {
    const say = all ? `P is on both lines: ${ptxt(x, y)} makes both equations true, so it solves the system — it is the crossing point`
      : none ? `P is on neither line: it solves neither equation. Drag it to where the lines cross`
        : `P is on line ${plan.on[0] ? 1 : 2} only: it solves one equation, not both. Drag it to where the lines cross`;
    plan.steps.push({ say, prims: [{ k: 'dot', id: 'P', p: P(x, y), c: all ? 'land' : 'mirror', big: true, label: `P ${ptxt(x, y)}`, lp: 'ul' }], dur: 'read' });
    line(plan, all ? 'On both lines ✓ → a solution of the system.' : 'Not on both lines → not a solution.');
    plan.answer = all ? `${ptxt(x, y)} is on both lines: a solution` : `${ptxt(x, y)} is not a solution`;
  } else plan.answer = `${ptxt(x, y)} is ${all ? '' : 'not '}on the line`;
  plan.summary = two ? (all ? `P ${ptxt(x, y)} is on both lines: the solution` : `P ${ptxt(x, y)} is not on both lines — drag it`) : `P ${ptxt(x, y)}: ${all ? 'on the line ✓' : 'not on the line ✗'} — drag P to test other points`;
  plan.startMsg = `Is P ${ptxt(x, y)} on ${two ? 'the lines' : 'the line'}? Put its numbers into the equation${two ? 's' : ''}.`;
  return plan;
}

/* what m and c do: c slides the line up or down (the c = 0 copy stays parallel), m turns it around (0, c) */
export function planMC(mSrc, cSrc) {
  const m = num(mSrc, 'the slope m', 5), c = num(cSrc, 'c', 8), text = fmtLine(m, c);
  const plan = mk('mc', { m, c, view: [-6, 6, -6, 6] });
  if (!c.isZero()) plan.base.push({ k: 'line', p: [0, 0], q: [1, N(m)], c: 'muted', dash: true, w: 1.5, label: `c = 0: y = ${fmtExpr([[m, 'x']])}` });
  line(plan, `${text}: slope m = ${show(m)}, y-intercept c = ${show(c)}.`, -1);
  plan.steps.push({ say: c.isZero() ? 'c = 0: the line goes through the origin (0, 0)'
    : `c = ${show(c)}: the line crosses the y-axis at (0, ${show(c)}). Compared with c = 0 it slides ${show(c.abs())} ${c.sign() > 0 ? 'up' : 'down'}, without turning`, prims: [
    ...(c.isZero() ? [] : [{ k: 'arrow', a: [0, 0], b: [0, N(c)], c: 'amber', dash: true, label: signed(c), bg: true }]),
    { k: 'dot', p: [0, N(c)], c: 'land', big: true, label: `(0, ${show(c)})`, lp: 'ul' }], dur: 'read' });
  line(plan, c.isZero() ? 'c = 0: through the origin.' : `c slides the line ${c.sign() > 0 ? 'up' : 'down'} ${show(c.abs())}: same slope, parallel to the c = 0 copy.`);
  const tip = c.add(m);
  plan.steps.push({ say: m.isZero() ? 'm = 0: 1 step right, 0 up — a flat line'
    : `m = ${show(m)}: from (0, ${show(c)}) go 1 right and ${show(m.abs())} ${m.sign() > 0 ? 'up' : 'down'} → (1, ${show(tip)})`, prims: [
    { k: 'arrow', a: [0, N(c)], b: [1, N(c)], c: 'hop', label: '1', thin: true },
    ...(m.isZero() ? [] : [{ k: 'arrow', a: [1, N(c)], b: [1, N(tip)], c: 'amber', label: show(m.abs()), thin: true }])], dur: 'move' });
  line(plan, m.isZero() ? 'm = 0: flat.' : `m turns the line: ${show(m.abs())} ${m.sign() > 0 ? 'up' : 'down'} for every 1 right${m.abs().sub(ONE).sign() > 0 ? ' (steeper than 1)' : ''}.`);
  plan.steps.push({ say: `${text}: m turns the line, c slides it up or down`, prims: [{ k: 'line', p: [0, N(c)], q: [1, N(tip)], c: 'line1', w: 2.5, label: text }], dur: 'read' });
  plan.answer = text;
  plan.summary = `${text}: m = ${show(m)} sets the tilt, c = ${show(c)} the height`;
  plan.startMsg = `Move the sliders: m turns the line, c slides it.`;
  return plan;
}

/* horizontal y = h and vertical x = v: same y everywhere (slope 0) / same x everywhere (no slope) */
export function planHV(hSrc, vSrc) {
  const h = num(hSrc, 'the number in y = …', 8), v = num(vSrc, 'the number in x = …', 8);
  const plan = mk('hv', { h, v, answerAtEnd: true });
  const H0 = N(h), V0 = N(v);
  // three sample points on each line; a point that is also the crossing gets its label only at the last step
  const hx = [-3, 0, 3].map(k => Q.int(k)), vy = [-3, 0, 3].map(k => Q.int(k));
  plan.steps.push({ say: `y = ${show(h)}: x can be anything, y is always ${show(h)} — ${hx.map(x => ptxt(x, h)).join(', ')}, …`,
    prims: hx.map(x => ({ k: 'dot', p: [N(x), H0], c: 'line1', ...(x.sub(v).isZero() ? {} : { label: ptxt(x, h), lp: 'u' }) })), dur: 'read' });
  line(plan, `y = ${show(h)}: points ${hx.map(x => ptxt(x, h)).join(', ')}, … (any x)`);
  const sx = N(hx[0]);
  plan.steps.push({ say: `Join them: a horizontal line. 1 step right, 0 up → slope 0/1 = 0`, prims: [
    { k: 'line', p: [0, H0], q: [1, H0], c: 'line1', label: `y = ${show(h)}` },
    { k: 'arrow', a: [sx, H0], b: [sx + 1, H0], c: 'hop', label: '1 right, 0 up', w: 3 }], dur: 'read' });
  line(plan, `Horizontal: rise 0 → slope 0. Written as y = m·x + c: y = 0·x + ${show(h)}.`);
  plan.steps.push({ say: `x = ${show(v)}: y can be anything, x is always ${show(v)} — ${vy.map(y => ptxt(v, y)).join(', ')}, …`,
    prims: vy.map(y => ({ k: 'dot', p: [V0, N(y)], c: 'line2', ...(y.sub(h).isZero() ? {} : { label: ptxt(v, y), lp: 'r' }) })), dur: 'read' });
  line(plan, `x = ${show(v)}: points ${vy.map(y => ptxt(v, y)).join(', ')}, … (any y)`);
  const sy = N(vy[0]);
  plan.steps.push({ say: `Join them: a vertical line. 0 right, 1 up → slope 1/0, and you can't divide by 0: a vertical line has no slope`, prims: [
    { k: 'line', p: [V0, 0], q: [V0, 1], c: 'line2', label: `x = ${show(v)}` },
    { k: 'arrow', a: [V0, sy], b: [V0, sy + 1], c: 'amber', label: '0 right, 1 up', w: 3 }], dur: 'read' });
  line(plan, `Vertical: run 0 → rise/run divides by 0 → no slope. x = ${show(v)} has no y = m·x + c form.`);
  plan.steps.push({ say: `They cross at ${ptxt(v, h)}: x = ${show(v)} and y = ${show(h)} at the same time`, prims: [{ k: 'dot', p: [V0, H0], c: 'land', big: true, label: ptxt(v, h), lp: 'ur' }], dur: 'read' });
  line(plan, `Crossing: ${ptxt(v, h)}.`);
  plan.answer = `y = ${show(h)}: slope 0 · x = ${show(v)}: no slope`;
  plan.summary = `y = ${show(h)} is flat (slope 0), x = ${show(v)} is vertical (no slope); they cross at ${ptxt(v, h)}`;
  plan.startMsg = `y = ${show(h)} and x = ${show(v)}: one letter is missing. What does that mean?`;
  return plan;
}

/* standard form ↔ slope–intercept form, one algebra step at a time; the line never moves */
export function planConvert(src) {
  const L = asLin(src), { a, b, c } = L;
  const toSI = !(typeof src === 'string' && /^y=/.test(norm(src)) && L.b.isOne());
  const pq = linePQ(L);
  const pts = icepts(L);
  const plan = mk('convert', { a, b, c, toSI, answerAtEnd: true });
  const start = toSI ? L.text : `y = ${fmtExpr([[a.neg(), 'x'], [c, '']])}`;
  const Lp = label => ({ k: 'line', id: 'L', p: pq[0], q: pq[1], c: 'line1', label });
  plan.base.push(Lp(start));
  line(plan, `Start: ${start}`, -1);
  const step = (say, extra = [], label) => { plan.steps.push({ say, prims: [...(label ? [Lp(label)] : []), ...extra], dur: 'read' }); line(plan, say); };
  if (toSI) {
    if (b.isZero()) {
      step(`There is no y: x = ${show(c.div(a))}, a vertical line. It has no slope, so it has no y = m·x + c form`);
      plan.answer = `x = ${show(c.div(a))} (vertical, no slope)`;
    } else {
      const m = a.neg().div(b), k = c.div(b);
      if (!a.isZero()) step(`Keep only the y term on the left: ${a.sign() > 0 ? 'subtract' : 'add'} ${fmtExpr([[a.abs(), 'x']])} ${a.sign() > 0 ? 'from' : 'to'} both sides → ${fmtExpr([[b, 'y']])} = ${fmtExpr([[c, ''], [a.neg(), 'x']])}`,
        [], `${fmtExpr([[b, 'y']])} = ${fmtExpr([[c, ''], [a.neg(), 'x']])}`);
      if (!b.isOne()) step(`Divide both sides by ${pr(show(b))} → y = ${fmtExpr([[k, ''], [m, 'x']])}`, [], `y = ${fmtExpr([[k, ''], [m, 'x']])}`);
      const q = Number(m.d), p = Number(m.n), extra = [{ k: 'dot', p: [0, N(k)], c: 'land', big: true, label: `(0, ${show(k)})`, lp: 'ul' }];
      if (!m.isZero() && q <= 6 && Math.abs(p) <= 8) extra.push({ k: 'arrow', a: [0, N(k)], b: [q, N(k)], c: 'hop', label: `${q} right`, thin: true }, { k: 'arrow', a: [q, N(k)], b: [q, N(k) + p], c: 'amber', label: `${Math.abs(p)} ${p < 0 ? 'down' : 'up'}`, thin: true });
      step(`Put the x term first: ${fmtLine(m, k)} → slope ${show(m)}, y-intercept ${show(k)}. Same line as before`, extra, fmtLine(m, k));
      plan.m = m; plan.k = k;
      plan.answer = fmtLine(m, k);
    }
  } else {
    // y = m·x + k  →  (−m)·x + y = k  →  clear fractions, make the x-number positive
    const m = a.neg();
    if (!m.isZero()) step(`Move ${fmtExpr([[m, 'x']])} to the left side: ${fmtExpr([[a, 'x'], [b, 'y']])} = ${show(c)}`, [], `${fmtExpr([[a, 'x'], [b, 'y']])} = ${show(c)}`);
    const den = [a, b, c].reduce((l, q) => l / bgcd(l, q.d) * q.d, 1n), f = new Q(a.sign() < 0 ? -den : den, 1n);
    const A = a.mul(f), B = b.mul(f), C = c.mul(f);
    if (!f.isOne()) step(`Multiply both sides by ${pr(show(f))} (${[den > 1n ? 'clears the fractions' : '', a.sign() < 0 ? 'makes the x-number positive' : ''].filter(Boolean).join(' and ')}): ${fmtStd(A, B, C)}`, [], fmtStd(A, B, C));
    const extra = [];
    if (!A.isZero()) extra.push({ k: 'dot', p: [N(C.div(A)), 0], c: 'hop', big: true, label: `(${show(C.div(A))}, 0)`, lp: 'dl' });
    if (!B.isZero() && !(C.isZero() && !A.isZero())) extra.push({ k: 'dot', p: [0, N(C.div(B))], c: 'amber', big: true, label: `(0, ${show(C.div(B))})`, lp: 'ur' });
    step(`Standard form: ${fmtStd(A, B, C)}. Same line — just written another way`, extra, fmtStd(A, B, C));
    plan.std = [A, B, C];
    plan.answer = fmtStd(A, B, C);
  }
  plan.view = fitView([...pts, ...plan.steps.flatMap(s => s.prims).filter(p => p.k === 'dot' || p.k === 'arrow').flatMap(p => (p.p ? [p.p] : [p.a, p.b]))], 6);
  plan.summary = `${start}  →  ${plan.answer}: the same line, written another way`;
  plan.startMsg = toSI ? 'Solve for y, one step at a time. Watch: the line never moves.' : 'Move everything with x and y to the left. Watch: the line never moves.';
  return plan;
}

/* why the slope is the same between any two points: a small and a 3× bigger slope triangle (similar triangles) */
export function planSimilar(mSrc, cSrc) {
  const m = num(mSrc, 'the slope m', 4), c = num(cSrc, 'c', 6);
  if (m.isZero()) throw new Error('Use a slope that is not 0, like 2, 1/2 or −2/3: a flat line has no triangles.');
  if (m.d > 4n) throw new Error('Use a slope with a small bottom number, like 2/3 or 3/4.');
  const q = Number(m.d), p = Number(m.n), C = N(c), at = x => C + N(m) * x;
  const nt = n => String(n).replace('-', '−'), pn = n => (n < 0 ? `(${nt(n)})` : String(n)); // − signs, brackets in products
  const plan = mk('similar', { m, c, small: [q, p], big: [3 * q, 3 * p], tight: true });
  const tri = (x0, k, col, id) => {
    const A = [x0, at(x0)], B = [x0 + k * q, at(x0)], T = [x0 + k * q, at(x0 + k * q)];
    return [{ k: 'poly', id, pts: [A, B, T], c: col, fill: 0.22, stroke: 2 },
      { k: 'seg', a: A, b: B, c: col, w: 3, label: `run ${k * q}`, lp: p > 0 ? 'd' : 'u', gap: 8 },
      { k: 'seg', a: B, b: T, c: col, w: 3, label: `${p > 0 ? 'rise' : 'fall'} ${Math.abs(k * p)}`, lp: 'r', gap: 8 },
      { k: 'right', p: B, a: A, b: T }];
  };
  plan.base.push({ k: 'line', p: [0, C], q: [1, at(1)], c: 'line1', label: fmtLine(m, c) });
  line(plan, `The line ${fmtLine(m, c)}.`, -1);
  plan.steps.push({ say: `Two points close together: run ${q}, ${p > 0 ? 'rise' : 'fall'} ${Math.abs(p)} → slope ${nt(p)}/${q} = ${show(m)}`, prims: tri(-3 * q, 1, 'hop', 's'), dur: 'read' });
  line(plan, `Small triangle: ${nt(p)}/${q} = ${show(m)}`);
  plan.steps.push({ say: `Two points far apart: run ${3 * q}, ${p > 0 ? 'rise' : 'fall'} ${Math.abs(3 * p)} → slope ${nt(3 * p)}/${3 * q} = ${show(m)} again`, prims: tri(q, 3, 'amber', 'b'), dur: 'read' });
  line(plan, `Big triangle: ${nt(3 * p)}/${3 * q} = ${show(m)}`);
  const stairs = [];
  for (let i = 0; i < 3; i++) {
    const x0 = q + i * q;
    stairs.push({ k: 'arrow', a: [x0, at(x0)], b: [x0 + q, at(x0)], c: 'hop', dash: true, thin: true }, { k: 'arrow', a: [x0 + q, at(x0)], b: [x0 + q, at(x0 + q)], c: 'hop', dash: true, thin: true });
  }
  plan.steps.push({ say: `The big triangle is the small one scaled ×3: the same stair 3 times. Both sides grow ×3, so ${nt(3 * p)}/${3 * q} = ${nt(p)}/${q}`, prims: stairs, dur: 'read' });
  line(plan, `×3 on both sides: (3·${pn(p)})/(3·${q}) = ${nt(p)}/${q}.`);
  plan.steps.push({ say: `Same angles, sides in the same ratio: similar triangles. So rise/run is ${show(m)} between ANY two points of the line`, prims: [], dur: 'read' });
  line(plan, 'Similar triangles → the same slope everywhere on the line.');
  plan.answer = `slope ${show(m)} from both triangles`;
  plan.summary = `small: ${nt(p)}/${q}, big: ${nt(3 * p)}/${3 * q} — the same slope ${show(m)}`;
  plan.startMsg = 'Does the slope depend on which two points you pick?';
  return plan;
}

/* ======================= 1.5 ======================= */

/* one solution → none → infinitely many: the second line turns until parallel, then slides onto the first */
export function planCases(e1, e2) {
  const L1 = asLin(e1), L2 = asLin(e2), D = det2(L1, L2);
  if (D.isZero()) throw new Error('For the first picture the two lines must cross. Change equation 2, like x − y = 1.');
  const X = crossing(L1, L2);
  const L3 = { a: L1.a, b: L1.b, c: L1.c.add(Q.int(3)) }, L4 = { a: L1.a.mul(TWO), b: L1.b.mul(TWO), c: L1.c.mul(TWO) };
  const t1 = L1.text, t2 = L2.text, t3 = fmtStd(L3.a, L3.b, L3.c), t4 = fmtStd(L4.a, L4.b, L4.c);
  const pq2 = linePQ(L2), pq3 = linePQ(L3), pq4 = linePQ(L4);
  const plan = mk('cases', { X, D: [D, det2(L1, L3), det2(L1, L4)], view: fitView([P(...X), ...[L1, L2, L3].flatMap(icepts)], 6), answerAtEnd: true });
  plan.base.push({ k: 'line', p: linePQ(L1)[0], q: linePQ(L1)[1], c: 'line1', label: t1 });
  line(plan, `Line 1 stays: ${t1}.`, -1);
  plan.steps.push({ say: `1) ${t1} and ${t2} cross once, at ${ptxt(...X)}. D = ${detTxt(L1, L2)} = ${show(D)} ≠ 0 → one solution`, prims: [
    { k: 'line', id: 'L2', p: pq2[0], q: pq2[1], c: 'line2', label: t2 },
    { k: 'dot', id: 'X', p: P(...X), c: 'land', big: true, label: ptxt(...X), lp: 'ur' }], dur: 'read' });
  line(plan, `1) ${t2}: D = ${show(D)} ≠ 0 → one solution ${ptxt(...X)}.`);
  plan.steps.push({ say: `2) Turn line 2 until it has the same slope: ${t3}. Parallel lines never meet. D = ${detTxt(L1, L3)} = 0 → no solution`, prims: [
    { k: 'hide', id: 'X' }, { k: 'line', id: 'L2', p: pq3[0], q: pq3[1], from: pq2, c: 'line2', label: t3 }], dur: 'slide' });
  line(plan, `2) ${t3}: D = 0, never meet → no solution.`);
  plan.steps.push({ say: `3) Slide it onto line 1: ${t4} is ${t1} doubled — the same line. Every point is shared, D = ${detTxt(L1, L4)} = 0 → infinitely many`, prims: [
    { k: 'line', id: 'L2', p: pq4[0], q: pq4[1], from: pq3, c: 'line2', w: 5, dash: true, label: t4 }], dur: 'slide' });
  line(plan, `3) ${t4}: D = 0, the same line → infinitely many.`);
  plan.answer = 'cross → 1 · parallel → 0 · same line → ∞';
  plan.summary = 'D ≠ 0: one crossing · D = 0: parallel (none) or the same line (infinitely many)';
  plan.startMsg = 'Two lines can meet in only three ways. Keep line 1, move line 2.';
  return plan;
}

/* elimination: scale, then add or subtract so y cancels; the new equation x = … is a vertical line through the crossing */
export function planElim(e1, e2) {
  const L1 = asLin(e1), L2 = asLin(e2), D = det2(L1, L2), X = crossing(L1, L2);
  const plan = mk('elim', { D, view: fitView([...(X ? [P(...X)] : []), ...[L1, L2].flatMap(icepts)], 6), answerAtEnd: true });
  const pq1 = linePQ(L1), pq2 = linePQ(L2);
  const lineOf = (i, label, extra = {}) => ({ k: 'line', id: `L${i}`, p: (i === 1 ? pq1 : pq2)[0], q: (i === 1 ? pq1 : pq2)[1], c: i === 1 ? 'line1' : 'line2', label, ...extra });
  plan.base.push(lineOf(1, L1.text), lineOf(2, L2.text));
  line(plan, `(1) ${L1.text}   (2) ${L2.text}`, -1);
  const say = (s, prims = [], dur = 'read') => { plan.steps.push({ say: s, prims, dur }); line(plan, s); };
  let x;
  if (L1.b.isZero() && L2.b.isZero()) {
    const same = L1.a.mul(L2.c).sub(L2.a.mul(L1.c)).isZero();
    say(`Neither equation has a y: both lines are vertical. ${same ? 'They are the same line → infinitely many solutions' : 'They are parallel → no solution'}`);
    plan.kind = same ? 'infinite' : 'none';
    plan.answer = same ? 'infinitely many solutions (same line)' : 'no solution (parallel lines)';
  } else {
    let A, R;
    if (L1.b.isZero() || L2.b.isZero()) {
      const i = L1.b.isZero() ? 1 : 2, L = i === 1 ? L1 : L2;
      A = L.a; R = L.c;
      say(`Equation (${i}) has no y already: ${fmtExpr([[A, 'x']])} = ${show(R)}`);
    } else {
      // multiply so the y-numbers match: (1)·|b2| and (2)·|b1|, made as small as possible
      let k1 = L2.b.abs(), k2 = L1.b.abs();
      if (k1.d === 1n && k2.d === 1n) { const g = bgcd(k1.n, k2.n); k1 = new Q(k1.n / g, 1n); k2 = new Q(k2.n / g, 1n); }
      const S1 = { a: L1.a.mul(k1), b: L1.b.mul(k1), c: L1.c.mul(k1) }, S2 = { a: L2.a.mul(k2), b: L2.b.mul(k2), c: L2.c.mul(k2) };
      const add = L1.b.sign() !== L2.b.sign();
      plan.k = [k1, k2]; plan.op = add ? 'add' : 'subtract';
      say(`Goal: make y disappear. The y-numbers are ${show(L1.b)} and ${show(L2.b)}. ${k1.isOne() && k2.isOne()
        ? (add ? 'They are opposites, so adding the equations cancels them' : 'They are equal, so subtracting the equations cancels them')
        : `Multiply ${[k1.isOne() ? '' : `(1) by ${show(k1)}`, k2.isOne() ? '' : `(2) by ${show(k2)}`].filter(Boolean).join(' and ')} so they match`}`);
      if (!k1.isOne()) say(`Multiply equation (1) by ${show(k1)}: ${fmtStd(S1.a, S1.b, S1.c)}. Same line — every point that worked still works`, [lineOf(1, fmtStd(S1.a, S1.b, S1.c), { w: 4 })]);
      if (!k2.isOne()) say(`Multiply equation (2) by ${show(k2)}: ${fmtStd(S2.a, S2.b, S2.c)}. Same line — every point that worked still works`, [lineOf(2, fmtStd(S2.a, S2.b, S2.c), { w: 4 })]);
      const sg = q => (add ? q : q.neg());
      const pairTxt = (u, w, v) => `${fmtExpr([[u, v]])} ${sg(w).sign() < 0 ? '−' : '+'} ${v ? fmtExpr([[w.abs(), v]]) : show(w.abs())}`;
      A = add ? S1.a.add(S2.a) : S1.a.sub(S2.a); R = add ? S1.c.add(S2.c) : S1.c.sub(S2.c);
      const rhs = `${show(S1.c)} ${sg(S2.c).sign() < 0 ? '−' : '+'} ${show(S2.c.abs())}`;
      say(`${add ? 'Add' : 'Subtract'} the equations, left side ${add ? 'plus' : 'minus'} left side, right ${add ? 'plus' : 'minus'} right: (${pairTxt(S1.a, S2.a, 'x')}) + (${pairTxt(S1.b, S2.b, 'y')}) = ${rhs} → ${A.isZero() ? '0' : fmtExpr([[A, 'x']])} = ${show(R)}. y is gone!`);
    }
    if (A.isZero()) {
      const same = R.isZero();
      say(same ? '0 = 0 is always true: the equations are the same line → infinitely many solutions' : `0 = ${show(R)} is never true: the lines are parallel → no solution`);
      plan.kind = same ? 'infinite' : 'none';
      plan.answer = same ? 'infinitely many solutions (same line)' : 'no solution (parallel lines)';
    } else {
      x = R.div(A);
      say(`${A.isOne() ? '' : `${fmtExpr([[A, 'x']])} = ${show(R)} → `}x = ${show(x)}. As a line, x = ${show(x)} is vertical — and it goes through the crossing point`, [
        { k: 'line', id: 'V', p: [N(x), 0], q: [N(x), 1], c: 'hop', dash: true, label: `x = ${show(x)}` }, { k: 'dot', p: [N(x), 0], c: 'hop' }], 'move');
      const i = L1.b.isZero() ? 2 : 1, L = i === 1 ? L1 : L2, ax = L.a.mul(x), rest = L.c.sub(ax), y = rest.div(L.b);
      say(`Put x = ${show(x)} into equation (${i}): ${subTxt([[L.a, show(x)], [L.b, 'y']])} = ${show(L.c)} → ${fmtExpr([[L.b, 'y']])} = ${ax.isZero() ? show(L.c) : `${show(L.c)} − ${pr(show(ax))} = ${show(rest)}`}${L.b.isOne() ? '' : ` → y = ${show(y)}`}`,
        y.isZero() ? [] : [{ k: 'arrow', a: [N(x), 0], b: P(x, y), c: 'amber', label: `y = ${show(y)}`, bg: true }], 'move');
      const c1 = lhsAt(L1, x, y), c2 = lhsAt(L2, x, y);
      say(`Check in both: ${c1.text} ✓ and ${c2.text} ✓ → the lines cross at ${ptxt(x, y)}`, [{ k: 'dot', p: P(x, y), c: 'land', big: true, label: ptxt(x, y), lp: 'ur' }]);
      plan.x = x; plan.y = y; plan.kind = 'unique';
      plan.answer = `(x, y) = ${ptxt(x, y)}`;
    }
  }
  plan.summary = plan.kind === 'unique' ? `y cancels → x = ${show(plan.x)} → y = ${show(plan.y)}: ${ptxt(plan.x, plan.y)}` : plan.answer;
  plan.startMsg = 'Elimination: scale the equations so the y-terms cancel, then add or subtract.';
  return plan;
}

/* "10/(x+y) + 2/(x−y) = 4" → { A: 10, B: 2, C: 4 } (A·u + B·v = C with u = 1/(x+y), v = 1/(x−y)) */
export function parseRecip(src) {
  const s = norm(src).toLowerCase();
  const sides = s.split('=');
  if (sides.length !== 2 || !sides[0] || !sides[1]) throw new Error('Type an equation like 10/(x+y) + 2/(x−y) = 4.');
  let C;
  try { C = toQ(sides[1]); } catch { throw new Error('Put a plain number on the right of =, like 4 or −2.'); }
  let A = ZERO, B = ZERO, rest = sides[0];
  const re = /^([+-]?)(\d+(?:\.\d+)?)?\/\(x([+-])y\)/;
  if (!rest) throw new Error('Type an equation like 10/(x+y) + 2/(x−y) = 4.');
  while (rest) {
    const m = rest.match(re);
    if (!m) throw new Error('Write each term as a number over (x + y) or (x − y), like 10/(x+y) + 2/(x−y) = 4.');
    let k = m[2] ? toQ(m[2]) : ONE;
    if (m[1] === '-') k = k.neg();
    if (m[3] === '+') A = A.add(k); else B = B.add(k);
    rest = rest.slice(m[0].length);
  }
  if (A.isZero() && B.isZero()) throw new Error('Both pieces cancel out. Use numbers that are not 0.');
  if ([A, B, C].some(q => Math.abs(N(q)) > 100)) throw new Error('Keep the numbers between −100 and 100.');
  return { A, B, C };
}
export function planRecip(e1, e2) {
  const R1 = typeof e1 === 'object' ? e1 : parseRecip(e1), R2 = typeof e2 === 'object' ? e2 : parseRecip(e2);
  const D = R1.A.mul(R2.B).sub(R2.A.mul(R1.B));
  if (D.isZero()) throw new Error('In u and v these are parallel lines (D = 0): no single answer. Change a number.');
  const u = R1.C.mul(R2.B).sub(R2.C.mul(R1.B)).div(D), v = R1.A.mul(R2.C).sub(R2.A.mul(R1.C)).div(D);
  if (u.isZero() || v.isZero()) throw new Error(`This gives ${u.isZero() ? 'u' : 'v'} = 0, but 1/(x ${u.isZero() ? '+' : '−'} y) is never 0: no solution. Change a number.`);
  const S = ONE.div(u), T = ONE.div(v), x = S.add(T).div(TWO), y = S.sub(x);
  const lin = R => `${fmtExpr([[R.A, 'u'], [R.B, 'v']])} = ${show(R.C)}`;
  const orig = R => `${[[R.A, 'x + y'], [R.B, 'x − y']].filter(([k]) => !k.isZero()).map(([k, d], i) => `${i ? (k.sign() < 0 ? ' − ' : ' + ') : k.sign() < 0 ? '−' : ''}${show(k.abs())}/(${d})`).join('')} = ${show(R.C)}`;
  const chk = R => {
    const t = [[R.A, S, u], [R.B, T, v]].filter(([k]) => !k.isZero());
    const a = t.map(([k, d], i) => `${i ? (k.sign() < 0 ? ' − ' : ' + ') : k.sign() < 0 ? '−' : ''}${show(k.abs())}/${pr(show(d))}`).join('');
    const b = t.map(([k, , w], i) => { const val = k.mul(w); return `${i ? (val.sign() < 0 ? ' − ' : ' + ') : ''}${i ? show(val.abs()) : show(val)}`; }).join('');
    return `${a} = ${b} = ${show(R.A.mul(u).add(R.B.mul(v)))}`;
  };
  const plan = mk('recip', { u, v, S, T, x, y, view: [0, 12, -0.9, 11], axes: false, grid: false, aspect: 'free', answerAtEnd: true });
  const XL = 3, XR = 9, W = 1.85, HH = 0.5;
  const box = (cx, cy, col, label, id) => ({ k: 'poly', id, pts: [[cx - W, cy - HH], [cx + W, cy - HH], [cx + W, cy + HH], [cx - W, cy + HH]], c: col, fill: 0.13, stroke: 2, label, lsize: 13, nob: true });
  const down = (cx, y0, y1, col, label) => ({ k: 'arrow', a: [cx, y0 - HH - 0.12], b: [cx, y1 + HH + 0.12], c: col, label, thin: true });
  line(plan, `${orig(R1)}   and   ${orig(R2)}`, -1);
  const step = (say, prims, card = say) => { plan.steps.push({ say, prims, dur: 'read' }); line(plan, card); };
  step('Both equations contain the same two pieces: 1/(x + y) and 1/(x − y)', [box(XL, 10, 'line1', '1/(x + y)'), box(XR, 10, 'line2', '1/(x − y)')]);
  step('Give each piece a new name: u = 1/(x + y) and v = 1/(x − y)', [down(XL, 10, 7.8, 'line1', 'call it'), down(XR, 10, 7.8, 'line2', 'call it'), box(XL, 7.8, 'line1', 'u'), box(XR, 7.8, 'line2', 'v')]);
  step(`Now both equations are linear in u and v: ${lin(R1)} and ${lin(R2)}`, [
    { k: 'text', p: [6, 6.15], t: lin(R1), c: 'text', size: 13, at: 'c', fixed: true }, { k: 'text', p: [6, 5.25], t: lin(R2), c: 'text', size: 13, at: 'c', fixed: true }],
  `Linear system: ${lin(R1)}, ${lin(R2)}`);
  const fr = q => q.toString();
  step(`Solve them like any system (elimination): u = ${fr(u)}, v = ${fr(v)}`, [down(XL, 7.8, 3.6, 'line1', 'solve'), down(XR, 7.8, 3.6, 'line2', 'solve'),
    box(XL, 3.6, 'line1', `u = ${fr(u)}`), box(XR, 3.6, 'line2', `v = ${fr(v)}`)]);
  step(`Flip back: 1/(x + y) = ${fr(u)} means x + y = ${show(S)}; 1/(x − y) = ${fr(v)} means x − y = ${show(T)}`, [down(XL, 3.6, 1.4, 'line1', 'flip'), down(XR, 3.6, 1.4, 'line2', 'flip'),
    box(XL, 1.4, 'line1', `x + y = ${show(S)}`), box(XR, 1.4, 'line2', `x − y = ${show(T)}`)]);
  step(`Add the two: 2x = ${show(S)} + ${pr(show(T))} = ${show(S.add(T))}, so x = ${show(x)}; then y = ${show(S)} − ${pr(show(x))} = ${show(y)}`, [
    { k: 'text', p: [6, -0.35], t: `x = ${show(x)}, y = ${show(y)}`, c: 'land', size: 14, bold: true, at: 'c', fixed: true }]);
  step(`Check in the original equations: ${chk(R1)} ✓ and ${chk(R2)} ✓`, []);
  plan.answer = `(x, y) = ${ptxt(x, y)}`;
  plan.summary = `u = ${fr(u)}, v = ${fr(v)} → x + y = ${show(S)}, x − y = ${show(T)} → ${ptxt(x, y)}`;
  plan.startMsg = 'x and y sit in denominators. Rename the repeated pieces, solve, then flip back.';
  return plan;
}

/* why two different lines meet at most once: through A and B there is only one straight line */
export function planTwoPoints(aSrc, bSrc) {
  const [xa, ya] = pair(aSrc, 'point A', 8), [xb, yb] = pair(bSrc, 'point B', 8);
  if (xa.sub(xb).isZero()) throw new Error('Pick A and B with different x, like (1, 1) and (4, 3).');
  const s = yb.sub(ya).div(xb.sub(xa)), A = P(xa, ya), B = P(xb, yb);
  const plan = mk('twopts', { s, view: fitView([A, B], 5), answerAtEnd: true });
  const thru = t => [A, [A[0] + 1, A[1] + N(t)]];
  plan.base.push({ k: 'dot', p: A, c: 'start', big: true, label: `A ${ptxt(xa, ya)}`, lp: 'ul' }, { k: 'dot', p: B, c: 'start', big: true, label: `B ${ptxt(xb, yb)}`, lp: 'dr' });
  plan.steps.push({ say: `Line 1 goes through A and B (slope ${show(s)}).`, prims: [{ k: 'line', p: A, q: B, c: 'line1', label: 'line 1' }], dur: 'read' });
  line(plan, `Line 1 through A and B: slope ${show(s)}.`);
  let prev = null;
  for (const t of [s.add(ONE), s.sub(ONE)]) {
    const yl = ya.add(t.mul(xb.sub(xa))), gap = yb.sub(yl);
    plan.steps.push({ say: `Another straight line through A, slope ${show(t)}: at x = ${show(xb)} it is at y = ${show(yl)} — it misses B by ${show(gap.abs())}`, prims: [
      { k: 'line', id: 'L2', p: thru(t)[0], q: thru(t)[1], c: 'line2', label: 'line 2', ...(prev ? { from: prev } : {}) },
      { k: 'arrow', id: 'gap', a: P(xb, yl), b: B, c: 'mirror', dash: true, label: `misses by ${show(gap.abs())}`, bg: true }], dur: prev ? 'slide' : 'read' });
    line(plan, `Slope ${show(t)}: misses B by ${show(gap.abs())}.`);
    prev = thru(t);
  }
  plan.steps.push({ say: `Turn it until it goes through B: then it has slope ${show(s)} and lies exactly on line 1. It IS line 1`, prims: [
    { k: 'hide', id: 'gap' }, { k: 'line', id: 'L2', p: thru(s)[0], q: thru(s)[1], c: 'line2', w: 5, dash: true, label: 'line 2 = line 1', from: prev }], dur: 'slide' });
  line(plan, 'Through B as well → it is line 1.');
  plan.steps.push({ say: 'So two points fix one line. Two different lines share at most one point: they cross once, or never (parallel)', prims: [], dur: 'read' });
  line(plan, 'Two different lines meet at most once.');
  plan.answer = 'only one line through A and B';
  plan.summary = 'one straight line through two points → two different lines meet at most once';
  plan.startMsg = 'Can two different straight lines share two points?';
  return plan;
}
