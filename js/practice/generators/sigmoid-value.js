import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'sigmoid-value',
  skill: 'ml.sigmoid',
  title: 'Sigmoid probability',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // Exact rational sigmoid values by giving e^(-z) = k directly (plus z = 0)
      const k = rng.pick([0, 1, 3, 4, 7, 9, 19, 1 / 3, 1 / 4, 1 / 9]);
      if (k === 0) {
        return {
          prompt: `Compute ${m('σ(0) = 1 / (1 + e⁰)')}.`,
          answerType: 'number', answer: 0.5, data: { z: 0 },
          hint: 'Anything to the power 0 is 1, so e⁰ = 1.',
          solution: steps(step('e⁰ = 1'), step('σ(0) = 1 / (1 + 1) = 1/2 = 0.5')) + ans('0.5'),
        };
      }
      const p = 1 / (1 + k);
      const z = -Math.log(k);
      const kStr = num(k);
      return {
        prompt: `Suppose for some score ${m('z')} you know ${m(`e^(−z) = ${kStr}`)}. Find ${m('σ(z) = 1 / (1 + e^(−z))')}.`,
        answerType: 'number', answer: p, tol: 1e-9, data: { z, k },
        hint: 'Plug the given value of e^(−z) straight into 1 / (1 + e^(−z)).',
        solution: steps(
          step(`σ(z) = 1 / (1 + ${kStr}) = 1 / ${num(1 + k)} = ${num(p)}`),
        ) + ans(num(p)),
      };
    }
    if (level === 2) {
      const z = rng.pick([-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3]);
      const emz = Math.exp(-z);
      const p = 1 / (1 + emz);
      const emzStr = emz.toFixed(4);
      return {
        prompt: `Compute ${m(`σ(${num(z)})`)} given ${m(`e^(${num(-z)}) ≈ ${emzStr}`)}. Round to 2 decimal places.`,
        answerType: 'number', answer: p, tol: 0.005, data: { z },
        hint: 'Use σ(z) = 1 / (1 + e^(−z)). Positive z gives a probability above 0.5; negative z gives one below 0.5.',
        solution: steps(
          step(`σ(${num(z)}) = 1 / (1 + ${emzStr}) = 1 / ${(1 + emz).toFixed(4)} ≈ ${p.toFixed(4)}`),
        ) + ans(`≈ ${p.toFixed(2)}`),
      };
    }
    // Level 3: compute z = w·x + b first, then sigmoid using given e^(-z)
    let w, x, b, z;
    do {
      w = [rng.int(-2, 2), rng.int(-2, 2)];
      x = [rng.int(-2, 2), rng.int(-2, 2)];
      b = rng.int(-2, 2);
      z = w[0] * x[0] + w[1] * x[1] + b;
    } while (z < -3 || z > 3 || (w[0] === 0 && w[1] === 0));
    const emz = Math.exp(-z);
    const p = 1 / (1 + emz);
    const emzStr = emz.toFixed(4);
    const exact = z === 0;
    return {
      prompt: `For ${m(`w = ${vecStr(w)}`)}, ${m(`b = ${num(b)}`)}, and ${m(`x = ${vecStr(x)}`)}, find ${m('p = σ(w·x + b)')}` +
        (exact ? '.' : ` (use ${m(`e^(${num(-z)}) ≈ ${emzStr}`)}; round to 2 decimal places).`),
      answerType: 'number', answer: p, tol: exact ? 0 : 0.005, data: { w, b, x, z },
      hint: 'First compute z = w₁x₁ + w₂x₂ + b, then plug z into σ(z) = 1 / (1 + e^(−z)).',
      solution: steps(
        step(`z = ${pn(w[0])}·${pn(x[0])} + ${pn(w[1])}·${pn(x[1])} + ${pn(b)} = ${num(z)}`, 'linear score'),
        step(`p = σ(${num(z)}) = 1 / (1 + ${exact ? '1' : emzStr}) ${exact ? '= 0.5' : `≈ ${p.toFixed(4)}`}`),
      ) + ans(exact ? '0.5' : `≈ ${p.toFixed(2)}`),
    };
  },
  verify(p) {
    // independent: e^z / (1 + e^z), and recompute z from w·x + b when present
    const d = p.data;
    const z = d.w ? d.w[0] * d.x[0] + d.w[1] * d.x[1] + d.b : d.z;
    const ez = Math.exp(z);
    const check = ez / (1 + ez);
    return Math.abs(check - p.answer) < 1e-9 && p.answer > 0 && p.answer < 1;
  },
};
