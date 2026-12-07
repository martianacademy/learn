// Node check: the widgets' maths libs give the same known results as reference/lab.
// Run: node dev/check-widgets-math.mjs
import { parseGraphItem, analyzeLines, substPair } from '../js/widgets/lib/linsys.js';
import { parseMatrix, gaussJordan, interpret, detSteps, inverseOf, varNames, runCalc } from '../js/widgets/lib/elim.js';
import { eig2, vecEval } from '../js/widgets/lib/vecmath.js';
import { tokenize, parseTokens, NonLinearError, linEval } from '../js/widgets/lib/parse.js';
import { num } from '../js/widgets/lib/format.js';
import { VFUNCS } from '../js/widgets/lib/vecmath.js';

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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
