/* Answer parsing and checking. Pure (no DOM): used by the practice engine and by dev/check-generators.mjs.

   Numbers accept: 3, -2, −2, 0.75, .5, 3/4, -3/4,
                   simple expressions: 2*3, (1+2)/4, sqrt(13), √13, 2√3, 2^3, pi.
   "1 1/2" is NOT accepted (write 3/2).
   A typed decimal is also accepted when it is the correct answer rounded (or cut) to the places typed,
   with at least 2 decimal places (e.g. 0.33 for 1/3, 3.61 for √13).

   Answer types: number | pair | vector | matrix | choice | text
   problem.answer:
     number → Number
     pair   → [x, y]  or the string 'none' / 'infinite' (only when problem.allowSpecial)
     vector → [n1, n2, …]
     matrix → [[…], […]]
     choice → the correct option string (must be one of problem.choices)
     text   → string (compared case- and space-insensitively), or an array of accepted strings */

export const ANSWER_TYPES = ['number', 'pair', 'vector', 'matrix', 'choice', 'text'];

const normalize = s => String(s)
  .replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
  .replace(/ /g, ' ').trim();

/* ---------- tiny safe expression evaluator ---------- */
function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const str = s.slice(i, j);
      if (!/^(\d+\.?\d*|\.\d+)$/.test(str)) throw new Error(`"${str}" is not a number`);
      out.push({ t: 'num', v: parseFloat(str) });
      i = j; continue;
    }
    if (/[a-z]/i.test(ch)) {
      let j = i;
      while (j < s.length && /[a-z]/i.test(s[j])) j++;
      const w = s.slice(i, j).toLowerCase();
      if (w === 'sqrt') out.push({ t: 'sqrt' });
      else if (w === 'pi') out.push({ t: 'num', v: Math.PI });
      else throw new Error(`"${w}" is not allowed in a number answer`);
      i = j; continue;
    }
    if (ch === '√') { out.push({ t: 'sqrt' }); i++; continue; }
    if ('+-*/^()'.includes(ch)) { out.push({ t: ch }); i++; continue; }
    throw new Error(`"${ch}" is not allowed in a number answer`);
  }
  // implicit multiplication: 2√3, 2(3), (1)(2) — but never number·number, so "1 1/2" is an error
  const res = [];
  for (const b of out) {
    const a = res[res.length - 1];
    if (a && ((a.t === 'num' && (b.t === '(' || b.t === 'sqrt')) || (a.t === ')' && (b.t === 'num' || b.t === '(' || b.t === 'sqrt')))) res.push({ t: '*' });
    res.push(b);
  }
  return res;
}

function evaluate(toks) {
  let p = 0;
  const is = t => toks[p] && toks[p].t === t;
  const expr = () => {
    let v = term();
    while (is('+') || is('-')) { const op = toks[p++].t; const w = term(); v = op === '+' ? v + w : v - w; }
    return v;
  };
  const term = () => {
    let v = unary();
    while (is('*') || is('/')) { const op = toks[p++].t; const w = unary(); v = op === '*' ? v * w : v / w; }
    return v;
  };
  const unary = () => {
    if (is('-')) { p++; return -unary(); }
    if (is('+')) { p++; return unary(); }
    return power();
  };
  const power = () => {
    const b = primary();
    if (is('^')) { p++; return Math.pow(b, unary()); }
    return b;
  };
  const primary = () => {
    const t = toks[p++];
    if (!t) throw new Error('The answer looks unfinished');
    if (t.t === 'num') return t.v;
    if (t.t === 'sqrt') return Math.sqrt(primaryOrPow());
    if (t.t === '(') {
      const v = expr();
      if (!is(')')) throw new Error('A bracket is not closed');
      p++;
      return v;
    }
    throw new Error(`"${t.t}" is in the wrong place`);
  };
  const primaryOrPow = () => power();
  const v = expr();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p].t === 'num' ? toks[p].v : toks[p].t}"`);
  return v;
}

/* → { value, decimals } ; decimals = places typed when the input is a plain decimal like -0.33, else null */
export function parseNumber(raw) {
  const s = normalize(raw);
  if (!s) throw new Error('Type a number');
  const plain = s.match(/^[+-]?\d*\.(\d+)$/);
  const value = evaluate(tokenize(s));
  if (!isFinite(value)) throw new Error('That number is undefined (division by 0?)');
  return { value, decimals: plain ? plain[1].length : null };
}

/* is the typed number equal to the answer? */
export function numMatches(typed, answer, tol = 0) {
  const { value, decimals } = typed;
  const base = tol === 0 ? 0 : Math.max(tol, 1e-9 * Math.max(1, Math.abs(answer)));
  if (Math.abs(value - answer) <= base) return true;
  // correct answer rounded or cut to the typed number of places (at least 2)
  if (decimals != null && decimals >= 2) {
    const k = Math.pow(10, decimals);
    const sg = Math.sign(answer), a = Math.abs(answer) * k;
    const rounded = sg * Math.round(a + 1e-9) / k, roundedDown = sg * Math.round(a - 1e-9) / k, cut = sg * Math.trunc(a + 1e-9) / k;
    if ([rounded, roundedDown, cut].some(r => Math.abs(value - r) < 1e-9)) return true;
  }
  return false;
}

/* split "(3, -1)", "[3, -1]", "3, -1" or "3 -1" into its parts */
export function splitList(raw) {
  let s = normalize(raw);
  s = s.replace(/^[([{<]\s*/, '').replace(/\s*[)\]}>]$/, '');
  if (!s) return [];
  let parts;
  if (s.includes(',') || s.includes(';')) {
    parts = [];
    let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if ((ch === ',' || ch === ';') && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
  } else parts = s.split(/\s+/);
  return parts.map(x => x.trim());
}

const NONE_WORDS = ['none', 'no solution', 'no solutions', 'no', 'empty', 'nothing'];
const INF_WORDS = ['infinite', 'infinitely many', 'infinity', 'inf', '∞', 'many', 'all', 'infinitely many solutions', 'infinite solutions'];
export function specialWord(raw) {
  const s = normalize(raw).toLowerCase().replace(/\s+/g, ' ');
  if (NONE_WORDS.includes(s)) return 'none';
  if (INF_WORDS.includes(s)) return 'infinite';
  return null;
}

const listMatches = (rawParts, ans, tol) => {
  if (rawParts.length !== ans.length) return { ok: false, error: `Give ${ans.length} numbers` };
  const typed = rawParts.map(parseNumber);
  return { ok: typed.every((t, i) => numMatches(t, ans[i], tol)) };
};

/* main check. input depends on the type: string for number/pair/choice/text; array of strings for vector;
   2-D array of strings for matrix. Returns { ok, error? } — error means "could not read the answer" (not counted). */
export function checkAnswer(problem, input) {
  const tol = problem.tol || 0;
  try {
    switch (problem.answerType) {
      case 'number':
        return { ok: numMatches(parseNumber(input), problem.answer, tol) };
      case 'pair': {
        const w = specialWord(input);
        if (w) return { ok: problem.answer === w };
        const parts = splitList(input);
        if (parts.length !== 2) return { ok: false, error: 'Write two numbers like (2, −3)' + (problem.allowSpecial ? ', or "none" / "infinite"' : '') };
        if (!Array.isArray(problem.answer)) return { ok: false };
        return listMatches(parts, problem.answer, tol);
      }
      case 'vector': {
        const parts = Array.isArray(input) ? input : splitList(input);
        if (parts.some(p => !String(p).trim())) return { ok: false, error: 'Fill in every box' };
        return listMatches(parts, problem.answer, tol);
      }
      case 'matrix': {
        const rows = input;
        if (rows.flat().some(p => !String(p).trim())) return { ok: false, error: 'Fill in every box' };
        const ok = problem.answer.every((r, i) => r.every((a, j) => numMatches(parseNumber(rows[i][j]), a, tol)));
        return { ok };
      }
      case 'choice':
        if (input == null || input === '') return { ok: false, error: 'Pick an option' };
        return { ok: input === problem.answer };
      case 'text': {
        const n = x => normalize(x).toLowerCase().replace(/\s+/g, ' ');
        if (!n(input)) return { ok: false, error: 'Type an answer' };
        const acc = Array.isArray(problem.answer) ? problem.answer : [problem.answer];
        return { ok: acc.some(a => n(a) === n(input)) };
      }
    }
    return { ok: false, error: `Unknown answer type "${problem.answerType}"` };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/* plain ASCII form of a number the way a learner would type it: 5, -3/4, 0.25 */
export function typedNumber(n) {
  const r = Math.round(n);
  if (Math.abs(n - r) < 1e-9) return String(r);
  for (let d = 2; d <= 200; d++) {
    const p = Math.round(n * d);
    if (Math.abs(n * d - p) < 1e-9) return `${p}/${d}`;
  }
  return n.toFixed(4);
}

/* the correct answer in the form the input expects (used by the self-check and "Show solution") */
export function typedAnswer(problem) {
  const a = problem.answer;
  switch (problem.answerType) {
    case 'number': return typedNumber(a);
    case 'pair': return Array.isArray(a) ? `(${a.map(typedNumber).join(', ')})` : a;
    case 'vector': return a.map(typedNumber);
    case 'matrix': return a.map(r => r.map(typedNumber));
    default: return a;
  }
}
