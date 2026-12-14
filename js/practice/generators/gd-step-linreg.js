import { num, pn, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'gd-step-linreg',
  skill: 'ml.gd-linreg',
  title: 'Gradient descent step (linear regression)',
  levels: 3,
  make(rng, level) {
    const n = level === 1 ? 1 : level === 2 ? 2 : 3;
    const xs = level === 1
      ? [rng.nz(-4, 4)]
      : rng.shuffle([-2, -1, 0, 1, 2, 3]).slice(0, n).sort((a, c) => a - c);
    const w = level === 1 ? rng.int(-2, 2) : rng.int(-3, 3);
    const b = level === 1 ? 0 : rng.int(-3, 3);
    const lrQ = level === 1 ? rng.pick([new Q(1, 10), new Q(1, 4), new Q(1, 2)])
      : level === 2 ? rng.pick([new Q(1, 10), new Q(1, 5), new Q(1, 4)])
        : rng.pick([new Q(1, 10), new Q(1, 5)]);
    const lr = lrQ.toNumber();
    const ys = xs.map(x => w * x + b + rng.int(-4, 4));
    if (ys.every((y, i) => y === w * xs[i] + b)) ys[0] += rng.sign() * rng.int(1, 3);

    // exact gradients: dL/dw = (2/n) sum (w*x+b - y)*x, dL/db = (2/n) sum (w*x+b - y)
    let sw = new Q(0), sb = new Q(0);
    const errs = [];
    for (let i = 0; i < n; i++) {
      const e = w * xs[i] + b - ys[i];
      errs.push(e);
      sw = sw.add(Q.of(e * xs[i]));
      sb = sb.add(Q.of(e));
    }
    const factor = new Q(2, n);
    const dwQ = factor.mul(sw), dbQ = factor.mul(sb);
    const wNewQ = Q.of(w).sub(lrQ.mul(dwQ));
    const bNewQ = Q.of(b).sub(lrQ.mul(dbQ));
    const wNew = wNewQ.toNumber(), bNew = bNewQ.toNumber();
    const pts = xs.map((x, i) => `(${num(x)}, ${num(ys[i])})`).join(', ');
    return {
      prompt: `Start with ${m(`w = ${num(w)}, b = ${num(b)}`)} and learning rate ${m(`α = ${num(lr)}`)}. Take one MSE gradient descent step on ${n === 1 ? 'the point' : 'the points'} ${m(pts)}. Give the updated pair ${m('(w_new, b_new)')}.`,
      answerType: 'pair', answer: [wNew, bNew], tol: 1e-9, data: { xs, ys, w, b, lr },
      hint: 'Compute each error eᵢ = (wxᵢ + b) − yᵢ. Then ∂L/∂w = (2/n)∑eᵢxᵢ, ∂L/∂b = (2/n)∑eᵢ, and subtract α times each gradient.',
      solution: steps(
        step(`errors e = ŷ − y = (${errs.map(num).join(', ')})`),
        step(`∂L/∂w = (2/${n})·(${errs.map((e, i) => `${pn(e)}·${pn(xs[i])}`).join(' + ')}) = ${dwQ.toString()}`),
        step(`∂L/∂b = (2/${n})·(${errs.map(pn).join(' + ')}) = ${dbQ.toString()}`),
        step(`w_new = ${num(w)} − ${num(lr)}·${pn(dwQ.toNumber())} = ${num(wNew)}`, 'update slope'),
        step(`b_new = ${num(b)} − ${num(lr)}·${pn(dbQ.toNumber())} = ${num(bNew)}`, 'update intercept'),
      ) + ans(`(${num(wNew)}, ${num(bNew)})`),
    };
  },
  verify(p) {
    // independent: centered finite differences of MSE (exact for any quadratic!)
    const { xs, ys, w, b, lr } = p.data;
    const loss = (ww, bb) => xs.reduce((s, x, i) => s + (ww * x + bb - ys[i]) ** 2, 0) / xs.length;
    const h = 1e-4;
    const dw = (loss(w + h, b) - loss(w - h, b)) / (2 * h);
    const db = (loss(w, b + h) - loss(w, b - h)) / (2 * h);
    return Math.abs((w - lr * dw) - p.answer[0]) < 1e-7 && Math.abs((b - lr * db) - p.answer[1]) < 1e-7;
  },
};
