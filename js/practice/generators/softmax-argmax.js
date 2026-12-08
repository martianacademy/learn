import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'softmax-argmax',
  skill: 'ml.softmax-argmax',
  title: 'Softmax class prediction',
  levels: 3,
  make(rng, level) {
    const k = level === 1 ? 4 : 3;
    const choices = Array.from({ length: k }, (_, i) => `Class ${i}`);
    if (level === 1) {
      // Given 4 logits with a unique max, pick the highest-probability class
      const z = Array.from({ length: k }, () => rng.int(-6, 6));
      const best = rng.int(0, k - 1);
      const curMax = Math.max(...z);
      z[best] = curMax + rng.int(1, 3);
      const answer = `Class ${best}`;
      return {
        prompt: `A softmax classifier outputs logits ${m(`z = ${vecStr(z)}`)} for classes 0, 1, 2, 3. Which class gets the <b>highest probability</b>?`,
        answerType: 'choice', choices, answer, data: { z },
        hint: 'Softmax preserves order: the largest logit always produces the largest probability.',
        solution: steps(
          step(`Compare logits: ${z.map((v, i) => `z_${i} = ${num(v)}`).join(', ')}`),
          step(`Largest logit is z_${best} = ${num(z[best])} → Class ${best}`, 'e^z is strictly increasing'),
        ) + ans(answer),
      };
    }

    if (level === 2) {
      // Given W (3x2), b (3), x (2), compute logits z = Wx + b and pick argmax class
      let W, b, x, z, best;
      for (;;) {
        W = Array.from({ length: 3 }, () => [rng.int(-3, 3), rng.int(-3, 3)]);
        b = Array.from({ length: 3 }, () => rng.int(-3, 3));
        x = [rng.int(-3, 3), rng.int(-3, 3)];
        if (x[0] === 0 && x[1] === 0) continue;
        z = W.map((r, i) => r[0] * x[0] + r[1] * x[1] + b[i]);
        const mx = Math.max(...z);
        if (z.filter(v => v === mx).length === 1) { best = z.indexOf(mx); break; }
      }
      const answer = `Class ${best}`;
      return {
        prompt: `A linear classifier uses ${m('z = Wx + b')} with ${m('W')} = ${matHTML(W)} ${m(`b = ${vecStr(b)}`)} and input ${m(`x = ${vecStr(x)}`)}. Which class (0, 1, or 2) does softmax predict?`,
        answerType: 'choice', choices, answer, data: { W, b, x, z },
        hint: 'Compute each row’s dot product with x plus its bias to get z₀, z₁, z₂, then pick the index of the largest logit.',
        solution: steps(
          ...W.map((r, i) => step(`z_${i} = ${pn(r[0])}·${pn(x[0])} + ${pn(r[1])}·${pn(x[1])} + ${pn(b[i])} = ${num(z[i])}`)),
          step(`Largest logit is z_${best} = ${num(z[best])} → Class ${best}`),
        ) + ans(answer),
      };
    }

    // Level 3: shift invariance — adding constant c to all logits leaves softmax probabilities unchanged; compute one probability given e^(z - max)
    // Better yet: compute softmax probability of winning class when logits are shifted by max and one logit is ahead by ln(2)/etc., OR compute Wx+b in 3D!
    let W, b, x, z, best;
    for (;;) {
      W = Array.from({ length: 3 }, () => [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]);
      b = Array.from({ length: 3 }, () => rng.int(-3, 3));
      x = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)];
      if (x.every(v => v === 0)) continue;
      z = W.map((r, i) => r[0] * x[0] + r[1] * x[1] + r[2] * x[2] + b[i]);
      const mx = Math.max(...z);
      if (z.filter(v => v === mx).length === 1) { best = z.indexOf(mx); break; }
    }
    const answer = `Class ${best}`;
    return {
      prompt: `A 3-class linear model computes ${m('z = Wx + b')} with ${m('W')} = ${matHTML(W)} ${m(`b = ${vecStr(b)}`)} on ${m(`x = ${vecStr(x)}`)}. Which class does it predict?`,
      answerType: 'choice', choices, answer, data: { W, b, x, z },
      hint: 'Multiply each row of W by x, add the matching entry of b, and pick the class with the largest score.',
      solution: steps(
        ...W.map((r, i) => step(`z_${i} = ${r.map((v, j) => `${pn(v)}·${pn(x[j])}`).join(' + ')} + ${pn(b[i])} = ${num(z[i])}`)),
        step(`Largest score is z_${best} = ${num(z[best])} → Class ${best}`),
      ) + ans(answer),
    };
  },
  verify(p) {
    // independent: compute actual stabilized softmax probabilities and pick argmax(probs)
    const d = p.data;
    const z = d.W ? d.W.map((r, i) => r.reduce((s, v, j) => s + v * d.x[j], d.b[i])) : d.z;
    const mx = Math.max(...z);
    const exps = z.map(v => Math.exp(v - mx));
    const sum = exps.reduce((s, v) => s + v, 0);
    const probs = exps.map(v => v / sum);
    let best = 0;
    for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
    return p.answer === `Class ${best}`;
  },
};
