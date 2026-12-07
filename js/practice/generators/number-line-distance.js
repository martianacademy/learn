/* Track 1.1 — distance between two numbers on the number line, |a − b|, and absolute value. */
import { Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const qs = q => q.toString();
const br = q => (q.n < 0n ? `(${qs(q)})` : qs(q));

export default {
  id: 'number-line-distance',
  skill: 'num.distance',
  title: 'Distance on the number line',
  levels: 3,
  make(rng, level) {
    let a, b;
    if (level === 1) { a = new Q(rng.int(-10, 10)); b = new Q(rng.int(-10, 10)); if (a.eq(b)) b = b.add(rng.nz(-4, 4)); }
    else if (level === 2) { a = new Q(rng.int(-20, 20), 2); b = new Q(rng.int(-20, 20), 2); if (a.eq(b)) b = b.add(new Q(rng.nz(-5, 5), 2)); }
    else { a = new Q(rng.nz(-9, 9), rng.pick([2, 3, 4])); b = new Q(rng.int(-9, 9), rng.pick([1, 2, 4])); if (a.eq(b)) b = b.add(1); }
    const show = q => (level === 2 ? String(q.toNumber()).replace('-', '−') : qs(q));
    const diff = a.sub(b), d = diff.n < 0n ? diff.neg() : diff;
    return {
      prompt: `How far apart are ${m(show(a))} and ${m(show(b))} on the number line?${level === 3 ? ' A fraction is fine.' : ''}`,
      answerType: 'number', answer: d.toNumber(), data: { a: [String(a.n), String(a.d)], b: [String(b.n), String(b.d)] },
      hint: 'Subtract one number from the other and drop the minus sign if there is one: distance = |a − b|.',
      solution: steps(
        step(`${show(a)} − ${level === 2 ? (b.n < 0n ? `(${show(b)})` : show(b)) : br(b)} = ${level === 2 ? show(diff) : qs(diff)}`, 'subtract'),
        step(`|${level === 2 ? show(diff) : qs(diff)}| = ${level === 2 ? show(d) : qs(d)}`, 'a distance is never negative'),
      ) + ans(level === 2 ? show(d) : qs(d)),
    };
  },
  verify(p) {
    // independent: biggest minus smallest, in floating point
    const a = Number(p.data.a[0]) / Number(p.data.a[1]), b = Number(p.data.b[0]) / Number(p.data.b[1]);
    return Math.abs((Math.max(a, b) - Math.min(a, b)) - p.answer) < 1e-9 && p.answer > 0;
  },
};
