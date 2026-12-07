/* 3.1 — read a matrix: its shape (rows × columns) and its entries a_ij. */
import { num, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const mat = (rng, r, c, lo, hi) => Array.from({ length: r }, () => Array.from({ length: c }, () => rng.int(lo, hi)));
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const sub = n => String(n).split('').map(d => SUB[+d]).join('');
const FEATURES = ['age', 'height (cm)', 'weight (kg)', 'hours of sleep', 'steps (thousands)'];

export default {
  id: 'matrix-shape-entry',
  skill: 'matrices.read',
  title: 'Shape and entries of a matrix',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      const r = rng.int(1, 4), c = rng.int(1, 4);
      const A = mat(rng, r, c, -9, 9);
      return {
        prompt: `What is the shape of this matrix?<div style="margin:8px 0">${matHTML(A)}</div>Give the number of rows and the number of columns.`,
        answerType: 'vector', labels: ['rows', 'columns'], answer: [r, c], data: { A },
        hint: 'Rows go across (left to right), columns go down. Count the rows first.',
        solution: steps(
          step(`${r} row${r > 1 ? 's' : ''} (horizontal lines of numbers)`),
          step(`${c} column${c > 1 ? 's' : ''} (vertical lines of numbers)`),
        ) + ans(`${r} × ${c}`),
      };
    }
    if (level === 2) {
      const r = rng.int(2, 4), c = rng.int(2, 4);
      const A = mat(rng, r, c, -9, 9);
      const i = rng.int(1, r), j = rng.int(1, c);
      return {
        prompt: `For the matrix ${m('A')} below, what is the entry ${m(`a${sub(i)}${sub(j)}`)}?<div style="margin:8px 0">${matHTML(A)}</div>`,
        answerType: 'number', answer: A[i - 1][j - 1], data: { A, i, j },
        hint: 'The first small number is the row, the second is the column. Rows are counted from the top, columns from the left.',
        solution: steps(
          step(`a${sub(i)}${sub(j)} → row ${i}, column ${j}`, 'row first, then column'),
          step(`row ${i} is ${A[i - 1].map(num).join('  ')}; its entry number ${j} is ${num(A[i - 1][j - 1])}`),
        ) + ans(num(A[i - 1][j - 1])),
      };
    }
    // level 3: a dataset as a matrix (rows = examples/people, columns = features)
    const r = rng.int(3, 5), c = rng.int(3, 4);
    const lo = [20, 150, 50, 5, 2], hi = [60, 190, 90, 9, 15];
    const A = Array.from({ length: r }, () => Array.from({ length: c }, (_, j) => rng.int(lo[j], hi[j])));
    const i = rng.int(1, r), j = rng.int(1, c);
    const feats = FEATURES.slice(0, c);
    const head = `<table class="mat"><tr>${feats.map(f => `<td><b>${f}</b></td>`).join('')}</tr>${A.map(row => `<tr>${row.map(v => `<td>${num(v)}</td>`).join('')}</tr>`).join('')}</table>`;
    if (rng.bool(0.5)) {
      return {
        prompt: `Toy data: each row is one person, each column is one feature.<div style="margin:8px 0">${head}</div>What is the <b>${feats[j - 1]}</b> of person ${i}?`,
        answerType: 'number', answer: A[i - 1][j - 1], data: { A, i, j },
        hint: 'Person number = row number (the header line is not a row of data). Feature = column.',
        solution: steps(
          step(`person ${i} → row ${i}; ${feats[j - 1]} → column ${j}`),
          step(`a${sub(i)}${sub(j)} = ${num(A[i - 1][j - 1])}`),
        ) + ans(num(A[i - 1][j - 1])),
      };
    }
    const people = rng.int(2, 9) * 100, nf = rng.int(3, 12);
    return {
      prompt: `A dataset has ${people} people, and for each person we store ${nf} numbers (features). We put it in a matrix with one row per person and one column per feature. What is the shape of the matrix?`,
      answerType: 'vector', labels: ['rows', 'columns'], answer: [people, nf], data: { people, nf },
      hint: 'One row per example, one column per feature.',
      solution: steps(step(`rows = people = ${people}`), step(`columns = features = ${nf}`)) + ans(`${people} × ${nf}`),
    };
  },
  verify(p) {
    const d = p.data;
    if (d.people) return p.answer[0] === d.people && p.answer[1] === d.nf;
    const flat = d.A.flat();
    const cols = d.A[0].length, rows = flat.length / cols;
    if (d.i) return flat[(d.i - 1) * cols + (d.j - 1)] === p.answer; // read through the flattened list
    return rows === p.answer[0] && flat.length / rows === p.answer[1];
  },
};
