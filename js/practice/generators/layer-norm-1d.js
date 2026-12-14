import { num, pn, vecStr } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Layer normalization of a 4-entry vector (lesson 8.3).
   Uses 4-entry zero-mean templates whose population standard deviation is an exact integer (1, 3 or 5),
   so learners can check every step cleanly by hand (taking ε = 0 since σ > 0).
   Level 1: templates with σ = 1 or σ = 5 → exact integer or 1-decimal outputs.
   Level 2: templates with σ = 3 or σ = 5 → exact fractions / decimals.
   Level 3: full LayerNorm y = γ·(x − μ)/σ + β with γ chosen to give clean integer or 1-decimal outputs. */
const T1 = [
  { base: [-1, -1, 1, 1], s: 1 },
  { base: [-7, -1, 1, 7], s: 5 },
];
const T2 = [
  { base: [-5, 1, 1, 3], s: 3 },
  { base: [-3, -1, -1, 5], s: 3 },
  { base: [-7, -1, 1, 7], s: 5 },
];

export default {
  id: 'layer-norm-1d',
  skill: 'ai.layer-norm-1d',
  title: 'Layer normalization',
  levels: 3,
  make(rng, level) {
    const tpl = level === 1 ? rng.pick(T1) : rng.pick(T2);
    const scale = tpl.s === 1 ? rng.pick([1, 2, 3]) : 1;
    const mu = rng.int(-5, 6);
    const diffs = rng.shuffle(tpl.base).map(v => v * scale);
    const x = diffs.map(d => mu + d);
    const sigma = tpl.s * scale;
    const normed = diffs.map(d => d / sigma);

    const gamma = level === 3 ? (sigma === 3 ? rng.pick([3, -3, 6]) : sigma === 5 ? rng.pick([5, -5, 2]) : rng.pick([2, 3, -2])) : 1;
    const beta = level === 3 ? rng.int(-4, 5) : 0;
    const answer = normed.map(v => gamma * v + beta);

    const sqSum = diffs.reduce((s, d) => s + d * d, 0);
    const work = [
      step(`mean μ = (${x.map(num).join(' + ')}) / 4 = ${num(mu)}`),
      step(`x − μ = ${vecStr(diffs)}`, 'subtract the mean from every entry'),
      step(`variance = (${diffs.map(d => `${pn(d)}²`).join(' + ')}) / 4 = ${sqSum} / 4 = ${sigma * sigma}, so σ = √${sigma * sigma} = ${sigma}`),
      step(`(x − μ) / σ = ${vecStr(normed)}`, 'divide every centred entry by σ'),
    ];
    if (level === 3) {
      work.push(step(`y = ${pn(gamma)} · ${vecStr(normed)} + ${pn(beta)} = ${vecStr(answer)}`, 'apply the learnable scale γ and shift β'));
    }

    const prompt = level === 3
      ? `Apply layer normalization ${m(`y = γ·(x − μ)/σ + β`)} (with ${m('ε = 0')}) to ${m(`x = ${vecStr(x)}`)} using scale ${m(`γ = ${num(gamma)}`)} and shift ${m(`β = ${num(beta)}`)}.`
      : `Normalize the vector ${m(`x = ${vecStr(x)}`)} with layer normalization ${m('(x − μ) / σ')} (using population standard deviation, ${m('ε = 0')}).`;

    return {
      prompt,
      answerType: 'vector',
      answer,
      tol: 1e-9,
      data: { x, gamma, beta },
      hint: level === 3
        ? 'Find the mean μ and standard deviation σ of x, compute (x − μ) / σ, then multiply by γ and add β.'
        : 'Find the mean μ of the 4 numbers, subtract μ from each entry, compute σ = √(mean of squared differences), and divide.',
      solution: steps(...work) + ans(vecStr(answer)),
    };
  },
  verify(p) {
    // independent: compute mean and variance directly from p.data.x using E[x²] − (E[x])²
    const { x, gamma, beta } = p.data;
    const n = x.length;
    const mean = x.reduce((s, v) => s + v, 0) / n;
    const meanSq = x.reduce((s, v) => s + v * v, 0) / n;
    const variance = meanSq - mean * mean;
    if (variance <= 0) return false;
    const std = Math.sqrt(variance);
    const out = x.map(v => gamma * ((v - mean) / std) + beta);
    // verify normalized vector has mean ~ 0 and var ~ 1 before γ, β
    const z = x.map(v => (v - mean) / std);
    const zm = z.reduce((s, v) => s + v, 0) / n;
    const zv = z.reduce((s, v) => s + v * v, 0) / n;
    if (Math.abs(zm) > 1e-9 || Math.abs(zv - 1) > 1e-9) return false;
    return Array.isArray(p.answer) && p.answer.length === n && out.every((v, i) => Math.abs(v - p.answer[i]) < 1e-9);
  },
};
