/* Seeded random numbers (mulberry32) so a problem set can be reproduced from its seed. Pure, runs in Node too. */

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng = {
    seed,
    next,
    /* integer in [lo, hi] inclusive */
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    /* integer in [lo, hi], never 0 */
    nz(lo, hi) { let v; do v = rng.int(lo, hi); while (v === 0); return v; },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    sign() { return next() < 0.5 ? -1 : 1; },
    bool(p = 0.5) { return next() < p; },
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
      return a2;
    },
  };
  return rng;
}

export const randomSeed = () => (Math.floor(Math.random() * 2 ** 31) >>> 0) || 1;
