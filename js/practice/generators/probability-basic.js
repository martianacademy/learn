import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const COLORS = ['red', 'blue', 'green'];
const DIE_EVENTS = {
  even: { text: 'an even number', test: r => r % 2 === 0 },
  odd: { text: 'an odd number', test: r => r % 2 === 1 },
  gt: { text: k => `a number greater than ${k}`, test: (r, k) => r > k },
  le: { text: k => `${k} or less`, test: (r, k) => r <= k },
  mult3: { text: 'a multiple of 3', test: r => r % 3 === 0 },
};

/* outcomes of one draw from the bag / one die roll */
const outcomes = d => (d.kind === 'die' || d.kind === 'dice' ? [1, 2, 3, 4, 5, 6] : COLORS.flatMap((c, i) => Array(d.counts[i]).fill(c)));
function event(d) {
  if (d.kind === 'die') { const E = DIE_EVENTS[d.ev]; return r => E.test(r, d.k); }
  if (d.kind === 'dice') return (a, b) => a + b === d.sum;
  if (d.kind === 'bag2') return (a, b) => a === d.c1 && b === d.c2;
  if (d.kind === 'bagor') return a => a === d.c1 || a === d.c2;
  if (d.kind === 'bagnot') return a => a !== d.c1;
  return a => a === d.c1;
}

export default {
  id: 'probability-basic',
  skill: 'prob.basic',
  title: 'Basic probability',
  levels: 3,
  make(rng, level) {
    const counts = [rng.int(1, 6), rng.int(1, 6), rng.int(1, 6)], N = counts[0] + counts[1] + counts[2];
    // "marbles: 6 red, 4 blue and 1 green" reads correctly for any count, including 1
    const bag = `A bag holds marbles: ${counts[0]} red, ${counts[1]} blue and ${counts[2]} green.`;
    const ci = rng.int(0, 2), c1 = COLORS[ci];
    let d, prompt, st, hint;
    const useDie = rng.bool(0.4);
    if (level === 1 && useDie) {
      const ev = rng.pick(Object.keys(DIE_EVENTS)), k = rng.int(1, 5);
      d = { kind: 'die', ev, k };
      const E = DIE_EVENTS[ev], txt = typeof E.text === 'function' ? E.text(k) : E.text;
      const good = [1, 2, 3, 4, 5, 6].filter(r => E.test(r, k));
      prompt = `You roll a fair six-sided die. What is the probability of rolling ${txt}? Give a fraction.`;
      hint = 'Probability = (number of outcomes you want) / (number of equally likely outcomes).';
      st = [step(`wanted outcomes: ${good.join(', ')} → ${good.length} of 6`), step(`P = ${good.length}/6${num(good.length / 6) === `${good.length}/6` ? '' : ` = ${num(good.length / 6)}`}`)];
    } else if (level === 1) {
      d = { kind: 'bag', counts, c1 };
      prompt = `${bag} You take one marble without looking. What is the probability that it is ${c1}? Give a fraction.`;
      hint = 'Probability = (number of marbles of that colour) / (total number of marbles).';
      st = [step(`total = ${counts.join(' + ')} = ${N}`), step(`P(${c1}) = ${counts[ci]}/${N}${num(counts[ci] / N) === `${counts[ci]}/${N}` ? '' : ` = ${num(counts[ci] / N)}`}`)];
    } else if (level === 2) {
      if (rng.bool()) {
        d = { kind: 'bagnot', counts, c1 };
        prompt = `${bag} You take one marble without looking. What is the probability that it is <b>not</b> ${c1}?`;
        hint = 'P(not A) = 1 − P(A).';
        st = [step(`P(${c1}) = ${counts[ci]}/${N}`), step(`P(not ${c1}) = 1 − ${counts[ci]}/${N} = ${N - counts[ci]}/${N} = ${num((N - counts[ci]) / N)}`, 'complement rule')];
      } else {
        const cj = (ci + rng.int(1, 2)) % 3, c2 = COLORS[cj];
        d = { kind: 'bagor', counts, c1, c2 };
        prompt = `${bag} You take one marble without looking. What is the probability that it is ${c1} <b>or</b> ${c2}?`;
        hint = 'A marble cannot be two colours at once, so add the two probabilities.';
        st = [step(`P(${c1}) + P(${c2}) = ${counts[ci]}/${N} + ${counts[cj]}/${N} = ${counts[ci] + counts[cj]}/${N} = ${num((counts[ci] + counts[cj]) / N)}`, 'the two events cannot happen together, so add')];
      }
    } else if (useDie) {
      const sum = rng.int(2, 12);
      d = { kind: 'dice', sum };
      const pairs = [];
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === sum) pairs.push(`(${a},${b})`);
      prompt = `You roll two fair dice. What is the probability that the two numbers add up to ${sum}?`;
      hint = 'There are 6·6 = 36 equally likely pairs. Count the pairs with that sum.';
      st = [step(`pairs with sum ${sum}: ${pairs.join(' ')} → ${pairs.length}`), step(`P = ${pairs.length}/36 = ${num(pairs.length / 36)}`)];
    } else {
      const cj = rng.int(0, 2), c2 = COLORS[cj];
      d = { kind: 'bag2', counts, c1, c2 };
      const p1 = counts[ci] / N, p2 = counts[cj] / N;
      prompt = `${bag} You take one marble, note its colour, <b>put it back</b>, and take a second marble. What is the probability that the first is ${c1} and the second is ${c2}?`;
      hint = 'With the marble put back, the two draws are independent: multiply the two probabilities.';
      st = [step(`P(${c1}) = ${counts[ci]}/${N},  P(${c2}) = ${counts[cj]}/${N}`), step(`P = ${counts[ci]}/${N} · ${counts[cj]}/${N} = ${counts[ci] * counts[cj]}/${N * N} = ${num(p1 * p2)}`, 'independent events: multiply')];
    }
    const answer = probOf(d);
    return { prompt, answerType: 'number', answer, tol: 1e-9, data: d, hint, solution: steps(...st) + ans(num(answer)) };
  },
  verify(p) {
    // independent: list every equally likely outcome and count (exact integers)
    const d = p.data, O = outcomes(d), E = event(d);
    let good = 0, all = 0;
    if (d.kind === 'dice' || d.kind === 'bag2') { for (const a of O) for (const b of O) { all++; if (E(a, b)) good++; } }
    else for (const a of O) { all++; if (E(a)) good++; }
    return Math.abs(good / all - p.answer) < 1e-12;
  },
};

/* make()'s answer: from the counts with the probability rules (sum / complement / product) */
function probOf(d) {
  if (d.kind === 'die') { const E = DIE_EVENTS[d.ev]; return [1, 2, 3, 4, 5, 6].filter(r => E.test(r, d.k)).length / 6; }
  if (d.kind === 'dice') return (6 - Math.abs(d.sum - 7)) / 36;
  const N = d.counts.reduce((a, b) => a + b, 0), P = c => d.counts[COLORS.indexOf(c)] / N;
  if (d.kind === 'bag') return P(d.c1);
  if (d.kind === 'bagnot') return 1 - P(d.c1);
  if (d.kind === 'bagor') return P(d.c1) + P(d.c2);
  return P(d.c1) * P(d.c2);
}
