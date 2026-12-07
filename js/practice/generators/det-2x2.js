import { num, pn, matHTML } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const meaning = det => (det === 0
  ? 'det = 0: the plane is squashed onto a line (or a point), so this matrix has no inverse.'
  : det < 0 ? `negative: areas are scaled by ${num(-det)} and the plane is flipped over.`
    : `positive: areas are scaled by ${num(det)} and nothing is flipped.`);

export default {
  id: 'det-2x2',
  skill: 'matrices.det2',
  title: 'Determinant of a 2×2 matrix',
  levels: 3,
  make(rng, level) {
    let a, b, c, d;
    if (level === 1) { a = rng.int(0, 6); b = rng.int(0, 6); c = rng.int(0, 6); d = rng.int(0, 6); }
    else {
      a = rng.int(-6, 6); b = rng.int(-6, 6);
      if (level === 2 && rng.bool(0.25)) { const k = rng.pick([-2, -1, 2, 3]); c = k * a; d = k * b; } // squashed on purpose
      else { c = rng.int(-6, 6); d = rng.int(-6, 6); }
    }
    if (level === 3) {
      do { a = rng.int(-4, 4); b = rng.int(-4, 4); c = rng.int(-4, 4); d = rng.int(-4, 4); } while (a * d - b * c === 0);
    }
    const det = a * d - b * c, M = [[a, b], [c, d]];
    const work = [
      step(`det = a·d − b·c = ${pn(a)}·${pn(d)} − ${pn(b)}·${pn(c)}`, 'main diagonal product minus the other diagonal product'),
      step(`= ${num(a * d)} − ${pn(b * c)} = ${num(det)}`, meaning(det)),
    ];
    if (level === 3) {
      const w = rng.int(1, 4), h = rng.int(1, 3), S = w * h, area = Math.abs(det) * S;
      work.push(step(`new area = |det| · old area = ${num(Math.abs(det))} · ${num(S)} = ${num(area)}`, 'every area is multiplied by |det|; the sign only says whether the shape is flipped'));
      return {
        prompt: `A rectangle ${num(w)} wide and ${num(h)} tall (area ${num(S)}) is transformed by ${m('A')} = ${matHTML(M)}<br>What is the area of the new shape?`,
        answerType: 'number', answer: area, data: { M, S },
        hint: 'Find det first. Areas are multiplied by the size of det (ignore its sign).',
        solution: steps(...work) + ans(num(area)),
      };
    }
    return {
      prompt: `Find the determinant of ${m('A')} = ${matHTML(M)}`,
      answerType: 'number', answer: det, data: { M },
      hint: 'det = (top-left · bottom-right) − (top-right · bottom-left). Watch the minus signs.',
      solution: steps(...work) + ans(num(det)),
    };
  },
  verify(p) {
    // independent: signed area of the image of the unit square by the shoelace formula
    const [[a, b], [c, d]] = p.data.M;
    const P = [[0, 0], [a, c], [a + b, c + d], [b, d]];
    let s = 0;
    for (let i = 0; i < 4; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4]; s += x1 * y2 - x2 * y1; }
    const signed = s / 2;
    return p.data.S ? p.answer === Math.abs(signed) * p.data.S : p.answer === signed;
  },
};
