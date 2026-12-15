// Node check: the widgets' maths libs give the same known results as reference/lab.
// Run: node dev/check-widgets-math.mjs
import { parseGraphItem, analyzeLines, substPair } from '../js/widgets/lib/linsys.js';
import { parseMatrix, gaussJordan, interpret, detSteps, inverseOf, varNames, runCalc } from '../js/widgets/lib/elim.js';
import { eig2, vecEval } from '../js/widgets/lib/vecmath.js';
import { tokenize, parseTokens, NonLinearError, linEval } from '../js/widgets/lib/parse.js';
import { num } from '../js/widgets/lib/format.js';
import { VFUNCS } from '../js/widgets/lib/vecmath.js';
import { PALETTES, PLOT_PALETTES } from '../js/widgets/lib/theme.js';
import { COLORS } from '../js/widgets/lib/format.js';
import { planAddSub, planMul, planDiv, planFrac, planFracAdd, decimal, mixed } from '../js/widgets/lib/numops.js';

let pass = 0, fail = 0;
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function check(name, ok, got) {
  if (ok) { pass++; console.log(`PASS  ${name}  →  ${got}`); }
  else { fail++; console.log(`FAIL  ${name}  →  got ${got}`); }
}
const lines = texts => texts.map(parseGraphItem);

// 1. x + y = 5, x − y = 10 → (7.5, −2.5)
{
  const L = lines(['x + y = 5', 'x - y = 10']);
  const r = analyzeLines(L);
  check('x+y=5 & x−y=10 → (7.5, −2.5)', r.kind === 'unique' && close(r.x, 7.5) && close(r.y, -2.5), `${r.kind} (${num(r.x)}, ${num(r.y)})`);
}
// 2. board substitution system → (3, 2)
function subst(texts) {
  const S = lines(texts);
  const dens = new Map();
  for (const it of S) { if (it.kind !== 'subst') throw new Error(`${it.kind} is not subst`); for (const [k, v] of it.dens) if (!dens.has(k)) dens.set(k, v); }
  return substPair(S, dens);
}
{
  const r = subst(['10/(x+y) + 2/(x-y) = 4', '15/(x+y) - 5/(x-y) = -2']);
  check('10/(x+y)+2/(x−y)=4 & 15/(x+y)−5/(x−y)=−2 → (3, 2)', r.status === 'ok' && close(r.x, 3) && close(r.y, 2), `${r.status} u=${num(r.U)} v=${num(r.V)} (${num(r.x)}, ${num(r.y)})`);
}
// 3. 2/x + 3/y = 13, 5/x − 4/y = −2 → (1/2, 1/3)
{
  const r = subst(['2/x + 3/y = 13', '5/x - 4/y = -2']);
  check('2/x+3/y=13 & 5/x−4/y=−2 → (1/2, 1/3)', r.status === 'ok' && close(r.x, 1 / 2) && close(r.y, 1 / 3), `${r.status} (${num(r.x)}, ${num(r.y)})`);
}
// 4. 3×3 Gauss–Jordan → (2, 3, −1), exact fractions
{
  const { M, aug } = parseMatrix('2 1 -1 | 8\n-3 -1 2 | -11\n-2 1 2 | -3');
  const { R, piv, rank } = gaussJordan(M, aug);
  const res = interpret(R, aug, piv, rank, varNames(aug));
  const v = (res.values || []).map(q => q.toString());
  check('3×3 system → (2, 3, −1)', res.kind === 'unique' && v.join(',') === '2,3,−1', `${res.kind} (${v.join(', ')})`);
}
// 5. det [2 0 1; 1 3 2; 1 1 2] = 6
{
  const { M } = parseMatrix('2 0 1\n1 3 2\n1 1 2');
  const d = detSteps(M).det.toString();
  check('det [2 0 1; 1 3 2; 1 1 2] = 6', d === '6', d);
}
// 6. inverse of [4 7; 2 6] = [3/5 −7/10; −1/5 2/5]
{
  const { M } = parseMatrix('4 7\n2 6');
  const { inv } = inverseOf(M);
  const s = inv.map(r => r.map(q => q.toString()).join(' ')).join('; ');
  check('inverse [4 7; 2 6] = [3/5 −7/10; −1/5 2/5]', s === '3/5 −7/10; −1/5 2/5', `[${s}]`);
}
// 7. eigenvalues of [2 1; 1 2] = 3, 1
{
  const E = eig2([2, 1, 1, 2]);
  check('eigenvalues [2 1; 1 2] = 3, 1', !E.complex && close(E.l1, 3) && close(E.l2, 1), `${num(E.l1)}, ${num(E.l2)}`);
}
// 8. least squares for x+y=5, x−y=10, x+y=8 → (8.25, −1.75)
{
  const r = analyzeLines(lines(['x + y = 5', 'x - y = 10', 'x + y = 8']));
  check('least squares x+y=5, x−y=10, x+y=8 → (8.25, −1.75)', r.kind === 'lstsq' && close(r.x, 8.25) && close(r.y, -1.75), `${r.kind} (${num(r.x)}, ${num(r.y)}) ‖Ax̂−b‖=${num(r.res)}`);
}
// extra sanity: parser + messages
{
  let msg = '';
  try { linEval(parseTokens(tokenize('1/(x+y)'))); } catch (e) { msg = e instanceof NonLinearError ? e.message : 'wrong error type'; }
  check('1/(x+y) raises NonLinearError (English)', /denominator/.test(msg), msg);
  const it = parseGraphItem('x^2 + y^2 = 25');
  check('x² + y² = 25 → curve', it.kind === 'curve' && close(it.lhsF(3, 4), 25), it.kind);
  const one = parseGraphItem('2/(x+y) = 1');
  check('2/(x+y) = 1 → line x + y = 2', one.kind === 'line' && close(one.c / one.a, 2) && close(one.b / one.a, 1), `${one.kind} ${num(one.a)}x + ${num(one.b)}y = ${num(one.c)}`);
  const ine = parseGraphItem('x + 2y <= 8');
  check('x + 2y ≤ 8 → ineq', ine.kind === 'ineq' && ine.op === '<=', `${ine.kind} ${ine.op}`);
  const env = new Map([['u', [3, 1]], ['v', [1, 2]]]);
  const pv = vecEval(parseTokens(tokenize('proj(u, v)', VFUNCS)), env);
  check('proj((3,1), (1,2)) = (1, 2)', close(pv[0], 1) && close(pv[1], 2), `(${num(pv[0])}, ${num(pv[1])})`);
  const h = runCalc('solve', '1 1 | 5\n2 2 | 12', '');
  check('1 1|5, 2 2|12 → no solution', /No solution/.test(h), (h.match(/No solution[^\n<]*/) || ['?'])[0]);
}

// numops.js: number-line hop plans for lesson 1.1 (exact fractions, every example number from the lesson text)
{
  const hopsOk = (p, list) => p.hops.map(h => `${h.from}>${h.to}`).join(' ') === list;
  const as = (a, op, b) => planAddSub(a, op, b);
  let p = as(-3, '+', 5);
  check('−3 + 5 = 2: 5 steps right', p.result.toString() === '2' && p.steps.toString() === '5' && p.dir === 'right' && p.hops.length === 5
    && hopsOk(p, '−3>−2 −2>−1 −1>0 0>1 1>2'), `${p.result} | ${p.summary}`);
  p = as(2, '-', 6);
  check('2 − 6 = −4: 6 steps left', p.result.toString() === '−4' && p.steps.toString() === '6' && p.dir === 'left' && p.hops.length === 6, `${p.result} | ${p.summary}`);
  p = as(5, '+', -2);
  check('5 + (−2) = 3: 2 steps left', p.result.toString() === '3' && p.dir === 'left' && p.hops.length === 2 && /adding −2 = subtracting 2/.test(p.rule), `${p.result} | ${p.rule}`);
  p = as(5, '-', -2);
  check('5 − (−2) = 7: 2 steps right', p.result.toString() === '7' && p.dir === 'right' && p.hops.length === 2 && /subtracting −2 = adding 2: move 2 steps right/.test(p.rule), `${p.result} | ${p.rule}`);
  p = as('1', '+', '2.5');
  check('1 + 2.5 = 3.5: 2 whole steps + half a step', p.result.toString() === '7/2' && p.hops.length === 3 && p.hops[2].kind === 'part' && p.hops[2].label === '1/2' && p.summary === '2.5 steps right → lands on 3.5', `${p.summary}`);
  p = as(4, '+', 0);
  check('4 + 0 = 4: no hops', p.result.toString() === '4' && p.hops.length === 0 && p.dir === 'nowhere', `${p.summary}`);

  p = planMul(-3, -4);
  check('(−3)·(−4) = 12: 4 jumps to −12, then mirror', p.result.toString() === '12' && p.reach.toString() === '−12' && p.mirrored && p.hops.length === 5 && p.hops[4].kind === 'mirror'
    && hopsOk(p, '0>−3 −3>−6 −6>−9 −9>−12 −12>12'), `${p.result} | ${p.summary}`);
  p = planMul(-3, 4);
  check('(−3)·4 = −12: 4 jumps, no mirror', p.result.toString() === '−12' && !p.mirrored && p.hops.length === 4 && /Different signs/.test(p.lines.join(' ')), `${p.result} | ${p.summary}`);
  p = planMul(3, -4);
  check('3·(−4) = −12: mirror from 12', p.result.toString() === '−12' && p.reach.toString() === '12' && p.mirrored, `${p.result} | ${p.summary}`);
  let msg = ''; try { planMul(3, 1.5); } catch (e) { msg = e.message; }
  check('3·1.5 is refused (n must be whole)', /whole number/.test(msg), msg);

  p = planDiv(-12, -3);
  check('(−12) ÷ (−3) = 4: 4 jumps left', p.result.toString() === '4' && p.count.toString() === '4' && p.hops.length === 4 && p.hops[0].to.toString() === '−3' && /Same signs/.test(p.lines.join(' ')), `${p.result} | ${p.summary}`);
  p = planDiv(12, -3);
  check('12 ÷ (−3) = −4: 4 jumps right, sign flips', p.result.toString() === '−4' && p.count.toString() === '4' && p.hops[3].to.toString() === '12', `${p.result} | ${p.summary}`);
  p = planDiv(12, 3);
  check('12 ÷ 3 = 4', p.result.toString() === '4' && p.hops.length === 4, `${p.result}`);
  p = planDiv(7, 2);
  check('7 ÷ 2 = 3.5: 3 jumps + half a jump', p.result.toString() === '7/2' && decimal(p.result).text === '3.5' && p.hops.length === 4 && p.hops[3].kind === 'part' && p.hops[3].label === '1/2'
    && p.hops[3].from.toString() === '6' && p.hops[3].to.toString() === '7', `${p.summary} | ${p.lines[1]}`);
  msg = ''; try { planDiv(5, 0); } catch (e) { msg = e.message; }
  check('5 ÷ 0 is refused', /divide by 0/.test(msg), msg);

  p = planFrac(3, 4);
  check('3/4 = 0.75: 3 parts of 1/4 right', p.decimal.text === '0.75' && p.result.toString() === '3/4' && p.hops.length === 3 && p.dir === 'right' && p.hops[2].to.toString() === '3/4', `${p.expr} | ${p.summary}`);
  p = planFrac(-5, 2);
  check('−5/2 = −2.5: 5 parts of 1/2 left', p.decimal.text === '−2.5' && p.hops.length === 5 && p.dir === 'left' && p.mixed === '−2 1/2', `${p.expr} | ${p.mixed}`);
  p = planFrac(7, 4);
  check('7/4 = 1 3/4 = 1.75', p.mixed === '1 3/4' && p.decimal.text === '1.75', `${p.mixed} = ${p.decimal.text}`);
  p = planFrac(1, 3);
  check('1/3 = 0.333… (repeating 3)', p.decimal.text === '0.333…' && !p.decimal.exact && p.decimal.repeat === '3', `${p.decimal.text} repeat ${p.decimal.repeat}`);
  msg = ''; try { planFrac(1, 13); } catch (e) { msg = e.message; }
  check('1/13 is refused (bottom 1..12)', /between 1 and 12/.test(msg), msg);
  check('decimal(1/7) = 0.142857…, mixed(−7/4) = −1 3/4', decimal('1/7').text === '0.142857…' && decimal('1/7').repeat === '142857' && mixed('-7/4') === '−1 3/4', `${decimal('1/7').text}, ${mixed('-7/4')}`);

  p = planFracAdd('1/2', '+', '1/3');
  const L = p.lines.join(' | ');
  check('1/2 + 1/3 = 5/6 via LCM 6: 3/6 + 2/6', p.result.toString() === '5/6' && p.lcm === 6 && p.hops.length === 2 && p.first.toString() === '1/2'
    && L.includes('LCM(2, 3) = 6') && L.includes('1/2 = 3/6') && L.includes('1/3 = 2/6') && L.includes('3/6 + 2/6 = 5/6'), `${p.expr} | ${p.summary}`);
  p = planFracAdd('1/4', '+', '1/4');
  check('1/4 + 1/4 = 2/4 = 1/2 (simplified)', p.result.toString() === '1/2' && p.simplified && p.lines.join(' | ').includes('2/4 = 1/2'), `${p.lines.filter(l => l.includes('÷')).join('')}`);
  p = planFracAdd('1/2', '-', '3/4');
  check('1/2 − 3/4 = −1/4: hop right, then left', p.result.toString() === '−1/4' && p.hops[1].to.toString() === '−1/4' && p.summary === '2 parts right, then 3 parts left → lands on −1/4', p.summary);
}

// theme.js: the dark palette is exactly the colours the number-line widgets always drew with (dark theme must not
// change), and every light colour used for text has WCAG contrast ≥ 4.5:1 on the white light-theme stage
{
  const D = PALETTES.dark, LEGACY = { axis: '#4b515b', tickMajor: '#5b616b', tickMinor: '#2a2f38', tickZero: '#8a919c', partTick: '#3a404a', tickLabel: '#6b717c',
    zeroLabel: '#e7e9ee', hint: '#5b616b', halo: 'rgba(10,11,13,0.92)', hoverRing: '#fff', text: '#e7e9ee', start: '#e7e9ee', startFill: '#0a0b0d', moving: '#cfd3da',
    land: '#4ade80', bracket: '#4ade80', hop: '#7aa2f7', amber: '#fbbf24', mirror: '#f472b6', shadeHop: 'rgba(122,162,247,0.38)', shadeAmber: 'rgba(251,191,36,0.38)', a: '#7aa2f7', b: '#fbbf24' };
  const diff = Object.keys(LEGACY).filter(k => D[k] !== LEGACY[k]);
  check('dark palette = the old hard-coded colours', !diff.length && Object.keys(D).length === Object.keys(LEGACY).length && Object.keys(PALETTES.light).length === Object.keys(D).length, diff.join(',') || 'identical');
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => ((n >> s) & 255) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = hex => (1.05) / (lum(hex) + 0.05);
  const TEXT = ['tickLabel', 'zeroLabel', 'hint', 'text', 'start', 'land', 'bracket', 'hop', 'amber', 'mirror', 'a', 'b'];
  const r = TEXT.map(k => [k, ratio(PALETTES.light[k])]);
  check('light text colours ≥ 4.5:1 on white', r.every(([, v]) => v >= 4.5), r.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
}

// theme.js PLOT_PALETTES (plot.js grid/axes/tooltips + graph widget): dark = the exact colours plot.js and graph.js
// hard-coded before (and format.js COLORS for lines 1..n); every light text colour ≥ 4.5:1 on white
{
  const D = PLOT_PALETTES.dark, L = PLOT_PALETTES.light, LEGACY = { gridMinor: '#14171c', gridMajor: '#1f232b', axis: '#4b515b', tickLabel: '#6b717c',
    axisName: '#8a919c', halo: 'rgba(10,11,13,0.92)', hollowFill: '#0a0b0d', ring: '#ffffff', guide: '#8a919c', tipBg: 'rgba(17,19,23,0.96)',
    tipBorder: '#2c313a', tipText: '#e7e9ee', tipMuted: '#8a919c', tipDim: '#6b717c', solution: '#ffffff', interWeak: '#9aa1ab', lsq: '#fbbf24',
    feasFill: 'rgba(255,255,255,0.05)', feasStroke: 'rgba(255,255,255,0.5)', iceptAlpha: 0.85 };
  const diff = Object.keys(LEGACY).filter(k => D[k] !== LEGACY[k]);
  const keysOk = Object.keys(D).length === Object.keys(LEGACY).length + 1 && Object.keys(L).join() === Object.keys(D).join();
  check('plot dark palette = the old hard-coded colours', !diff.length && keysOk, diff.join(',') || 'identical');
  check('graph dark line colours = format.js COLORS', D.series.join() === COLORS.join() && L.series.length === D.series.length && L.series.every(h => /^#[0-9a-f]{6}$/.test(h)), `${D.series.length} dark, ${L.series.length} light`);
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => ((n >> s) & 255) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = hex => (1.05) / (lum(hex) + 0.05);
  const TEXT = ['tickLabel', 'axisName', 'guide', 'tipText', 'tipMuted', 'tipDim', 'solution', 'lsq'];
  const r = [...TEXT.map(k => [k, ratio(L[k])]), ...L.series.map((h, i) => [`line${i + 1}`, ratio(h)])];
  check('plot/graph light text colours ≥ 4.5:1 on white', r.every(([, v]) => v >= 4.5) && L.iceptAlpha === 1, r.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
}
// ===== plane-steps (lessons 1.2–1.5): planeops.js step plans, every worked-example number in the four lesson texts =====
// Each expected value below is re-derived by hand from the lesson text (not copied from the widget).
{
  const P = await import('../js/widgets/lib/planeops.js');
  const PP = await import('../js/widgets/lib/plane-palette.js');
  const q = x => x.toString();
  const hops = (p, k) => p.steps.flatMap(s => s.prims).filter(x => x.k === 'hop' && x.c === k).length;
  const lastDot = p => p.steps.flatMap(s => s.prims).filter(x => x.k === 'dot').pop();
  // 1.2 points: (3, 2) is 3 right then 2 up, quadrant I; (−2, 4) 2 left then 4 up, II; C, D from the quadrant table
  let p = P.planPoint('(3, 2)');
  check('1.2 (3, 2): 3 steps right, 2 up → quadrant I', hops(p, 'hop') === 3 && hops(p, 'amber') === 2 && p.quadrant === 1 && lastDot(p).p.join() === '3,2'
    && p.steps[2].prims[0].b.join() === '3,0', p.summary);
  p = P.planPoint('(−2, 4)');
  check('1.2 (−2, 4): 2 steps left, 4 up → quadrant II', hops(p, 'hop') === 2 && hops(p, 'amber') === 4 && p.quadrant === 2 && p.steps[0].prims[0].b.join() === '-1,0', p.summary);
  const quads = ['(-3, -1)', '(2, -3)', '(-3, -4)'].map(s => P.planPoint(s).quadrant).join();
  check('1.2 C(−3, −1) III, D(2, −3) IV, quiz (−3, −4) III', quads === '3,4,3', quads);
  check('1.2 (0, −4) and (5, 0) lie on an axis (no quadrant)', P.planPoint('(0, -4)').quadrant === 0 && P.planPoint('(5, 0)').quadrant === 0 && /on the y-axis/.test(P.planPoint('(0, -4)').lines.map(l => l.t).join()), P.planPoint('(0,-4)').answer);
  check('1.2 quiz (−2, 5): 2 left, then 5 up', P.planPoint('(-2, 5)').summary === '2 steps left, 5 steps up → lands on (−2, 5)', P.planPoint('(-2, 5)').summary);
  // 1.2 distance A(1, 1) → B(4, 5): across 3, up 4, corner (4, 1), d² = 9 + 16 = 25, d = 5
  p = P.planDistance('(1, 1)', '(4, 5)');
  const corner = p.steps.flatMap(s => s.prims).find(x => x.k === 'right');
  check('1.2 distance (1, 1)→(4, 5) = 5 (3 across, 4 up, corner (4, 1))', q(p.across) === '3' && q(p.up) === '4' && q(p.d2) === '25' && p.d.exact && q(p.d.exact) === '5'
    && hops(p, 'hop') === 3 && hops(p, 'amber') === 4 && corner.p.join() === '4,1' && p.lines.some(l => l.t === 'd² = across² + up² = 3² + 4² = 9 + 16 = 25'), p.answer);
  p = P.planDistance('(2, 1)', '(2, 7)');
  check('1.2 quiz distance (2, 1)→(2, 7) = 6 (√36, not 36)', q(p.across) === '0' && q(p.d2) === '36' && q(p.d.exact) === '6', p.answer);
  p = P.planDistance('(-2, 3)', '(-2, -1)');
  check('1.2 code: distance((−2, 3), (−2, −1)) = 4 (straight down)', q(p.d.exact) === '4' && q(p.up) === '−4', p.answer);
  p = P.planDistance('(0, 0)', '(1, 1)');
  check('1.2 code: distance((0, 0), (1, 1)) = √2 ≈ 1.414', !p.d.exact && p.d.text === '√2' && p.answer === 'd = √2 ≈ 1.414' && close(p.d.approx, Math.SQRT2), p.answer);
  p = P.planDistance('(0, 0)', '(2, 3)');
  check('√13 stays exact: d = √13 ≈ 3.606 (practice hint "sqrt(13)")', p.answer === 'd = √13 ≈ 3.606' && q(p.d2) === '13', p.answer);
  const s8 = P.sqrtQ(8), s134 = P.sqrtQ('13/4'), s254 = P.sqrtQ('25/4');
  check('sqrtQ: √8 = 2√2, √(13/4) = √13/2, √(25/4) = 5/2', s8.text === '2√2' && s134.text === '√13/2' && q(s254.exact) === '5/2', `${s8.text}, ${s134.text}, ${s254.text}`);
  // 1.2 midpoint (1, 2), (5, 8) → (3, 5); quiz (−4, 0), (4, 0) → (0, 0)
  p = P.planMidpoint('(1, 2)', '(5, 8)');
  check('1.2 midpoint (1, 2), (5, 8) = (3, 5): half of 4 across, half of 6 up', q(p.mx) === '3' && q(p.my) === '5' && p.lines.some(l => l.t.includes('(1 + 5)/2 = 3')) && p.lines.some(l => l.t.includes('(2 + 8)/2 = 5')), p.answer);
  p = P.planMidpoint('(-4, 0)', '(4, 0)');
  check('1.2 quiz midpoint (−4, 0), (4, 0) = (0, 0)', q(p.mx) === '0' && q(p.my) === '0', p.answer);
  check('midpoint with fractions: (1, 1), (2, 4) → (1.5, 2.5)', P.planMidpoint('(1, 1)', '(2, 4)').answer === 'M = (1.5, 2.5)', P.planMidpoint('(1, 1)', '(2, 4)').answer);

  // 1.3 function machine: taxi f(x) = 2x + 3 → f(5) = 13, f(−4) = −5 (multiply first, then add)
  p = P.planMachine('2x + 3', '5, -4');
  const ops = r => P.machineOps(P.parseRule(r[0]), r[1]).ops.map(o => o.t).join(' | ');
  check('1.3 f(x) = 2x + 3: f(5) = 13, f(−4) = −5', p.rows.map(r => `${r.x}:${r.y}`).join() === '5:13,−4:−5' && ops(['2x + 3', 5]) === '2·5 = 10 | 10 + 3 = 13' && ops(['2x+3', -4]) === '2·(−4) = −8 | −8 + 3 = −5', p.answer);
  check('1.3 g(x) = x² + 1: g(−3) = 10, power first: (−3)² = 9', ops(['x^2 + 1', -3]) === '(−3)² = 9 | 9 + 1 = 10' && q(P.evalRule(P.parseRule('x² + 1'), -3)) === '10', ops(['x^2 + 1', -3]));
  p = P.planMachine('x^2', '-2, -1, 0, 1, 2');
  check('1.3 table of x²: (−2, 4) (−1, 1) (0, 0) (1, 1) (2, 4), then the curve', p.rows.map(r => `(${r.x}, ${r.y})`).join(' ') === '(−2, 4) (−1, 1) (0, 0) (1, 1) (2, 4)'
    && p.steps[p.steps.length - 1].prims[0].k === 'curve' && p.rows.every((r, i) => i === 0 || r.at > p.rows[i - 1].at), p.answer);
  check('1.3 (3, 9) is on y = x² (the caption\'s extra point)', q(P.evalRule(P.parseRule('x^2'), 3)) === '9', 'f(3) = 9');
  const t21 = [0, 1, 2, 3].map(x => q(P.evalRule(P.parseRule('2x + 1'), x))).join();
  check('1.3 f(x) = 2x + 1 at 0, 1, 2, 3 → 1, 3, 5, 7 (equal steps of 2)', t21 === '1,3,5,7', t21);
  check('1.3 quiz f(x) = x² − 1: f(−3) = 8 (not −10)', ops(['x^2 - 1', -3]) === '(−3)² = 9 | 9 − 1 = 8', ops(['x^2 - 1', -3]));
  const t25 = [0, 1, 2, 3].map(x => q(P.evalRule(P.parseRule('-2x + 5'), x))).join();
  check('1.3 quiz 5, 3, 1, −1 is f(x) = −2x + 5', t25 === '5,3,1,−1', t25);
  check('1.3 code f(x) = 3x − 2: f(0) = −2, f(−1) = −5, f(4) = 10', [0, -1, 4].map(x => q(P.evalRule(P.parseRule('3x - 2'), x))).join() === '−2,−5,10', 'ok');
  // 1.3 going backwards: 3x − 2 = 13 → 3x = 15 → x = 5
  p = P.planUndo('3x - 2', '13');
  check('1.3 backwards: 3x − 2 = 13 → 3x = 15 → x = 5, check f(5) = 13', q(p.x) === '5' && p.lines.some(l => l.t === '3x − 2 = 13 → 3x = 15') && p.lines.some(l => l.t === 'Check: f(5) = 3·5 − 2 = 13 ✓'), p.answer);
  let msg = ''; try { P.planUndo('x^2', '4'); } catch (e) { msg = e.message; }
  check('backwards is refused for x² (not a straight line)', /straight-line/.test(msg), msg);

  // 1.4 table of y = 2x + 1 and the slope example (1, 3) → (3, 7): run 2, rise 4, slope 2
  p = P.planLine('2', '1');
  check('1.4 y = 2x + 1: (0, 1) then 1 right 2 up → (1, 3), (2, 5), (3, 7); back to (−1, −1)', p.points.map(([x, y]) => `(${x}, ${y})`).join(' ') === '(−1, −1) (0, 1) (1, 3) (2, 5) (3, 7)'
    && p.answer === 'y = 2x + 1', p.points.map(([x, y]) => `(${x}, ${y})`).join(' '));
  p = P.planSlope('(1, 3)', '(3, 7)');
  check('1.4 slope (1, 3)→(3, 7): run 2, rise 4, 4/2 = 2; small stairs 1 right 2 up', q(p.run) === '2' && q(p.rise) === '4' && q(p.slope) === '2' && hops(p, 'hop') === 2 && hops(p, 'amber') === 4
    && p.lines.some(l => l.t.startsWith('Same slope in small stairs: 1 right, 2 up')), p.answer);
  p = P.planSlope('(0, 2)', '(4, 0)');
  check('1.4 quiz (0, 2)→(4, 0): slope −2/4 = −1/2 (2 right, 1 down)', q(p.slope) === '−1/2' && p.lines.some(l => l.t.includes('2 right, 1 down')), p.answer);
  p = P.planSlope('(1, 4)', '(5, 4)');
  check('1.4 flat line (y = 4): slope 0', q(p.slope) === '0' && /flat/.test(p.lines.map(l => l.t).join()), p.answer);
  p = P.planSlope('(2, 1)', '(2, 5)');
  check('vertical line: run 0 → no slope (no division by 0)', p.slope === null && p.answer === 'no slope (vertical line)', p.answer);
  p = P.planLine('-3', '5');
  check('1.4 y = −3x + 5: start (0, 5), 1 right 3 down → (1, 2)', p.points[2].map(q).join() === '1,2' && p.points[1].map(q).join() === '0,5' && p.answer === 'y = −3x + 5', p.answer);
  p = P.planLine('-2/3', '4');
  check('1.4 y = −(2/3)x + 4: 3 right, 2 down → (3, 2), (6, 0)', p.points.slice(2).map(([x, y]) => `(${x}, ${y})`).join(' ') === '(3, 2) (6, 0)' && p.answer === 'y = −(2/3)x + 4', p.answer);
  // 1.4 intercepts of 2x + 3y = 12: (6, 0) and (0, 4); slope −2/3; point checks (3, 2) yes, (1, 3) no (11)
  p = P.planIntercepts('2x + 3y = 12');
  check('1.4 2x + 3y = 12: x-intercept (6, 0), y-intercept (0, 4), slope −2/3', q(p.xInt) === '6' && q(p.yInt) === '4' && q(p.slope) === '−2/3'
    && p.lines.some(l => l.t === 'Solve for y: 3y = 12 − 2x → y = −(2/3)x + 4, slope −2/3.'), p.answer);
  const L = P.parseLinear('2x + 3y = 12'), on = (x, y) => q(L.a.mul(P.parsePair(`(${x}, ${y})`)[0]).add(L.b.mul(P.parsePair(`(${x}, ${y})`)[1])));
  check('1.4 (3, 2) is on 2x + 3y = 12 (12); (1, 3) is not (11)', on(3, 2) === '12' && on(1, 3) === '11', `${on(3, 2)}, ${on(1, 3)}`);
  const L8 = P.parseLinear('x + 2y = 8'), on8 = ['(3, 2)', '(2, 3)', '(4, 3)', '(8, 1)'].map(s => { const [x, y] = P.parsePair(s); return q(L8.a.mul(x).add(L8.b.mul(y))); }).join();
  check('1.4 quiz x + 2y = 8: only (2, 3) gives 8 (7, 8, 10, 10)', on8 === '7,8,10,10', on8);
  p = P.planIntercepts('x + 2y = 8');
  check('caption: x + 2y = 8 meets the axes at (8, 0) and (0, 4)', q(p.xInt) === '8' && q(p.yInt) === '4', p.answer);
  check('1.4 code: line through (0, 4) and (2, 0) is y = −2x + 4', q(P.planSlope('(0, 4)', '(2, 0)').slope) === '−2' && P.planLine('-2', '4').points[2].map(q).join() === '1,2', P.planLine('-2', '4').answer);
  p = P.planIntercepts('x - y = 0');
  check('c = 0: both intercepts (0, 0), a second point is added', q(p.xInt) === '0' && q(p.yInt) === '0' && p.steps.length === 4, p.lines.map(l => l.t).slice(3, 4).join());

  // 1.5 substitution: y = 2x − 1 and x + y = 8 → x + (2x − 1) = 8 → 3x − 1 = 8 → 3x = 9 → x = 3, y = 5
  p = P.planSubst('y = 2x - 1', 'x + y = 8');
  const T = p.lines.map(l => l.t);
  check('1.5 substitution → (3, 5) with the lesson\'s steps', q(p.x) === '3' && q(p.y) === '5' && T.includes('Substitute: x + (2x − 1) = 8') && T.includes('Collect: 3x − 1 = 8') && T.includes('3x = 9')
    && T.includes('y = 2·3 − 1 = 5') && T.some(t => t.startsWith('Check: 5 = 2·3 − 1 ✓ and 3 + 5 = 8 ✓')), p.answer);
  p = P.planSubst('2x + y = 7', '3x + 2y = 12');
  check('1.5 rearrange 2x + y = 7 → y = 7 − 2x; with 3x + 2y = 12 → (2, 3)', q(p.x) === '2' && q(p.y) === '3' && p.lines.some(l => l.t === 'Rearrange equation 1: y = −2x + 7'), p.answer);
  p = P.planSubst('x + y = 5', 'x - y = 1');
  check('1.5 apples x + y = 5, x − y = 1 → (3, 2)', q(p.x) === '3' && q(p.y) === '2', p.answer);
  check('1.5 x − y = 3 moves the crossing to (4, 1)', P.planSubst('x + y = 5', 'x - y = 3').answer === '(x, y) = (4, 1)', P.planSubst('x + y = 5', 'x - y = 3').answer);
  check('1.5 x + y = 5 with x + y = 8: no solution; with 2x + 2y = 10: infinitely many', P.planSubst('x + y = 5', 'x + y = 8').kind === 'none' && P.planSubst('x + y = 5', '2x + 2y = 10').kind === 'infinite', 'none / infinite');
  check('1.5 elimination examples by substitution: (4, 2) and the AI fit w = 2, b = 1', P.planSubst('x - 2y = 0', '3x + 2y = 16').answer === '(x, y) = (4, 2)'
    && P.planSubst('y + x = 3', 'y + 2x = 5').answer === '(x, y) = (2, 1)', 'x↔w, y↔b');

  // bad input gives friendly messages, not crashes
  const bad = [() => P.planPoint('(3 2'), () => P.planPoint('(30, 1)'), () => P.planDistance('(1, 1)', '(1, 1)'), () => P.planMachine('2(x + 3)', '1'),
    () => P.planMachine('x^2', 'a'), () => P.planLine('abc', '1'), () => P.planIntercepts('x^2 + y = 3'), () => P.planSubst('x = 3', 'x + y = 1')];
  const msgs = bad.map(f => { try { f(); return 'NO ERROR'; } catch (e) { return e.message; } });
  check('8 bad inputs → 8 friendly error messages', msgs.every(m => m !== 'NO ERROR' && m.length > 15 && !/undefined|NaN|TypeError|Cannot read/.test(m)), msgs.join(' | '));

  // plane palette: same rules as theme.js (dark = graph widget colours, light text ≥ 4.5:1 on white)
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => ((n >> s) & 255) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
  const r = ['axisName', 'muted', 'line1', 'line2', 'tableHead'].map(k => [k, 1.05 / (lum(PP.PLANE_PALETTES.light[k]) + 0.05)]);
  const D = PP.PLANE_PALETTES.dark;
  check('plane palette: dark = graph colours, light text ≥ 4.5:1', D.gridMinor === '#14171c' && D.gridMajor === '#1f232b' && D.line1 === '#a78bfa' && D.line2 === '#f472b6'
    && Object.keys(PP.PLANE_PALETTES.light).join() === Object.keys(D).join() && r.every(([, v]) => v >= 4.5), r.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
}
// ===== end plane-steps =====

// ===== lesson 1.2 visuals: Pythagoras squares, the rearrangement proof, quadrants, pair order (planeops.js) =====
{
  const P = await import('../js/widgets/lib/planeops.js');
  const q = x => P.ptxt(x, x).slice(1).split(',')[0]; // exact text of a Q, like "9", "2.25", "−3"
  const shoelace = pts => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0)) / 2;
  const num0 = t => (t.includes('/') ? Number(t.split('/')[0]) / Number(t.split('/')[1]) : Number(t));
  const inPoly = (pts, [x, y]) => { // even-odd rule (sample points are never on an edge)
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  // exact areas for the named cases
  const cases = [['3', '4', '9', '16', '25', '5'], ['5', '12', '25', '144', '169', '13'], ['1', '1', '1', '1', '2', null], ['1.5', '2', '2.25', '4', '6.25', '2.5'],
    ['0.5', '1.2', '0.25', '1.44', '1.69', '1.3'], ['2', '3', '4', '9', '13', null], ['2/3', '1', '4/9', '1', '13/9', null]];
  for (const [a, b, a2, b2, c2, c] of cases) {
    const r = P.pythagoras(a, b);
    check(`Pythagoras ${a}, ${b}: a² = ${a2}, b² = ${b2}, c² = ${c2}, c = ${c ?? r.c.text}`, q(r.a2) === a2 && q(r.b2) === b2 && q(r.c2) === c2
      && (c ? r.c.exact && q(r.c.exact) === c : !r.c.exact) && close(r.c.approx, Math.hypot(num0(a), num0(b))), `${q(r.c2)}, c ${r.c.text} ≈ ${r.c.approx.toFixed(6)}`);
  }
  const r11 = P.pythagoras('1', '1');
  check('1-1-√2: c = √2 ≈ 1.414 (lesson caption)', r11.c.text === '√2' && r11.c.approx.toFixed(3) === '1.414', r11.c.text);
  check('lesson caption: (0, 0)–(2, 3) is √13 ≈ 3.606', P.pythagoras('2', '3').c.text === '√13' && P.pythagoras('2', '3').c.approx.toFixed(3) === '3.606', P.pythagoras('2', '3').c.approx.toFixed(4));
  // the drawn squares: row strips (shoelace) add up to a², b², c²; the tilted square's area is c²
  for (const [a, b] of [['3', '4'], ['5', '12'], ['1.5', '2'], ['1', '1'], ['6', '8']]) {
    const p = P.planPythagoras(a, b), r = P.pythagoras(a, b);
    const rows = c => p.steps.filter(s => s.dur === 'row').flatMap(s => s.prims).filter(x => x.k === 'poly' && x.c === c).reduce((s, x) => s + shoelace(x.pts), 0);
    const sq = id => shoelace(p.steps.flatMap(s => s.prims).find(x => x.id === id).pts);
    const cWhole = r.c.exact && r.c.exact.d === 1n;
    check(`planPythagoras ${a}, ${b}: rows fill a² and b²${cWhole ? ' and c²' : ''}; squares drawn with areas a², b², c²`,
      close(rows('hop'), r.a2.toNumber()) && close(rows('amber'), r.b2.toNumber()) && (!cWhole || close(rows('land'), r.c2.toNumber()))
      && close(sq('sq-a'), r.a2.toNumber()) && close(sq('sq-b'), r.b2.toNumber()) && close(sq('sq-c'), r.c2.toNumber()) && p.steps.length <= 80,
      `rows ${rows('hop')} + ${rows('amber')}${cWhole ? ` = ${rows('land')}` : ''}, tilted square ${sq('sq-c').toFixed(6)}, ${p.steps.length} steps`);
  }
  check('3-4-5 plan: 3 + 4 + 5 counted rows, ends with c = √25 = 5', P.planPythagoras('3', '4').steps.filter(s => s.dur === 'row').length === 12
    && P.planPythagoras('3', '4').steps.at(-1).say.startsWith('Square root: c² = 25, so c = √25 = 5'), P.planPythagoras('3', '4').answer);
  // the rearrangement: (a + b)² − 4·(ab/2) = c² = a² + b², exactly, for many pairs
  let allEq = true, n = 0;
  for (const a of ['1', '2', '3', '0.5', '1.5', '2/3', '7', '12']) for (const b of ['1', '4', '5', '2.5', '3/4', '12']) {
    const A = P.rearrangeAreas(a, b), r = P.pythagoras(a, b); n++;
    if (q(A.gap) !== q(r.c2) || q(A.a2b2) !== q(r.c2)) allEq = false;
  }
  check(`(a + b)² − 4·(ab/2) = a² + b² = c² exactly for ${n} pairs (integers, decimals, fractions)`, allEq, `${n} pairs`);
  const A34 = P.rearrangeAreas('3', '4');
  check('proof numbers in the lesson: 7 × 7 = 49, triangle 6, 4 × 6 = 24, 49 − 24 = 25 = 9 + 16', q(A34.s) === '7' && q(A34.big) === '49' && q(A34.tri) === '6' && q(A34.four) === '24' && q(A34.gap) === '25' && q(A34.a2b2) === '25', 'ok');
  // geometry of both pictures: every point of the big square is covered exactly once (triangles + empty space)
  for (const [a, b] of [['3', '4'], ['1', '1'], ['1.5', '5'], ['5', '2']]) {
    const p = P.planPyProof(a, b), S = num0(a) + num0(b);
    const prims = p.steps.flatMap(s => s.prims);
    const last = id => prims.filter(x => x.id === id).at(-1), first = id => prims.find(x => x.id === id);
    const pic1 = [1, 2, 3, 4].map(k => first(`t${k}`).pts).concat([first('gap').pts]);
    const sq2 = p.steps.at(-2).prims.filter(x => x.k === 'poly').map(x => x.pts);
    const pic2 = [1, 2, 3, 4].map(k => last(`t${k}`).pts).concat(sq2);
    let bad1 = 0, bad2 = 0, rng = 12345;
    const rand = () => ((rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 0; i < 4000; i++) {
      const pt = [rand() * S, rand() * S];
      if (pic1.filter(poly => inPoly(poly, pt)).length !== 1) bad1++;
      if (pic2.filter(poly => inPoly(poly, pt)).length !== 1) bad2++;
    }
    // each slide is a pure move (same shape, same area); the 'from' offset brings it back to picture 1
    const slidesOK = [1, 3, 4].every(k => { const L = last(`t${k}`), F = first(`t${k}`); return L.from && L.pts.every(([x, y], j) => close(x + L.from[0], F.pts[j][0]) && close(y + L.from[1], F.pts[j][1])); });
    const r = P.pythagoras(a, b);
    check(`planPyProof ${a}, ${b}: both pictures tile the ${S} × ${S} square (4000 samples), slides are moves, empty space c² = a² + b² = ${q(r.c2)}`,
      bad1 === 0 && bad2 === 0 && slidesOK && close(shoelace(first('gap').pts), r.c2.toNumber()) && close(sq2.reduce((s, x) => s + shoelace(x), 0), r.c2.toNumber()),
      `misses ${bad1}/${bad2}, gap ${shoelace(first('gap').pts).toFixed(6)}`);
  }
  check('“only for right triangles”: sides 3, 4, 6 make a triangle (3 + 4 > 6) but 3² + 4² = 25 ≠ 36 = 6²', 3 + 4 > 6 && 9 + 16 === 25 && 25 !== 36, '25 vs 36');
  // quadrants: classification from the signs, axis points are in no quadrant
  const cls = [['3', '2', 1, ''], ['-2', '4', 2, ''], ['-3', '-1', 3, ''], ['2', '-3', 4, ''], ['-3', '-4', 3, ''], ['0', '-4', 0, 'y'], ['5', '0', 0, 'x'], ['0', '0', 0, 'origin'],
    ['-0.5', '0.25', 2, ''], ['1/3', '-2/3', 4, ''], ['0', '7', 0, 'y'], ['-6', '0', 0, 'x']];
  const got = cls.map(([x, y]) => { const c = P.classifyPoint(x, y); return `${c.q}${c.axis}`; });
  check(`classifyPoint: ${cls.length} points (4 table examples, quiz (−3, −4), 5 on an axis, fractions)`, got.join() === cls.map(([, , qd, ax]) => `${qd}${ax}`).join(), got.join(' '));
  const lit = p => { const f = p.steps.at(-1).prims; return { strong: f.filter(x => x.k === 'poly' && x.fill === 0.3).map(x => x.id).join(), axes: f.filter(x => x.k === 'line' && x.c === 'land').map(x => x.id).join() }; };
  const qa = P.planQuadrants('(-2, 4)'), qb = P.planQuadrants('(0, −4)'), qc = P.planQuadrants('(5, 0)'), qo = P.planQuadrants('(0, 0)');
  check('planQuadrants: (−2, 4) lights quadrant II only; (0, −4) lights the y-axis, (5, 0) the x-axis, (0, 0) both; no quadrant then',
    lit(qa).strong === 'q2' && lit(qa).axes === '' && lit(qb).strong === '' && lit(qb).axes === 'ax-y' && lit(qc).axes === 'ax-x' && lit(qo).axes === 'ax-x,ax-y'
    && qb.answer === '(0, −4): on the y-axis, no quadrant' && qa.answer === '(−2, 4): quadrant II (−, +)', `${qa.answer} · ${qb.answer} · ${qc.answer} · ${qo.answer}`);
  check('planQuadrants view grows for far points: (9, −2) → view ±10', P.planQuadrants('(9, -2)').view.join() === '-10,10,-10,10' && P.planQuadrants('(1, 1)').view.join() === '-6,6,-6,6', P.planQuadrants('(9, -2)').view.join());
  // the order of a pair
  const sw = P.planSwap('(3, 2)'), s2 = P.planSwap('(2, 2)'), s3 = P.planSwap('(-2, 4)');
  const lands = p => p.steps.flatMap(s => s.prims).filter(x => x.k === 'dot' && x.big).map(x => x.p.join(',')).join(' ');
  check('planSwap: (3, 2) and (2, 3) are different landings; (2, 2) swaps to itself; (−2, 4) ↔ (4, −2)', sw.answer === '(3, 2) ≠ (2, 3)' && lands(sw) === '3,2 2,3'
    && s2.same && s2.answer === '(2, 2) = (2, 2): the same point' && lands(s3) === '-2,4 4,-2' && P.classifyPoint('4', '-2').q === 4, `${lands(sw)} · ${s2.answer} · ${lands(s3)}`);
  // friendly errors
  const bad = [() => P.planPythagoras('0', '3'), () => P.planPythagoras('-3', '4'), () => P.planPythagoras('13', '1'), () => P.planPythagoras('abc', '4'), () => P.planPyProof('3', ''),
    () => P.planQuadrants('(0 4'), () => P.planQuadrants('(25, 1)'), () => P.planSwap('3, x')];
  const msgs = bad.map(f => { try { f(); return 'NO ERROR'; } catch (e) { return e.message; } });
  check(`${bad.length} bad inputs → friendly error messages`, msgs.every(m => m !== 'NO ERROR' && m.length > 15 && !/undefined|NaN|TypeError|Cannot read/.test(m)), msgs.join(' | '));
}
// ===== end lesson 1.2 visuals =====

// ===== lesson 1.1 audit: compare, equivalent fractions, decimal zoom, MAE (numsteps.js); |a − b| steps and the sign pattern (numops.js) =====
{
  const NS = await import('../js/widgets/lib/numsteps.js');
  const NO = await import('../js/widgets/lib/numops.js');
  const { Q } = await import('../js/widgets/lib/frac.js');
  const qs = q => q.toString();
  // independent reference: exact sign of n1/d1 − n2/d2 by cross-multiplying (d > 0)
  const cmp = (n1, d1, n2, d2) => Math.sign(n1 * d2 - n2 * d1);
  // 1. compare — the lesson's numbers, then every pair of short fractions/decimals against cross-multiplication
  const c1 = NS.planCompare('2/3', '0.6'), c2 = NS.planCompare('-7', '-2'), c3 = NS.planCompare('0.75', '3/4'), c4 = NS.planCompare('-5/2', '1/3');
  check('compare 2/3 vs 0.6: 2/3 > 0.6, gap exactly 1/15, line 0..1 with thirds above and tenths below',
    c1.answer === '2/3 > 0.6' && qs(c1.gap) === '1/15' && c1.rows[0].lo === 0 && c1.rows[0].hi === 1 && c1.zoomed
    && c1.steps[0].prims.some(p => p.k === 'parts' && p.d === 3 && p.side === 'up') && c1.steps[1].prims.some(p => p.k === 'parts' && p.d === 10 && p.side === 'down'),
    `${c1.answer}, gap ${qs(c1.gap)}, 2/3 = ${NO.decimal(c1.a).text}`);
  check('compare −7 vs −2: −7 < −2 (−2 further right), gap 5; 0.75 = 3/4; −5/2 < 1/3 (gap 17/6)',
    c2.answer === '−7 < −2' && qs(c2.gap) === '5' && !c2.zoomed && c3.rel === '=' && c3.answer === '0.75 = 3/4' && c4.answer === '−5/2 < 1/3' && qs(c4.gap) === '17/6',
    `${c2.answer} · ${c3.answer} · ${c4.answer}`);
  const vals = [];
  for (let d = 1; d <= 12; d++) for (let n = -3 * d; n <= 3 * d; n++) vals.push([`${n}/${d}`, n, d]);
  for (const t of ['0.6', '0.65', '-1.25', '2.5', '0.1', '-0.05', '3', '-2']) { const q = Q.parse(t); vals.push([t, Number(q.n), Number(q.d)]); }
  let bad = 0, pairs = 0;
  for (let i = 0; i < vals.length; i += 7) for (let j = 3; j < vals.length; j += 11) {
    const [ta, na, da] = vals[i], [tb, nb, db] = vals[j], p = NS.planCompare(ta, tb); pairs++;
    const want = ['<', '=', '>'][cmp(na, da, nb, db) + 1];
    if (p.rel !== want || Math.abs(p.gap.toNumber() - Math.abs(na / da - nb / db)) > 1e-12) bad++;
  }
  check(`compare: the sign matches cross-multiplication and the gap is |a − b| for ${pairs} pairs`, bad === 0 && pairs > 1000, `${bad} wrong of ${pairs}`);
  // 2. equivalent fractions
  const e1 = NS.planEquiv('1/2, 2/4, 3/6'), e2 = NS.planEquiv('2/3, 3/4'), e3 = NS.planEquiv('1/3, 2/6, 4/12'), e4 = NS.planEquiv('1/2, 2/4, 2/3');
  check('equiv: 1/2 = 2/4 = 3/6 one spot (lesson); 1/3 = 2/6 = 4/12; 2/3 < 3/4 two spots; 1/2 = 2/4 < 2/3',
    e1.allSame && e1.answer === '1/2 = 2/4 = 3/6' && e3.allSame && !e2.allSame && e2.answer === '2/3 < 3/4' && e4.answer === '1/2 = 2/4 < 2/3' && e4.groups === 2
    && e1.lines[1].t === '2/4 = 1/2  (top and bottom ÷ 2)' && e1.lines[2].t === '3/6 = 1/2  (top and bottom ÷ 3)',
    `${e1.answer} · ${e3.answer} · ${e2.answer} · ${e4.answer}`);
  let eqBad = 0, eqN = 0;
  for (let d1 = 1; d1 <= 12; d1++) for (let d2 = 1; d2 <= 12; d2++) for (let n1 = 0; n1 <= d1; n1++) for (let n2 = 0; n2 <= d2; n2 += 1) {
    const p = NS.planEquiv(`${n1}/${d1}, ${n2}/${d2}`); eqN++;
    if (p.allSame !== (n1 * d2 === n2 * d1)) eqBad++;
  }
  check(`equiv: "same spot" ⇔ n1·d2 = n2·d1 for all ${eqN} pairs of fractions in [0, 1] with bottoms 1–12`, eqBad === 0, `${eqBad} wrong`);
  // 3. decimal zoom: digits from BigInt long division; ends ⇔ the reduced bottom has only factors 2 and 5
  const z1 = NS.planZoom('3/4'), z2 = NS.planZoom('1/3'), z3 = NS.planZoom('1/8'), z4 = NS.planZoom('1/7');
  check('zoom: 3/4 → tenths 7, lands on 0.75 (2 rows); 1/3 → 3, 3, 3 and never lands (0.333…, 3 repeats); 1/8 → 0.125; 1/7 → 1, 4, 2, 142857 repeats',
    z1.digits === '75' && z1.ends && z1.rows.length === 2 && z1.answer === '3/4 = 0.75' && z2.digits === '333' && !z2.ends && z2.repeat === '3' && z2.answer === '1/3 = 0.333…'
    && z2.steps.length === 4 && z3.digits === '125' && z3.ends && z4.digits === '142' && z4.repeat === '142857',
    `${z1.answer} · ${z2.answer} · ${z3.answer} · ${z4.answer}`);
  let zBad = 0, zN = 0;
  for (let d = 1; d <= 12; d++) for (let n = 0; n <= 10 * d; n++) {
    const p = NS.planZoom(`${n}/${d}`); zN++;
    let r = n % d, dig = '';
    for (let k = 0; k < 3 && (k === 0 || r !== 0); k++) { r *= 10; dig += String(Math.floor(r / d)); r %= d; }
    let dd = d / gcd0(n, d); while (dd % 2 === 0) dd /= 2; while (dd % 5 === 0) dd /= 5;
    const ends = dd === 1 || n === 0;
    const exactDigits = dig.replace(/0+$/, ''); // a decimal that ends: its digits without trailing zeros
    const lo = p.rows.at(-1).lo, hi = p.rows.at(-1).hi, x = n / d;
    if (p.ends !== ends || (n % d !== 0 && (ends ? p.digits !== exactDigits : p.digits !== dig)) || x < lo - 1e-12 || x > hi + 1e-12) zBad++;
  }
  check(`zoom: digits = long division, "ends" ⇔ bottom has only 2s and 5s, and the dot stays inside the last row, for all ${zN} fractions n/d in [0, 10], d ≤ 12`, zBad === 0, `${zBad} wrong`);
  // 4. MAE: the AI note and code-task numbers, then random lists against a float reference
  const m = NS.planMae('3.5, -1, 2, 0.25, -4', '5, -3, 2, 1, -2.5');
  check('MAE (lesson code task): distances 1.5, 2, 0, 0.75, 1.5; total 5.75; mean 5.75 ÷ 5 = 1.15 exactly',
    m.dists.map(qs).join() === '3/2,2,0,3/4,3/2' && qs(m.total) === '23/4' && qs(m.mean) === '23/20' && m.answer === 'mean absolute error = 1.15' && m.rows.length === 6,
    `${m.dists.map(NO.show).join(' + ')} = ${NO.show(m.total)}, mean ${NO.show(m.mean)}`);
  check('AI note example: |3.5 − 5| = 1.5', NS.planMae('3.5', '5').answer === 'mean absolute error = 1.5', NS.planMae('3.5', '5').answer);
  let mBad = 0, rng = 7;
  const rnd = () => ((rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 300; i++) {
    const k = 1 + Math.floor(rnd() * 6), P = [], T = [];
    for (let j = 0; j < k; j++) { P.push((Math.round(rnd() * 800 - 400) / 20).toString()); T.push((Math.round(rnd() * 800 - 400) / 20).toString()); }
    const p = NS.planMae(P.join(', '), T.join(', ')), ref = P.reduce((s, x, j) => s + Math.abs(Number(x) - Number(T[j])), 0) / k;
    if (Math.abs(p.mean.toNumber() - ref) > 1e-12) mBad++;
  }
  check('MAE: exact mean = float mean of |p − t| for 300 random lists (1–6 examples)', mBad === 0, `${mBad} wrong`);
  // 5. |a − b| as counted steps
  const d1 = NO.planDist(-3, 4), d2 = NO.planDist(4, -3), d3 = NO.planDist(-4, 0), d4 = NO.planDist(4, 0);
  check('dist: from b = 4 to a = −3 is 7 steps left (a − b = −7, distance 7); swapped 7 right; |−4| = |4| = 4 (lesson)',
    d1.hops.length === 7 && d1.hops.every(h => qs(h.to.sub(h.from)) === '−1') && qs(d1.diff) === '−7' && qs(d1.result) === '7' && d1.expr === '|−3 − 4| = 7'
    && qs(d2.diff) === '7' && d2.expr === '|4 − (−3)| = 7' && d3.expr === '|−4| = 4' && d4.expr === '|4| = 4' && d3.hops.length === 4, `${d1.expr} · ${d2.expr} · ${d3.expr} · ${d4.expr}`);
  let dBad = 0;
  for (const a of ['-3', '2.5', '-7/2', '0', '1/3', '-12', '5']) for (const b of ['4', '0', '-1.5', '2/3', '-8']) {
    const p = NO.planDist(a, b), A = Q.parse(a), B = Q.parse(b);
    const walked = p.hops.reduce((s, h) => s.add(h.to.sub(h.from).abs()), Q.int(0));
    if (qs(walked) !== qs(A.sub(B).abs()) || qs(p.result) !== qs(A.sub(B).abs()) || (p.hops.length && qs(p.hops.at(-1).to) !== qs(A))) dBad++;
  }
  check('dist: the hops walk exactly |a − b| and end on a, for 35 pairs (integers, decimals, fractions)', dBad === 0, `${dBad} wrong`);
  // 6. the sign pattern (deep dive): a·3, a·2, … a·(−3), equal hops of −a
  const pt = NO.planPattern(-3);
  check('pattern −3: −9, −6, −3, 0, 3, 6, 9 in hops of +3; (−3)·(−3) = 9 (deep dive text)',
    qs(pt.start) === '−9' && pt.hops.map(h => qs(h.to)).join() === '−6,−3,0,3,6,9' && pt.hops.every(h => qs(h.to.sub(h.from)) === '3') && pt.expr === '(−3)·(−3) = 9'
    && pt.lines.slice(2).join(' | ') === '(−3)·3 = −9 | (−3)·2 = −6 | (−3)·1 = −3 | (−3)·0 = 0 | (−3)·(−1) = 3 | (−3)·(−2) = 6 | (−3)·(−3) = 9'
    && pt.lines[1] === 'Keep the pattern going past 0: minus times minus is plus.', pt.lines.slice(2).join(' '));
  let pBad = 0;
  for (const a of ['3', '-3', '0.5', '-2/3', '12', '-12', '1.25']) {
    const p = NO.planPattern(a), A = Q.parse(a);
    p.hops.forEach((h, i) => { if (qs(h.to) !== qs(A.mul(Q.int(2 - i)))) pBad++; });
    if (p.hops.some(h => qs(h.to.sub(h.from)) !== qs(A.neg()))) pBad++;
  }
  check('pattern: hop i lands on a·(2 − i) exactly, every hop is −a, for 7 values of a', pBad === 0, `${pBad} wrong`);
  // 7. the other sign-rule numbers in the lesson and the deep dive
  check('sign rule numbers: (−3)·(−4) = 12 (mirror of (−3)·4 = −12), (−12) ÷ (−3) = 4, 12 ÷ (−3) = −4, (−4)·(−3) = 12',
    qs(NO.planMul(-3, -4).result) === '12' && qs(NO.planMul(-3, -4).reach) === '−12' && NO.planMul(-3, -4).mirrored && qs(NO.planDiv(-12, -3).result) === '4'
    && qs(NO.planDiv(12, -3).result) === '−4' && qs(NO.planMul(-4, -3).result) === '12', 'ok');
  // 8. friendly errors
  const badIn = [() => NS.planCompare('abc', '1'), () => NS.planCompare('1/0', '1'), () => NS.planCompare('1/13', '2'), () => NS.planCompare('0.123', '1'), () => NS.planCompare('25', '1'),
    () => NS.planEquiv('1/2'), () => NS.planEquiv('1/2, x'), () => NS.planEquiv('1/2, 9/2'), () => NS.planZoom('-1/2'), () => NS.planZoom('12'), () => NS.planZoom('0.1234'),
    () => NS.planMae('1, 2', '3'), () => NS.planMae('1,2,3,4,5,6,7', '1,2,3,4,5,6,7'), () => NO.planPattern(0), () => NO.planDist('x', 1)];
  const msgs = badIn.map(f => { try { f(); return 'NO ERROR'; } catch (e) { return e.message; } });
  check(`${badIn.length} bad inputs → friendly error messages`, msgs.every(x => x !== 'NO ERROR' && x.length > 15 && !/undefined|NaN|TypeError|Cannot read/.test(x)), msgs.join(' | '));
  function gcd0(a, b) { while (b) [a, b] = [b, a % b]; return a || 1; }
}
// ===== end lesson 1.1 audit =====
// ===== lessons 1.3–1.5 audit: new plane-steps modes (lib/planeops-lines.js) + every number in the three lessons =====
{
  const P = await import('../js/widgets/lib/planeops.js');
  const L = await import('../js/widgets/lib/planeops-lines.js');
  const { Q } = await import('../js/widgets/lib/frac.js');
  const { PLANE_PALETTES } = await import('../js/widgets/lib/plane-palette.js');
  const t = x => x.toString(); // exact text of a Q: "10/3", "−2"
  const ev = (rule, x) => P.evalRule(P.parseRule(rule), x);
  const allPrims = p => [...p.base, ...p.steps.flatMap(s => s.prims)];
  const onLin = (Ln, [x, y], tol = 1e-9) => Math.abs(Ln.a.toNumber() * x + Ln.b.toNumber() * y - Ln.c.toNumber()) <= tol;
  let rng = 20261215;
  const rint = (lo, hi) => lo + Math.floor(((rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648) * (hi - lo + 1));

  // ---- lesson 1.3: numbers in the text, quiz and code check ----
  check('1.3 text: f(x) = 2x + 3 → f(5) = 13, f(−4) = −5; taxi 5 km = 13', t(ev('2x + 3', 5)) === '13' && t(ev('2x + 3', -4)) === '−5', `${t(ev('2x + 3', 5))}, ${t(ev('2x + 3', -4))}`);
  check('1.3 text: g(x) = x² + 1 → g(−3) = 10; quiz x² − 1 at −3 = 8', t(ev('x^2 + 1', -3)) === '10' && t(ev('x^2 - 1', -3)) === '8', 'ok');
  check('1.3 table: x² at −2..2 = 4, 1, 0, 1, 4', [-2, -1, 0, 1, 2].map(x => t(ev('x^2', x))).join() === '4,1,0,1,4', 'ok');
  const d21 = L.planDiffs('2x + 1', '0, 1, 2, 3'), dx2 = L.planDiffs('x^2', '-2, -1, 0, 1, 2');
  check('1.3 Linear or not: 2x + 1 at 0..3 = 1, 3, 5, 7, changes all +2 (planDiffs: linear)', d21.rows.map(r => t(r.y)).join() === '1,3,5,7' && d21.changes.map(t).join() === '2,2,2' && d21.equalChanges && d21.answer === 'linear: every change is +2', d21.answer);
  check('1.3 Linear or not: x² changes −3, −1, +1, +3 (planDiffs: not linear, curve drawn)', dx2.changes.map(t).join() === '−3,−1,1,3' && !dx2.equalChanges && dx2.steps.at(-1).prims[0].k === 'curve' && dx2.rows[4].d && t(dx2.rows[4].d) === '3', dx2.answer);
  const dx3 = L.planDiffs('x^3', '-1, 0, 1');
  check('planDiffs honesty: x³ on −1, 0, 1 has equal changes (+1, +1) but is still called not linear', dx3.equalChanges && dx3.answer.startsWith('not linear') && /bends/.test(dx3.steps.at(-1).say), dx3.answer);
  check('1.3 quiz: 5, 3, 1, −1 changes by −2 each → f(x) = −2x + 5; 0,1,4,9 / 1,2,4,8 / 0,1,8,27 do not', [0, 1, 2, 3].map(x => t(ev('-2x + 5', x))).join() === '5,3,1,−1'
    && [[0, 1, 4, 9], [1, 2, 4, 8], [0, 1, 8, 27]].every(a => new Set(a.slice(1).map((v, i) => v - a[i])).size > 1), 'ok');
  check('1.3 undo: 3x − 2 = 13 → 3x = 15 → x = 5; check f(5) = 13', t(P.planUndo('3x - 2', '13').x) === '5' && t(ev('3x - 2', 5)) === '13', 'x = 5');
  check('1.3 code check: f(x) = 3x − 2 → f(0) = −2, f(5) = 13, f(−1) = −5, f(4) = 10, every change 3', [0, 5, -1, 4].map(x => t(ev('3x - 2', x))).join() === '−2,13,−5,10' && [-3, -2, -1, 0, 1, 2, 3, 4].every(x => t(ev('3x - 2', x + 1).sub(ev('3x - 2', x))) === '3'), 'np.arange(-3, 6): 9 inputs, 8 changes of 3');
  // deep dive: g(f(x)) = 3(2x + 1) − 2 = 6x + 1; general (p·m)x + (p·c + q)
  let compOK = true;
  for (let k = 0; k < 200; k++) {
    const m = rint(-5, 5), c = rint(-5, 5), p = rint(-5, 5), q = rint(-5, 5), x = rint(-9, 9);
    if (p * (m * x + c) + q !== (p * m) * x + (p * c + q)) compOK = false;
  }
  check('1.3 deep dive: g(f(x)) = 6x + 1 for f = 2x + 1, g = 3x − 2 (f(1) = 3, g(3) = 7 = 6·1 + 1); p(mx + c) + q = (pm)x + (pc + q) on 200 random cases',
    [-3, 0, 1, 2, 7].every(x => t(ev('3x - 2', ev('2x + 1', x))) === t(ev('6x + 1', x))) && t(ev('2x + 1', 1)) === '3' && t(ev('3x - 2', 3)) === '7' && compOK, 'ok');
  // mapping diagram
  const mp = L.planMapping('(-2, 4), (-1, 1), (0, 0), (1, 1), (2, 4)'), mb = L.planMapping('(-2, 4), (-1, 1), (0, 0), (1, 1), (2, 4), (2, 5)');
  const arrows = p => p.steps.flatMap(s => s.prims).filter(x => x.k === 'arrow');
  check('planMapping x²: 5 arrows, a function (−2 and 2 share 4); caption: adding (2, 5) → 2 has 2 outputs, not a function',
    mp.isFunction && arrows(mp).length === 5 && !mb.isFunction && mb.answer === 'not a function: 2 has 2 outputs' && arrows(mb).filter(a => a.c === 'mirror').length === 1, `${mp.answer} · ${mb.answer}`);
  check('planMapping: the same pair twice adds no second arrow; (1, 2), (4, 2), (4, −2) is not a function', L.planMapping('(1, 2), (1, 2)').isFunction && arrows(L.planMapping('(1, 2), (1, 2)')).length === 1 && !L.planMapping('(1, 2), (4, 2), (4, -2)').isFunction, 'ok');
  // vertical line test: exact hit counts, and every drawn hit lies on the curve
  const vl = (eq) => { const p = L.planVLine(eq); return { p, n: p.hits.map(h => h.n).join(), xs: p.stops.map(t).join() }; };
  const s1 = vl('x = y^2'), s2 = vl('y = x^2'), s3 = vl('x^2 + y^2 = 25'), s4 = vl('x = 3');
  check('1.3 text/caption: x = y² hits at x = −1, 0, 1, 4: 0, 1, 2, 2 (at 4: y = 2 and −2) → not a function', s1.xs === '−1,0,1,4' && s1.n === '0,1,2,2' && s1.p.hits[3].texts.join() === '2,−2' && !s1.p.isFunction, `${s1.xs} → ${s1.n}`);
  check('planVLine: y = x² one hit at every stop (function); circle 25 at −5, −3, 0, 3, 5 → 1, 2 (±4), 2 (±5), 2, 1; x = 3 → every y at 3',
    s2.n === '1,1,1,1,1' && s2.p.isFunction && s3.xs === '−5,−3,0,3,5' && s3.n === '1,2,2,2,1' && s3.p.hits[1].texts.join() === '4,−4' && !s3.p.isFunction && s4.n === '0,0,Infinity,0,0' && !s4.p.isFunction, `${s3.n} · ${s4.n}`);
  const lastDots = p => p.steps.at(-1).prims.filter(x => x.k === 'dot').map(x => x.label).join(' ');
  check('planVLine verdict picture: a non-function ends on a stop with 2 hits (circle: back to x = 3, y = ±4; x = y²: stays at x = 4)', s3.p.witness === 3 && lastDots(s3.p) === 'y = 4 y = −4' && s1.p.witness === 3 && s1.p.steps.at(-1).prims.length === 0 && s2.p.witness === undefined, lastDots(s3.p));
  let hitBad = 0, hitN = 0;
  for (let k = 0; k < 300; k++) {
    const a = rint(-3, 3) || 1, b = rint(-4, 4), c = rint(-5, 5), x0 = rint(-12, 12), C = { kind: 'gy', a: Q.int(a), b: Q.int(b), c: Q.int(c) };
    const h = L.vHits(C, x0), disc = b * b - 4 * a * (c - x0), want = disc < 0 ? 0 : disc === 0 ? 1 : 2;
    hitN++;
    if (h.n !== want || h.ys.some(y => Math.abs(a * y * y + b * y + c - x0) > 1e-7)) hitBad++;
  }
  check(`vHits x = a·y² + b·y + c: hit count from the exact discriminant and every hit on the curve (${hitN} random cases)`, hitBad === 0, `${hitBad} bad`);
  check('planVLine dots: every hit dot lies on its curve (x = y², circle)', [s1.p, s3.p].every(p => allPrims(p).filter(x => x.k === 'dot').every(d => p.curve.kind === 'gy' ? Math.abs(d.p[1] ** 2 - d.p[0]) < 1e-9 : Math.abs(d.p[0] ** 2 + d.p[1] ** 2 - 25) < 1e-9)), 'ok');

  // ---- lesson 1.4 ----
  check('1.4 table: y = 2x + 1 at −1, 0, 1, 2 = −1, 1, 3, 5', [-1, 0, 1, 2].map(x => t(ev('2x + 1', x))).join() === '−1,1,3,5', 'ok');
  check('1.4 slope: (1, 3)→(3, 7) = 4/2 = 2; caption (0, 2)→(4, 0) = −1/2, (1, 4)→(5, 4) = 0; quiz (0, 2), (4, 0): −1/2', t(P.planSlope('(1, 3)', '(3, 7)').slope) === '2' && t(P.planSlope('(0, 2)', '(4, 0)').slope) === '−1/2' && t(P.planSlope('(1, 4)', '(5, 4)').slope) === '0', 'ok');
  const ic = P.planIntercepts('2x + 3y = 12');
  check('1.4 standard form: 2x + 3y = 12 → (6, 0), (0, 4), y = −(2/3)x + 4', t(ic.xInt) === '6' && t(ic.yInt) === '4' && t(ic.slope) === '−2/3', ic.answer);
  const cv1 = L.planConvert('2x + 3y = 12'), cv2 = L.planConvert('y = 2x - 4'), cv3 = L.planConvert('y = 2/3x + 1'), cv4 = L.planConvert('y = -2/3x + 4');
  check('planConvert: 2x + 3y = 12 → 3y = 12 − 2x → y = 4 − (2/3)x → y = −(2/3)x + 4', cv1.answer === 'y = −(2/3)x + 4' && t(cv1.m) === '−2/3' && t(cv1.k) === '4' && cv1.steps.map(s => s.say.split('→').pop().trim().split('.')[0]).join(' | ').startsWith('3y = 12 − 2x | y = 4 − (2/3)x'), cv1.steps.map(s => s.say).join(' | '));
  check('1.4 text: y = 2x − 4 → −2x + y = −4 → 2x − y = 4; y = (2/3)x + 1 → 2x − 3y = −3; y = −(2/3)x + 4 → 2x + 3y = 12', cv2.answer === '2x − y = 4' && /−2x \+ y = −4/.test(cv2.steps[0].say) && cv3.answer === '2x − 3y = −3' && cv4.answer === '2x + 3y = 12', `${cv2.answer} · ${cv3.answer} · ${cv4.answer}`);
  let cvBad = 0;
  for (let k = 0; k < 200; k++) {
    const a = rint(-6, 6), b = rint(-6, 6) || 2, c = rint(-9, 9), eq = `${a}x + ${b}y = ${c}`.replace(/\+ -/g, '- ');
    const p = L.planConvert(eq), Ln = P.parseLinear(eq);
    const m = Ln.a.neg().div(Ln.b), k0 = Ln.c.div(Ln.b);
    if (t(p.m) !== t(m) || t(p.k) !== t(k0)) cvBad++;
    const mm = rint(-6, 6), dd = rint(1, 4), kk = rint(-6, 6), back = L.planConvert(`y = ${mm}/${dd}x + ${kk}`.replace('+ -', '- '));
    const [A, B, C] = back.std, M = new Q(BigInt(mm), BigInt(dd)), K = Q.int(kk);
    // the standard form holds at two points of the original line, has whole numbers and a positive x-number (or 0)
    const holds = x => A.mul(x).add(B.mul(M.mul(x).add(K))).sub(C).isZero();
    if (!holds(Q.int(0)) || !holds(Q.int(3)) || [A, B, C].some(q => q.d !== 1n) || A.sign() < 0) cvBad++;
  }
  check('planConvert both ways on 200 + 200 random lines: m = −a/b, c = c/b; standard form is the same line, whole numbers, x-number ≥ 0', cvBad === 0, `${cvBad} bad`);
  const on1 = L.planOnLine(['2x + 3y = 12'], '(1, 3)'), on2 = L.planOnLine(['2x + 3y = 12'], '(3, 2)'), on3 = L.planOnLine(['2x + 3y = 12'], '(6, 0)');
  check('1.4 text: (3, 2) on 2x + 3y = 12 (6 + 6 = 12); (1, 3) gives 2 + 9 = 11 ≠ 12, line at y = 10/3, P 1/3 below; caption (6, 0) on',
    on2.on[0] && !on1.on[0] && /2·1 \+ 3·3 = 2 \+ 9 = 11/.test(on1.steps[0].say) && /y = 10\/3: P is 1\/3 below/.test(on1.steps[1].say) && /2·3 \+ 3·2 = 6 \+ 6 = 12/.test(on2.steps[0].say) && on3.on[0], on1.steps[1].say);
  check('1.4 quiz: x + 2y = 8 → (2, 3) yes; (3, 2) = 7, (4, 3) = 10, (8, 1) = 10 no', ['(2, 3)', '(3, 2)', '(4, 3)', '(8, 1)'].map(p => L.planOnLine(['x + 2y = 8'], p).on[0]).join() === 'true,false,false,false'
    && ['(3, 2)', '(4, 3)', '(8, 1)'].map(p => L.lhsAt(P.parseLinear('x + 2y = 8'), ...P.parsePair(p)).value.toString()).join() === '7,10,10', 'ok');
  let olBad = 0;
  for (let k = 0; k < 300; k++) {
    const a = rint(-5, 5), b = rint(-5, 5) || 1, c = rint(-9, 9), x = rint(-6, 6), y = rint(-6, 6), eq = `${a}x + ${b}y = ${c}`.replace(/\+ -/g, '- ');
    if (L.planOnLine([eq], `(${x}, ${y})`).on[0] !== (a * x + b * y === c)) olBad++;
  }
  check('planOnLine: “on the line” ⇔ a·x + b·y = c exactly (300 random points)', olBad === 0, `${olBad} bad`);
  check('1.4 code: m = −2, c = 4 passes (0, 4) and (2, 0)', -2 * 0 + 4 === 4 && -2 * 2 + 4 === 0 && t(P.planSlope('(0, 4)', '(2, 0)').slope) === '−2', 'ok');
  const par = [P.parseLinear('y = 2x + 1'), P.parseLinear('y = 2x - 3')];
  check('1.4 text: y = 2x + 1 and y = 2x − 3 are parallel (D = 0, different lines), one is 4 lower', L.det2(...par).isZero() && L.crossing(...par) === null && 1 - (-3) === 4, 'D = 0');
  const mc = L.planMC('2', '1'), mc0 = L.planMC('0.5', '-2');
  check('planMC: y = 2x + 1 (stair 1 right, 2 up to (1, 3)); m = 0.5, c = −2 → y = (1/2)x − 2, c = 0 copy is parallel', mc.answer === 'y = 2x + 1' && /\(1, 3\)/.test(mc.steps[1].say) && mc0.answer === 'y = (1/2)x − 2'
    && mc0.base[0].q[1] / mc0.base[0].q[0] === 0.5, `${mc.answer} · ${mc0.answer}`);
  const hv = L.planHV('4', '3');
  check('1.4 flat and vertical: y = 4 through (−3, 4), (0, 4), (3, 4), slope 0; x = 3 through (3, −3), (3, 0), (3, 3), no slope; cross at (3, 4)',
    /\(−3, 4\), \(0, 4\), \(3, 4\)/.test(hv.steps[0].say) && /\(3, −3\), \(3, 0\), \(3, 3\)/.test(hv.steps[2].say) && /\(3, 4\)/.test(hv.steps[4].say)
    && t(P.planSlope('(-3, 4)', '(3, 4)').slope) === '0' && P.planSlope('(3, -3)', '(3, 3)').slope === null, hv.answer);
  for (const [m, c, sm, bg] of [['2', '1', [1, 2], [3, 6]], ['-2/3', '4', [3, -2], [9, -6]], ['1/2', '0', [2, 1], [6, 3]]]) {
    const p = L.planSimilar(m, c), M = Number(m.includes('/') ? Number(m.split('/')[0]) / Number(m.split('/')[1]) : m), C0 = Number(c);
    const polys = allPrims(p).filter(x => x.k === 'poly');
    const onLineV = polys.every(x => [x.pts[0], x.pts[2]].every(([X, Y]) => Math.abs(Y - (M * X + C0)) < 1e-9));
    check(`planSimilar m = ${m}: small run ${sm[0]} rise ${sm[1]}, big run ${bg[0]} rise ${bg[1]}, both ratios = m, slanted corners on the line`,
      p.small.join() === sm.join() && p.big.join() === bg.join() && sm[1] / sm[0] === bg[1] / bg[0] && Math.abs(sm[1] / sm[0] - M) < 1e-12 && onLineV, `${p.small} / ${p.big}`);
  }

  // ---- lesson 1.5 ----
  const X = (a, b) => { const c = L.crossing(P.parseLinear(a), P.parseLinear(b)); return c ? P.ptxt(...c) : 'none'; };
  check('1.5 apples: x + y = 5, x − y = 1 → (3, 2); caption x − y = 3 → (4, 1); AI: w + b = 3, 2w + b = 5 → (2, 1)', X('x + y = 5', 'x - y = 1') === '(3, 2)' && X('x + y = 5', 'x - y = 3') === '(4, 1)' && X('x + y = 3', '2x + y = 5') === '(2, 1)', 'ok');
  const D = (a, b) => t(L.det2(P.parseLinear(a), P.parseLinear(b)));
  check('1.5 determinant: D(x + y = 5, x − y = 1) = −2; D(x + y = 5, 2x + 2y = 10) = 0; D(x + y = 5, x + y = 8) = 0; elimination widget det 2·2 − 3·1 = 1',
    D('x + y = 5', 'x - y = 1') === '−2' && D('x + y = 5', '2x + 2y = 10') === '0' && D('x + y = 5', 'x + y = 8') === '0' && D('2x + y = 7', '3x + 2y = 12') === '1', 'ok');
  const cs = L.planCases('x + y = 5', 'x - y = 1');
  check('planCases: cross at (3, 2) D = −2 → parallel x + y = 8 (D = 0) → same line 2x + 2y = 10 (D = 0)', P.ptxt(...cs.X) === '(3, 2)' && cs.D.map(t).join() === '−2,0,0'
    && /x \+ y = 8/.test(cs.steps[1].say) && /2x \+ 2y = 10/.test(cs.steps[2].say) && /1·\(−1\) − 1·1 = −2/.test(cs.steps[0].say), cs.D.map(t).join());
  // morph endpoints: linePQ gives two points on the line (also vertical and horizontal lines)
  let pqBad = 0;
  for (let k = 0; k < 300; k++) {
    const a = rint(-5, 5), b = k % 10 === 0 ? 0 : rint(-5, 5), c = rint(-9, 9);
    if (!a && !b) continue;
    const Ln = { a: Q.int(a), b: Q.int(b), c: Q.int(c) }, [p, q] = L.linePQ(Ln);
    if (!onLin(Ln, p) || !onLin(Ln, q) || Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.99) pqBad++;
  }
  check('linePQ (line morph endpoints): both points on the line, 4 apart, for 300 random lines incl. vertical ones', pqBad === 0, `${pqBad} bad`);
  check('1.5 substitution: y = 2x − 1, x + y = 8 → (3, 5); caption 2x + y = 7, 3x + 2y = 12 → (2, 3)', P.ptxt(P.planSubst('y = 2x - 1', 'x + y = 8').x, P.planSubst('y = 2x - 1', 'x + y = 8').y) === '(3, 5)'
    && P.ptxt(P.planSubst('2x + y = 7', '3x + 2y = 12').x, P.planSubst('2x + y = 7', '3x + 2y = 12').y) === '(2, 3)', 'ok');
  const e1 = L.planElim('3x + 2y = 16', 'x - 2y = 0'), e2 = L.planElim('2x + y = 7', '3x + 2y = 12');
  check('1.5 elimination ex. 1: add → 4x = 16, x = 4, 4 − 2y = 0 → y = 2; ex. 2: ×2, subtract → x = 2, y = 3', e1.op === 'add' && e1.k.map(t).join() === '1,1' && /4x = 16/.test(e1.steps[1].say)
    && P.ptxt(e1.x, e1.y) === '(4, 2)' && e2.op === 'subtract' && e2.k.map(t).join() === '2,1' && /4x \+ 2y = 14/.test(e2.steps[1].say) && /\(4x − 3x\) \+ \(2y − 2y\) = 14 − 12/.test(e2.steps[2].say) && P.ptxt(e2.x, e2.y) === '(2, 3)', `${e1.answer} · ${e2.answer}`);
  let elBad = 0, elN = 0;
  for (let k = 0; k < 400; k++) {
    const r = () => rint(-6, 6), eq = () => `${r()}x + ${r()}y = ${r()}`.replace(/\+ -/g, '- ');
    const a = eq(), b = eq();
    let L1, L2;
    try { L1 = P.parseLinear(a); L2 = P.parseLinear(b); } catch { continue; }
    elN++;
    const p = L.planElim(L1, L2), c = L.crossing(L1, L2);
    if (c) {
      const cancel = p.k ? (p.op === 'add' ? p.k[0].mul(L1.b).add(p.k[1].mul(L2.b)) : p.k[0].mul(L1.b).sub(p.k[1].mul(L2.b))).isZero() : true;
      if (p.kind !== 'unique' || t(p.x) !== t(c[0]) || t(p.y) !== t(c[1]) || !cancel) elBad++;
    } else {
      const same = L1.a.mul(L2.c).sub(L2.a.mul(L1.c)).isZero() && L1.b.mul(L2.c).sub(L2.b.mul(L1.c)).isZero();
      if (p.kind !== (same ? 'infinite' : 'none')) elBad++;
    }
  }
  check(`planElim on ${elN} random systems: y cancels, answer = the exact crossing, or none / infinite when D = 0`, elBad === 0, `${elBad} bad`);
  const rc = L.planRecip('10/(x+y) + 2/(x-y) = 4', '15/(x+y) - 5/(x-y) = -2'), rc2 = L.planRecip('12/(x+y) + 4/(x-y) = 4', '18/(x+y) - 2/(x-y) = 2');
  check('1.5 reciprocal: 10u + 2v = 4, 15u − 5v = −2 → ×5, ×2: 80u = 16, u = 1/5, v = 1 → x + y = 5, x − y = 1 → (3, 2); checks 2 + 2 = 4, 3 − 5 = −2',
    t(rc.u) === '1/5' && t(rc.v) === '1' && t(rc.S) === '5' && t(rc.T) === '1' && P.ptxt(rc.x, rc.y) === '(3, 2)' && 5 * 10 + 2 * 15 === 80 && 5 * 4 + 2 * -2 === 16
    && /10\/5 \+ 2\/1 = 2 \+ 2 = 4 ✓ and 15\/5 − 5\/1 = 3 − 5 = −2 ✓/.test(rc.steps.at(-1).say), rc.steps.at(-1).say);
  check('1.5 caption example: 12/(x+y) + 4/(x−y) = 4, 18/(x+y) − 2/(x−y) = 2 → u = 1/6, v = 1/2 → (4, 2)', t(rc2.u) === '1/6' && t(rc2.v) === '1/2' && P.ptxt(rc2.x, rc2.y) === '(4, 2)', rc2.answer);
  check('1.5 quiz: u = 1/(x + y) = 1/5 → x + y = 5', t(Q.int(1).div(new Q(1n, 5n))) === '5', '5');
  const tp = L.planTwoPoints('(1, 1)', '(4, 3)');
  check('1.5 deep dive: A(1, 1), B(4, 3) slope 2/3; slope 5/3 → y = 6 at x = 4, misses by 3; slope −1/3 → y = 0, misses by 3', t(tp.s) === '2/3' && /y = 6 — it misses B by 3/.test(tp.steps[1].say) && /y = 0 — it misses B by 3/.test(tp.steps[2].say), tp.steps.slice(1, 3).map(s => s.say).join(' | '));
  check('1.5 deep dive: slopes −a/b: x + y = 5 → −1, x − y = 1 → 1 (different, D = −2); a₁/b₁ = a₂/b₂ ⇔ D = 0 on 300 random pairs', (() => {
    let ok = true;
    for (let k = 0; k < 300; k++) { const a1 = rint(-5, 5), b1 = rint(1, 5), a2 = rint(-5, 5), b2 = rint(1, 5); if ((a1 * b2 === a2 * b1) !== (a1 / b1 === a2 / b2)) ok = false; }
    return ok && -1 / 1 === -1 && -1 / -1 === 1;
  })(), 'ok');
  check('1.5 code: [[2, 1], [3, 2]] · (x, y) = [7, 12] → (2, 3)', X('2x + y = 7', '3x + 2y = 12') === '(2, 3)', 'ok');

  // ---- drawing: colours exist in both themes; Pythagoras leg letters have room ----
  const plans = [mp, mb, s1.p, s2.p, s3.p, s4.p, d21, dx2, on1, L.planOnLine(['x + y = 5', 'x - y = 1'], '(4, 1)'), mc, hv, cv1, cv2, L.planSimilar('2', '1'), cs, e1, e2, rc, tp];
  const keys = new Set(plans.flatMap(p => allPrims(p).map(x => x.c)).filter(Boolean));
  const pal = th => ({ ...PALETTES[th], ...PLANE_PALETTES[th] });
  check(`every colour the new modes use exists in the dark and light plane palettes (${[...keys].join(', ')})`, [...keys].every(k => pal('dark')[k] && pal('light')[k]), [...keys].length);
  const py = P.planPythagoras('3', '4').steps.flatMap(s => s.prims).filter(x => x.k === 'seg' && x.label === 'a' || x.label === 'b');
  check('lesson 1.2 nit: Pythagoras leg letters a and b sit inside the triangle with a 13 px gap', py.length >= 2 && py.every(x => x.gap === 13 && (x.label === 'a' ? x.lp === 'u' : x.lp === 'l')), py.map(x => `${x.label}:${x.lp}/${x.gap}`).join(' '));

  // ---- friendly errors ----
  const bad = [() => L.planMapping('1, 2'), () => L.planMapping('(1, 2), (x, 3)'), () => L.planVLine('x = y^3'), () => L.planVLine('x^2 + y^2 = 7'), () => L.planVLine('y = x + y'), () => L.planVLine('z = 2'),
    () => L.planDiffs('x^2', '0, 1, 3'), () => L.planDiffs('x', '1, 2'), () => L.planDiffs('x^2', '3, 2, 1'), () => L.planOnLine(['2x + 3y'], '(1, 3)'), () => L.planOnLine(['2x + 3y = 12'], '(1 3'),
    () => L.planMC('abc', '1'), () => L.planMC('9', '1'), () => L.planHV('', '3'), () => L.planConvert('x^2 + y = 3'), () => L.planSimilar('0', '1'), () => L.planSimilar('2/7', '1'),
    () => L.planCases('x + y = 5', '2x + 2y = 3'), () => L.planElim('x + y', 'x - y = 1'), () => L.planRecip('10/(x+y) + 2/(x-y)', '15/(x+y) = 1'), () => L.planRecip('10/x + 2 = 4', '1/(x+y) = 1'),
    () => L.planRecip('1/(x+y) + 1/(x-y) = 2', '2/(x+y) + 2/(x-y) = 4'), () => L.planRecip('1/(x+y) = 0', '1/(x-y) = 1'), () => L.planTwoPoints('(1, 1)', '(1, 5)'), () => L.planTwoPoints('(1, 1)', '(30, 5)')];
  const msgs = bad.map(f => { try { f(); return 'NO ERROR'; } catch (e) { return e.message; } });
  check(`${bad.length} bad inputs to the new modes → friendly error messages`, msgs.every(m => m !== 'NO ERROR' && m.length > 15 && !/undefined|NaN|TypeError|Cannot read|is not a function/.test(m)), msgs.join(' | '));
}
// ===== end lessons 1.3–1.5 audit =====

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
