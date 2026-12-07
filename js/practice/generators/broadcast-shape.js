/* Track 4.7 — NumPy broadcasting: what is the shape of a + b, or is it an error? */
import { m, step, steps, ans } from './util.js';

const ERR = 'Error: the shapes cannot broadcast';
export const shapeStr = s => (s.length === 1 ? `(${s[0]},)` : `(${s.join(', ')})`);

/* the rule (make): pad the shorter shape with 1s on the left; each pair must be equal or contain a 1; result = the larger */
function rule(a, b) {
  const n = Math.max(a.length, b.length), A = [...Array(n - a.length).fill(1), ...a], B = [...Array(n - b.length).fill(1), ...b];
  const out = [];
  for (let i = 0; i < n; i++) {
    if (A[i] !== B[i] && A[i] !== 1 && B[i] !== 1) return { A, B, bad: i };
    out.push(Math.max(A[i], B[i]));
  }
  return { A, B, out };
}

export default {
  id: 'broadcast-shape',
  skill: 'tensor.broadcast',
  title: 'Broadcasting: result shape',
  levels: 3,
  make(rng, level) {
    const d = () => rng.int(2, 6);
    let a, b;
    if (level === 1) {
      const r = d(), c = d();
      a = [r, c];
      b = rng.pick([[c], [1, c], [r, 1], [r === c ? c + 1 : r], [r, c]]);
    } else if (level === 2) {
      const r = d(), c = d();
      [a, b] = rng.pick([[[r, 1], [1, c]], [[r, 1], [c]], [[r], [c, 1]], [[r, c], [c, r]], [[r, c], [1, 1]]]);
      if (rng.bool()) [a, b] = [b, a];
    } else {
      const B = d(), H = d(), W = d();
      [a, b] = rng.pick([[[B, H, W], [W]], [[B, H, W], [H, 1]], [[B, H, W], [H]], [[B, 1, W], [H, 1]], [[B, H, W], [B, 1, 1]], [[B, H, W], [B]], [[B, H, 1], [1, W]]]);
    }
    const R = rule(a, b), answer = R.out ? shapeStr(R.out) : ERR;
    // distractors: common mistakes
    const opts = new Set([answer]);
    const n = Math.max(a.length, b.length);
    const cands = [ERR, shapeStr(a), shapeStr(b), shapeStr([...a, ...b].slice(0, n)), shapeStr(R.A.map((x, i) => Math.min(x, R.B[i]))), shapeStr([...a].reverse()), shapeStr([...(R.out || a), 1])];
    for (const c of rng.shuffle(cands)) { if (opts.size >= 4) break; opts.add(c); }
    const choices = rng.shuffle([...opts]);
    const lines = R.A.map((x, i) => `${x} vs ${R.B[i]}`);
    return {
      prompt: `${m(`a.shape = ${shapeStr(a)}`)} and ${m(`b.shape = ${shapeStr(b)}`)}. What is ${m('(a + b).shape')}?`,
      answerType: 'choice', choices, answer, data: { a, b },
      hint: 'Line the shapes up from the right. Pad the shorter one with 1s on the left. Each pair must be equal, or one of them must be 1.',
      solution: steps(
        step(`${shapeStr(R.A)} and ${shapeStr(R.B)}`, 'aligned from the right, padded with 1s'),
        step(lines.join(' · '), 'compare each position'),
        step(R.out ? `result ${shapeStr(R.out)}` : `position ${R.bad + 1}: ${R.A[R.bad]} vs ${R.B[R.bad]} → neither is 1, so NumPy raises an error`, R.out ? 'a 1 is stretched to match the other size' : ''),
      ) + ans(answer),
    };
  },
  verify(p) {
    // independent: try every output index; map it into a and b (size-1 axes always use index 0) and check it is in range
    const { a, b } = p.data, n = Math.max(a.length, b.length);
    const at = (s, i) => (i - (n - s.length) >= 0 ? s[i - (n - s.length)] : 1);
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = at(a, i), y = at(b, i), size = Math.max(x, y);
      for (let k = 0; k < size; k++) {
        const ka = x === 1 ? 0 : k, kb = y === 1 ? 0 : k;
        if (ka >= x || kb >= y) return p.answer === ERR;
      }
      out.push(size);
    }
    return p.answer === shapeStr(out);
  },
};
