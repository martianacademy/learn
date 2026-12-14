import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* L(w) = k·(w − c)²  →  dL/dw = 2k·(w − c);  update  w ← w − η·dL/dw */
const g1 = (k, c, w) => 2 * k * (w - c);
const sq = (name, c) => (c === 0 ? `${name}²` : `(${name} ${c < 0 ? '+' : '−'} ${Math.abs(c)})²`);

export default {
  id: 'gd-step',
  skill: 'calc.gd',
  title: 'Gradient descent step',
  levels: 3,
  make(rng, level) {
    const eta = rng.pick([0.1, 0.25, 0.5]);
    if (level === 2) {
      const c = [rng.int(-3, 3), rng.int(-3, 3)], k = [1, rng.pick([2, 3])], w = [rng.int(-4, 4), rng.int(-4, 4)];
      if (w[0] === c[0] && w[1] === c[1]) w[0] = c[0] + 2;
      const etas = rng.pick([0.1, 0.05]);
      const g = [g1(k[0], c[0], w[0]), g1(k[1], c[1], w[1])], nw = [w[0] - etas * g[0], w[1] - etas * g[1]];
      const Ls = `${sq('w₁', c[0])} + ${k[1]}${sq('w₂', c[1])}`;
      return {
        prompt: `Loss ${m(`L(w₁, w₂) = ${Ls}`)}. Start at ${m(`w = (${num(w[0])}, ${num(w[1])})`)} with learning rate ${m(`η = ${num(etas)}`)}. Where is ${m('w')} after one gradient-descent step?`,
        answerType: 'vector', answer: nw, tol: 1e-9, labels: ['w₁', 'w₂'], data: { k, c, w, eta: etas },
        hint: 'Gradient = (∂L/∂w₁, ∂L/∂w₂). New w = old w − η·gradient, entry by entry.',
        solution: steps(
          step(`∂L/∂w₁ = ${2 * k[0]}(w₁ − ${pn(c[0])}) = ${num(g[0])}`, 'chain rule on the first square'),
          step(`∂L/∂w₂ = ${2 * k[1]}(w₂ − ${pn(c[1])}) = ${num(g[1])}`),
          step(`w₁ = ${num(w[0])} − ${num(etas)}·${pn(g[0])} = ${num(nw[0])}`),
          step(`w₂ = ${num(w[1])} − ${num(etas)}·${pn(g[1])} = ${num(nw[1])}`),
        ) + ans(`(${num(nw[0])}, ${num(nw[1])})`),
      };
    }
    const k = rng.pick([1, 1, 2]), c = rng.int(-4, 4);
    let w0 = rng.int(-5, 6);
    if (w0 === c) w0 = c + 3;
    const nSteps = level === 1 ? 1 : 2;
    const e = k === 2 ? (eta === 0.1 ? 0.1 : 0.2) : (eta === 0.5 ? 0.4 : eta); // keep 2kη < 1: no overshoot, no one-step landing
    const ws = [w0];
    for (let i = 0; i < nSteps; i++) ws.push(ws[i] - e * g1(k, c, ws[i]));
    const Ls = `${k === 1 ? '' : k}${sq('w', c)}`;
    const st = [step(`dL/dw = ${2 * k}(w − ${pn(c)})`, 'chain rule: 2·(inside)·1, times the factor in front')];
    for (let i = 0; i < nSteps; i++) {
      const g = g1(k, c, ws[i]);
      st.push(step(`step ${i + 1}: gradient at ${num(ws[i])} is ${2 * k}·(${num(ws[i])} − ${pn(c)}) = ${num(g)};  w = ${num(ws[i])} − ${num(e)}·${pn(g)} = ${num(ws[i + 1])}`));
    }
    return {
      prompt: `Loss ${m(`L(w) = ${Ls}`)}. Start at ${m(`w = ${num(w0)}`)} with learning rate ${m(`η = ${num(e)}`)}. What is ${m('w')} after ${nSteps === 1 ? 'one gradient-descent step' : 'two gradient-descent steps'}?`,
      answerType: 'number', answer: ws[nSteps], tol: 1e-9, data: { k, c, w0, eta: e, n: nSteps },
      hint: 'Find the slope dL/dw at the current w, then move against it: w_new = w − η·(dL/dw).',
      solution: steps(...st) + ans(num(ws[nSteps])),
    };
  },
  verify(p) {
    const d = p.data;
    // independent: each step multiplies the distance to the minimum by (1 − 2kη)
    if (Array.isArray(d.w)) return d.w.every((w, i) => Math.abs(d.c[i] + (1 - 2 * d.k[i] * d.eta) * (w - d.c[i]) - p.answer[i]) < 1e-9);
    return Math.abs(d.c + Math.pow(1 - 2 * d.k * d.eta, d.n) * (d.w0 - d.c) - p.answer) < 1e-9;
  },
};
