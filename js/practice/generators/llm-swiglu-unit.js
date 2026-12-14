/* 9.6 — one SwiGLU hidden unit: SiLU(z) = z / (1 + e^−z); h = SiLU(gate) · up; at level 3 two units write into one
   output number through W_down. verify() uses the tanh form of the sigmoid: σ(z) = (1 + tanh(z/2)) / 2. */
import { num, pn, par } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const f3 = v => num(Math.round(v * 1000) / 1000);
const p3 = v => par(f3(v));                         // bracket a negative inside a product
const fx2 = v => v.toFixed(2).replace('-', '−');
const silu = z => z / (1 + Math.exp(-z));

export default {
  id: 'llm-swiglu-unit',
  skill: 'llm.swiglu',
  title: 'SwiGLU hidden unit',
  levels: 3,
  make(rng, level) {
    const gz = () => rng.pick([-3, -2, -1, -0.5, 0.5, 1, 2, 3]);
    const uz = () => rng.pick([-3, -2, -1, 1, 2, 3, 4]);
    if (level === 1) {
      const z = gz(), a = silu(z);
      return {
        prompt: `The gate of one SwiGLU hidden unit has the value ${m(`z = ${num(z)}`)}. What is ${m('SiLU(z) = z / (1 + e^(−z))')}? Round to 2 decimal places.`,
        answerType: 'number', answer: a, tol: 0.005, data: { level, z },
        hint: 'Compute e^(−z) first (e ≈ 2.718), add 1, then divide z by that.',
        solution: steps(step(`e^(−z) = e^${pn(-z)} ≈ ${f3(Math.exp(-z))}`), step(`SiLU(${num(z)}) = ${num(z)} / (1 + ${f3(Math.exp(-z))}) ≈ ${f3(a)}`, `SiLU(z) = z·σ(z): here a share σ(z) ≈ ${f3(1 / (1 + Math.exp(-z)))} of z passes the gate`)) + ans(fx2(a)),
      };
    }
    if (level === 2) {
      const z = gz(), u = uz(), a = silu(z), h = a * u;
      return {
        prompt: `One hidden unit of a SwiGLU MLP has gate value ${m(`z = ${num(z)}`)} and up value ${m(`u = ${num(u)}`)}. What is ${m('h = SiLU(z) · u')}? Round to 2 decimal places.`,
        answerType: 'number', answer: h, tol: 0.005, data: { level, z, u },
        hint: 'SiLU(z) = z / (1 + e^(−z)). Then multiply by the up value.',
        solution: steps(step(`SiLU(${num(z)}) = ${num(z)} / (1 + e^${pn(-z)}) ≈ ${f3(a)}`), step(`h = ${p3(a)} · ${pn(u)} ≈ ${f3(h)}`, 'the gate scales the up value')) + ans(fx2(h)),
      };
    }
    const z = [gz(), gz()], u = [uz(), uz()], w = [rng.pick([-2, -1, 1, 2]), rng.pick([-2, -1, 1, 2])];
    const a = z.map(silu), h = a.map((v, i) => v * u[i]), out = h[0] * w[0] + h[1] * w[1];
    return {
      prompt: `A tiny SwiGLU MLP has 2 hidden units. Gate values ${m(`z = (${num(z[0])}, ${num(z[1])})`)}, up values ${m(`u = (${num(u[0])}, ${num(u[1])})`)}. The column of ${m('W_down')} for output number 1 is ${m(`(${num(w[0])}, ${num(w[1])})`)}. What is output number 1, ${m('h₁·w₁ + h₂·w₂')} with ${m('hᵢ = SiLU(zᵢ)·uᵢ')}? Round to 2 decimal places.`,
      answerType: 'number', answer: out, tol: 0.005, data: { level, z, u, w },
      hint: 'Work out each hidden unit h = SiLU(z)·u, then take the dot product with the W_down column.',
      solution: steps(
        step(`h₁ = SiLU(${num(z[0])}) · ${pn(u[0])} ≈ ${p3(a[0])} · ${pn(u[0])} ≈ ${f3(h[0])}`),
        step(`h₂ = SiLU(${num(z[1])}) · ${pn(u[1])} ≈ ${p3(a[1])} · ${pn(u[1])} ≈ ${f3(h[1])}`),
        step(`out = ${p3(h[0])}·${pn(w[0])} + ${p3(h[1])}·${pn(w[1])} ≈ ${f3(out)}`, 'W_down mixes the hidden units back into the model width'),
      ) + ans(fx2(out)),
    };
  },
  verify(p) {
    const sig = z => (1 + Math.tanh(z / 2)) / 2;
    const s = z => z * sig(z);
    const d = p.data;
    const want = d.level === 1 ? s(d.z) : d.level === 2 ? s(d.z) * d.u : s(d.z[0]) * d.u[0] * d.w[0] + s(d.z[1]) * d.u[1] * d.w[1];
    return Math.abs(want - p.answer) < 1e-9;
  },
};
