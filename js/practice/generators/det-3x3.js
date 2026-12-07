import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { forwardElim } from './solve-3x3.js';

const d2 = (p, q, r, s) => p * s - q * r;

export default {
  id: 'det-3x3',
  skill: 'matrices.det3',
  title: 'Determinant of a 3×3 matrix',
  levels: 3,
  make(rng, level) {
    let M;
    if (level === 1) {
      // triangular: zeros below the diagonal
      M = [[rng.nz(-3, 3), rng.int(-4, 4), rng.int(-4, 4)], [0, rng.nz(-3, 3), rng.int(-4, 4)], [0, 0, rng.nz(-3, 3)]];
      if (rng.bool()) M = M[0].map((_, j) => M.map(r => r[j])); // sometimes lower-triangular instead
    } else {
      const k = level === 2 ? 3 : 4;
      M = [0, 1, 2].map(() => [0, 1, 2].map(() => rng.int(-k, k)));
      if (level === 2) M[rng.int(0, 2)][rng.int(0, 2)] = 0; // one zero makes the expansion shorter
    }
    const [[a, b, c], [d, e, f], [g, h, i]] = M;
    const m1 = d2(e, f, h, i), m2 = d2(d, f, g, i), m3 = d2(d, e, g, h);
    const det = a * m1 - b * m2 + c * m3;
    const work = [
      step('det = a·(ei − fh) − b·(di − fg) + c·(dh − eg)', 'expand along the first row: + − + signs, each times its 2×2 minor'),
      step(`= ${pn(a)}·(${pn(e)}·${pn(i)} − ${pn(f)}·${pn(h)}) − ${pn(b)}·(${pn(d)}·${pn(i)} − ${pn(f)}·${pn(g)}) + ${pn(c)}·(${pn(d)}·${pn(h)} − ${pn(e)}·${pn(g)})`),
      step(`= ${pn(a)}·${pn(m1)} − ${pn(b)}·${pn(m2)} + ${pn(c)}·${pn(m3)} = ${num(a * m1)} − ${pn(b * m2)} + ${pn(c * m3)} = ${num(det)}`),
    ];
    if (level === 1) work.push(step(`check: ${M.map((r, k) => pn(r[k])).join('·')} = ${num(det)}`, 'for a triangular matrix the determinant is simply the product of the diagonal'));
    return {
      prompt: `Find the determinant of ${m('A')} = ${matHTML(M)}`,
      answerType: 'number', answer: det, data: { M },
      hint: level === 1 ? 'All entries on one side of the diagonal are 0. Expand along the first row, or multiply the diagonal.' : 'Expand along the first row: a·(ei − fh) − b·(di − fg) + c·(dh − eg).',
      solution: steps(...work) + ans(num(det)),
    };
  },
  verify(p) {
    // independent: elimination to a triangle (exact fractions), det = ±product of the diagonal
    const { U, steps: st } = forwardElim(p.data.M);
    const swaps = st.reduce((s, x) => s + x.ops.filter(o => o.includes('↔')).length, 0);
    let det = U[0][0].mul(U[1][1]).mul(U[2][2]);
    if (swaps % 2) det = det.neg();
    return Math.abs(det.toNumber() - p.answer) < 1e-9;
  },
};
