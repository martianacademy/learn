import { num, matHTML, Q } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

export default {
  id: 'accuracy-compute',
  skill: 'ml.accuracy',
  title: 'Accuracy and confusion matrix',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // List of 5 or 8 true vs predicted labels -> fraction/decimal accuracy
      const n = rng.pick([4, 5, 8, 10]);
      const yTrue = Array.from({ length: n }, () => rng.int(0, 1));
      const yPred = yTrue.map(v => (rng.bool(0.7) ? v : 1 - v));
      let ok = 0;
      for (let i = 0; i < n; i++) if (yTrue[i] === yPred[i]) ok++;
      const acc = ok / n;
      return {
        prompt: `True labels are ${m(`y = (${yTrue.join(', ')})`)} and predictions are ${m(`ŷ = (${yPred.join(', ')})`)}. What is the classification <b>accuracy</b> (as a fraction or decimal between 0 and 1)?`,
        answerType: 'number', answer: acc, data: { yTrue, yPred },
        hint: 'Count how many positions have ŷᵢ = yᵢ, then divide by the total number of examples.',
        solution: steps(
          step(`Matches: ${ok} out of ${n}`, 'compare y and ŷ position by position'),
          step(`Accuracy = ${ok} / ${n} = ${num(acc)}`),
        ) + ans(num(acc)),
      };
    }

    if (level === 2) {
      // 2x2 confusion matrix: rows = true (0, 1), cols = predicted (0, 1)
      const tn = rng.int(5, 25), fp = rng.int(0, 8), fn = rng.int(0, 8), tp = rng.int(5, 25);
      const C = [[tn, fp], [fn, tp]];
      const correct = tn + tp;
      const total = tn + fp + fn + tp;
      const acc = correct / total;
      const exact = (new Q(correct, total)).d <= 20;
      return {
        prompt: `A binary classifier produced this confusion matrix (rows = true class 0, 1; columns = predicted class 0, 1): ${matHTML(C)} What is its <b>accuracy</b>?` +
          (exact ? ' Give a fraction or decimal.' : ' Give a fraction or round to 2 decimal places.'),
        answerType: 'number', answer: acc, tol: exact ? 0 : 0.005, data: { C },
        hint: 'Correct predictions sit on the main diagonal (top-left + bottom-right). Divide their sum by the sum of all four entries.',
        solution: steps(
          step(`Correct (diagonal) = ${tn} + ${tp} = ${correct}`),
          step(`Total = ${tn} + ${fp} + ${fn} + ${tp} = ${total}`),
          step(`Accuracy = ${correct} / ${total} ${exact ? `= ${num(acc)}` : `≈ ${acc.toFixed(4)}`}`),
        ) + ans(exact ? num(acc) : `${correct}/${total} ≈ ${acc.toFixed(2)}`),
      };
    }

    // Level 3: 3x3 multi-class confusion matrix
    const C = Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) => (r === c ? rng.int(6, 20) : rng.int(0, 5))));
    const correct = C[0][0] + C[1][1] + C[2][2];
    const total = C.flat().reduce((s, v) => s + v, 0);
    const acc = correct / total;
    return {
      prompt: `A 3-class classifier produced this confusion matrix (rows = true class, columns = predicted class): ${matHTML(C)} Find its overall <b>accuracy</b> (fraction or rounded to 2 decimal places).`,
      answerType: 'number', answer: acc, tol: 0.005, data: { C },
      hint: 'Add the three diagonal entries (where predicted equals true) and divide by the sum of all nine numbers.',
      solution: steps(
        step(`Diagonal (correct) = ${C[0][0]} + ${C[1][1]} + ${C[2][2]} = ${correct}`),
        step(`Total = ${total}`, 'sum all 9 entries'),
        step(`Accuracy = ${correct} / ${total} ≈ ${acc.toFixed(4)}`),
      ) + ans(`${correct}/${total} ≈ ${acc.toFixed(2)}`),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.yTrue) {
      let wrong = 0;
      for (let i = 0; i < d.yTrue.length; i++) if (d.yTrue[i] !== d.yPred[i]) wrong++;
      return Math.abs((1 - wrong / d.yTrue.length) - p.answer) < 1e-12;
    }
    let diag = new Q(0), all = new Q(0);
    d.C.forEach((row, r) => row.forEach((val, c) => {
      all = all.add(Q.of(val));
      if (r === c) diag = diag.add(Q.of(val));
    }));
    return Math.abs(diag.div(all).toNumber() - p.answer) < 1e-12;
  },
};
