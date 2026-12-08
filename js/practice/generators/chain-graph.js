import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';
import { numDeriv, close } from './calc-util.js';

/* tiny computation graphs; f(vars) for verify by numeric differentiation */
const GRAPHS = {
  mul: { vars: ['x', 'y', 'z'], f: v => (v.x + v.y) * v.z, text: 'q = x + y,  f = q·z' },
  lin: { vars: ['w', 'b'], f: v => (v.w * v.x + v.b - v.t) ** 2, text: 'y = w·x + b,  e = y − t,  L = e²' },
  sq: { vars: ['x', 'y', 'z'], f: v => (v.x * v.y + v.z) ** 2, text: 'p = x·y,  s = p + z,  f = s²' },
};

export default {
  id: 'chain-graph',
  skill: 'calc.backprop',
  title: 'Backward pass on a graph',
  levels: 3,
  make(rng, level) {
    const kind = level === 1 ? 'mul' : level === 2 ? 'lin' : 'sq';
    const G = GRAPHS[kind];
    let v, wrt, a, st, out;
    if (kind === 'mul') {
      v = { x: rng.int(-4, 5), y: rng.int(-4, 5), z: rng.nz(-4, 4) };
      wrt = rng.pick(G.vars);
      const q = v.x + v.y; out = 'f';
      a = wrt === 'z' ? q : v.z;
      st = [
        step(`forward: q = ${num(v.x)} + ${pn(v.y)} = ${num(q)},  f = ${num(q)}·${pn(v.z)} = ${num(q * v.z)}`),
        wrt === 'z' ? step(`∂f/∂z = q = ${num(q)}`, 'f = q·z, so the local slope for z is the other factor q')
          : step(`∂f/∂q = z = ${num(v.z)},  ∂q/∂${wrt} = 1  →  ∂f/∂${wrt} = ${num(v.z)}·1 = ${num(a)}`, 'chain rule: multiply the local slopes along the path'),
      ];
    } else if (kind === 'lin') {
      v = { w: rng.int(-3, 3), x: rng.nz(-3, 3), b: rng.int(-3, 3), t: rng.int(-4, 4) };
      wrt = rng.pick(G.vars); out = 'L';
      const y = v.w * v.x + v.b, e = y - v.t;
      a = wrt === 'w' ? 2 * e * v.x : 2 * e;
      st = [
        step(`forward: y = ${num(v.w)}·${pn(v.x)} + ${pn(v.b)} = ${num(y)},  e = ${num(y)} − ${pn(v.t)} = ${num(e)},  L = ${pn(e)}² = ${num(e * e)}`),
        step(`∂L/∂e = 2e = ${num(2 * e)},  ∂e/∂y = 1`, 'backward from the output'),
        wrt === 'w' ? step(`∂y/∂w = x = ${num(v.x)}  →  ∂L/∂w = ${num(2 * e)}·1·${pn(v.x)} = ${num(a)}`, 'multiply along the path')
          : step(`∂y/∂b = 1  →  ∂L/∂b = ${num(2 * e)}·1·1 = ${num(a)}`, 'multiply along the path'),
      ];
    } else {
      v = { x: rng.int(-3, 3), y: rng.int(-3, 3), z: rng.int(-4, 4) };
      wrt = rng.pick(G.vars); out = 'f';
      const p = v.x * v.y, s = p + v.z;
      const loc = wrt === 'x' ? v.y : wrt === 'y' ? v.x : 1;
      a = 2 * s * loc;
      st = [
        step(`forward: p = ${num(v.x)}·${pn(v.y)} = ${num(p)},  s = ${num(p)} + ${pn(v.z)} = ${num(s)},  f = ${pn(s)}² = ${num(s * s)}`),
        step(`∂f/∂s = 2s = ${num(2 * s)}`, 'backward from the output'),
        wrt === 'z' ? step(`∂s/∂z = 1  →  ∂f/∂z = ${num(2 * s)}·1 = ${num(a)}`)
          : step(`∂s/∂p = 1,  ∂p/∂${wrt} = ${wrt === 'x' ? 'y' : 'x'} = ${num(loc)}  →  ∂f/∂${wrt} = ${num(2 * s)}·1·${pn(loc)} = ${num(a)}`, 'multiply the local slopes along the path'),
      ];
    }
    const vals = Object.entries(v).map(([k, x]) => `${k} = ${num(x)}`).join(', ');
    return {
      prompt: `A small computation graph: ${m(G.text)}. With ${m(vals)}, find ${m(`∂${out}/∂${wrt}`)}.`,
      answerType: 'number', answer: a, data: { kind, v, wrt },
      hint: 'Do the forward pass first (compute every node). Then go backward from the output and multiply the local derivatives along the path to the input.',
      solution: steps(...st) + ans(num(a)),
    };
  },
  verify(p) {
    const { kind, v, wrt } = p.data, G = GRAPHS[kind];
    return close(numDeriv(t => G.f({ ...v, [wrt]: t }), v[wrt]), p.answer, 1e-5);
  },
};
