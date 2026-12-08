/* Pure 2-D datasets and logistic / 1-hidden-layer MLP training math for classifier-playground.js (Node-safe, zero globals). */
import { clamp } from './lib/format.js';

/* deterministic local PRNG (Mulberry32) + Box–Muller Gaussian */
function makeLocalRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(next(), 1e-12))) * Math.cos(2 * Math.PI * next());
  return { next, gauss };
}

export function makeDataset(name, seed = 42) {
  const r = makeLocalRng(seed), pts = [], n = 60;
  if (name === 'blobs') {
    for (let i = 0; i < n; i++) pts.push([-1.05 + r.gauss() * 0.52, -0.75 + r.gauss() * 0.52, 0]);
    for (let i = 0; i < n; i++) pts.push([1.05 + r.gauss() * 0.52, 0.75 + r.gauss() * 0.52, 1]);
  } else if (name === 'moons') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI + r.gauss() * 0.08;
      pts.push([Math.cos(a) - 0.48 + r.gauss() * 0.13, Math.sin(a) - 0.18 + r.gauss() * 0.13, 0]);
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI + r.gauss() * 0.08;
      pts.push([0.48 - Math.cos(a) + r.gauss() * 0.13, 0.18 - Math.sin(a) + r.gauss() * 0.13, 1]);
    }
  } else if (name === 'circles') {
    for (let i = 0; i < n; i++) {
      const a = r.next() * 2 * Math.PI, rad = 1.65 + r.gauss() * 0.14;
      pts.push([rad * Math.cos(a), rad * Math.sin(a), 0]);
    }
    for (let i = 0; i < n; i++) {
      const a = r.next() * 2 * Math.PI, rad = 0.68 + r.gauss() * 0.13;
      pts.push([rad * Math.cos(a), rad * Math.sin(a), 1]);
    }
  } else {
    const q = n / 2;
    for (let i = 0; i < q; i++) pts.push([1.05 + r.gauss() * 0.34, 1.05 + r.gauss() * 0.34, 1]);
    for (let i = 0; i < q; i++) pts.push([-1.05 + r.gauss() * 0.34, -1.05 + r.gauss() * 0.34, 1]);
    for (let i = 0; i < q; i++) pts.push([1.05 + r.gauss() * 0.34, -1.05 + r.gauss() * 0.34, 0]);
    for (let i = 0; i < q; i++) pts.push([-1.05 + r.gauss() * 0.34, 1.05 + r.gauss() * 0.34, 0]);
  }
  return pts;
}

export const sigmoid = z => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

export function createModel(kind, hidden, activation, seed = 7) {
  if (kind === 'logistic') return { kind: 'logistic', w: [0, 0], b: 0 };
  const r = makeLocalRng(seed + hidden * 31 + (activation === 'relu' ? 99 : 0));
  const s1 = activation === 'relu' ? 1.15 : 1.0;
  const s2 = 1 / Math.sqrt(hidden);
  const W1 = Array.from({ length: hidden }, () => [r.gauss() * s1, r.gauss() * s1]);
  const b1 = Array.from({ length: hidden }, () => (r.next() - 0.5) * 0.4);
  const W2 = Array.from({ length: hidden }, () => r.gauss() * s2);
  return { kind: 'mlp', hidden, activation, W1, b1, W2, b2: 0 };
}

export function predictProb(m, x, y) {
  if (m.kind === 'logistic') return sigmoid(m.w[0] * x + m.w[1] * y + m.b);
  let z2 = m.b2;
  const relu = m.activation === 'relu';
  for (let h = 0; h < m.hidden; h++) {
    const z1 = m.W1[h][0] * x + m.W1[h][1] * y + m.b1[h];
    const a = relu ? (z1 > 0 ? z1 : 0) : Math.tanh(z1);
    z2 += m.W2[h] * a;
  }
  return sigmoid(z2);
}

export function evalMetrics(m, pts) {
  let loss = 0, ok = 0;
  for (const [x, y, lbl] of pts) {
    const p = clamp(predictProb(m, x, y), 1e-9, 1 - 1e-9);
    loss += -(lbl * Math.log(p) + (1 - lbl) * Math.log(1 - p));
    if ((p >= 0.5 ? 1 : 0) === lbl) ok++;
  }
  return { loss: pts.length ? loss / pts.length : 0, acc: pts.length ? ok / pts.length : 0, ok, total: pts.length };
}

export function trainStep(m, pts, lr) {
  const n = pts.length;
  if (!n) return;
  const wd = 1e-4;
  if (m.kind === 'logistic') {
    let dw0 = 0, dw1 = 0, db = 0;
    for (const [x, y, lbl] of pts) {
      const dz = sigmoid(m.w[0] * x + m.w[1] * y + m.b) - lbl;
      dw0 += dz * x; dw1 += dz * y; db += dz;
    }
    m.w[0] -= lr * (dw0 / n + wd * m.w[0]);
    m.w[1] -= lr * (dw1 / n + wd * m.w[1]);
    m.b -= lr * (db / n);
    return;
  }
  const H = m.hidden, relu = m.activation === 'relu';
  const dW1 = Array.from({ length: H }, () => [0, 0]);
  const db1 = new Array(H).fill(0);
  const dW2 = new Array(H).fill(0);
  let db2 = 0;
  const aBuf = new Float64Array(H), zBuf = new Float64Array(H);
  for (const [x, y, lbl] of pts) {
    let z2 = m.b2;
    for (let h = 0; h < H; h++) {
      const z1 = m.W1[h][0] * x + m.W1[h][1] * y + m.b1[h];
      zBuf[h] = z1;
      const a = relu ? (z1 > 0 ? z1 : 0) : Math.tanh(z1);
      aBuf[h] = a;
      z2 += m.W2[h] * a;
    }
    const dz2 = sigmoid(z2) - lbl;
    db2 += dz2;
    for (let h = 0; h < H; h++) {
      dW2[h] += dz2 * aBuf[h];
      const da = dz2 * m.W2[h];
      const dz1 = relu ? (zBuf[h] > 0 ? da : 0) : da * (1 - aBuf[h] * aBuf[h]);
      dW1[h][0] += dz1 * x;
      dW1[h][1] += dz1 * y;
      db1[h] += dz1;
    }
  }
  const invN = 1 / n;
  let gsq = (db2 * invN) ** 2;
  for (let h = 0; h < H; h++) {
    dW1[h][0] = dW1[h][0] * invN + wd * m.W1[h][0];
    dW1[h][1] = dW1[h][1] * invN + wd * m.W1[h][1];
    db1[h] *= invN;
    dW2[h] = dW2[h] * invN + wd * m.W2[h];
    gsq += dW1[h][0] ** 2 + dW1[h][1] ** 2 + db1[h] ** 2 + dW2[h] ** 2;
  }
  const clip = gsq > 25 ? 5 / Math.sqrt(gsq) : 1;
  m.b2 -= lr * db2 * invN * clip;
  for (let h = 0; h < H; h++) {
    m.W1[h][0] -= lr * dW1[h][0] * clip;
    m.W1[h][1] -= lr * dW1[h][1] * clip;
    m.b1[h] -= lr * db1[h] * clip;
    m.W2[h] -= lr * dW2[h] * clip;
  }
}
