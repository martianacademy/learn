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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
