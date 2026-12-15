/* Number-line operations as "hop plans" (lesson 1.1). Pure, no DOM, exact maths with Q (BigInt fractions).
   Every plan: { mode, hops: [{ from: Q, to: Q, label, kind: 'step'|'part'|'mirror', say }], start: Q, end: Q,
                 result: Q, land (text for the end point), summary, lines: [string], expr, … mode-specific fields }
   planAddSub(a, op, b)   a + b or a − b, unit hops of 1 from a (plus one partial hop when b is not whole)
   planMul(a, n)          |n| jumps of size a from 0; n < 0 adds a mirror hop through 0
   planDiv(a, b)          how many jumps of |b| from 0 reach a; the sign is fixed by the sign rule
   planFrac(n, d)         cut every 1 into d parts, count n parts from 0
   planFracAdd(x, op, y)  p/q ± r/s over the LCM of the bottoms, two hops
   planDist(a, b)         |a − b| as unit steps counted from b to a (b = 0: the absolute value |a|)
   planPattern(a)         a·3, a·2, … a·(−3) as equal hops: the sign rule continues the pattern past 0
   Bad input throws an Error with a short English message the widget can show. */
import { Q } from './frac.js';
import { toFrac } from './format.js';

const ZERO = Q.int(0);
const babs = n => (n < 0n ? -n : n);
const igcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => Math.abs(a * b) / igcd(a, b);

/* Q, integer, "−3", "2.5", "3/4" → Q (exact; numbers that are not short fractions are refused) */
export function toQ(x) {
  if (x instanceof Q) return x;
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) throw new Error('That is not a number.');
    if (Number.isInteger(x)) return Q.int(x);
    const f = toFrac(x, 10000);
    if (!f) throw new Error(`${x} is not a simple fraction or decimal.`);
    return new Q(BigInt(f[0]), BigInt(f[1]));
  }
  return Q.parse(String(x).replace(/\s+/g, '').replace(/−/g, '-'));
}

const isInt = q => q.d === 1n;
/* floor of a Q ≥ 0, as a Q */
const floorQ = q => Q.int(q.n / q.d);

/* exact decimal: { text, exact, repeat } — 3/4 → 0.75, 1/3 → 0.333… (repeat '3'), 1/6 → 0.1666… */
export function decimal(q) {
  q = toQ(q);
  const neg = q.n < 0n, d = q.d;
  const n = babs(q.n), ip = n / d, sign = neg ? '−' : '';
  let r = n % d;
  if (r === 0n) return { text: `${sign}${ip}`, exact: true, repeat: '' };
  const digits = [], seen = new Map();
  while (r !== 0n && !seen.has(r)) { seen.set(r, digits.length); r *= 10n; digits.push(String(r / d)); r %= d; }
  if (r === 0n) return { text: `${sign}${ip}.${digits.join('')}`, exact: true, repeat: '' };
  const at = seen.get(r), pre = digits.slice(0, at).join(''), rep = digits.slice(at).join('');
  let body = rep;
  while (body.length < 3) body += rep;
  return { text: `${sign}${ip}.${(pre + body).slice(0, Math.max(pre.length + 3, 6))}…`, exact: false, repeat: rep };
}

/* how a value is written in labels: 5, −2.5, 0.75, 1/3 (decimals only when they end within 4 digits) */
export function show(q) {
  q = toQ(q);
  if (isInt(q)) return q.toString();
  const dec = decimal(q);
  if (dec.exact && dec.text.split('.')[1].length <= 4) return dec.text;
  return q.toString();
}
/* 7/4 → "1 3/4", −7/4 → "−1 3/4", 3/4 → "3/4" */
export function mixed(q) {
  q = toQ(q);
  const n = babs(q.n), w = n / q.d, r = n % q.d, s = q.n < 0n ? '−' : '';
  if (r === 0n) return `${s}${w}`;
  return w === 0n ? `${s}${r}/${q.d}` : `${s}${w} ${r}/${q.d}`;
}
const par = s => (s.startsWith('−') ? `(${s})` : s);
const plural = (q, word) => `${show(q)} ${word}${isInt(q) && q.n === 1n ? '' : 's'}`;
const dirWord = s => (s > 0 ? 'right' : s < 0 ? 'left' : 'nowhere');
/* raw fraction text that keeps the user's denominator: (−3, 4) → "−3/4" */
const ftxt = (n, d) => (d === 1 ? `${n < 0 ? '−' : ''}${Math.abs(n)}` : `${n < 0 ? '−' : ''}${Math.abs(n)}/${d}`);

/* hops of a signed size from start, count (Q ≥ 0) of them: whole hops numbered 1, 2, … then one partial hop */
function hopsAlong(start, size, count, word, fmt = show) {
  const hops = [], whole = Number(floorQ(count).n), part = count.sub(floorQ(count));
  let cur = start;
  for (let i = 0; i < whole; i++) {
    const to = cur.add(size);
    hops.push({ from: cur, to, label: String(i + 1), kind: 'step', say: `${word} ${i + 1}: ${fmt(cur)} → ${fmt(to)}` });
    cur = to;
  }
  if (!part.isZero()) {
    const to = cur.add(size.mul(part));
    hops.push({ from: cur, to, label: part.toString(), kind: 'part', say: `${part} of a ${word}: ${fmt(cur)} → ${fmt(to)}` });
  }
  return hops;
}

/* ---------- add / subtract ---------- */
export function planAddSub(a, op, b) {
  a = toQ(a); b = toQ(b);
  if (op !== '+' && op !== '-' && op !== '−') throw new Error('Pick + or −.');
  const plus = op === '+', move = plus ? b : b.neg(), s = move.sign(), steps = move.abs();
  const hops = hopsAlong(a, Q.int(s || 1), steps, 'step');
  const end = a.add(move), bs = show(b), mag = show(b.abs()), n = plural(steps, 'step');
  let rule;
  if (b.isZero()) rule = `${plus ? 'adding' : 'subtracting'} 0: do not move`;
  else if (plus && b.sign() > 0) rule = `adding ${bs}: move ${n} right`;
  else if (plus) rule = `adding ${bs} = subtracting ${mag}: move ${n} left`;
  else if (b.sign() > 0) rule = `subtracting ${bs}: move ${n} left`;
  else rule = `subtracting ${bs} = adding ${mag}: move ${n} right`;
  const summary = s ? `${n} ${dirWord(s)} → lands on ${show(end)}` : `0 steps → stays on ${show(end)}`;
  const expr = `${show(a)} ${plus ? '+' : '−'} ${par(bs)} = ${show(end)}`;
  return {
    mode: 'addsub', start: a, end, result: end, land: show(end), steps, dir: dirWord(s), hops, rule, summary, expr,
    lines: [`Start at ${show(a)}.`, rule.charAt(0).toUpperCase() + rule.slice(1) + '.', summary + '.', expr],
  };
}

/* ---------- multiply: a × n, n a whole number ---------- */
export function planMul(a, n) {
  a = toQ(a); n = toQ(n);
  if (!isInt(n)) throw new Error('Multiply by a whole number here, like 4 or −3.');
  const k = n.abs(), reach = a.mul(k), result = a.mul(n);
  const hops = hopsAlong(ZERO, a, k, 'jump');
  const lines = [];
  if (k.isZero()) lines.push('0 jumps: you stay at 0.');
  else lines.push(`Start at 0 and jump ${plural(k, 'time')} by ${show(a)}: you reach ${show(reach)}.`);
  if (n.sign() < 0 && !reach.isZero()) {
    hops.push({ from: reach, to: result, label: 'mirror', kind: 'mirror', say: `mirror: ${show(reach)} → ${show(result)}` });
    lines.push(`${show(n)} is negative: flip to the other side of 0 (mirror). ${show(reach)} becomes ${show(result)}.`);
  }
  if (a.isZero() || n.isZero()) lines.push('Anything times 0 is 0.');
  else lines.push(a.sign() === n.sign() ? 'Same signs → the answer is positive.' : 'Different signs → the answer is negative.');
  const expr = `${par(show(a))}·${par(show(n))} = ${show(result)}`;
  lines.push(expr);
  const summary = k.isZero() ? '0 jumps → stays on 0'
    : n.sign() < 0 && !reach.isZero() ? `${plural(k, 'jump')} of ${show(a)} → ${show(reach)}, mirror → lands on ${show(result)}`
      : `${plural(k, 'jump')} of ${show(a)} → lands on ${show(result)}`;
  return { mode: 'mul', start: ZERO, end: result, result, land: show(result), reach, jumps: k, mirrored: n.sign() < 0 && !reach.isZero(), hops, summary, expr, lines };
}

/* ---------- divide: a ÷ b ---------- */
export function planDiv(a, b) {
  a = toQ(a); b = toQ(b);
  if (b.isZero()) throw new Error("You can't divide by 0: jumps of size 0 never get anywhere.");
  const size = b.abs(), count = a.abs().div(size), s = a.sign() || 1, result = a.div(b);
  const hops = hopsAlong(ZERO, size.mul(Q.int(s)), count, 'jump');
  const whole = floorQ(count), part = count.sub(whole), lines = [];
  lines.push(`How many jumps of ${show(size)} from 0 reach ${show(a)}?`);
  if (a.isZero()) lines.push('You are already at 0: 0 jumps.');
  else if (part.isZero()) lines.push(`${plural(count, 'jump')} ${dirWord(s)}.`);
  else {
    const at = size.mul(whole).mul(Q.int(s)), rest = a.sub(at).abs();
    lines.push(`${plural(whole, 'whole jump')} reach ${show(at)}. The rest, ${show(rest)}, is ${part} of a jump. So ${show(count)} jumps.`);
  }
  if (!a.isZero()) lines.push(a.sign() === b.sign() ? 'Same signs → the answer is positive.' : 'Different signs → the answer is negative.');
  const expr = `${par(show(a))} ÷ ${par(show(b))} = ${show(result)}`;
  lines.push(expr);
  const summary = `${plural(count, 'jump')} of ${show(size)} reach ${show(a)} → answer ${show(result)}`;
  return { mode: 'div', start: ZERO, end: a, result, land: show(a), count, size, hops, summary, expr, lines };
}

/* ---------- fraction n/d on the line ---------- */
function intIn(v, lo, hi, what) {
  if (!Number.isInteger(v)) throw new Error(`The ${what} must be a whole number.`);
  if (v < lo || v > hi) throw new Error(`Keep the ${what} between ${ftxt(lo, 1)} and ${hi}.`);
}
export function planFrac(n, d) {
  n = Number(n); d = Number(d);
  intIn(d, 1, 12, 'bottom number'); intIn(n, -24, 24, 'top number');
  const value = new Q(BigInt(n), BigInt(d)), s = Math.sign(n), k = Math.abs(n), f = ftxt(n, d);
  const pos = q => ftxt(Number(q.n * BigInt(d) / q.d), d);
  const hops = hopsAlong(ZERO, new Q(BigInt(s || 1), BigInt(d)), Q.int(k), 'part', pos);
  const dec = decimal(value), lines = [];
  lines.push(d === 1 ? 'Each part is a whole 1.' : `Cut every 1 into ${d} equal parts. Each part is 1/${d}.`);
  lines.push(k ? `Count ${k} part${k === 1 ? '' : 's'} from 0 to the ${dirWord(s)} → lands on ${f}.` : '0 parts: you stay at 0.');
  if (d > 1) lines.push(`${f} = ${ftxt(n, 1)} ÷ ${d} = ${dec.text}${dec.exact ? '' : ` (the ${dec.repeat} repeats forever)`}`);
  if (k > d && k % d) lines.push(`${f} = ${mixed(value)}: ${Number(babs(value.n) / value.d)} whole and ${k % d}/${d} more.`);
  if (value.d !== BigInt(d) && d > 1) lines.push(`${f} is the same point as ${value}.`);
  const summary = k ? `${k} part${k === 1 ? '' : 's'} of 1/${d} ${dirWord(s)} → lands on ${f}` : '0 parts → stays on 0';
  return { mode: 'frac', start: ZERO, end: value, result: value, land: f, parts: d, count: k, dir: dirWord(s), decimal: dec, mixed: mixed(value), hops, summary, expr: `${d === 1 ? `${f}/1` : f} = ${dec.text}`, lines };
}

/* "1/2", "−3/4", "3" → { n, d } keeping the user's numbers (not simplified) */
export function fracParts(str) {
  const s = String(str).replace(/\s+/g, '').replace(/[−–]/g, '-');
  const m = s.match(/^(-?)(\d+)(?:\/(\d+))?$/);
  if (!m) throw new Error(`Type a fraction like 1/2 or −3/4 (you typed “${str}”).`);
  const n = Number(m[2]) * (m[1] ? -1 : 1), d = m[3] === undefined ? 1 : Number(m[3]);
  if (d === 0) throw new Error("The bottom number can't be 0.");
  return { n, d };
}

/* ---------- p/q ± r/s ---------- */
export function planFracAdd(x, op, y) {
  const X = typeof x === 'object' ? x : fracParts(x), Y = typeof y === 'object' ? y : fracParts(y);
  for (const F of [X, Y]) { intIn(F.d, 1, 12, 'bottom number'); intIn(F.n, -24, 24, 'top number'); }
  if (op !== '+' && op !== '-' && op !== '−') throw new Error('Pick + or −.');
  const plus = op === '+', L = lcm(X.d, Y.d), mx = L / X.d, my = L / Y.d;
  const N1 = X.n * mx, N2 = Y.n * my * (plus ? 1 : -1), N = N1 + N2;
  const result = new Q(BigInt(N), BigInt(L));
  const fx = ftxt(X.n, X.d), fy = ftxt(Y.n, Y.d), a1 = ftxt(N1, L), a2 = ftxt(Y.n * my, L);
  const lines = [];
  lines.push(X.d === Y.d ? `Both bottoms are already ${L}.` : `Bottoms ${X.d} and ${Y.d}: the smallest common bottom is LCM(${X.d}, ${Y.d}) = ${L}.`);
  if (mx !== 1) lines.push(`${fx} = ${a1}  (top and bottom × ${mx})`);
  if (my !== 1) lines.push(`${fy} = ${a2}  (top and bottom × ${my})`);
  const p = k => `${Math.abs(k)} part${Math.abs(k) === 1 ? '' : 's'}${k ? ' ' + dirWord(Math.sign(k)) : ''}`;
  lines.push(`Cut every 1 into ${L} parts. Hop ${p(N1)}, then ${p(N2)}.`);
  const sumLine = `${a1} ${plus ? '+' : '−'} ${par(a2)} = ${ftxt(N, L)}`;
  lines.push(sumLine);
  const g = igcd(N, L);
  if (g > 1 && N !== 0) lines.push(`${ftxt(N, L)} = ${result}  (top and bottom ÷ ${g})`);
  const dec = decimal(result);
  if (!isInt(result)) lines.push(`${result} = ${dec.text}`);
  const pos = q => ftxt(Number(q.n * BigInt(L) / q.d), L);
  const q1 = new Q(BigInt(N1), BigInt(L));
  const hops = [
    { from: ZERO, to: q1, label: a1, kind: 'step', say: `hop 1: 0 → ${a1}` },
    { from: q1, to: result, label: `${N2 < 0 ? '−' : '+'}${ftxt(Math.abs(N2), L)}`, kind: 'step', say: `hop 2: ${a1} → ${pos(result)}` },
  ];
  const expr = `${fx} ${plus ? '+' : '−'} ${par(fy)} = ${result}`;
  lines.push(expr);
  const summary = `${p(N1)}, then ${p(N2)} → lands on ${result}`;
  return { mode: 'fracadd', start: ZERO, end: result, result, land: result.toString(), parts: L, lcm: L, first: q1, simplified: g > 1, hops, summary, expr, lines, decimal: dec };
}

/* ---------- distance |a − b|: count the unit steps from b to a ---------- */
export function planDist(a, b) {
  a = toQ(a); b = toQ(b);
  const move = a.sub(b), s = move.sign(), d = move.abs(), n = plural(d, 'step'), zero = b.isZero();
  const hops = hopsAlong(b, Q.int(s || 1), d, 'step');
  const expr = zero ? `|${show(a)}| = ${show(d)}` : `|${show(a)} − ${par(show(b))}| = ${show(d)}`;
  const lines = [];
  if (zero) lines.push(`|${show(a)}| is how far ${show(a)} is from 0.`);
  lines.push(s ? `Start at b = ${show(b)} and count the steps to a = ${show(a)}: ${n} ${dirWord(s)}.` : `a and b are the same point: 0 steps.`);
  lines.push(`a − b = ${show(a)} − ${par(show(b))} = ${show(move)}${s < 0 ? ' (negative: a is left of b)' : s > 0 ? ' (positive: a is right of b)' : ''}.`);
  lines.push(`distance = |${show(move)}| = ${show(d)}${s < 0 ? ': drop the minus sign' : ''}.`);
  lines.push(expr);
  const summary = s ? `${n} ${dirWord(s)} → distance ${show(d)}` : 'same point → distance 0';
  return { mode: 'dist', start: b, end: a, result: d, land: show(a), hops, summary, expr, lines, diff: move,
    startLabel: `b = ${show(b)}`, endLabel: `a = ${show(a)}`, startMsg: `Count the steps from b = ${show(b)} to a = ${show(a)}.` };
}

/* ---------- the sign rule as a pattern: a·3, a·2, … a·(−3) ---------- */
export function planPattern(a) {
  a = toQ(a);
  if (a.isZero()) throw new Error('Pick a number that is not 0 (0 times anything is 0).');
  const ns = [3, 2, 1, 0, -1, -2, -3], prod = k => a.mul(Q.int(k)), A = par(show(a)), step = a.neg();
  const hops = [];
  for (let i = 1; i < ns.length; i++) {
    const k = ns[i], from = prod(ns[i - 1]), to = prod(k);
    hops.push({ from, to, label: `·${par(String(k).replace('-', '−'))}`, kind: k < 0 ? 'part' : 'step',
      say: `${A}·${par(String(k).replace('-', '−'))} = ${show(to)}   (${step.sign() > 0 ? 'up' : 'down'} ${show(step.abs())})` });
  }
  // the two rule sentences first (they stay visible when the card is short), then the times table
  const up = step.sign() > 0, lines = [
    `Each time the second number goes down by 1, the answer goes ${up ? 'up' : 'down'} by ${show(step.abs())}.`,
    `Keep the pattern going past 0: ${a.sign() < 0 ? 'minus times minus is plus' : 'plus times minus is minus'}.`,
    ...ns.map(k => `${A}·${par(String(k).replace('-', '−'))} = ${show(prod(k))}`)];
  const last = prod(-3), expr = `${A}·(−3) = ${show(last)}`;
  return { mode: 'pattern', start: prod(3), end: last, result: last, land: show(last), hops, lines, expr, step,
    summary: `${a.sign() < 0 ? 'minus × minus = plus' : 'plus × minus = minus'}: ${expr}`,
    startLabel: `${A}·3 = ${show(prod(3))}`, endLabel: `${A}·(−3) = ${show(last)}`, startMsg: `Start at ${A}·3 = ${show(prod(3))}.` };
}

/* every point a plan visits (for auto-fitting the view) */
export function planPoints(plan) {
  const pts = [plan.start, plan.end];
  for (const h of plan.hops) pts.push(h.from, h.to);
  return pts.map(q => q.toNumber());
}
