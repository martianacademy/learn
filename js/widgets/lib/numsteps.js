/* Step plans for the multi-row number-line widget (numline-steps.js, lesson 1.1). Pure, no DOM, exact maths with Q.
   A plan: { mode, rows: [{ lo, hi, name?, ticks?: [{ x, text?, small? }], arrows? }], steps: [{ say, prims }],
             lines: [{ t, at }] (card lines, shown once step `at` is done; at −1 = from the start), answer, summary, startMsg }
   Row coordinates are plain numbers (lo..hi); exact values stay in the plan as Q where tests need them.
   prims (each drawn from its step on, fading in): row {r} · parts {r, d, c, side} · shade {r, x1, x2, c} ·
     dot {r, x, c, label, ring, lpos} · brace {r, x1, x2, c, label} · zoom {r1, x1, x2, r2} · vline {x, r1, r2, c} ·
     sign {r, x1, x2, text, c} · note {r, text, c}
   planCompare(a, b)      both numbers on one line (thirds/tenths ticks when zoomed in), then the < > = sign
   planEquiv(list)        2–4 fractions, one row each, cut into parts; same value → same spot
   planZoom(x)            decimals as zooming: tenths, hundredths, thousandths (1/3 never lands on a tick)
   planMae(preds, trues)  one row per example with its error |p − t|, then the distances end to end and their mean
   Bad input throws an Error with a short English message. */
import { Q } from './frac.js';
import { decimal, show, fracParts } from './numops.js';

const isInt = q => q.d === 1n;
const floorQ = q => { const f = q.n / q.d; return Q.int(q.n < 0n && f * q.d !== q.n ? f - 1n : f); };
const ceilQ = q => { const f = floorQ(q); return f.sub(q).isZero() ? f : f.add(Q.int(1)); };
const minQ = (...xs) => xs.reduce((a, b) => (b.sub(a).sign() < 0 ? b : a));
const maxQ = (...xs) => xs.reduce((a, b) => (b.sub(a).sign() > 0 ? b : a));
const par = s => (String(s).startsWith('−') ? `(${s})` : String(s));
const pretty = s => String(s).replace(/-/g, '−');
const N = q => q.toNumber();

/* "2/3", "0.6", "−7" → { q, parts (1, the bottom, 10 or 100), text (as typed, with a real minus sign) } */
export function parseTyped(raw, { maxDen = 12, maxPlaces = 2, maxAbs = 20 } = {}) {
  const s = String(raw).replace(/\s+/g, '').replace(/[−–]/g, '-');
  if (!s) throw new Error('Type a number in each box.');
  let m = s.match(/^(-?)(\d+)\/(\d+)$/), q, parts;
  if (m) {
    const d = Number(m[3]);
    if (d === 0) throw new Error("The bottom number can't be 0.");
    if (d > maxDen) throw new Error(`Use a bottom number from 1 to ${maxDen}.`);
    q = new Q(BigInt(m[2]) * (m[1] ? -1n : 1n), BigInt(d)); parts = d;
  } else if ((m = s.match(/^(-?)(\d*)\.(\d+)$/))) {
    if (m[3].length > maxPlaces) throw new Error(`Use at most ${maxPlaces} digit${maxPlaces === 1 ? '' : 's'} after the decimal point.`);
    q = Q.parse(s); parts = 10 ** m[3].length;
  } else if ((m = s.match(/^(-?)(\d+)$/))) {
    q = Q.parse(s); parts = 1;
  } else throw new Error(`“${raw}” is not a number like −7, 0.6 or 2/3.`);
  if (Math.abs(N(q)) > maxAbs) throw new Error(`Keep the numbers between −${maxAbs} and ${maxAbs}.`);
  const kind = m && s.includes('/') ? 'frac' : s.includes('.') ? 'dec' : 'int';
  let text = s.replace(/^(-?)0+(?=\d)/, '$1').replace(/^(-?)\./, '$10.');
  return { q, parts, kind, text: pretty(text), top: kind === 'frac' ? Number(s.match(/(\d+)\//)[1]) : null };
}

/* a comma (or space) separated list → array of non-empty strings */
const splitList = raw => String(raw).split(/[,;]|\s+(?=[-−\d.])/).map(x => x.trim()).filter(Boolean);

/* ---------- compare two numbers ---------- */
export function planCompare(a, b) {
  const A = parseTyped(a), B = parseTyped(b);
  const lo = floorQ(minQ(A.q, B.q, Q.int(0))), hi0 = ceilQ(maxQ(A.q, B.q, Q.int(0)));
  const hi = hi0.sub(lo).isZero() ? hi0.add(Q.int(1)) : hi0;
  const zoomed = N(hi.sub(lo)) <= 2;
  const diff = A.q.sub(B.q), rel = diff.sign() < 0 ? '<' : diff.sign() > 0 ? '>' : '=';
  const stmt = `${A.text} ${rel} ${B.text}`;
  const how = (X, c, side) => {
    const k = X.q.abs().mul(Q.int(X.parts)).toNumber();
    if (!zoomed || X.parts === 1) return { say: `Put ${X.text} on the line.`, prims: [] };
    const unit = X.parts === 10 ? 'tenths' : X.parts === 100 ? 'hundredths' : `parts of 1/${X.parts}`;
    const dir = X.q.sign() < 0 ? ' to the left' : '';
    return { say: `Put ${X.text}: cut each 1 into ${X.parts} parts, count ${Math.round(k)} ${unit}${dir}.`, prims: [{ k: 'parts', r: 0, d: X.parts, c, side }] };
  };
  const hA = how(A, 'a', 'up'), hB = how(B, 'b', 'down');
  const steps = [
    { say: hA.say, prims: [...hA.prims, { k: 'dot', r: 0, x: N(A.q), c: 'a', label: A.text, lpos: 'up' }] },
    { say: hB.say, prims: [...hB.prims, { k: 'dot', r: 0, x: N(B.q), c: 'b', label: B.text, lpos: 'down' }] },
  ];
  const lines = [];
  // write both the same way (the lesson's method): a typed fraction becomes top ÷ bottom as a decimal
  for (const X of [A, B]) if (X.kind === 'frac') lines.push({ t: `${X.text} = ${X.q.sign() < 0 ? '−' : ''}${X.top} ÷ ${X.parts} = ${decimal(X.q).text}`, at: 1 });
  let say3, why;
  if (rel === '=') { say3 = `Same point → ${stmt}.`; why = `${A.text} and ${B.text} are the same point on the line.`; }
  else {
    const big = rel === '>' ? A : B, small = rel === '>' ? B : A;
    say3 = `${big.text} is further right → ${stmt}`;
    why = `${big.text} is further right, so it is bigger.`;
    lines.push({ t: why, at: 2 }, { t: `The open side of ${rel} faces ${big.text}.`, at: 2 });
    lines.push({ t: `gap: ${big.text} − ${par(small.text)} = ${show(diff.abs())}`, at: 2 });
  }
  if (rel === '=') lines.push({ t: why, at: 2 });
  steps.push({ say: say3, prims: [{ k: 'sign', r: 0, x1: N(A.q), x2: N(B.q), text: rel, c: 'land' }] });
  return {
    mode: 'compare', rows: [{ lo: N(lo), hi: N(hi), arrows: true }], base: [{ k: 'row', r: 0 }], steps, lines,
    answer: stmt, rel, a: A.q, b: B.q, gap: diff.abs(), zoomed,
    summary: rel === '=' ? `${stmt}: the same point` : say3, startMsg: `Where are ${A.text} and ${B.text}?`,
  };
}

/* ---------- equivalent fractions ---------- */
export function planEquiv(raw) {
  const items = splitList(raw);
  if (items.length < 2 || items.length > 4) throw new Error('Type 2 to 4 fractions, separated by commas, like 1/2, 2/4, 3/6.');
  const F = items.map(s => {
    const f = fracParts(s);
    if (f.d < 1 || f.d > 12) throw new Error('Use bottom numbers from 1 to 12.');
    if (Math.abs(f.n) > 36) throw new Error('Use top numbers from −36 to 36.');
    const q = new Q(BigInt(f.n), BigInt(f.d));
    return { ...f, q, text: f.d === 1 ? pretty(String(f.n)) : `${f.n < 0 ? '−' : ''}${Math.abs(f.n)}/${f.d}` };
  });
  const lo = floorQ(minQ(Q.int(0), ...F.map(f => f.q))), hi0 = ceilQ(maxQ(Q.int(0), ...F.map(f => f.q)));
  const hi = hi0.sub(lo).isZero() ? hi0.add(Q.int(1)) : hi0;
  if (N(hi.sub(lo)) > 4) throw new Error('Keep the fractions between −4 and 4 so the parts stay visible.');
  const COLS = ['hop', 'amber', 'mirror', 'land'];
  const rows = F.map(f => ({ lo: N(lo), hi: N(hi), name: f.text, arrows: false }));
  const steps = F.map((f, i) => ({
    say: `${f.text}: cut each 1 into ${f.d} part${f.d === 1 ? '' : 's'}, count ${Math.abs(f.n)}${f.n < 0 ? ' to the left' : ''}.`,
    prims: [{ k: 'row', r: i }, { k: 'parts', r: i, d: f.d, c: COLS[i], side: 'both' }, { k: 'shade', r: i, x1: 0, x2: N(f.q), c: COLS[i] },
      { k: 'dot', r: i, x: N(f.q), c: COLS[i] }],
  }));
  // group equal values, sorted left to right
  const groups = [];
  for (const f of [...F].sort((x, y) => x.q.sub(y.q).sign())) {
    const g = groups.at(-1);
    if (g && g[0].q.sub(f.q).isZero()) g.push(f); else groups.push([f]);
  }
  const answer = groups.map(g => g.map(f => f.text).join(' = ')).join(' < ');
  const allSame = groups.length === 1;
  const say = allSame ? `${F.length === 2 ? 'Both' : `All ${F.length}`} land on the same spot: ${answer}.` : `Different spots: ${answer}.`;
  steps.push({ say, prims: groups.map(g => ({ k: 'vline', x: N(g[0].q), r1: 0, r2: F.length - 1, c: allSame ? 'land' : 'hint' })) });
  const lines = F.map((f, i) => {
    const g = gcdN(Math.abs(f.n), f.d);
    if (f.n === 0) return { t: `${f.text} = 0`, at: i };
    return { t: g > 1 ? `${f.text} = ${f.q}  (top and bottom ÷ ${g})` : `${f.text}: already in simplest form`, at: i };
  });
  lines.push({ t: allSame ? 'More, smaller parts — but the point does not move. These are equivalent fractions.' : 'Equal fractions land on one spot; these do not all land together.', at: F.length });
  return { mode: 'equiv', rows, base: [], steps, lines, answer, allSame, groups: groups.length, summary: say, startMsg: `Where do ${F.map(f => f.text).join(', ')} land?` };
}
function gcdN(a, b) { while (b) [a, b] = [b, a % b]; return a; }

/* ---------- decimals by zooming in ---------- */
const PLACE = ['tenths', 'hundredths', 'thousandths'];
const decTxt = (q, places) => { // exact decimal text with at least `places` digits after the point
  const t = decimal(q).text, [ip, fp = ''] = t.split('.');
  return places ? `${ip}.${fp.padEnd(places, '0')}` : ip;
};
export function planZoom(raw) {
  const X = parseTyped(raw, { maxDen: 12, maxPlaces: 3, maxAbs: 10 });
  if (X.q.sign() < 0) throw new Error('Use a number from 0 to 10. (For a negative number the minus sign just goes in front: −5/2 = −2.5.)');
  const x = X.q, dec = decimal(x), rows = [], steps = [], lines = [];
  if (isInt(x)) {
    const ticks = Array.from({ length: 11 }, (_, j) => ({ x: N(x) + j / 10, text: j === 0 ? dec.text : j === 10 ? String(N(x) + 1) : String(j), small: j > 0 && j < 10 }));
    return { mode: 'zoom', rows: [{ lo: N(x), hi: N(x) + 1, name: PLACE[0], ticks }], base: [], answer: `${X.text} = ${dec.text}`, ends: true, repeat: '', digits: '', x,
      steps: [{ say: `${X.text} is a whole number: it sits on a tick, no digits after the point.`, prims: [{ k: 'row', r: 0 }, { k: 'dot', r: 0, x: N(x), c: 'hop', label: X.text, lpos: 'up' }] }],
      lines: [{ t: `${X.text} = ${dec.text}`, at: 0 }], summary: `${X.text} is a whole number.`, startMsg: `Which decimal is ${X.text}?` };
  }
  let lo = floorQ(x), w = Q.int(1), landed = false, digits = '';
  for (let k = 0; k < 3 && !landed; k++) {
    const tenth = w.div(Q.int(10)), off = x.sub(lo).div(tenth), d = Number(floorQ(off).n);
    landed = isInt(off);
    const hiQ = lo.add(w);
    const ticks = [];
    for (let j = 0; j <= 10; j++) ticks.push({ x: N(lo.add(tenth.mul(Q.int(j)))), text: j === 0 ? decTxt(lo, k) : j === 10 ? decTxt(hiQ, k) : String(j), small: j > 0 && j < 10 });
    rows.push({ lo: N(lo), hi: N(hiQ), name: PLACE[k], ticks, arrows: false });
    const a = lo.add(tenth.mul(Q.int(d))), b = a.add(tenth);
    const prims = [{ k: 'row', r: k }];
    if (k > 0) prims.push({ k: 'zoom', r1: k - 1, x1: N(lo), x2: N(hiQ), r2: k });
    let say;
    if (landed) {
      say = X.kind === 'dec' ? `${X.text} lands exactly on a tick: the decimal ends here` : `${X.text} lands exactly on a tick: ${X.text} = ${dec.text}`;
      lines.push({ t: `lands on ${decTxt(a, k + 1)} → ${X.text} = ${dec.text}`, at: k });
    } else {
      prims.push({ k: 'shade', r: k, x1: N(a), x2: N(b), c: 'amber' });
      say = `${X.text} is between ${decTxt(a, k + 1)} and ${decTxt(b, k + 1)} → the ${['1st', '2nd', '3rd'][k]} digit after the point is ${d}`;
      lines.push({ t: `between ${decTxt(a, k + 1)} and ${decTxt(b, k + 1)} → digit ${d}`, at: k });
    }
    digits += String(d);
    prims.push({ k: 'dot', r: k, x: N(x), c: 'hop', label: X.text, lpos: 'up' });
    steps.push({ say, prims });
    if (!landed) { lo = a; w = tenth; }
  }
  let summary, answer;
  if (landed) { answer = X.kind === 'dec' ? `${X.text} = ${digits.split('').map((g, i) => `${g} ${PLACE[i]}`).join(' + ')}` : `${X.text} = ${dec.text}`; summary = `${X.kind === 'dec' ? X.text : answer}: the decimal ends.`; }
  else if (!dec.exact) {
    answer = `${X.text} = ${dec.text}`;
    const sayEnd = `Still between two ticks: it never lands. ${answer} (the ${dec.repeat} repeats forever)`;
    steps.push({ say: sayEnd, prims: [{ k: 'note', r: rows.length - 1, text: '… zoom again: same picture, forever', c: 'amber' }] });
    lines.push({ t: `never lands on a tick → the ${dec.repeat} repeats forever`, at: steps.length - 1 });
    summary = sayEnd;
  } else { // ends, but after more than 3 digits (not reachable with bottoms ≤ 12 and ≤ 3 decimals; kept for safety)
    answer = `${X.text} = ${dec.text}`; summary = answer;
  }
  return { mode: 'zoom', rows, base: [], steps, lines, answer, ends: dec.exact, repeat: dec.repeat, digits, x, summary,
    startMsg: `Which decimal is ${X.text}? Zoom in, one digit at a time.` };
}

/* ---------- mean absolute error: one row per example ---------- */
export function planMae(predRaw, trueRaw) {
  const P = splitList(predRaw), T = splitList(trueRaw);
  if (!P.length || !T.length) throw new Error('Type at least one number in each box.');
  if (P.length !== T.length) throw new Error(`Give as many true values as predictions (now ${P.length} and ${T.length}).`);
  if (P.length > 6) throw new Error('Use at most 6 examples.');
  const p = P.map(s => parseTyped(s, { maxDen: 12, maxPlaces: 2, maxAbs: 20 })), t = T.map(s => parseTyped(s, { maxDen: 12, maxPlaces: 2, maxAbs: 20 }));
  const n = p.length, all = [...p, ...t].map(x => x.q);
  const lo = floorQ(minQ(...all)), hi0 = ceilQ(maxQ(...all)), hi = hi0.sub(lo).isZero() ? hi0.add(Q.int(1)) : hi0;
  const dists = p.map((x, i) => x.q.sub(t[i].q).abs());
  const total = dists.reduce((s, d) => s.add(d), Q.int(0)), mean = total.div(Q.int(n));
  const rows = p.map((x, i) => ({ lo: N(lo), hi: N(hi), name: `${i + 1}: pred ${x.text}, true ${t[i].text}`, arrows: false }));
  const totHi = Math.max(1, Math.ceil(N(total)));
  rows.push({ lo: 0, hi: totHi, name: 'all distances end to end', arrows: false });
  const steps = [], lines = [];
  p.forEach((x, i) => {
    const diff = x.q.sub(t[i].q);
    const say = `Example ${i + 1}: |${x.text} − ${par(t[i].text)}| = |${show(diff)}| = ${show(dists[i])}`;
    steps.push({ say, prims: [{ k: 'row', r: i }, { k: 'dot', r: i, x: N(t[i].q), c: 'land', ring: true }, { k: 'dot', r: i, x: N(x.q), c: 'hop' },
      { k: 'brace', r: i, x1: N(x.q), x2: N(t[i].q), c: 'amber', label: show(dists[i]) }] });
    lines.push({ t: `|${x.text} − ${par(t[i].text)}| = ${show(dists[i])}`, at: i });
  });
  const C = ['hop', 'amber'];
  let acc = Q.int(0);
  const segs = dists.map((d, i) => { const s = { k: 'shade', r: n, x1: N(acc), x2: N(acc.add(d)), c: C[i % 2] }; acc = acc.add(d); return s; });
  const sumTxt = `${dists.map(show).join(' + ')} = ${show(total)}`;
  steps.push({ say: `Lay the ${n} distances end to end: ${sumTxt}`, prims: [{ k: 'row', r: n }, ...segs, { k: 'dot', r: n, x: N(total), c: 'text', label: `total ${show(total)}`, lpos: 'up' }] });
  lines.push({ t: `total: ${sumTxt}`, at: n });
  const approx = decimal(mean).exact ? '' : ` ≈ ${N(mean).toFixed(3)}`;
  const meanTxt = `${show(total)} ÷ ${n} = ${show(mean)}${approx}`;
  steps.push({ say: `Share the total over ${n} examples: ${meanTxt}`, prims: [{ k: 'brace', r: n, x1: 0, x2: N(mean), c: 'land', label: `mean ${show(mean)}` }, { k: 'dot', r: n, x: N(mean), c: 'land' }] });
  lines.push({ t: `mean: ${meanTxt}`, at: n + 1 });
  return { mode: 'mae', rows, base: [], steps, lines, answer: `mean absolute error = ${show(mean)}${approx}`, dists, total, mean,
    summary: `mean absolute error = ${meanTxt}`, startMsg: `${n} predictions and their true values.` };
}
