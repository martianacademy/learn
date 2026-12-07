/* Track 4.7 — shapes of tensors: number of entries, reshape with −1, sums over an axis, batched matrix products. */
import { num } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { shapeStr } from './broadcast-shape.js';

const ERR = 'Error: the inner sizes do not match';
const prod = s => s.reduce((p, x) => p * x, 1);

export default {
  id: 'tensor-shape',
  skill: 'tensor.shape',
  title: 'Tensor shapes',
  levels: 3,
  make(rng, level) {
    const d = () => rng.pick([2, 3, 4, 5, 6, 8]);
    if (level === 1) {
      const s = [d(), d(), d()];
      if (rng.bool()) {
        const total = prod(s);
        return {
          prompt: `A tensor has shape ${m(shapeStr(s))}. How many numbers does it hold?`,
          answerType: 'number', answer: total, data: { kind: 'size', s },
          hint: 'Multiply the sizes of all the axes.',
          solution: steps(step(`${s.join(' · ')} = ${total}`)) + ans(num(total)),
        };
      }
      const keep = rng.int(0, 2), first = s[keep], rest = prod(s) / first;
      return {
        prompt: `${m(`x.shape = ${shapeStr(s)}`)}. After ${m(`y = x.reshape(${first}, -1)`)}, ${m(`y.shape = (${first}, ?)`)}. What number does NumPy put in place of ${m('-1')}?`,
        answerType: 'number', answer: rest, data: { kind: 'reshape', s, first },
        hint: 'Reshape never changes the number of entries. Total entries ÷ the size you gave.',
        solution: steps(step(`entries: ${s.join(' · ')} = ${prod(s)}`), step(`${prod(s)} / ${first} = ${rest}`, '−1 means “work this size out for me”')) + ans(num(rest)),
      };
    }
    let answer, prompt, data, hint, sol;
    if (level === 2) {
      const s = [d(), d(), d()], ax = rng.int(0, 2), out = s.filter((_, i) => i !== ax);
      answer = shapeStr(out);
      prompt = `${m(`x.shape = ${shapeStr(s)}`)}. What is ${m(`x.sum(axis=${ax}).shape`)}?`;
      data = { kind: 'sum', s, ax };
      hint = 'Summing over an axis adds along it, so that axis disappears from the shape.';
      sol = steps(step(`remove axis ${ax} (size ${s[ax]}) from ${shapeStr(s)}`, 'axes are counted from 0'), step(answer));
      var cands = [shapeStr(s.filter((_, i) => i !== (ax + 1) % 3)), shapeStr(s.map((x, i) => (i === ax ? 1 : x))), shapeStr([s[ax]]), shapeStr(s), shapeStr(s.filter((_, i) => i !== (ax + 2) % 3))];
    } else {
      const B = rng.pick([2, 4, 8, 16, 32]), n = d(), k = d(), p = d();
      const bad = rng.bool(0.3);
      const k2 = bad ? (k === 8 ? 6 : k + 1) : k;
      answer = bad ? ERR : shapeStr([B, n, p]);
      prompt = `${m(`a.shape = ${shapeStr([B, n, k])}`)} (a batch of ${B} matrices) and ${m(`b.shape = ${shapeStr([B, k2, p])}`)}. What is ${m('(a @ b).shape')}?`;
      data = { kind: 'matmul', a: [B, n, k], b: [B, k2, p] };
      hint = 'The first axis is the batch and stays. Each pair is an ordinary matrix product: (n × k)·(k × p) = n × p, and the inner sizes must match.';
      sol = steps(step(`batch ${B} stays`), step(bad ? `inner sizes ${k} and ${k2} differ → error` : `(${n} × ${k})·(${k} × ${p}) → ${n} × ${p}`, 'last two axes multiply like matrices'), step(answer));
      var cands = [ERR, shapeStr([B, k, p]), shapeStr([B, n, k2]), shapeStr([n, p]), shapeStr([B, p, n]), shapeStr([B, n, k2, p])];
    }
    const opts = new Set([answer]);
    for (const c of rng.shuffle(cands)) { if (opts.size >= 4) break; opts.add(c); }
    return { prompt, answerType: 'choice', choices: rng.shuffle([...opts]), answer, data, hint, solution: sol + ans(answer) };
  },
  verify(p) {
    const D = p.data;
    if (D.kind === 'size') { let c = 0; for (let i = 0; i < D.s[0]; i++) for (let j = 0; j < D.s[1]; j++) c += D.s[2]; return c === p.answer; }
    if (D.kind === 'reshape') return D.first * p.answer === D.s[0] * D.s[1] * D.s[2];
    if (D.kind === 'sum') { const out = []; D.s.forEach((x, i) => { if (i !== D.ax) out.push(x); }); return p.answer === shapeStr(out); }
    const [B, n, k] = D.a, [B2, k2, q] = D.b;
    return p.answer === (B === B2 && k === k2 ? shapeStr([B, n, q]) : ERR);
  },
};
