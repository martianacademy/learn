/* 9.7 — top-k and top-p (nucleus) filtering, then renormalising the kept probabilities so they add up to 1.
   Five candidate tokens with whole-percent probabilities. Top-p keeps the smallest set of most likely tokens whose
   probabilities add up to at least p (no exact ties with p are generated).
   verify(): a token is kept by top-k when fewer than k tokens beat it, and by top-p when the tokens that beat it hold
   less than p in total; then p_i / Σ kept. */
import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const WORDS = ['blue', 'clear', 'dark', 'grey', 'falling', 'cloudy', 'bright', 'empty'];

function pickProbs(rng) {
  /* build from the smallest up so all five are different and the largest is the rest of 100 */
  for (;;) {
    const e = rng.int(1, 5), d = e + rng.int(1, 7), c = d + rng.int(2, 9), b = c + rng.int(2, 14);
    const a = 100 - b - c - d - e;
    if (a > b + 1 && a <= 60) return [a, b, c, d, e];
  }
}

export default {
  id: 'llm-topk-topp-renorm',
  skill: 'llm.topk-topp',
  title: 'Top-k and top-p renormalisation',
  levels: 3,
  make(rng, level) {
    const P = pickProbs(rng);
    const words = rng.shuffle(WORDS.slice()).slice(0, 5);
    let kept, rule, ruleTxt, ruleSteps;
    if (level === 1) {
      const k = rng.pick([2, 3]);
      kept = [0, 1, 2, 3, 4].slice(0, k);
      rule = { k }; ruleTxt = `top-k with ${m(`k = ${k}`)}`;
      ruleSteps = [step(`keep the ${k} most likely: ${kept.map(i => words[i]).join(', ')}`, 'top-k ignores how big the probabilities are')];
    } else {
      let p, cut;
      for (;;) {
        p = rng.pick([0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9]);
        let cum = 0; cut = 0;
        while (cum < p * 100 - 1e-9) cum += P[cut++];
        if (Math.abs(cum - p * 100) > 1e-9 && cut >= 2) break;   // no exact tie, and at least 2 kept
      }
      kept = [0, 1, 2, 3, 4].slice(0, cut);
      rule = { p }; ruleTxt = `top-p with ${m(`p = ${num(p)}`)}`;
      let cum = 0;
      const sums = kept.map(i => (cum += P[i], `${cum}%`));
      ruleSteps = [step(`running total, most likely first: ${sums.join(' → ')}`, `stop at the first total that reaches ${Math.round(p * 100)}%`),
        step(`keep ${kept.length}: ${kept.map(i => words[i]).join(', ')}`)];
    }
    const tgt = rng.pick(kept);
    const S = kept.reduce((s, i) => s + P[i], 0);
    const answer = P[tgt] / S;
    /* level 3: show the list in a shuffled order so the learner has to sort it */
    const shown = level === 3 ? rng.shuffle([0, 1, 2, 3, 4]) : [0, 1, 2, 3, 4];
    const list = shown.map(i => `${words[i]} ${P[i]}%`).join(', ');
    return {
      prompt: `The next-token probabilities are ${m(list)}. After ${ruleTxt} and renormalising, what is the probability of <b>${words[tgt]}</b>? A fraction or 2 decimal places.`,
      answerType: 'number', answer, tol: 0.005,
      data: { P, tgt, rule },
      hint: level === 1 ? 'Keep the k most likely tokens, add up their probabilities, and divide by that sum.'
        : 'Sort from most to least likely and keep adding until the total reaches p. Then divide by the kept total.',
      solution: steps(...ruleSteps,
        step(`kept total = ${kept.map(i => P[i]).join(' + ')} = ${S}%`),
        step(`p(${words[tgt]}) = ${P[tgt]} / ${S} = ${num(answer)}${Number.isInteger(answer * 100) ? '' : ` ≈ ${answer.toFixed(3)}`}`, 'renormalise so the kept probabilities add up to 1')) + ans(num(answer)),
    };
  },
  verify(p) {
    const { P, tgt, rule } = p.data;
    const keptBy = i => {
      const better = P.filter(v => v > P[i]);
      if (rule.k) return better.length < rule.k;
      return better.reduce((s, v) => s + v, 0) < rule.p * 100 - 1e-9;
    };
    const kept = P.map((_, i) => i).filter(keptBy);
    if (!kept.includes(tgt)) return false;
    return Math.abs(P[tgt] / kept.reduce((s, i) => s + P[i], 0) - p.answer) < 1e-12;
  },
};
