/* Coordinate-plane step plans (Track 1, lessons 1.2–1.5). Pure, no DOM, exact maths with Q (BigInt fractions).
   Every plan: { mode, base: [prim], steps: [{ say, prims: [prim], dur: 'hop'|'move'|'read' }], lines: [{ t, at }],
                 answer, summary, startMsg, aspect: 'equal'|'free', … mode-specific exact values (Q) for the checks }
   A prim is a drawing instruction in plain numbers:
     { k: 'hop', a: [x, y], b: [x, y], c, label }        one unit step (drawn as a small arc, numbered)
     { k: 'arrow', a, b, c, label, dash }                straight arrow;  { k: 'seg', a, b, c, label, dash, w }
     { k: 'dot', p, c, label, ring, big }                a point;          { k: 'line', p, q, c, label }  infinite line
     { k: 'curve', fn, c, label }                        y = fn(x);        { k: 'right', p, a, b }  right-angle mark
     { k: 'text', p, t, c, at }                          a label only
   lines[i].at = index of the step after which the line is shown (−1: from the start).
   planPoint(p)  planDistance(a, b)  planMidpoint(a, b)  planMachine(rule, xs)  planUndo(rule, y)
   planSlope(a, b)  planLine(m, c)  planIntercepts(eq)  planSubst(eq1, eq2)
   planSwap(p)  planQuadrants(p)  planPythagoras(a, b)  planPyProof(a, b)   (1.2 visuals)
   More prims (1.2): { k: 'poly', pts, c, fill (alpha), stroke (width), cells: { o, u, v } (unit grid), label, from: [dx, dy]
     (slides in from that offset), nob (ignored for the view bounds) } and { k: 'hide', id }. A prim with an id replaces
     every earlier prim with the same id ('hide' removes it). Plan extras: view: [x0, x1, y0, y1] (fixed view),
     axes: false (grid only); step extras: dur 'row' | 'slide', fadeBelow (fade hops of the steps before this index).
   Bad input throws an Error with a short English message the widget can show. */
import { Q } from './frac.js';
import { toQ, show } from './numops.js';

const ZERO = Q.int(0), ONE = Q.int(1), TWO = Q.int(2);
const N = q => q.toNumber();
const P = (x, y) => [N(x), N(y)];
/* exact text in a product or after a minus: wrap negatives and fractions in brackets */
const pr = s => (/^−|\//.test(s) ? `(${s})` : s);
export const ptxt = (x, y) => `(${show(x)}, ${show(y)})`;
const LIM = 20;

/* ---------- parsing ---------- */
const norm = s => String(s ?? '').trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/[·*×]/g, '').replace(/²/g, '^2').replace(/³/g, '^3');

/* "(3, 2)", "3,2", "(−1.5, 2/3)" → [Q, Q] */
export function parsePair(src) {
  const s = String(src ?? '').trim().replace(/[−–]/g, '-');
  const m = s.match(/^\(?\s*([^,()\s]+)\s*[,;]\s*([^,()\s]+)\s*\)?$/);
  if (!m) throw new Error(`Type a point like (3, 2)${s ? ` (you typed “${s}”)` : ''}.`);
  let x, y;
  try { x = toQ(m[1]); y = toQ(m[2]); } catch { throw new Error(`Type a point like (3, 2) or (−1.5, 4) (you typed “${s}”).`); }
  return [x, y];
}
function inRange(what, ...qs) {
  for (const q of qs) if (Math.abs(N(q)) > LIM) throw new Error(`Keep ${what} between −${LIM} and ${LIM}.`);
}

/* one term like "2x", "-x^2", "1/2x", "x/2", "3", "-4y" → { coef: Q, v: ''|'x'|'y', pow } */
function parseTerm(t, vars) {
  const m = t.match(/^([+-]?)(\d+(?:\.\d+)?|\.\d+)?(?:\/(\d+(?:\.\d+)?))?([a-z])?(?:\^(\d+))?(?:\/(\d+(?:\.\d+)?))?$/);
  if (!m || (!m[2] && !m[4])) throw new Error(`I can't read “${t.replace(/-/g, '−')}”. Write terms like 2x, x^2, x/2 or 3.`);
  const [, sg, num, d1, v, pw, d2] = m;
  if (v && !vars.includes(v)) throw new Error(`Use only ${vars.split('').join(' and ')} as letters (found “${v}”).`);
  if (pw && !v) throw new Error('Powers are only allowed on x, like x^2.');
  let coef = num ? Q.parse(num) : ONE;
  for (const d of [d1, d2]) if (d) { const q = Q.parse(d); if (q.isZero()) throw new Error("You can't divide by 0."); coef = coef.div(q); }
  if (sg === '-') coef = coef.neg();
  return { coef, v: v || '', pow: v ? (pw ? Number(pw) : 1) : 0 };
}
function splitTerms(s, vars) {
  s = s.replace(/\((-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)\)/g, '$1'); // (1/2)x → 1/2x, (−2/3)x → −2/3x
  const parts = s.match(/[+-]?[^+-]+/g);
  if (!s || !parts || parts.join('') !== s) throw new Error(`I can't read “${s.replace(/-/g, '−') || ' '}”.`);
  return parts.map(p => parseTerm(p, vars));
}

/* a rule in x: "2x + 3", "f(x) = x^2 + 1", "5 - x" → { terms: [{ coef, pow }], text } (terms kept in written order) */
export function parseRule(src) {
  let s = norm(src).replace(/^(?:[fgh]\(x\)|y)=/, '');
  if (!s) throw new Error('Type a rule, like 2x + 3 or x^2 + 1.');
  if (s.includes('=')) throw new Error('Type only the rule, like 2x + 3 (no = sign).');
  if (/[()]/.test(s.replace(/\((-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)\)/g, ''))) throw new Error('Leave out brackets: write 2x + 6 instead of 2(x + 3).');
  const terms = splitTerms(s, 'x').filter(t => !t.coef.isZero());
  if (terms.some(t => t.pow > 3)) throw new Error('Powers up to x^3 only.');
  return { terms, text: fmtExpr(terms.map(t => [t.coef, vtxt(t.pow)])) };
}
export function evalRule(rule, x) {
  x = toQ(x);
  return rule.terms.reduce((s, t) => s.add(t.coef.mul(qpow(x, t.pow))), ZERO);
}
const qpow = (x, p) => { let r = ONE; for (let i = 0; i < p; i++) r = r.mul(x); return r; };
const vtxt = p => ['', 'x', 'x²', 'x³'][p];

/* a straight-line equation in x and y → a·x + b·y = c, plus whether it was written as "y = …" */
export function parseLinear(src) {
  const s = norm(src);
  const sides = s.split('=');
  if (sides.length !== 2 || !sides[0] || !sides[1]) throw new Error('Type an equation with one = sign, like 2x + 3y = 12 or y = 2x − 1.');
  let a = ZERO, b = ZERO, c = ZERO;
  sides.forEach((side, i) => {
    for (const t of splitTerms(side, 'xy')) {
      if (t.pow > 1) throw new Error('x² or y² make a curve, not a line. Use only x and y.');
      const q = i === 0 ? t.coef : t.coef.neg();
      if (t.v === 'x') a = a.add(q); else if (t.v === 'y') b = b.add(q); else c = c.sub(q);
    }
  });
  if (a.isZero() && b.isZero()) throw new Error('This equation has no x and no y left in it.');
  return { a, b, c, yForm: sides[0] === 'y' && b.isOne(), text: fmtStd(a, b, c) };
}

/* ---------- text ---------- */
/* [[coef, 'x'], [coef, '']] → "2x + 3", "−x", "(2/3)x − 4", "0" */
export function fmtExpr(terms) {
  const out = [];
  for (const [c, v] of terms) {
    if (c.isZero()) continue;
    const mag = c.abs(), neg = c.sign() < 0;
    const m = v ? (mag.isOne() ? '' : mag.d === 1n ? mag.toString() : `(${mag})`) : show(mag);
    out.push(out.length ? ` ${neg ? '−' : '+'} ${m}${v}` : `${neg ? '−' : ''}${m}${v}`);
  }
  return out.join('') || '0';
}
export const fmtLine = (m, c) => `y = ${fmtExpr([[m, 'x'], [c, '']])}`;
export const fmtStd = (a, b, c) => `${fmtExpr([[a, 'x'], [b, 'y']])} = ${show(c)}`;

/* exact square root of a Q ≥ 0: { exact: Q|null, text: "5" | "√13" | "2√2" | "√13/2", approx } */
export function sqrtQ(q) {
  q = toQ(q);
  if (q.sign() < 0) throw new Error('No square root of a negative number here.');
  let r = q.n * q.d, s = 1n;
  for (let k = 2n; k * k <= r; k++) while (r % (k * k) === 0n) { r /= k * k; s *= k; }
  const co = new Q(s, q.d), approx = Math.sqrt(N(q));
  if (r === 1n) return { exact: co, text: show(co), approx };
  const nn = co.n === 1n ? '' : String(co.n), dd = co.d === 1n ? '' : `/${co.d}`;
  return { exact: null, text: `${nn}√${r}${dd}`, approx };
}
const approxTxt = v => `≈ ${(Math.round(v * 1000) / 1000).toFixed(3)}`;

/* ---------- shared step builders ---------- */
const AX = { x: ['right', 'left'], y: ['up', 'down'] };
/* walk `amount` (Q) along an axis from `from` ([Qx, Qy]): unit hops (numbered) + one partial hop, or one long arrow
   when there are more than maxHops. Pushes steps; returns the end point. sayFn(k, to) adds text after the move. */
function walk(steps, from, axis, amount, c, maxHops, who = axis) {
  const s = amount.sign(), mag = amount.abs(), whole = Number(mag.n / mag.d), part = mag.sub(Q.int(whole)), dir = AX[axis][s < 0 ? 1 : 0];
  const unit = Q.int(s || 1);
  const move = (p, d) => (axis === 'x' ? [p[0].add(d), p[1]] : [p[0], p[1].add(d)]);
  const coord = p => (axis === 'x' ? p[0] : p[1]);
  let cur = from;
  if (s === 0) return cur;
  if (whole + (part.isZero() ? 0 : 1) > maxHops) {
    const to = move(cur, amount);
    steps.push({ say: `${who}: ${show(mag)} ${dir} → ${axis} = ${show(coord(to))}`, prims: [{ k: 'arrow', a: P(...cur), b: P(...to), c, label: show(mag) }], dur: 'move' });
    return to;
  }
  for (let i = 0; i < whole; i++) {
    const to = move(cur, unit);
    steps.push({ say: `${who}: step ${i + 1} ${dir} → ${axis} = ${show(coord(to))}`, prims: [{ k: 'hop', a: P(...cur), b: P(...to), c, label: String(i + 1) }], dur: 'hop' });
    cur = to;
  }
  if (!part.isZero()) {
    const to = move(cur, unit.mul(part));
    steps.push({ say: `${who}: ${part} of a step ${dir} → ${axis} = ${show(coord(to))}`, prims: [{ k: 'hop', a: P(...cur), b: P(...to), c, label: part.toString() }], dur: 'hop' });
    cur = to;
  }
  return cur;
}
/* "2·3", "3", "−(−2)", "(2/3)·6" for m·x with x already as text */
const mulTxt = (m, xs) => (m.isOne() ? xs : m.neg().isOne() ? `−${pr(xs)}` : `${pr(m.toString())}·${pr(xs)}`);
/* a·x + b·y with numbers or letters put in: [[2, '3'], [3, '0']] → "2·3 + 3·0"; [[1, '3'], [-1, '5']] → "3 − 5" */
function subTxt(pairs) {
  const out = [];
  for (const [c, xs] of pairs) {
    if (c.isZero()) continue;
    const mag = c.abs(), letter = /^[xy]$/.test(xs);
    const body = mag.isOne() ? (out.length ? pr(xs) : xs.startsWith('−') && c.sign() < 0 ? pr(xs) : xs)
      : letter ? `${mag.d === 1n ? mag : `(${mag})`}${xs}` : `${pr(mag.toString())}·${pr(xs)}`;
    out.push(out.length ? ` ${c.sign() < 0 ? '−' : '+'} ${body}` : `${c.sign() < 0 ? '−' : ''}${body}`);
  }
  return out.join('') || '0';
}
const steps1 = (q, word) => `${show(q.abs())} ${word}${q.abs().isOne() ? '' : 's'}`;
function mk(mode, o) { return { mode, base: [], steps: [], lines: [], aspect: 'equal', ...o }; }
const line = (plan, t, at = plan.steps.length - 1) => plan.lines.push({ t, at });

/* ---------- 1.2 point ---------- */
export function quadrant(x, y) {
  const sx = x.sign(), sy = y.sign();
  if (!sx && !sy) return { q: 0, text: 'the origin (0, 0): on both axes, in no quadrant' };
  if (!sx) return { q: 0, text: 'x = 0: on the y-axis, in no quadrant' };
  if (!sy) return { q: 0, text: 'y = 0: on the x-axis, in no quadrant' };
  const q = sx > 0 ? (sy > 0 ? 1 : 4) : sy > 0 ? 2 : 3;
  return { q, text: `signs (${sx > 0 ? '+' : '−'}, ${sy > 0 ? '+' : '−'}) → quadrant ${['', 'I (top right)', 'II (top left)', 'III (bottom left)', 'IV (bottom right)'][q]}` };
}
export function planPoint(p) {
  const [x, y] = typeof p === 'string' ? parsePair(p) : p.map(toQ);
  inRange('both numbers', x, y);
  const plan = mk('point', { x, y });
  plan.base.push({ k: 'dot', p: [0, 0], c: 'start', ring: true });
  const xs = x.sign() ? `x = ${show(x)}: ${steps1(x, 'step')} ${x.sign() > 0 ? 'right' : 'left'}` : 'x = 0: no steps across';
  const ys = y.sign() ? `y = ${show(y)}: ${steps1(y, 'step')} ${y.sign() > 0 ? 'up' : 'down'}` : 'y = 0: no steps up or down';
  line(plan, 'Start at the origin (0, 0).', -1);
  const c1 = walk(plan.steps, [ZERO, ZERO], 'x', x, 'hop', 2 * LIM);
  line(plan, xs + '.');
  walk(plan.steps, c1, 'y', y, 'amber', 2 * LIM);
  line(plan, ys + '.');
  const quad = quadrant(x, y);
  const land = { k: 'dot', p: P(x, y), c: 'land', big: true, label: ptxt(x, y) };
  if (plan.steps.length) plan.steps[plan.steps.length - 1].prims.push(land); else plan.base.push(land);
  line(plan, `Lands on ${ptxt(x, y)}: ${quad.text}.`);
  plan.quadrant = quad.q;
  plan.answer = `${ptxt(x, y)}: ${quad.q ? `quadrant ${['', 'I', 'II', 'III', 'IV'][quad.q]}` : quad.text.split(':')[0]}`;
  const mv = [x.sign() ? `${steps1(x, 'step')} ${x.sign() > 0 ? 'right' : 'left'}` : '', y.sign() ? `${steps1(y, 'step')} ${y.sign() > 0 ? 'up' : 'down'}` : ''].filter(Boolean).join(', ');
  plan.summary = `${mv || 'no steps'} → lands on ${ptxt(x, y)}`;
  plan.startMsg = 'Start at the origin (0, 0): x first (across), then y (up or down).';
  return plan;
}

/* ---------- 1.2 distance ---------- */
export function planDistance(a, b) {
  const [x1, y1] = typeof a === 'string' ? parsePair(a) : a.map(toQ), [x2, y2] = typeof b === 'string' ? parsePair(b) : b.map(toQ);
  inRange('the coordinates', x1, y1, x2, y2);
  const dx = x2.sub(x1), dy = y2.sub(y1);
  if (dx.isZero() && dy.isZero()) throw new Error('A and B are the same point, so the distance is 0. Move one of them.');
  const d2 = dx.mul(dx).add(dy.mul(dy)), d = sqrtQ(d2);
  const plan = mk('distance', { across: dx, up: dy, d2, d });
  plan.base.push({ k: 'dot', p: P(x1, y1), c: 'start', label: `A ${ptxt(x1, y1)}`, lp: 'dl' }, { k: 'dot', p: P(x2, y2), c: 'start', label: `B ${ptxt(x2, y2)}`, lp: 'ur' });
  const C = walk(plan.steps, [x1, y1], 'x', dx, 'hop', 12, 'across');
  line(plan, dx.isZero() ? `across = ${show(x2)} − ${pr(show(x1))} = 0 (B is straight above or below A)` : `across = ${show(x2)} − ${pr(show(x1))} = ${show(dx)}`);
  walk(plan.steps, C, 'y', dy, 'amber', 12, 'up');
  line(plan, dy.isZero() ? `up = ${show(y2)} − ${pr(show(y1))} = 0 (B is straight across from A)` : `up = ${show(y2)} − ${pr(show(y1))} = ${show(dy)}${dy.sign() < 0 ? ` (that is ${show(dy.abs())} down)` : ''}`);
  const sq = q => `${pr(show(q))}²`;
  const dTxt = d.exact ? `d = √${show(d2)} = ${d.text}` : `d = √${show(d2)}${d.text !== `√${show(d2)}` ? ` = ${d.text}` : ''} ${approxTxt(d.approx)}`;
  const prims = [{ k: 'seg', a: P(x1, y1), b: P(x2, y2), c: 'land', w: 2.5, label: d.exact ? `d = ${d.text}` : `d = ${d.text} ${approxTxt(d.approx)}` }];
  if (!dx.isZero() && !dy.isZero()) {
    prims.push({ k: 'right', p: P(...C), a: P(x1, y1), b: P(x2, y2) });
    prims.push({ k: 'text', p: [(N(x1) + N(x2)) / 2, N(y1)], t: `across ${show(dx.abs())}`, c: 'hop', at: dy.sign() > 0 ? 'd' : 'u' });
    prims.push({ k: 'text', p: [N(x2), (N(y1) + N(y2)) / 2], t: `up ${show(dy)}`, c: 'amber', at: dx.sign() > 0 ? 'r' : 'l' });
  }
  plan.steps.push({ say: `The slanted side: d² = ${sq(dx)} + ${sq(dy)} = ${show(d2)}, so ${dTxt}`, prims, dur: 'read' });
  line(plan, `d² = across² + up² = ${sq(dx)} + ${sq(dy)} = ${show(dx.mul(dx))} + ${show(dy.mul(dy))} = ${show(d2)}`);
  line(plan, dTxt);
  plan.answer = d.exact ? `d = ${d.text}` : `d = ${d.text} ${approxTxt(d.approx)}`;
  plan.summary = `across ${show(dx)}, up ${show(dy)} → ${plan.answer}`;
  plan.startMsg = 'Walk from A to B: first across, then up or down.';
  return plan;
}

/* ---------- 1.2 midpoint ---------- */
export function planMidpoint(a, b) {
  const [x1, y1] = typeof a === 'string' ? parsePair(a) : a.map(toQ), [x2, y2] = typeof b === 'string' ? parsePair(b) : b.map(toQ);
  inRange('the coordinates', x1, y1, x2, y2);
  const dx = x2.sub(x1), dy = y2.sub(y1), hx = dx.div(TWO), hy = dy.div(TWO), mx = x1.add(hx), my = y1.add(hy);
  const plan = mk('midpoint', { mx, my });
  plan.base.push({ k: 'dot', p: P(x1, y1), c: 'start', label: `A ${ptxt(x1, y1)}`, lp: 'dl' }, { k: 'dot', p: P(x2, y2), c: 'start', label: `B ${ptxt(x2, y2)}`, lp: 'ur' });
  const dir = (q, ax) => (q.sign() ? `${show(q.abs())} ${AX[ax][q.sign() < 0 ? 1 : 0]}` : ax === 'x' ? 'no steps across' : 'no steps up or down');
  plan.steps.push({ say: `Join A and B: ${dir(dx, 'x')}, ${dir(dy, 'y')}.`, prims: [{ k: 'seg', a: P(x1, y1), b: P(x2, y2), c: 'muted', dash: true }], dur: 'read' });
  line(plan, `From A to B: across ${show(x2)} − ${pr(show(x1))} = ${show(dx)}, up ${show(y2)} − ${pr(show(y1))} = ${show(dy)}.`);
  plan.steps.push({ say: `Half the across: ${show(dx)} ÷ 2 = ${show(hx)} → x = ${show(mx)}`, prims: hx.isZero() ? [] : [{ k: 'arrow', a: P(x1, y1), b: P(mx, y1), c: 'hop', label: show(hx.abs()) }], dur: 'move' });
  line(plan, `x of M: ${show(x1)} + ${pr(show(hx))} = ${show(mx)}, the average (${show(x1)} + ${pr(show(x2))})/2 = ${show(mx)}`);
  plan.steps.push({ say: `Half the up: ${show(dy)} ÷ 2 = ${show(hy)} → y = ${show(my)}. M = ${ptxt(mx, my)}`, prims: [
    ...(hy.isZero() ? [] : [{ k: 'arrow', a: P(mx, y1), b: P(mx, my), c: 'amber', label: show(hy.abs()) }]),
    { k: 'dot', p: P(mx, my), c: 'land', big: true, label: `M ${ptxt(mx, my)}`, lp: 'ul' }], dur: 'move' });
  line(plan, `y of M: ${show(y1)} + ${pr(show(hy))} = ${show(my)}, the average (${show(y1)} + ${pr(show(y2))})/2 = ${show(my)}`);
  plan.steps.push({ say: `The same again from M reaches B: M is exactly halfway.`, prims: [
    ...(hx.isZero() ? [] : [{ k: 'arrow', a: P(mx, my), b: P(x2, my), c: 'hop', dash: true }]),
    ...(hy.isZero() ? [] : [{ k: 'arrow', a: P(x2, my), b: P(x2, y2), c: 'amber', dash: true }])], dur: 'move' });
  line(plan, `M = ${ptxt(mx, my)}. The same again (${[hx.sign() ? dir(hx, 'x') : '', hy.sign() ? dir(hy, 'y') : ''].filter(Boolean).join(', ')}) reaches B.`);
  plan.answer = `M = ${ptxt(mx, my)}`;
  plan.summary = `halfway across, halfway up → M = ${ptxt(mx, my)}`;
  plan.startMsg = 'Find the point halfway between A and B.';
  return plan;
}

/* ---------- 1.2 the order of a pair: (x, y) and (y, x) ---------- */
export function planSwap(p) {
  const [x, y] = typeof p === 'string' ? parsePair(p) : p.map(toQ);
  inRange('both numbers', x, y);
  const plan = mk('swap', { x, y, same: x.sub(y).isZero() });
  plan.base.push({ k: 'dot', p: [0, 0], c: 'start', ring: true });
  const mv = (q, ax) => (q.sign() ? `${steps1(q, 'step')} ${AX[ax][q.sign() < 0 ? 1 : 0]}` : ax === 'x' ? 'no steps across' : 'no steps up or down');
  line(plan, 'Start at the origin (0, 0). The first number always moves across, the second up or down.', -1);
  const c1 = walk(plan.steps, [ZERO, ZERO], 'x', x, 'hop', 12, `${ptxt(x, y)} x`);
  walk(plan.steps, c1, 'y', y, 'amber', 12, `${ptxt(x, y)} y`);
  const P1 = { k: 'dot', p: P(x, y), c: 'land', big: true, label: ptxt(x, y), lp: 'ur' };
  if (plan.steps.length) plan.steps[plan.steps.length - 1].prims.push(P1); else plan.base.push(P1);
  line(plan, `${ptxt(x, y)}: ${mv(x, 'x')}, then ${mv(y, 'y')}.`);
  const first = plan.steps.length;
  if (plan.same) {
    plan.steps.push({ say: `Swap them: ${ptxt(y, x)} is the same pair, because both numbers are equal.`, prims: [], dur: 'read' });
    line(plan, `Swapped: ${ptxt(y, x)}. Both numbers are equal, so it is the same point.`);
    plan.answer = `${ptxt(x, y)} = ${ptxt(y, x)}: the same point`;
    plan.summary = `both numbers are ${show(x)}, so swapping them changes nothing`;
  } else {
    const c2 = walk(plan.steps, [ZERO, ZERO], 'x', y, 'hop', 12, `${ptxt(y, x)} x`);
    walk(plan.steps, c2, 'y', x, 'amber', 12, `${ptxt(y, x)} y`);
    for (let i = first; i < plan.steps.length; i++) plan.steps[i].fadeBelow = first; // the first walk fades while the second is drawn
    const P2 = { k: 'dot', p: P(y, x), c: 'line1', big: true, label: ptxt(y, x), lp: 'ul' };
    if (plan.steps.length > first) plan.steps[plan.steps.length - 1].prims.push(P2);
    else plan.steps.push({ say: `Swapped: ${ptxt(y, x)}`, prims: [P2], dur: 'read' });
    line(plan, `${ptxt(y, x)}: ${mv(y, 'x')}, then ${mv(x, 'y')}.`);
    line(plan, `Different points: swapping the numbers swaps “across” and “up”.`);
    plan.answer = `${ptxt(x, y)} ≠ ${ptxt(y, x)}`;
    plan.summary = `${ptxt(x, y)} and ${ptxt(y, x)} land in different places: the order matters`;
  }
  plan.startMsg = `Walk to ${ptxt(x, y)}, then to the swapped pair ${ptxt(y, x)}.`;
  return plan;
}

/* ---------- 1.2 the four quadrants ---------- */
export const QUADRANTS = [null,
  { name: 'I', where: 'top right', signs: '(+, +)', sx: 1, sy: 1, c: 'hop', rule: 'x > 0 and y > 0' },
  { name: 'II', where: 'top left', signs: '(−, +)', sx: -1, sy: 1, c: 'amber', rule: 'x < 0 and y > 0' },
  { name: 'III', where: 'bottom left', signs: '(−, −)', sx: -1, sy: -1, c: 'line1', rule: 'x < 0 and y < 0' },
  { name: 'IV', where: 'bottom right', signs: '(+, −)', sx: 1, sy: -1, c: 'line2', rule: 'x > 0 and y < 0' }];
/* where a point is: { q: 1–4 or 0, axis: ''|'x'|'y'|'origin', text } (exact, from the signs) */
export function classifyPoint(x, y) {
  x = toQ(x); y = toQ(y);
  const sx = x.sign(), sy = y.sign();
  if (!sx && !sy) return { q: 0, axis: 'origin', text: 'the origin: on both axes, not in any quadrant' };
  if (!sx) return { q: 0, axis: 'y', text: 'x = 0, so it is on the y-axis, not in any quadrant' };
  if (!sy) return { q: 0, axis: 'x', text: 'y = 0, so it is on the x-axis, not in any quadrant' };
  const q = sx > 0 ? (sy > 0 ? 1 : 4) : sy > 0 ? 2 : 3;
  return { q, axis: '', text: `x is ${sx > 0 ? '+' : '−'}, y is ${sy > 0 ? '+' : '−'} → quadrant ${QUADRANTS[q].name}` };
}
export function planQuadrants(p) {
  const [x, y] = typeof p === 'string' ? parsePair(p) : p.map(toQ);
  inRange('both numbers', x, y);
  const R = Math.max(6, Math.ceil(Math.max(Math.abs(N(x)), Math.abs(N(y)))) + 1), F = 1000;
  const cl = classifyPoint(x, y);
  const plan = mk('quadrants', { x, y, quadrant: cl.q, axis: cl.axis, view: [-R, R, -R, R] });
  const corner = q => { const { sx, sy } = QUADRANTS[q]; return [[0, 0], [sx * F, 0], [sx * F, sy * F], [0, sy * F]]; };
  const region = (q, how) => ({ k: 'poly', id: `q${q}`, pts: corner(q), c: QUADRANTS[q].c, nob: true,
    fill: how === 'strong' ? 0.3 : how === 'dim' ? 0.05 : 0.13 });
  const tags = q => {
    const { sx, sy, name, signs, c } = QUADRANTS[q], cx = sx * (R - 1.6), cy = sy * (R - 1.15);
    return [{ k: 'text', p: [cx, cy + 0.42], t: name, c, size: 20, bold: true, at: 'c', fixed: true, bg: false },
      { k: 'text', p: [cx, cy - 0.62], t: signs, c, size: 13, at: 'c', fixed: true, bg: false }];
  };
  for (const q of [1, 2, 3, 4]) {
    const Qd = QUADRANTS[q];
    plan.steps.push({ say: `Quadrant ${Qd.name} (${Qd.where}): ${Qd.rule}, signs ${Qd.signs}.`, prims: [region(q), ...tags(q)], dur: 'read' });
    line(plan, `${Qd.name} ${Qd.where}: ${Qd.rule} ${Qd.signs}`);
  }
  const axisSeg = (ax, how) => ({ k: 'line', id: `ax-${ax}`, p: [0, 0], q: ax === 'x' ? [1, 0] : [0, 1], nob: true, c: how === 'strong' ? 'land' : 'muted', w: how === 'strong' ? 5 : 3.5 });
  plan.steps.push({ say: 'The axes are the borders. A point with a 0 in it, like (0, −4) or (5, 0), is on an axis: in no quadrant.', prims: [
    axisSeg('x'), axisSeg('y'),
    { k: 'dot', id: 'ex1', p: [0, -4], c: 'text', small: true, label: '(0, −4)', lp: 'r' },
    { k: 'dot', id: 'ex2', p: [5, 0], c: 'text', small: true, label: '(5, 0)', lp: 'd' }], dur: 'read' });
  line(plan, 'On an axis (a 0 in the pair): no quadrant.');
  const Pdot = { k: 'dot', id: 'P', p: P(x, y), c: 'text', big: true, label: `P ${ptxt(x, y)}`, lp: 'ur' };
  const prims = [{ k: 'hide', id: 'ex1' }, { k: 'hide', id: 'ex2' }];
  if (cl.q) {
    for (const q of [1, 2, 3, 4]) prims.push(region(q, q === cl.q ? 'strong' : 'dim'));
    prims.push({ k: 'poly', id: 'qbox', pts: corner(cl.q), c: QUADRANTS[cl.q].c, fill: 0, stroke: 2.5, nob: true });
  } else {
    for (const q of [1, 2, 3, 4]) prims.push(region(q, 'dim'));
    if (cl.axis !== 'y') prims.push(axisSeg('x', 'strong'));
    if (cl.axis !== 'x') prims.push(axisSeg('y', 'strong'));
  }
  if (!x.isZero() && !y.isZero()) prims.push({ k: 'seg', a: P(x, ZERO), b: P(x, y), c: 'muted', dash: true, thin: true }, { k: 'seg', a: P(ZERO, y), b: P(x, y), c: 'muted', dash: true, thin: true });
  prims.push(Pdot);
  const say = cl.q ? `P = ${ptxt(x, y)}: ${cl.text} (${QUADRANTS[cl.q].where}).` : `P = ${ptxt(x, y)}: ${cl.text}.`;
  plan.steps.push({ say, prims, dur: 'read' });
  line(plan, say);
  plan.answer = cl.q ? `${ptxt(x, y)}: quadrant ${QUADRANTS[cl.q].name} ${QUADRANTS[cl.q].signs}` : `${ptxt(x, y)}: on ${cl.axis === 'origin' ? 'both axes' : `the ${cl.axis}-axis`}, no quadrant`;
  plan.summary = cl.q ? `P ${ptxt(x, y)} is in quadrant ${QUADRANTS[cl.q].name}: signs ${QUADRANTS[cl.q].signs}` : `P ${ptxt(x, y)} is on ${cl.axis === 'origin' ? 'both axes' : `the ${cl.axis}-axis`}: not in any quadrant`;
  plan.startMsg = 'The two axes cut the plane into four quadrants, I to IV, counter-clockwise from the top right.';
  return plan;
}

/* ---------- 1.2 Pythagoras ---------- */
const LEN_MAX = 12;
export function parseLength(src, name) {
  const s = String(src ?? '').trim().replace(/[−–]/g, '-');
  let q;
  try { q = toQ(s); } catch { throw new Error(`Type a length for ${name}, like 3 or 1.5 (you typed “${s}”).`); }
  if (q.sign() <= 0) throw new Error(`A side length must be more than 0 (${name} = ${show(q)}).`);
  if (N(q) > LEN_MAX) throw new Error(`Keep ${name} at ${LEN_MAX} or less, so the picture fits.`);
  return q;
}
/* exact areas: a², b², c² = a² + b², and c (exact text, or √… ≈) */
export function pythagoras(a, b) {
  a = toQ(a); b = toQ(b);
  const a2 = a.mul(a), b2 = b.mul(b), c2 = a2.add(b2);
  return { a2, b2, c2, c: sqrtQ(c2) };
}
/* the rearrangement proof: big square (a + b)², four triangles of a·b/2; the empty space is c² in picture 1 and
   a² + b² in picture 2, and both equal (a + b)² − 4·(a·b/2) */
export function rearrangeAreas(a, b) {
  a = toQ(a); b = toQ(b);
  const s = a.add(b), big = s.mul(s), tri = a.mul(b).div(TWO), four = tri.mul(Q.int(4));
  return { s, big, tri, four, gap: big.sub(four), a2b2: a.mul(a).add(b.mul(b)) };
}
/* row strips of a square with corner o and edge vectors u (along a row) and v (across rows), side L (Q):
   [{ pts, area (Q), total (Q), h (Q) }] — every row is 1 tall except a last, thinner one */
function rowsOf(o, u, v, L) {
  const out = [], n = Math.ceil(N(L) - 1e-12), Ln = N(L);
  let total = ZERO;
  for (let k = 1; k <= n; k++) {
    const h = L.sub(Q.int(k - 1)).sub(ONE).sign() >= 0 ? ONE : L.sub(Q.int(k - 1));
    const f0 = (k - 1) / Ln, f1 = (k - 1 + N(h)) / Ln, at = f => [o[0] + v[0] * f, o[1] + v[1] * f];
    const p0 = at(f0), p1 = at(f1);
    const area = L.mul(h); total = total.add(area);
    out.push({ pts: [p0, [p0[0] + u[0], p0[1] + u[1]], [p1[0] + u[0], p1[1] + u[1]], p1], area, total, h });
  }
  return out;
}
const sqTxt = q => `${pr(show(q))}²`;
const cTxt = c => (c.exact ? show(c.exact) : `${c.text} ≈ ${(Math.round(c.approx * 1000) / 1000).toFixed(3)}`);
export function planPythagoras(aSrc, bSrc) {
  const a = typeof aSrc === 'string' ? parseLength(aSrc, 'a') : toQ(aSrc), b = typeof bSrc === 'string' ? parseLength(bSrc, 'b') : toQ(bSrc);
  const { a2, b2, c2, c } = pythagoras(a, b), A = N(a), B = N(b);
  const plan = mk('pythagoras', { a, b, a2, b2, c2, c, axes: false, tight: true });
  const O = [0, 0], R = [A, 0], T = [A, B], nC = [-B, A];
  plan.base.push({ k: 'poly', pts: [O, R, T], c: 'muted', fill: 0.14 }, { k: 'seg', a: O, b: R, c: 'muted' }, { k: 'seg', a: R, b: T, c: 'muted' }, { k: 'seg', a: O, b: T, c: 'muted' });
  plan.steps.push({ say: 'A right angle is a square corner, like the corner of a page (90°). This triangle has one, marked at the bottom right.', prims: [
    { k: 'right', p: R, a: O, b: T, big: true }, { k: 'text', id: 'deg', p: R, t: '90°', c: 'text', at: 'ul' }], dur: 'read' });
  line(plan, 'Right angle = a square corner (90°).');
  plan.steps.push({ say: `The two sides that make the right angle are the legs: a = ${show(a)} across and b = ${show(b)} up.`, prims: [
    { k: 'seg', id: 'leg-a', a: O, b: R, c: 'hop', w: 3.5, label: `a = ${show(a)}`, gap: 10 }, { k: 'seg', id: 'leg-b', a: R, b: T, c: 'amber', w: 3.5, label: `b = ${show(b)}`, gap: 10 }], dur: 'read' });
  line(plan, `Legs: a = ${show(a)}, b = ${show(b)}.`);
  plan.steps.push({ say: 'The side across from the right angle is the hypotenuse, c. It is always the longest side.', prims: [
    { k: 'seg', id: 'leg-c', a: O, b: T, c: 'land', w: 3.5, label: 'c = ?' }], dur: 'read' });
  line(plan, 'Hypotenuse c = the long side, opposite the right angle.');
  // once a side has its square, its label shrinks to the letter (the square's label carries the number)
  const sides = { a: [O, R, 'hop'], b: [R, T, 'amber'], c: [O, T, 'land'] };
  // the letters sit inside the triangle, clear of the leg and of the square drawn on its other side
  const room = { a: { lp: 'u', gap: 13 }, b: { lp: 'l', gap: 13 }, c: {} };
  const side = key => [{ k: 'seg', id: `leg-${key}`, a: sides[key][0], b: sides[key][1], c: sides[key][2], w: 3.5, label: key, ...room[key] }, ...(key === 'a' ? [{ k: 'hide', id: 'deg' }] : [])];
  // a square on each side, filled one row of unit squares at a time
  const square = (key, L, area, o, u, v, col, name) => {
    const sq = [o, [o[0] + u[0], o[1] + u[1]], [o[0] + u[0] + v[0], o[1] + u[1] + v[1]], [o[0] + v[0], o[1] + v[1]]];
    const center = [o[0] + (u[0] + v[0]) / 2, o[1] + (u[1] + v[1]) / 2];
    const whole = L.d === 1n;
    plan.steps.push({ say: `Draw a square on side ${name}: ${show(L)} by ${show(L)}. ${whole ? 'Count the unit squares inside, row by row.' : 'Fill it row by row (the last row is thinner).'}`, prims: [
      ...side(key), { k: 'poly', id: `sq-${key}`, pts: sq, c: col, fill: 0.06, stroke: 2, cells: { o, u, v } }], dur: 'read' });
    const rows = rowsOf(o, u, v, L);
    rows.forEach((r, k) => {
      const say = k === 0 ? `Row 1: ${show(r.area)} unit square${r.area.isOne() ? '' : 's'}.`
        : r.h.isOne() ? `Row ${k + 1}: ${show(r.total.sub(r.area))} + ${show(r.area)} = ${show(r.total)}.`
          : `Last row is only ${show(r.h)} tall: ${show(L)} × ${show(r.h)} = ${show(r.area)}, total ${show(r.total)}.`;
      plan.steps.push({ say, prims: [{ k: 'poly', pts: r.pts, c: col, fill: 0.26 }], dur: 'row' });
    });
    plan.steps[plan.steps.length - 1].prims.push({ k: 'text', p: center, t: `${name}² = ${show(area)}`, c: col, size: 14, bold: true, at: 'c', fixed: true });
    line(plan, `Square on ${name}: ${show(L)} × ${show(L)} = ${show(area)} unit squares.`);
  };
  square('a', a, a2, O, [A, 0], [0, -A], 'hop', 'a');
  square('b', b, b2, R, [B, 0], [0, B], 'amber', 'b');
  // the square on c: tilted. Whole unit squares fit only when c is a whole number
  const cq = c.exact;
  if (cq && cq.d === 1n) square('c', cq, c2, O, [A, B], nC, 'land', 'c');
  else {
    const sq = [O, T, [A - B, B + A], [-B, A]], center = [(A - B) / 2, (A + B) / 2];
    plan.steps.push({ say: `Draw a square on side c. Its side is not a whole number, so unit squares don't fit in neat rows. Its area is c² = ${show(c2)} square units.`, prims: [
      ...side('c'),
      { k: 'poly', id: 'sq-c', pts: sq, c: 'land', fill: 0.22, stroke: 2, cells: { o: O, u: [A, B], v: nC } },
      { k: 'text', p: center, t: `c² = ${show(c2)}`, c: 'land', size: 14, bold: true, at: 'c', fixed: true }], dur: 'read' });
    line(plan, `Square on c: area c² = ${show(c2)} (its side is not a whole number).`);
  }
  plan.steps.push({ say: `Compare: a² + b² = ${show(a2)} + ${show(b2)} = ${show(c2)} = c². The two small squares together are exactly as big as the big one.`, prims: [], dur: 'read' });
  line(plan, `a² + b² = ${show(a2)} + ${show(b2)} = ${show(c2)} = c²`);
  const root = c.exact ? `c = √${show(c2)} = ${show(c.exact)}` : `c = √${show(c2)}${c.text !== `√${show(c2)}` ? ` = ${c.text}` : ''} ≈ ${(Math.round(c.approx * 1000) / 1000).toFixed(3)}`;
  const why = c.exact ? `a square with area ${show(c2)} has side ${show(c.exact)} (${show(c.exact)} × ${show(c.exact)} = ${show(c2)})`
    : `a square with area ${show(c2)} has side about ${(Math.round(c.approx * 1000) / 1000).toFixed(3)}`;
  plan.steps.push({ say: `Square root: c² = ${show(c2)}, so ${root}: ${why}.`, prims: [
    { k: 'seg', id: 'leg-c', a: O, b: T, c: 'land', w: 4.5, bg: true, label: c.exact ? `c = √${show(c2)} = ${show(c.exact)}` : `c ≈ ${(Math.round(c.approx * 100) / 100).toFixed(2)}` }], dur: 'read' });
  line(plan, `${root}: the side of a square with area ${show(c2)}.`);
  plan.answer = `${sqTxt(a)} + ${sqTxt(b)} = ${show(a2)} + ${show(b2)} = ${show(c2)}, c = ${cTxt(c)}`;
  plan.summary = `a² + b² = ${show(a2)} + ${show(b2)} = ${show(c2)} = c², so c = ${cTxt(c)}`;
  plan.startMsg = `A right triangle with legs a = ${show(a)} and b = ${show(b)}.`;
  return plan;
}

/* the rearrangement proof: four copies of the triangle in an (a + b) × (a + b) square, two ways */
export function planPyProof(aSrc, bSrc) {
  const a = typeof aSrc === 'string' ? parseLength(aSrc, 'a') : toQ(aSrc), b = typeof bSrc === 'string' ? parseLength(bSrc, 'b') : toQ(bSrc);
  const ar = rearrangeAreas(a, b), { a2, b2, c2, c } = pythagoras(a, b), A = N(a), B = N(b), S = A + B;
  const plan = mk('pyproof', { a, b, ...ar, a2, b2, c2, c, axes: false, tight: true });
  const tri = (n, pts) => ({ k: 'poly', id: `t${n}`, pts, c: 'line1', fill: 0.32, stroke: 1.5, label: String(n), lsize: 14 });
  // picture 1: the corners of the tilted square are (a, 0), (S, a), (b, S), (0, b)
  const T1 = [[0, 0], [A, 0], [0, B]], T2 = [[A, 0], [S, 0], [S, A]], T3 = [[S, A], [S, S], [B, S]], T4 = [[B, S], [0, S], [0, B]];
  const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  const big = [[0, 0], [S, 0], [S, S], [0, S]];
  const sTxt = `${show(a)} + ${show(b)} = ${show(ar.s)}`;
  plan.steps.push({ say: `A big square with side a + b = ${sTxt}. Its area is ${show(ar.s)} × ${show(ar.s)} = ${show(ar.big)}.`, prims: [
    { k: 'poly', pts: big, c: 'text', fill: 0, stroke: 2.5 },
    { k: 'text', p: [A / 2, 0], t: `a = ${show(a)}`, c: 'hop', at: 'd' }, { k: 'text', p: [A + B / 2, 0], t: `b = ${show(b)}`, c: 'amber', at: 'd' },
    { k: 'text', id: 'left1', p: [0, B / 2], t: 'b', c: 'amber', at: 'l' }, { k: 'text', id: 'left2', p: [0, B + A / 2], t: 'a', c: 'hop', at: 'l' }], dur: 'read' });
  line(plan, `Big square: side a + b = ${sTxt}, area ${show(ar.big)}.`);
  plan.steps.push({ say: `Put 4 copies of the right triangle in its corners. Each has area a × b ÷ 2 = ${show(ar.tri)}, so the 4 cover ${show(ar.four)}.`, prims: [
    tri(1, T1), tri(2, T2), tri(3, T3), tri(4, T4)], dur: 'read' });
  line(plan, `4 triangles: 4 × (${show(a)} × ${show(b)} ÷ 2) = 4 × ${show(ar.tri)} = ${show(ar.four)}.`);
  const tilt = [[A, 0], [S, A], [B, S], [0, B]];
  plan.steps.push({ say: `The empty middle is a square with side c (each side is a hypotenuse). Its area: ${show(ar.big)} − ${show(ar.four)} = ${show(ar.gap)}. So c² = ${show(ar.gap)}.`, prims: [
    { k: 'poly', id: 'gap', pts: tilt, c: 'land', fill: 0.3, stroke: 2 },
    { k: 'text', id: 'gapl', p: [S / 2, S / 2], t: `c² = ${show(c2)}`, c: 'land', size: 14, bold: true, at: 'c', fixed: true }], dur: 'read' });
  line(plan, `Picture 1, empty space: ${show(ar.big)} − ${show(ar.four)} = ${show(ar.gap)} = c².`);
  // picture 2: slide three triangles (triangle 2 stays): T4 by (a, −b), T1 by (0, a), T3 by (−b, 0)
  const hide = [{ k: 'hide', id: 'gap' }, { k: 'hide', id: 'gapl' }];
  plan.steps.push({ say: `Now move the triangles. Slide triangle 4 right ${show(a)} and down ${show(b)}.`, prims: [...hide, { ...tri(4, shift(T4, A, -B)), from: [-A, B] }], dur: 'slide' });
  plan.steps.push({ say: `Slide triangle 1 up ${show(a)}.`, prims: [{ ...tri(1, shift(T1, 0, A)), from: [0, -A] }], dur: 'slide' });
  plan.steps.push({ say: `Slide triangle 3 left ${show(b)}. Triangle 2 stays where it is.`, prims: [{ ...tri(3, shift(T3, -B, 0)), from: [B, 0] }], dur: 'slide' });
  line(plan, 'Slide 3 triangles: same triangles, same big square.');
  plan.steps.push({ say: `Now the empty space is two squares: a² = ${show(a2)} and b² = ${show(b2)}. Together ${show(a2)} + ${show(b2)} = ${show(ar.a2b2)}.`, prims: [
    { k: 'poly', pts: [[0, 0], [A, 0], [A, A], [0, A]], c: 'hop', fill: 0.3, stroke: 2, cells: { o: [0, 0], u: [A, 0], v: [0, A] } },
    { k: 'poly', pts: [[A, A], [S, A], [S, S], [A, S]], c: 'amber', fill: 0.3, stroke: 2, cells: { o: [A, A], u: [B, 0], v: [0, B] } },
    { k: 'text', id: 'left1', p: [0, A / 2], t: 'a', c: 'hop', at: 'l' }, { k: 'text', id: 'left2', p: [0, A + B / 2], t: 'b', c: 'amber', at: 'l' },
    { k: 'text', p: [A / 2, A / 2], t: `a² = ${show(a2)}`, c: 'hop', size: 14, bold: true, at: 'c', fixed: true },
    { k: 'text', p: [A + B / 2, A + B / 2], t: `b² = ${show(b2)}`, c: 'amber', size: 14, bold: true, at: 'c', fixed: true }], dur: 'read' });
  line(plan, `Picture 2, empty space: a² + b² = ${show(a2)} + ${show(b2)} = ${show(ar.a2b2)}.`);
  plan.steps.push({ say: `Same big square minus the same 4 triangles, so the empty space did not change: c² = a² + b² (${show(c2)} = ${show(a2)} + ${show(b2)}).`, prims: [], dur: 'read' });
  line(plan, `So c² = a² + b², and c = ${cTxt(c)}.`);
  plan.answer = `c² = a² + b² = ${show(c2)}`;
  plan.summary = `empty space ${show(ar.big)} − ${show(ar.four)} = ${show(ar.gap)}, both times → c² = a² + b²`;
  plan.startMsg = `Why is c² = a² + b²? Build a big square from four copies of the triangle (a = ${show(a)}, b = ${show(b)}).`;
  return plan;
}

/* ---------- 1.3 function machine ---------- */
/* the operations for one input, in the order of the rules: powers, then multiply, then add/subtract left to right */
export function machineOps(rule, x) {
  x = toQ(x);
  const ops = [], T = rule.terms;
  const val = T.map(t => qpow(x, t.pow));
  const sx = pr(show(x));
  T.forEach((t, i) => { if (t.pow >= 2) ops.push({ op: `x${vtxt(t.pow).slice(1)}`, t: `${sx}${vtxt(t.pow).slice(1)} = ${show(val[i])}`, v: val[i] }); });
  const mag = T.map((t, i) => (i === 0 ? t.coef : t.coef.abs()));
  T.forEach((t, i) => {
    if (!t.pow) { val[i] = mag[i]; return; }
    const before = val[i];
    val[i] = mag[i].mul(before);
    if (!mag[i].isOne()) ops.push({ op: `× ${pr(mag[i].toString())}`, t: `${pr(mag[i].toString())}·${pr(show(before))} = ${show(val[i])}`, v: val[i] });
  });
  let run = val[0];
  for (let i = 1; i < T.length; i++) {
    const neg = T[i].coef.sign() < 0, nv = neg ? run.sub(val[i]) : run.add(val[i]);
    ops.push({ op: `${neg ? '−' : '+'} ${T[i].pow ? 'that' : show(val[i])}`, t: `${show(run)} ${neg ? '−' : '+'} ${pr(show(val[i]))} = ${show(nv)}`, v: nv });
    run = nv;
  }
  return { ops, y: T.length ? run : ZERO };
}
export function planMachine(ruleSrc, xsSrc) {
  const rule = typeof ruleSrc === 'object' ? ruleSrc : parseRule(ruleSrc);
  const xs = Array.isArray(xsSrc) ? xsSrc.map(toQ) : String(xsSrc ?? '').split(/[,;]+/).map(s => s.trim()).filter(Boolean).map(s => {
    try { return toQ(s); } catch { throw new Error(`“${s}” is not a number. Type inputs like −2, 0, 1.5.`); }
  });
  if (!xs.length) throw new Error('Type at least one input, like 5 or −2, 0, 2.');
  if (xs.length > 8) throw new Error('Use up to 8 inputs.');
  inRange('the inputs', ...xs);
  const name = `f(x) = ${rule.text}`;
  const plan = mk('machine', { rule, rows: [], aspect: 'free' });
  line(plan, `${name}. Powers first, then multiply, then add or subtract.`, -1);
  for (const x of xs) {
    const { ops, y } = machineOps(rule, x);
    if (Math.abs(N(y)) > 1000) throw new Error(`f(${show(x)}) = ${show(y)} is too big to draw. Try smaller inputs.`);
    const head = `x = ${show(x)}`, mark = { k: 'dot', p: [N(x), 0], c: 'hop', label: `x = ${show(x)}`, lp: y.sign() > 0 ? 'd' : 'u', gap: 18, small: true, transient: true };
    if (!ops.length) plan.steps.push({ say: `${head}: nothing to work out, the output is ${show(y)}`, prims: [mark], dur: 'read', grp: plan.rows.length });
    ops.forEach((o, j) => plan.steps.push({
      say: `${head}: ${ops.slice(0, j + 1).map(q => q.t).join('  →  ')}`, op: o, prims: j ? [] : [mark], dur: 'read', grp: plan.rows.length,
    }));
    const prims = [];
    if (!y.isZero()) prims.push({ k: 'arrow', a: [N(x), 0], b: P(x, y), c: 'amber', dash: true });
    prims.push({ k: 'dot', p: P(x, y), c: 'land', label: ptxt(x, y), lp: y.sign() < 0 ? 'dr' : 'ur' });
    plan.steps.push({ say: `f(${show(x)}) = ${show(y)} → put the point ${ptxt(x, y)} on the plane`, prims, dur: 'move', grp: plan.rows.length });
    plan.rows.push({ x, y, at: plan.steps.length - 1 });
    line(plan, `x = ${show(x)}: ${ops.length ? ops.map(o => o.t).join(' → ') + ', so ' : ''}f(${show(x)}) = ${show(y)} → point ${ptxt(x, y)}`);
    plan.lines[plan.lines.length - 1].grp = plan.rows.length - 1;
  }
  if (xs.length >= 2) {
    const deg = Math.max(0, ...rule.terms.map(t => t.pow));
    const fn = x => rule.terms.reduce((s, t) => s + N(t.coef) * x ** t.pow, 0);
    plan.steps.push({ say: `Fill in every x in between: the points join into the graph y = ${rule.text}${deg <= 1 ? ' (a straight line)' : ' (a curve)'}`, prims: [{ k: 'curve', fn, c: 'line1', label: `y = ${rule.text}` }], dur: 'read' });
    line(plan, `All the points lie on the graph y = ${rule.text}.`);
  }
  plan.answer = plan.rows.map(r => `f(${show(r.x)}) = ${show(r.y)}`).join(', ');
  plan.summary = `${plan.rows.length} input${plan.rows.length > 1 ? 's' : ''} → ${plan.rows.length} point${plan.rows.length > 1 ? 's' : ''} on the graph of y = ${rule.text}`;
  plan.startMsg = `Each input x goes through the rule f(x) = ${rule.text}. Press Play or Step.`;
  return plan;
}

/* ---------- 1.3 going backwards ---------- */
export function planUndo(ruleSrc, ySrc) {
  const rule = typeof ruleSrc === 'object' ? ruleSrc : parseRule(ruleSrc);
  if (rule.terms.some(t => t.pow > 1)) throw new Error('Going backwards works here for straight-line rules like 3x − 2 (no x² or x³).');
  let m = ZERO, c = ZERO;
  for (const t of rule.terms) if (t.pow) m = m.add(t.coef); else c = c.add(t.coef);
  if (m.isZero()) throw new Error('This rule has no x in it, so every input gives the same output.');
  let k;
  try { k = toQ(String(ySrc ?? '').trim()); } catch { throw new Error('Type the output as a number, like 13.'); }
  if (Math.abs(N(k)) > 100) throw new Error('Keep the output between −100 and 100.');
  const x = k.sub(c).div(m), text = fmtExpr([[m, 'x'], [c, '']]);
  if (Math.abs(N(x)) > 100) throw new Error(`The input would be ${show(x)}: too far to draw. Try another output.`);
  const plan = mk('undo', { m, c, k, x, aspect: 'free' });
  plan.base.push({ k: 'line', p: [0, N(c)], q: [1, N(m.add(c))], c: 'line1', label: `y = ${text}` });
  const fwd = [], back = [];
  if (!m.isOne()) { fwd.push(`× ${pr(m.toString())}`); back.unshift(`÷ ${pr(m.toString())}`); }
  if (!c.isZero()) { fwd.push(`${c.sign() < 0 ? '−' : '+'} ${show(c.abs())}`); back.unshift(`${c.sign() < 0 ? '+' : '−'} ${show(c.abs())}`); }
  line(plan, `f(x) = ${text} does ${fwd.join(', then ')} to x. Going back, undo in reverse order: ${back.join(', then ')}.`, -1);
  plan.steps.push({ say: `Start from the output ${show(k)} on the y-axis: ${text} = ${show(k)}`, prims: [{ k: 'dot', p: [0, N(k)], c: 'amber', label: `y = ${show(k)}`, lp: 'l' }], dur: 'read' });
  let cur = k;
  if (!c.isZero()) {
    const nx = cur.sub(c);
    plan.steps.push({ say: `Undo ${c.sign() < 0 ? '− ' + show(c.abs()) : '+ ' + show(c)}: ${show(cur)} ${c.sign() < 0 ? '+' : '−'} ${show(c.abs())} = ${show(nx)}, so ${fmtExpr([[m, 'x']])} = ${show(nx)}`, prims: [], dur: 'read' });
    line(plan, `${fmtExpr([[m, 'x'], [c, '']])} = ${show(k)} → ${fmtExpr([[m, 'x']])} = ${show(nx)}`);
    cur = nx;
  }
  if (!m.isOne()) {
    plan.steps.push({ say: `Undo × ${pr(m.toString())}: ${show(cur)} ÷ ${pr(m.toString())} = ${show(x)}, so x = ${show(x)}`, prims: [], dur: 'read' });
    line(plan, `${fmtExpr([[m, 'x']])} = ${show(cur)} → x = ${show(cur)} ÷ ${pr(m.toString())} = ${show(x)}`);
  }
  plan.steps.push({ say: `On the graph: from ${show(k)} go across to the line, then down to the x-axis: x = ${show(x)}`, prims: [
    { k: 'arrow', a: [0, N(k)], b: P(x, k), c: 'amber' }, { k: 'arrow', a: P(x, k), b: [N(x), 0], c: 'hop', dash: true },
    { k: 'dot', p: [N(x), 0], c: 'hop', label: `x = ${show(x)}`, lp: k.sign() >= 0 ? 'd' : 'u', gap: 18 }], dur: 'move' });
  const fx = evalRule(rule, x);
  const calc = `${mulTxt(m, show(x))}${c.isZero() ? '' : ` ${c.sign() < 0 ? '−' : '+'} ${show(c.abs())}`}`;
  plan.steps.push({ say: `Check: f(${show(x)}) = ${calc} = ${show(fx)} ✓`,
    prims: [{ k: 'dot', p: P(x, k), c: 'land', big: true, label: ptxt(x, k), lp: 'ur' }], dur: 'read' });
  line(plan, `Check: f(${show(x)}) = ${calc} = ${show(fx)} ✓`);
  plan.answer = `x = ${show(x)}`;
  plan.summary = `undo the steps in reverse → x = ${show(x)}, and f(${show(x)}) = ${show(k)}`;
  plan.startMsg = `Which input gives ${show(k)}? Undo the rule's steps in reverse order.`;
  return plan;
}

/* ---------- 1.4 slope ---------- */
export function planSlope(a, b) {
  const [x1, y1] = typeof a === 'string' ? parsePair(a) : a.map(toQ), [x2, y2] = typeof b === 'string' ? parsePair(b) : b.map(toQ);
  inRange('the coordinates', x1, y1, x2, y2);
  const run = x2.sub(x1), rise = y2.sub(y1);
  if (run.isZero() && rise.isZero()) throw new Error('The two points are the same. Move one of them.');
  const plan = mk('slope', { run, rise, slope: run.isZero() ? null : rise.div(run) });
  plan.base.push({ k: 'dot', p: P(x1, y1), c: 'start', label: `P₁ ${ptxt(x1, y1)}`, lp: 'ul' }, { k: 'dot', p: P(x2, y2), c: 'start', label: `P₂ ${ptxt(x2, y2)}`, lp: 'ur' });
  const C = walk(plan.steps, [x1, y1], 'x', run, 'hop', 12, 'run');
  line(plan, `run = x₂ − x₁ = ${show(x2)} − ${pr(show(x1))} = ${show(run)}${run.sign() < 0 ? ' (to the left)' : ''}`);
  walk(plan.steps, C, 'y', rise, 'amber', 12, 'rise');
  line(plan, `rise = y₂ − y₁ = ${show(y2)} − ${pr(show(y1))} = ${show(rise)}${rise.sign() < 0 ? ' (down)' : ''}`);
  const L = { k: 'line', p: P(x1, y1), q: P(x2, y2), c: 'line1' };
  if (run.isZero()) {
    plan.steps.push({ say: `run = 0: you can't divide by 0. A vertical line has no slope.`, prims: [L], dur: 'read' });
    line(plan, 'run = 0 → rise/run would divide by 0: a vertical line has no slope.');
    plan.answer = 'no slope (vertical line)';
    plan.summary = 'straight up or down: run = 0, no slope';
  } else {
    const m = plan.slope;
    const how = m.sign() > 0 ? 'the line goes up as you move right' : m.sign() < 0 ? 'the line goes down as you move right' : 'the line is flat';
    plan.steps.push({ say: `slope = rise/run = ${show(rise)}/${pr(show(run))} = ${m}: ${how}`, prims: [L], dur: 'read' });
    line(plan, `slope m = rise/run = ${show(rise)}/${pr(show(run))} = ${m} → ${how}.`);
    // the same slope as small stairs: q across, p up (m = p/q), repeated from P1 to P2 and one more each side
    const q = Q.int(Number(m.d)), p = Q.int(Number(m.n)), sg = Q.int(run.sign()), sq = q.mul(sg), sp = p.mul(sg);
    const k = run.div(sq);
    if (!m.isZero() && k.d === 1n && N(k) >= 1 && N(k) <= 12 && !(N(k) === 1)) {
      const prims = [];
      for (let i = -1; i <= N(k); i++) {
        const sx = x1.add(sq.mul(Q.int(i))), sy = y1.add(sp.mul(Q.int(i)));
        prims.push({ k: 'arrow', a: P(sx, sy), b: P(sx.add(sq), sy), c: 'hop', dash: i < 0 || i >= N(k), thin: true });
        prims.push({ k: 'arrow', a: P(sx.add(sq), sy), b: P(sx.add(sq), sy.add(sp)), c: 'amber', dash: i < 0 || i >= N(k), thin: true });
      }
      plan.steps.push({ say: `${show(rise)}/${pr(show(run))} = ${m}: every ${show(q)} ${run.sign() > 0 ? 'right' : 'left'}, ${show(p.abs())} ${sp.sign() > 0 ? 'up' : 'down'} — the same small stair repeats along the line`, prims, dur: 'read', dim: true });
      line(plan, `Same slope in small stairs: ${show(q)} ${run.sign() > 0 ? 'right' : 'left'}, ${show(p.abs())} ${sp.sign() > 0 ? 'up' : 'down'}, again and again.`);
    } else if (!m.isZero()) {
      const sx = x2, sy = y2, prims = [
        { k: 'arrow', a: P(sx, sy), b: P(sx.add(run), sy), c: 'hop', dash: true, thin: true },
        { k: 'arrow', a: P(sx.add(run), sy), b: P(sx.add(run), sy.add(rise)), c: 'amber', dash: true, thin: true }];
      plan.steps.push({ say: `The same stair again from P₂ stays on the line: the slope is ${m} everywhere`, prims, dur: 'read', dim: true });
      line(plan, 'The same stair repeats along the whole line.');
    }
    plan.answer = `slope = ${m}`;
    plan.summary = `run ${show(run)}, rise ${show(rise)} → slope ${show(rise)}/${pr(show(run))} = ${m}`;
  }
  plan.startMsg = 'From P₁: run across to the x of P₂, then rise up or down to P₂.';
  return plan;
}

/* ---------- 1.4 slope–intercept: y = m·x + c ---------- */
export function planLine(mSrc, cSrc) {
  let m, c;
  try { m = toQ(String(mSrc ?? '').trim()); } catch { throw new Error('Type the slope m as a number, like 2, −3 or 2/3.'); }
  try { c = toQ(String(cSrc ?? '').trim()); } catch { throw new Error('Type c as a number, like 1 or −4.'); }
  inRange('m and c', m, c);
  if (Number(m.d) > 10) throw new Error('Use a slope with a small bottom number, like 2/3 or 1/4.');
  const q = Q.int(Number(m.d)), p = Q.int(Number(m.n)), text = fmtLine(m, c);
  const plan = mk('line', { m, c, points: [] });
  const stair = `${show(q)} right, ${show(p.abs())} ${p.sign() < 0 ? 'down' : 'up'}`;
  line(plan, `${text}: m = ${m}${m.d === 1n ? ` = ${m}/1` : ''} → ${stair}; c = ${show(c)} → start at (0, ${show(c)}).`, -1);
  plan.steps.push({ say: `c = ${show(c)}: start on the y-axis at (0, ${show(c)}) — that is where x = 0`, prims: [{ k: 'dot', p: [0, N(c)], c: 'land', label: `(0, ${show(c)})`, lp: 'ul' }], dur: 'read' });
  plan.points.push([ZERO, c]);
  const reps = Number(q.n) <= 1 ? 3 : 2;
  let x = ZERO, y = c;
  for (let i = 1; i <= reps; i++) {
    const nx = x.add(q), ny = y.add(p);
    if (Math.abs(N(ny)) > 3 * LIM) break;
    const prims = [{ k: 'arrow', a: P(x, y), b: P(nx, y), c: 'hop', label: show(q) }];
    if (!p.isZero()) prims.push({ k: 'arrow', a: P(nx, y), b: P(nx, ny), c: 'amber', label: show(p.abs()) });
    prims.push({ k: 'dot', p: P(nx, ny), c: 'land', label: ptxt(nx, ny), lp: p.sign() < 0 ? 'dr' : 'ul' });
    plan.steps.push({ say: `${stair} → ${ptxt(nx, ny)}`, prims, dur: 'move' });
    plan.points.push([nx, ny]); x = nx; y = ny;
  }
  line(plan, `Repeat “${stair}”: ${plan.points.slice(1).map(([a, b]) => ptxt(a, b)).join(', ')}.`);
  const bx = q.neg(), by = c.sub(p);
  const back = [{ k: 'arrow', a: [0, N(c)], b: P(bx, c), c: 'hop', dash: true, label: show(q) }];
  if (!p.isZero()) back.push({ k: 'arrow', a: P(bx, c), b: P(bx, by), c: 'amber', dash: true, label: show(p.abs()) });
  back.push({ k: 'dot', p: P(bx, by), c: 'land', label: ptxt(bx, by), lp: p.sign() < 0 ? 'ur' : 'dl' });
  plan.steps.push({ say: `It works backwards too: ${show(q)} left, ${show(p.abs())} ${p.sign() < 0 ? 'up' : 'down'} → ${ptxt(bx, by)}`, prims: back, dur: 'move' });
  plan.points.unshift([bx, by]);
  line(plan, `Backwards (${show(q)} left, ${show(p.abs())} ${p.sign() < 0 ? 'up' : 'down'}): ${ptxt(bx, by)}.`);
  plan.steps.push({ say: `Join the points: the straight line ${text}`, prims: [{ k: 'line', p: [0, N(c)], q: P(q, c.add(p)), c: 'line1', label: text }], dur: 'read' });
  line(plan, `All these points lie on one straight line: ${text}.`);
  plan.answer = text;
  plan.summary = `start at (0, ${show(c)}), then ${stair} again and again → ${text}`;
  plan.startMsg = `Draw ${text}: start at c on the y-axis, then repeat the slope stair.`;
  return plan;
}

/* ---------- 1.4 intercepts of a·x + b·y = c ---------- */
export function planIntercepts(src) {
  const { a, b, c } = typeof src === 'object' ? src : parseLinear(src);
  const text = fmtStd(a, b, c);
  const plan = mk('intercepts', { a, b, c, xInt: a.isZero() ? null : c.div(a), yInt: b.isZero() ? null : c.div(b) });
  line(plan, `${text}`, -1);
  const pts = [];
  // x-intercept: y = 0
  if (a.isZero()) {
    const say = c.isZero() ? `x-intercept: put y = 0 → 0 = 0, true for every x: the line IS the x-axis` : `x-intercept: put y = 0 → 0 = ${show(c)}, never true: the line is flat and never meets the x-axis`;
    plan.steps.push({ say, prims: [], dur: 'read' });
    line(plan, say);
  } else {
    const X = plan.xInt;
    const say = `x-intercept: on the x-axis y = 0 → ${fmtExpr([[a, 'x']])} = ${show(c)}${a.isOne() ? '' : ` → x = ${show(X)}`}`;
    plan.steps.push({ say, prims: [...(X.isZero() ? [] : [{ k: 'arrow', a: [0, 0], b: [N(X), 0], c: 'hop', label: `x = ${show(X)}` }]), { k: 'dot', p: [N(X), 0], c: 'hop', big: true, label: `(${show(X)}, 0)`, lp: 'dl' }], dur: 'move' });
    line(plan, `y = 0: ${subTxt([[a, 'x'], [b, '0']])} = ${show(c)} → x = ${show(X)} → (${show(X)}, 0)`);
    pts.push([X, ZERO]);
  }
  // y-intercept: x = 0
  if (b.isZero()) {
    const say = c.isZero() ? `y-intercept: put x = 0 → 0 = 0, true for every y: the line IS the y-axis` : `y-intercept: put x = 0 → 0 = ${show(c)}, never true: the line is vertical and never meets the y-axis`;
    plan.steps.push({ say, prims: [], dur: 'read' });
    line(plan, say);
  } else {
    const Y = plan.yInt;
    const say = `y-intercept: on the y-axis x = 0 → ${fmtExpr([[b, 'y']])} = ${show(c)}${b.isOne() ? '' : ` → y = ${show(Y)}`}`;
    plan.steps.push({ say, prims: [...(Y.isZero() ? [] : [{ k: 'arrow', a: [0, 0], b: [0, N(Y)], c: 'amber', label: `y = ${show(Y)}` }]), { k: 'dot', p: [0, N(Y)], c: 'amber', big: true, label: `(0, ${show(Y)})`, lp: 'ur' }], dur: 'move' });
    line(plan, `x = 0: ${subTxt([[a, '0'], [b, 'y']])} = ${show(c)} → y = ${show(Y)} → (0, ${show(Y)})`);
    if (!(pts.length && pts[0][0].isZero())) pts.push([ZERO, Y]);
  }
  // a second point when both intercepts are the origin (c = 0), or when one is missing
  if (pts.length < 2) {
    let extra;
    if (!a.isZero() && !b.isZero()) extra = [b, a.neg()];                       // c = 0: x = b gives y = −a
    else if (a.isZero()) extra = [ONE, c.div(b)];                               // flat line y = c/b
    else extra = [c.div(a), ONE];                                               // vertical line x = c/a
    if (!pts.length) pts.push(a.isZero() ? [ZERO, c.div(b)] : [c.div(a), ZERO]);
    const [ex, ey] = extra;
    plan.steps.push({ say: `One point is not enough for a line. Take another: x = ${show(ex)} → y = ${show(ey)}, the point ${ptxt(ex, ey)}`, prims: [{ k: 'dot', p: P(ex, ey), c: 'start', label: ptxt(ex, ey), lp: 'ur' }], dur: 'read' });
    line(plan, `Another point: ${ptxt(ex, ey)} (${subTxt([[a, show(ex)], [b, show(ey)]])} = ${show(c)} ✓).`);
    pts.push([ex, ey]);
  }
  plan.steps.push({ say: `Join the two points: that is the line ${text}`, prims: [{ k: 'line', p: P(...pts[0]), q: P(...pts[1]), c: 'line1', label: text }], dur: 'read' });
  line(plan, 'Two points fix the line: join them.');
  if (!b.isZero()) {
    const m = a.neg().div(b), ci = c.div(b);
    plan.slope = m;
    if (a.isZero()) line(plan, `A flat line ${fmtLine(m, ci)}: slope 0.`);
    else line(plan, `Solve for y: ${fmtExpr([[b, 'y']])} = ${fmtExpr([[c, ''], [a.neg(), 'x']])}${b.isOne() ? '' : ` → ${fmtLine(m, ci)}`}, slope ${m}.`);
  } else line(plan, 'A vertical line has no slope.');
  const xi = plan.xInt ? `(${show(plan.xInt)}, 0)` : 'none', yi = plan.yInt ? `(0, ${show(plan.yInt)})` : 'none';
  plan.answer = `x-intercept ${xi}, y-intercept ${yi}`;
  plan.summary = `y = 0 gives ${xi}, x = 0 gives ${yi} → join them`;
  plan.startMsg = `Where does ${text} cross the axes? Set y = 0, then x = 0.`;
  return plan;
}

/* ---------- 1.5 substitution ---------- */
export function planSubst(e1, e2) {
  const L1 = typeof e1 === 'object' ? e1 : parseLinear(e1), L2 = typeof e2 === 'object' ? e2 : parseLinear(e2);
  if (L1.b.isZero()) throw new Error('Equation 1 needs a y in it, like y = 2x − 1, so it can say what y is.');
  const m = L1.a.neg().div(L1.b), k = L1.c.div(L1.b), yExpr = fmtExpr([[m, 'x'], [k, '']]);
  const plan = mk('subst', { m, k, x: null, y: null });
  const t1 = L1.yForm ? `y = ${yExpr}` : L1.text, t2 = L2.text;
  plan.base.push({ k: 'line', p: [0, N(k)], q: [1, N(m.add(k))], c: 'line1', label: t1 });
  if (!L2.b.isZero()) plan.base.push({ k: 'line', p: [0, N(L2.c.div(L2.b))], q: [1, N(L2.c.sub(L2.a).div(L2.b))], c: 'line2', label: t2 });
  else plan.base.push({ k: 'line', p: [N(L2.c.div(L2.a)), 0], q: [N(L2.c.div(L2.a)), 1], c: 'line2', label: t2 });
  line(plan, `Equation 1: ${t1}. Equation 2: ${t2}.`, -1);
  if (!L1.yForm) {
    plan.steps.push({ say: `Equation 1 solved for y: y = ${yExpr}`, prims: [], dur: 'read' });
    line(plan, `Rearrange equation 1: y = ${yExpr}`);
  }
  // equation 2 with y replaced: a2·x + b2·(m x + k) = c2
  const a2 = L2.a, b2 = L2.b, c2 = L2.c;
  const bTxt = b2.isOne() ? ' + ' : b2.neg().isOne() ? ' − ' : b2.sign() < 0 ? ` − ${pr(b2.abs().toString())}` : ` + ${pr(b2.toString())}`;
  const yIn = m.isZero() && k.sign() >= 0 ? yExpr : `(${yExpr})`;
  const subE = b2.isZero() ? `${fmtExpr([[a2, 'x']])} = ${show(c2)}` : `${a2.isZero() ? (b2.sign() < 0 ? '−' : '') + (b2.abs().isOne() ? '' : pr(b2.abs().toString())) : fmtExpr([[a2, 'x']]) + bTxt}${yIn} = ${show(c2)}`;
  const A = a2.add(b2.mul(m)), B = b2.mul(k), R = c2.sub(B);
  plan.steps.push({ say: `Put ${yExpr} in place of y in equation 2: ${subE}`, prims: [], dur: 'read' });
  line(plan, `Substitute: ${subE}`);
  const col = `${fmtExpr([[A, 'x'], [B, '']])} = ${show(c2)}`;
  plan.steps.push({ say: `Only x is left. Collect the x terms: ${col}`, prims: [], dur: 'read' });
  line(plan, `Collect: ${col}`);
  if (A.isZero()) {
    const same = R.isZero();
    const say = same ? `0 = 0 is always true: the two equations are the same line → infinitely many solutions` : `${show(B)} = ${show(c2)} is never true: the lines are parallel → no solution`;
    plan.steps.push({ say, prims: [], dur: 'read' });
    line(plan, say);
    plan.answer = same ? 'infinitely many solutions (same line)' : 'no solution (parallel lines)';
    plan.kind = same ? 'infinite' : 'none';
    plan.summary = plan.answer;
  } else {
    if (!B.isZero()) {
      plan.steps.push({ say: `Undo ${B.sign() < 0 ? '− ' + show(B.abs()) : '+ ' + show(B)}: ${fmtExpr([[A, 'x']])} = ${show(c2)} ${B.sign() < 0 ? '+' : '−'} ${show(B.abs())} = ${show(R)}`, prims: [], dur: 'read' });
      line(plan, `${fmtExpr([[A, 'x']])} = ${show(R)}`);
    }
    const x = R.div(A), y = m.mul(x).add(k);
    plan.x = x; plan.y = y; plan.kind = 'unique';
    const xDot = { k: 'dot', p: [N(x), 0], c: 'hop', big: true, label: `x = ${show(x)}`, lp: y.sign() >= 0 ? 'd' : 'u', gap: 18 };
    if (A.isOne()) { const last = plan.steps[plan.steps.length - 1]; last.prims.push(xDot); last.dur = 'move'; }
    else {
      plan.steps.push({ say: `Divide by ${pr(A.toString())}: x = ${show(R)} ÷ ${pr(A.toString())} = ${show(x)}`, prims: [xDot], dur: 'move' });
      line(plan, `x = ${show(x)}`);
    }
    const yCalc = `y = ${m.isZero() ? '' : mulTxt(m, show(x))}${k.isZero() ? (m.isZero() ? '0' : '') : `${m.isZero() ? (k.sign() < 0 ? '−' : '') : k.sign() < 0 ? ' − ' : ' + '}${show(k.abs())}`}`;
    const yRes = yCalc === `y = ${show(y)}` ? yCalc : `${yCalc} = ${show(y)}`;
    plan.steps.push({ say: `Put x = ${show(x)} back into y = ${yExpr}: ${yRes}`, prims: [
      ...(y.isZero() ? [] : [{ k: 'arrow', a: [N(x), 0], b: P(x, y), c: 'amber', label: `y = ${show(y)}` }])], dur: 'move' });
    line(plan, yRes);
    const chk1 = L1.yForm ? `${show(y)} = ${yCalc.slice(4)}` : `${subTxt([[L1.a, show(x)], [L1.b, show(y)]])} = ${show(L1.c)}`;
    const chk2 = `${subTxt([[a2, show(x)], [b2, show(y)]])} = ${show(c2)}`;
    plan.steps.push({ say: `Check in both equations ✓ → the lines cross at ${ptxt(x, y)}`, prims: [{ k: 'dot', p: P(x, y), c: 'land', big: true, label: ptxt(x, y), lp: 'ur' }], dur: 'read' });
    line(plan, `Check: ${chk1} ✓ and ${chk2} ✓ → ${ptxt(x, y)}`);
    plan.answer = `(x, y) = ${ptxt(x, y)}`;
    plan.summary = `substitute, solve for x, then y → the lines cross at ${ptxt(x, y)}`;
  }
  plan.startMsg = 'Equation 1 says what y is. Put it into equation 2.';
  return plan;
}

/* every point a plan visits (for auto-fitting the view): [[x, y], …] in numbers */
export function planPoints(plan) {
  const out = [[0, 0]];
  const add = pr0 => {
    if (pr0.nob || pr0.k === 'hide') return;
    if (pr0.k === 'poly') out.push(...pr0.pts);
    else if (pr0.k === 'dot' || pr0.k === 'text') out.push(pr0.p);
    else if (pr0.a && pr0.b) out.push(pr0.a, pr0.b);
  };
  plan.base.forEach(add);
  plan.steps.forEach(s => s.prims.forEach(add));
  if (plan.mode === 'subst' || plan.mode === 'undo') {
    // keep where the lines meet the axes in view when they are close by
    for (const p of plan.base) if (p.k === 'line' && Math.abs(p.p[1]) <= 12) out.push(p.p);
  }
  return out.filter(p => p.every(Number.isFinite));
}

/* internal helpers shared with lib/planeops-lines.js (the lessons 1.3–1.5 visuals) */
export const H = { mk, line, N, P, pr, subTxt, mulTxt, norm, splitTerms, qpow, LIM };
