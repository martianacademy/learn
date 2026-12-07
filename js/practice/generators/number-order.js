/* Track 1.1 — compare numbers (negatives, decimals, fractions) and add/subtract simple fractions. */
import { Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const SIGNS = ['<', '>', '='];
const HTML = { '<': '&lt;', '>': '&gt;', '=': '=' };
/* "= 0.75" when exact, "≈ 1.33" otherwise */
const approx = q => { const v = q.toNumber(), r = Math.round(v * 100) / 100; return (Math.abs(v - r) < 1e-12 ? '= ' : '≈ ') + String(r).replace('-', '−'); };
const qs = q => q.toString();                        // "−3/4"
const dec = q => { const v = q.toNumber(); return String(Math.round(v * 1e6) / 1e6).replace('-', '−'); };
const asDec = q => Number.isInteger(q.toNumber() * 100) || q.d === 8n || q.d === 16n;  // finite decimal we can show

export default {
  id: 'number-order',
  skill: 'num.order',
  title: 'Compare numbers and fractions',
  levels: 3,
  make(rng, level) {
    if (level <= 2) {
      let A, B, sa, sb;
      if (level === 1) {
        // integers and halves, often both negative
        const pick = () => new Q(rng.int(-20, 20), rng.pick([1, 1, 2]));
        A = pick(); B = rng.bool(0.1) ? A : pick();
        sa = asDec(A) ? dec(A) : qs(A); sb = asDec(B) ? dec(B) : qs(B);
      } else {
        // a fraction against a decimal or another fraction
        const fr = () => new Q(rng.nz(-11, 11), rng.pick([2, 3, 4, 5, 8, 10]));
        A = fr();
        if (rng.bool(0.15)) B = A; else { B = fr(); }
        sa = qs(A);
        sb = asDec(B) && rng.bool(0.6) ? dec(B) : qs(B);
      }
      const d = A.sub(B);
      const answer = d.isZero() ? '=' : d.n > 0n ? '>' : '<';
      return {
        prompt: `Which sign goes in the box? ${m(`${sa} ☐ ${sb}`)}`,
        answerType: 'choice', choices: SIGNS, answer, data: { a: [String(A.n), String(A.d)], b: [String(B.n), String(B.d)] },
        hint: 'Picture both numbers on the number line. The one further to the right is bigger. Among negative numbers, the one closer to 0 is bigger.',
        solution: steps(
          ...(sa !== dec(A) || sb !== dec(B) ? [step(`${sa} ${approx(A)},  ${sb} ${approx(B)}`, 'write both as decimals')] : []),
          step(answer === '=' ? 'the same point on the number line' : `${answer === '>' ? sa : sb} is further to the right on the number line`,
            A.n < 0n && B.n < 0n && answer !== '=' ? 'for two negative numbers, the one closer to 0 is bigger' : ''),
        ) + ans(`${sa} ${HTML[answer]} ${sb}`),
      };
    }
    // level 3: add or subtract two fractions
    const a = new Q(rng.nz(-7, 7), rng.pick([2, 3, 4, 5, 6])), b = new Q(rng.nz(-7, 7), rng.pick([2, 3, 4, 6, 8]));
    const op = rng.pick(['+', '−']);
    const r = op === '+' ? a.add(b) : a.sub(b);
    const L = Number(a.d) * Number(b.d) / gcd(Number(a.d), Number(b.d));
    const an = Number(a.n) * (L / Number(a.d)), bn = Number(b.n) * (L / Number(b.d));
    const show = q => (q.n < 0n ? `(${qs(q)})` : qs(q));
    return {
      prompt: `Work out ${m(`${qs(a)} ${op} ${show(b)}`)}. A fraction like 7/12 is fine.`,
      answerType: 'number', answer: r.toNumber(), data: { a: [String(a.n), String(a.d)], b: [String(b.n), String(b.d)], op },
      hint: 'Rewrite both fractions with the same bottom number (a common denominator), then add or subtract the top numbers.',
      solution: steps(
        step(`common denominator ${L}: ${[[a, an], [b, bn]].map(([q, t]) => (Number(q.d) === L ? qs(q) : `${qs(q)} = ${t}/${L}`)).join(',  ')}`.replace(/-/g, '−'), 'multiply top and bottom by the same number'),
        step(`(${an} ${op} ${bn < 0 ? `(${bn})` : bn}) / ${L} = ${op === '+' ? an + bn : an - bn}/${L}${qs(r) === `${op === '+' ? an + bn : an - bn}/${L}`.replace(/-/g, '−') ? '' : ` = ${qs(r)}`}`.replace(/-/g, '−'), 'add or subtract the tops, then simplify'),
      ) + ans(qs(r)),
    };
  },
  verify(p) {
    const [an, ad] = p.data.a.map(Number), [bn, bd] = p.data.b.map(Number);
    if (p.answerType === 'choice') {
      // independent: cross-multiply (denominators are positive)
      const l = an * bd, r = bn * ad;
      return p.choices.includes(p.answer) && p.answer === (l > r ? '>' : l < r ? '<' : '=');
    }
    // independent: floating-point arithmetic
    const v = p.data.op === '+' ? an / ad + bn / bd : an / ad - bn / bd;
    return Math.abs(v - p.answer) < 1e-9;
  },
};

function gcd(a, b) { while (b) [a, b] = [b, a % b]; return Math.abs(a); }
