import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'backprop-tiny',
  skill: 'ml.backprop',
  title: 'Backpropagation on a tiny network',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // 2-step linear chain: h = w1 * x, y_hat = w2 * h, L = (y_hat - y)^2 -> find dL/dw1
      const x = rng.nz(-3, 3), w1 = rng.nz(-3, 3), w2 = rng.nz(-3, 3);
      const h = w1 * x, yh = w2 * h;
      const y = yh + rng.nz(-4, 4);
      const dLdyh = 2 * (yh - y);
      const dLdh = dLdyh * w2;
      const dLdw1 = dLdh * x;
      return {
        prompt: `In the tiny chain ${m('h = w₁·x')}, ${m('ŷ = w₂·h')}, ${m('L = (ŷ − y)²')}, take ${m(`x = ${num(x)}, w₁ = ${num(w1)}, w₂ = ${num(w2)}, y = ${num(y)}`)}. Use backpropagation to find ${m('∂L/∂w₁')}.`,
        answerType: 'number', answer: dLdw1, data: { kind: 'lin', x, w1, w2, y },
        hint: 'Run forward to get h and ŷ, then multiply backward: ∂L/∂ŷ = 2(ŷ − y), ∂L/∂h = (∂L/∂ŷ)·w₂, ∂L/∂w₁ = (∂L/∂h)·x.',
        solution: steps(
          step(`Forward: h = ${pn(w1)}·${pn(x)} = ${num(h)},  ŷ = ${pn(w2)}·${pn(h)} = ${num(yh)}`),
          step(`∂L/∂ŷ = 2·(${num(yh)} − ${pn(y)}) = ${num(dLdyh)}`, 'loss gradient'),
          step(`∂L/∂h = ${pn(dLdyh)}·${pn(w2)} = ${num(dLdh)}`, 'pass through w₂'),
          step(`∂L/∂w₁ = ${pn(dLdh)}·${pn(x)} = ${num(dLdw1)}`, 'multiply by local input x'),
        ) + ans(num(dLdw1)),
      };
    }

    // Level 2 & 3: z = w1*x + b1, h = ReLU(z) (never z = 0), y_hat = w2*h (+ b2 at L3), L = (y_hat - y)^2 -> find dL/dw1
    let x, w1, b1, z;
    do {
      x = rng.nz(-3, 3);
      w1 = rng.nz(-3, 3);
      b1 = rng.int(-4, 4);
      z = w1 * x + b1;
    } while (z === 0);
    const w2 = rng.nz(-3, 3);
    const b2 = level === 3 ? rng.int(-3, 3) : 0;
    const h = z > 0 ? z : 0;
    const yh = w2 * h + b2;
    const y = yh + rng.nz(-4, 4);
    const dLdyh = 2 * (yh - y);
    const dLdh = dLdyh * w2;
    const dLdz = z > 0 ? dLdh : 0;
    const dLdw1 = dLdz * x;
    const eqYh = level === 3 ? 'ŷ = w₂·h + b₂' : 'ŷ = w₂·h';
    const b2Text = level === 3 ? `, b₂ = ${num(b2)}` : '';
    return {
      prompt: `In the 2-layer scalar net ${m('z = w₁·x + b₁')}, ${m('h = ReLU(z)')}, ${m(eqYh)}, ${m('L = (ŷ − y)²')}, take ${m(`x = ${num(x)}, w₁ = ${num(w1)}, b₁ = ${num(b1)}, w₂ = ${num(w2)}${b2Text}, y = ${num(y)}`)}. Find ${m('∂L/∂w₁')}.`,
      answerType: 'number', answer: dLdw1, data: { kind: 'relu', x, w1, b1, w2, b2, y },
      hint: 'Compute z first. If z > 0, ReLU passes the gradient through unchanged (slope 1); if z < 0, ReLU blocks it (slope 0).',
      solution: steps(
        step(`Forward: z = ${pn(w1)}·${pn(x)} + ${pn(b1)} = ${num(z)},  h = ReLU(${num(z)}) = ${num(h)},  ŷ = ${num(yh)}`),
        step(`∂L/∂ŷ = 2·(${num(yh)} − ${pn(y)}) = ${num(dLdyh)},  ∂L/∂h = ${pn(dLdyh)}·${pn(w2)} = ${num(dLdh)}`),
        step(z > 0 ? `z = ${num(z)} > 0 → ReLU slope is 1 → ∂L/∂z = ${num(dLdz)}` : `z = ${num(z)} < 0 → ReLU slope is 0 → ∂L/∂z = 0`),
        step(`∂L/∂w₁ = (∂L/∂z)·x = ${pn(dLdz)}·${pn(x)} = ${num(dLdw1)}`),
      ) + ans(num(dLdw1)),
    };
  },
  verify(p) {
    // independent: numerical gradient check via centered finite difference!
    const d = p.data;
    const loss = w1 => {
      if (d.kind === 'lin') {
        const yh = d.w2 * (w1 * d.x);
        return (yh - d.y) ** 2;
      }
      const z = w1 * d.x + d.b1;
      const h = z > 0 ? z : 0;
      const yh = d.w2 * h + d.b2;
      return (yh - d.y) ** 2;
    };
    const eps = 1e-5;
    const numGrad = (loss(d.w1 + eps) - loss(d.w1 - eps)) / (2 * eps);
    return Math.abs(numGrad - p.answer) < 1e-5;
  },
};
