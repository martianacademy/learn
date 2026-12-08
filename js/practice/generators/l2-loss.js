import { num, pn, vecStr, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'l2-loss',
  skill: 'ml.l2-loss',
  title: 'L2 regularized loss (ridge)',
  levels: 3,
  make(rng, level) {
    const dim = level === 1 ? 2 : 3;
    const w = Array.from({ length: dim }, () => rng.int(-4, 4));
    if (w.every(v => v === 0)) w[0] = rng.nz(-4, 4);
    const b = level >= 2 ? rng.nz(-5, 5) : 0;
    const lamQ = level === 1 ? rng.pick([new Q(1, 2), new Q(1), new Q(2)])
      : rng.pick([new Q(1, 10), new Q(1, 4), new Q(1, 2), new Q(1)]);
    const lam = lamQ.toNumber();
    const wSq = w.reduce((s, v) => s + v * v, 0);

    if (level === 3) {
      // Compute MSE from 2 points first, then add lambda * ||w||^2 (do not penalize b)
      const xs = [rng.int(-2, 2), rng.int(-2, 2)];
      const preds = [rng.int(-3, 5), rng.int(-3, 5)];
      const errs = [rng.nz(-3, 3), rng.int(-3, 3)];
      const ys = preds.map((yh, i) => yh - errs[i]);
      const mseQ = new Q(errs[0] * errs[0] + errs[1] * errs[1], 2);
      const regQ = mseQ.add(lamQ.mul(Q.of(wSq)));
      const reg = regQ.toNumber();
      return {
        prompt: `A model has weights ${m(`w = ${vecStr(w)}`)}, bias ${m(`b = ${num(b)}`)}, and L2 strength ${m(`λ = ${num(lam)}`)}. On two examples, ${m(`y = (${ys.map(num).join(', ')})`)} and ${m(`ŷ = (${preds.map(num).join(', ')})`)}. Find ${m('L = MSE + λ·‖w‖²')} (do not penalize ${m('b')}).`,
        answerType: 'number', answer: reg, data: { ys, preds, w, b, lam },
        hint: 'First compute MSE = ((ŷ₁ − y₁)² + (ŷ₂ − y₂)²)/2, then add λ·(w₁² + w₂² + w₃²). Leave b out of the penalty.',
        solution: steps(
          step(`MSE = (${pn(errs[0])}² + ${pn(errs[1])}²) / 2 = ${num(mseQ.toNumber())}`),
          step(`‖w‖² = ${w.map(v => `${pn(v)}²`).join(' + ')} = ${num(wSq)}`, 'bias b is not penalized'),
          step(`L = ${num(mseQ.toNumber())} + ${num(lam)}·${num(wSq)} = ${num(reg)}`),
        ) + ans(num(reg)),
      };
    }

    const mseQ = level === 1 ? new Q(rng.int(1, 10)) : new Q(rng.int(1, 16), 2);
    const mse = mseQ.toNumber();
    const regQ = mseQ.add(lamQ.mul(Q.of(wSq)));
    const reg = regQ.toNumber();
    const bText = level === 2 ? `, bias ${m(`b = ${num(b)}`)} (not penalized),` : '';
    return {
      prompt: `A model has ${m(`MSE = ${num(mse)}`)}, weights ${m(`w = ${vecStr(w)}`)}${bText} and L2 penalty ${m(`λ = ${num(lam)}`)}. Compute the regularized loss ${m('L = MSE + λ·‖w‖²')}.`,
      answerType: 'number', answer: reg, data: { mse, w, b, lam },
      hint: 'Square each weight in w, add them up, multiply by λ, and add MSE. Bias b is not included in ‖w‖².',
      solution: steps(
        step(`‖w‖² = ${w.map(v => `${pn(v)}²`).join(' + ')} = ${num(wSq)}`, level === 2 ? 'ignore bias b in the L2 penalty' : 'sum of squared weights'),
        step(`λ·‖w‖² = ${num(lam)}·${num(wSq)} = ${num(lam * wSq)}`),
        step(`L = ${num(mse)} + ${num(lam * wSq)} = ${num(reg)}`),
      ) + ans(num(reg)),
    };
  },
  verify(p) {
    const d = p.data;
    const mse = d.preds
      ? d.ys.reduce((s, y, i) => s + (d.preds[i] - y) ** 2, 0) / d.ys.length
      : d.mse;
    const pen = d.w.reduce((s, v) => s + v * v, 0);
    return Math.abs((mse + d.lam * pen) - p.answer) < 1e-11;
  },
};
