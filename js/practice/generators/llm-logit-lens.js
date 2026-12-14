import { num, pn, fmt, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* The logit lens on a toy model (lesson 9.11): a middle layer's residual vector x → final RMSNorm (gains all 1,
   ε ignored) → logit of word w = h · E[w] (tied unembedding) → softmax.
   Level 1: x has entries ±c, so rms = c and h has entries ±1 — find one word's logit (a whole number).
   Level 2: which word would the lens pick? (The norm divides every logit by the same positive number, so the top word
            is the one with the largest x · E[w].)
   Level 3: level-1 setup, then the lens probability of the top word (2 decimals). */
const WORDS = ['mars', 'jupiter', 'moon', 'red', 'sun'];
const row = (rng, d) => Array.from({ length: d }, () => rng.int(-2, 2));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

function table(words, E) {
  return `<table class="mini"><tbody>${words.map((w, i) => `<tr><td>E[${w}]</td><td>${m(vecStr(E[i]))}</td></tr>`).join('')}</tbody></table>`;
}

export default {
  id: 'llm-logit-lens',
  skill: 'llm.logit-lens',
  title: 'Logit lens by hand',
  levels: 3,
  make(rng, level) {
    const d = 4, words = rng.shuffle(WORDS.slice()).slice(0, 3);
    if (level === 2) {
      let x, E, z;
      do {
        x = Array.from({ length: d }, () => rng.nz(-3, 3));
        E = words.map(() => row(rng, d));
        z = E.map(r => dot(x, r));
      } while ((() => { const s = z.slice().sort((a, b) => b - a); return s[0] - s[1] < 1; })());
      const best = z.indexOf(Math.max(...z));
      return {
        prompt: `A middle layer's residual vector is ${m(`x = ${vecStr(x)}`)}. The unembedding rows are:${table(words, E)}Applying the logit lens (final RMSNorm with all gains 1, then a dot product with each row), which word comes out on top?`,
        answerType: 'choice', choices: words.slice(), answer: words[best], data: { x, E, words },
        hint: 'RMSNorm divides x by one positive number, which shrinks every logit by the same factor. So just compare x · E[w].',
        solution: steps(
          ...words.map((w, i) => step(`x · E[${w}] = ${x.map((v, k) => `${pn(v)}·${pn(E[i][k])}`).join(' + ')} = ${num(z[i])}`)),
          step(`the largest is ${words[best]}`, 'dividing by the rms keeps the order'),
        ) + ans(words[best]),
      };
    }
    const c = rng.pick([0.5, 1, 2, 3, 4]);
    const sg = Array.from({ length: d }, () => (rng.bool() ? 1 : -1));
    const x = sg.map(s => s * c);
    let E, z;
    do { E = words.map(() => row(rng, d)); z = E.map(r => dot(sg, r)); } while (level === 3 && (Math.max(...z) - z.slice().sort((a, b) => b - a)[1] < 1));
    const ask = level === 1 ? rng.int(0, 2) : z.indexOf(Math.max(...z));
    const intro = `A middle layer's residual vector is ${m(`x = ${vecStr(x)}`)}. The logit lens applies the final RMSNorm (all gains 1; ignore ε) and then takes the dot product with each unembedding row:${table(words, E)}`;
    const work = [
      step(`rms = √((${x.map(v => `${pn(v)}²`).join(' + ')}) / 4) = √${num(c * c)} = ${num(c)}`),
      step(`h = x / ${num(c)} = ${vecStr(sg)}`),
    ];
    if (level === 1) {
      work.push(step(`logit(${words[ask]}) = h · E[${words[ask]}] = ${sg.map((v, k) => `${pn(v)}·${pn(E[ask][k])}`).join(' + ')} = ${num(z[ask])}`));
      return {
        prompt: `${intro}What is the lens logit for ${m(words[ask])}?`,
        answerType: 'number', answer: z[ask], data: { x, E, ask },
        hint: 'First divide x by its rms (all entries have the same size, so the rms is that size). Then multiply with the word’s row position by position and add.',
        solution: steps(...work) + ans(num(z[ask])),
      };
    }
    const ex = z.map(v => Math.exp(v)), S = ex.reduce((a, b) => a + b, 0), P = ex[ask] / S;
    work.push(step(`logits: ${words.map((w, i) => `${w} ${num(z[i])}`).join(', ')}`));
    work.push(step(`p(${words[ask]}) = e^${pn(z[ask])} / (${z.map(v => `e^${pn(v)}`).join(' + ')}) = ${fmt(ex[ask], 3)} / ${fmt(S, 3)} ≈ ${fmt(P, 4)}`, 'softmax over these 3 words'));
    return {
      prompt: `${intro}Treat these 3 words as the whole vocabulary. What probability does the lens give its top word, ${m(words[ask])}? Round to 2 decimal places.`,
      answerType: 'number', answer: P, tol: 0.005, data: { x, E, ask },
      hint: 'Normalise x (divide by its rms), compute the 3 logits, then softmax: e^(logit) divided by the sum of all three.',
      solution: steps(...work) + ans(P.toFixed(2)),
    };
  },
  verify(p) {
    const { x, E } = p.data;
    const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
    const z = E.map(r => r.reduce((s, v, k) => s + (x[k] / rms) * v, 0));      // full lens, with the norm
    if (p.answerType === 'choice') {
      const best = z.indexOf(Math.max(...z));
      return p.data.words[best] === p.answer;
    }
    const { ask } = p.data;
    if (Number.isInteger(p.answer) && p.tol === undefined) return Math.abs(z[ask] - p.answer) < 1e-9;
    const t = z.reduce((s, v) => s + Math.exp(v - z[ask]), 0);
    return Math.abs(1 / t - p.answer) < 1e-12;
  },
};
