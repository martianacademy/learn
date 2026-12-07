/* 3.3 — a 2×2 matrix as a transformation: columns = where î and ĵ land. */
import { num, pn, vecStr, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* named transformations: matrix [[a, b], [c, d]] and an independent geometric rule f(x, y) used by verify() */
const NAMED = [
  { name: 'rotate 90° counter-clockwise', M: [[0, -1], [1, 0]], f: (x, y) => [x * Math.round(Math.cos(Math.PI / 2)) - y * Math.round(Math.sin(Math.PI / 2)), x * Math.round(Math.sin(Math.PI / 2)) + y * Math.round(Math.cos(Math.PI / 2))] },
  { name: 'rotate 90° clockwise', M: [[0, 1], [-1, 0]], f: (x, y) => [y, -x] },
  { name: 'rotate 180°', M: [[-1, 0], [0, -1]], f: (x, y) => [-x, -y] },
  { name: 'reflect across the x-axis', M: [[1, 0], [0, -1]], f: (x, y) => [x, -y] },
  { name: 'reflect across the y-axis', M: [[-1, 0], [0, 1]], f: (x, y) => [-x, y] },
  { name: 'reflect across the line y = x', M: [[0, 1], [1, 0]], f: (x, y) => [y, x] },
  { name: 'project onto the x-axis', M: [[1, 0], [0, 0]], f: x => [x, 0] },
  { name: 'project onto the y-axis', M: [[0, 0], [0, 1]], f: (x, y) => [0, y] },
];
const scaled = k => ({ name: `scale everything by ${num(k)}`, k, M: [[k, 0], [0, k]], f: (x, y) => [k * x, k * y] });
const shear = k => ({ name: `shear: x moves by ${num(k)}·y, y stays`, k, M: [[1, k], [0, 1]], f: (x, y) => [x + k * y, y] });

const col = (M, j) => [M[0][j], M[1][j]];

export default {
  id: 'matrix-transform',
  skill: 'matrices.transform',
  title: 'Matrices as transformations',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // build the matrix from where î and ĵ land
      const i1 = [rng.int(-4, 4), rng.int(-4, 4)], j1 = [rng.int(-4, 4), rng.int(-4, 4)];
      if (i1[0] === 0 && i1[1] === 0) i1[0] = rng.nz(-4, 4);
      const M = [[i1[0], j1[0]], [i1[1], j1[1]]];
      return {
        prompt: `A linear transformation sends ${m('î = (1, 0)')} to ${m(vecStr(i1))} and ${m('ĵ = (0, 1)')} to ${m(vecStr(j1))}. Write its matrix.`,
        answerType: 'matrix', answer: M, data: { i1, j1 },
        hint: 'Column 1 is where î lands, column 2 is where ĵ lands. Write them standing up.',
        solution: steps(step(`column 1 = ${vecStr(i1)}`, 'where î lands'), step(`column 2 = ${vecStr(j1)}`, 'where ĵ lands')) + ans(`[${num(M[0][0])}, ${num(M[0][1])}; ${num(M[1][0])}, ${num(M[1][1])}]`),
      };
    }
    if (level === 2) {
      // a named transformation: where does the point go?
      const T = rng.pick([...NAMED, scaled(rng.pick([2, 3, -2])), shear(rng.pick([1, 2, -1]))]);
      const p = [rng.nz(-4, 4), rng.nz(-4, 4)];
      const M = T.M, out = [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
      return {
        prompt: `The transformation <b>${T.name}</b> is applied to the point ${m(vecStr(p))}. Where does the point land?`,
        answerType: 'vector', answer: out, data: { name: T.name, k: T.k, p },
        hint: 'First find where î = (1, 0) and ĵ = (0, 1) go — those are the columns of the matrix. Then multiply the matrix by the point.',
        solution: steps(
          step(`î → ${vecStr(col(M, 0))}, ĵ → ${vecStr(col(M, 1))}, so the matrix is [${num(M[0][0])}, ${num(M[0][1])}; ${num(M[1][0])}, ${num(M[1][1])}]`, 'columns = where î and ĵ land'),
          step(`${pn(p[0])}·${vecStr(col(M, 0))} + ${pn(p[1])}·${vecStr(col(M, 1))} = ${vecStr(out)}`, 'x·(column 1) + y·(column 2)'),
        ) + ans(vecStr(out)),
      };
    }
    if (rng.bool(0.5)) {
      // which transformation is this matrix?
      const pool = rng.shuffle(NAMED.slice(0, 6)).slice(0, 4);
      const T = pool[0];
      const choices = rng.shuffle(pool.map(t => t.name));
      return {
        prompt: `Which transformation does this matrix do?<div style="margin:8px 0">${matHTML(T.M)}</div>`,
        answerType: 'choice', choices, answer: T.name, data: { M: T.M, names: choices },
        hint: 'Read the columns: column 1 is where î = (1, 0) lands, column 2 is where ĵ = (0, 1) lands. Picture both arrows.',
        solution: steps(step(`î → ${vecStr(col(T.M, 0))}, ĵ → ${vecStr(col(T.M, 1))}`, 'the two columns'), step(`that is: ${T.name}`)) + ans(T.name),
      };
    }
    // where does (x, y) go, if î and ĵ go to u and v?
    const u = [rng.int(-3, 3), rng.int(-3, 3)], v = [rng.int(-3, 3), rng.int(-3, 3)];
    if (u[0] === 0 && u[1] === 0) u[1] = rng.nz(-3, 3);
    const p = [rng.nz(-4, 4), rng.nz(-4, 4)];
    const out = [p[0] * u[0] + p[1] * v[0], p[0] * u[1] + p[1] * v[1]];
    return {
      prompt: `A linear transformation sends ${m('î')} to ${m(vecStr(u))} and ${m('ĵ')} to ${m(vecStr(v))}. Where does the point ${m(vecStr(p))} land?`,
      answerType: 'vector', answer: out, data: { u, v, p },
      hint: `${vecStr(p)} = ${num(p[0])}·î + ${num(p[1])}·ĵ. A linear map keeps that recipe: the same multiples of the new arrows.`,
      solution: steps(
        step(`${vecStr(p)} = ${pn(p[0])}·î + ${pn(p[1])}·ĵ`),
        step(`→ ${pn(p[0])}·${vecStr(u)} + ${pn(p[1])}·${vecStr(v)} = ${vecStr(out)}`, 'same recipe, new arrows'),
      ) + ans(vecStr(out)),
    };
  },
  verify(p) {
    const d = p.data, same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    if (d.i1) {
      // multiply the answer matrix by î and by ĵ (row view) and compare with the given images
      const A = p.answer, ap = v => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
      return same(ap([1, 0]), d.i1) && same(ap([0, 1]), d.j1);
    }
    if (d.name) {
      // independent geometric rule for the named transformation
      let T = NAMED.find(t => t.name === d.name);
      if (!T) T = d.name.startsWith('scale') ? scaled(d.k) : shear(d.k);
      return same(T.f(d.p[0], d.p[1]).map(v => v + 0), p.answer.map(v => v + 0));
    }
    if (d.M) {
      // the chosen name's geometric rule must send î and ĵ to the matrix columns; every other option must not
      const ok = name => { const T = NAMED.find(t => t.name === name); return same(T.f(1, 0).map(v => v + 0), col(d.M, 0).map(v => v + 0)) && same(T.f(0, 1).map(v => v + 0), col(d.M, 1).map(v => v + 0)); };
      return ok(p.answer) && d.names.filter(ok).length === 1;
    }
    // row view: [u v]·p
    const A = [[d.u[0], d.v[0]], [d.u[1], d.v[1]]];
    return same(A.map(r => r[0] * d.p[0] + r[1] * d.p[1]), p.answer);
  },
};
