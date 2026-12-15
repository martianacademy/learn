/* 9.8 — KV-cache memory = 2 (K and V) × layers × KV heads × head size × tokens × bytes per number.
   verify() adds the K and V blocks layer by layer and head by head (a loop instead of one product). */
import { m, step, steps, ans } from './util.js';

const big = n => n.toLocaleString('en-US');

export default {
  id: 'llm-kv-cache-size',
  skill: 'llm.kv-cache',
  title: 'KV-cache size',
  levels: 3,
  make(rng, level) {
    let L, kv, hd, T, b, unit;
    if (level === 1) { L = rng.pick([2, 4, 6, 8]); kv = rng.pick([1, 2]); hd = rng.pick([4, 8, 16]); T = 1; b = 2; unit = 'bytes'; }
    else if (level === 2) { L = rng.pick([4, 8, 12, 16]); kv = rng.pick([1, 2, 4]); hd = rng.pick([16, 32, 64]); T = rng.pick([8, 16, 64, 128, 256]); b = 2; unit = 'KiB'; }
    else {
      L = rng.pick([16, 24, 28, 32]); kv = rng.pick([2, 4, 8]); hd = rng.pick([64, 128]); b = 2; unit = 'MiB';
      T = hd === 64 ? rng.pick([4096, 8192, 16384, 32768]) : rng.pick([2048, 4096, 8192, 32768]);
    }
    const perTok = 2 * L * kv * hd * b, bytes = perTok * T;
    const div = unit === 'bytes' ? 1 : unit === 'KiB' ? 1024 : 1024 * 1024;
    const answer = bytes / div;
    const st = [
      step(`per token: 2 · ${L} · ${kv} · ${hd} · ${b} = ${big(perTok)} bytes`, 'K and V, every layer, every KV head, every number, 2 bytes each (16-bit)'),
    ];
    if (T > 1) st.push(step(`× ${big(T)} tokens = ${big(bytes)} bytes`));
    if (div > 1) st.push(step(`÷ ${big(div)} = ${big(answer)} ${unit}`, unit === 'KiB' ? '1 KiB = 1,024 bytes' : '1 MiB = 1,048,576 bytes'));
    const desc = `A model has ${m(`${L}`)} layers, ${m(`${kv}`)} key/value head${kv > 1 ? 's' : ''} per layer, head size ${m(`${hd}`)}, and stores its cache in 16-bit numbers (2 bytes each).`;
    const ask = level === 1 ? 'How many bytes of KV cache does <b>one token</b> take?'
      : `How big is the KV cache for ${m(big(T))} tokens, in ${unit} (${unit === 'KiB' ? '1 KiB = 1,024 bytes' : '1 MiB = 1,048,576 bytes'})?`;
    return {
      prompt: `${desc} ${ask}${answer >= 10000 ? ' Type the number without commas.' : ''}`,
      answerType: 'number', answer, data: { L, kv, hd, T, b, div },
      hint: 'Multiply 2 (for K and V) × layers × KV heads × head size × bytes per number, then × tokens.',
      solution: steps(...st) + ans(`${big(answer)} ${unit}`),
    };
  },
  verify(p) {
    const { L, kv, hd, T, b, div } = p.data;
    let bytes = 0;
    for (let l = 0; l < L; l++) for (let h = 0; h < kv; h++) bytes += hd * T * b /* K */ + hd * T * b /* V */;
    return Math.abs(bytes / div - p.answer) < 1e-9;
  },
};
