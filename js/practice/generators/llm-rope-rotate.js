import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* RoPE rotation: rotate a 2-D vector pair (x, y) by angle position × frequency (lesson 9.3).
   Level 1: rotate by nice angles (0°, 90°, 180°, 270°).
   Level 2: rotate by arbitrary angles given in radians (compute cos/sin numerically).
   Level 3: compute rotation given position and base frequency θ_d. */

const TAU = 2 * Math.PI;
/* number for inside a product: brackets around a negative, e.g. 3·(−1) */
const pf = (v, d) => { const t = fmt(v, d); return t.startsWith('−') ? `(${t})` : t; };

export default {
  id: 'llm-rope-rotate',
  skill: 'llm.rope.rotation',
  title: 'RoPE: rotate a 2-D vector pair',
  levels: 3,
  make(rng, level) {
    let x, y, angle, x_rot, y_rot;
    
    if (level === 1) {
      // Level 1: nice angles (0, 90, 180, 270 degrees)
      const angles_deg = [0, 90, 180, 270];
      const angle_deg = rng.pick(angles_deg);
      angle = (angle_deg * Math.PI) / 180;
      
      // Nice starting vectors
      const vectors = [[1, 0], [0, 1], [2, 1], [3, 4]];
      [x, y] = rng.pick(vectors);
      
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);
      x_rot = x * cos_a - y * sin_a;
      y_rot = x * sin_a + y * cos_a;
      
      // Round to avoid floating-point noise on nice angles
      if (Math.abs(x_rot) < 1e-10) x_rot = 0;
      if (Math.abs(y_rot) < 1e-10) y_rot = 0;
      
      return {
        prompt: `Rotate the 2-D vector <span class="m">(${x}, ${y})</span> by <span class="m">${angle_deg}°</span> counterclockwise. Use the rotation matrix:<br><span class="m">x' = x·cos(θ) − y·sin(θ)</span><br><span class="m">y' = x·sin(θ) + y·cos(θ)</span><br>Give the rotated vector as a pair (the answers are whole numbers).`,
        answerType: 'pair',
        answer: [x_rot, y_rot],
        tol: 0.01,
        data: { x, y, angle, angle_deg },
        hint: `cos(${angle_deg}°) = ${fmt(Math.cos(angle), 2)}, sin(${angle_deg}°) = ${fmt(Math.sin(angle), 2)}. Apply the formula.`,
        solution: steps(
          step(`cos(${angle_deg}°) = ${fmt(Math.cos(angle), 3)}, sin(${angle_deg}°) = ${fmt(Math.sin(angle), 3)}`),
          step(`x' = ${x}·${pf(Math.cos(angle), 3)} − ${y}·${pf(Math.sin(angle), 3)} = ${fmt(x_rot, 3)}`),
          step(`y' = ${x}·${pf(Math.sin(angle), 3)} + ${y}·${pf(Math.cos(angle), 3)} = ${fmt(y_rot, 3)}`),
        ) + ans(`(${fmt(x_rot, 2)}, ${fmt(y_rot, 2)})`),
      };
    } else if (level === 2) {
      // Level 2: given angle in radians, compute rotation
      const angles_rad = [0.5, 1.0, 1.57, 2.0, Math.PI / 4, Math.PI / 3];
      angle = rng.pick(angles_rad);
      
      const vectors = [[1, 0], [0, 1], [2, 3], [5, 1], [3, 4]];
      [x, y] = rng.pick(vectors);
      
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);
      x_rot = x * cos_a - y * sin_a;
      y_rot = x * sin_a + y * cos_a;
      
      const angle_deg = (angle * 180) / Math.PI;
      
      return {
        prompt: `Rotate <span class="m">(${x}, ${y})</span> by angle <span class="m">θ = ${fmt(angle, 2)}</span> radians (≈ ${fmt(angle_deg, 1)}°). Compute:<br><span class="m">x' = x·cos(θ) − y·sin(θ)</span><br><span class="m">y' = x·sin(θ) + y·cos(θ)</span><br>Round each number to 2 decimal places.`,
        answerType: 'pair',
        answer: [x_rot, y_rot],
        tol: 0.01,
        data: { x, y, angle },
        hint: `Use cos(${fmt(angle, 2)}) ≈ ${fmt(Math.cos(angle), 3)} and sin(${fmt(angle, 2)}) ≈ ${fmt(Math.sin(angle), 3)}.`,
        solution: steps(
          step(`θ = ${fmt(angle, 3)} rad`),
          step(`cos(θ) ≈ ${fmt(Math.cos(angle), 4)}, sin(θ) ≈ ${fmt(Math.sin(angle), 4)}`),
          step(`x' = ${x}·${pf(Math.cos(angle), 4)} − ${y}·${pf(Math.sin(angle), 4)} ≈ ${fmt(x_rot, 4)}`),
          step(`y' = ${x}·${pf(Math.sin(angle), 4)} + ${y}·${pf(Math.cos(angle), 4)} ≈ ${fmt(y_rot, 4)}`),
        ) + ans(`(${fmt(x_rot, 2)}, ${fmt(y_rot, 2)})`),
      };
    } else {
      // Level 3: given position m, base frequency θ_d, compute angle and rotate
      const positions = [0, 1, 2, 3, 5, 10];
      const m = rng.pick(positions);
      
      const freqs = [0.1, 0.5, 1.0, 2.0];
      const theta_d = rng.pick(freqs);
      
      angle = m * theta_d;
      
      const vectors = [[1, 0], [2, 1], [1, 1], [3, 2]];
      [x, y] = rng.pick(vectors);
      
      const cos_a = Math.cos(angle);
      const sin_a = Math.sin(angle);
      x_rot = x * cos_a - y * sin_a;
      y_rot = x * sin_a + y * cos_a;
      
      const angle_deg = (angle * 180) / Math.PI;
      
      return {
        prompt: `In RoPE, a vector pair at position <span class="m">m = ${m}</span> is rotated by angle <span class="m">θ = m·θ_d = ${m}·${theta_d} = ${fmt(angle, 3)}</span> radians. Rotate <span class="m">(${x}, ${y})</span> by this angle and give the pair, each number rounded to 2 decimal places.`,
        answerType: 'pair',
        answer: [x_rot, y_rot],
        tol: 0.01,
        data: { x, y, m, theta_d, angle },
        hint: `Angle = ${m} × ${theta_d} = ${fmt(angle, 3)} rad ≈ ${fmt(angle_deg, 1)}°. Apply the 2-D rotation matrix.`,
        solution: steps(
          step(`Position m = ${m}, base frequency θ_d = ${theta_d}`),
          step(`Rotation angle = m · θ_d = ${m} · ${theta_d} = ${fmt(angle, 4)} rad ≈ ${fmt(angle_deg, 1)}°`),
          step(`cos(${fmt(angle, 3)}) ≈ ${fmt(cos_a, 4)}, sin(${fmt(angle, 3)}) ≈ ${fmt(sin_a, 4)}`),
          step(`x' = ${x}·${pf(cos_a, 4)} − ${y}·${pf(sin_a, 4)} ≈ ${fmt(x_rot, 4)}`),
          step(`y' = ${x}·${pf(sin_a, 4)} + ${y}·${pf(cos_a, 4)} ≈ ${fmt(y_rot, 4)}`),
        ) + ans(`(${fmt(x_rot, 2)}, ${fmt(y_rot, 2)})`),
      };
    }
  },
  verify(p) {
    const cos_a = Math.cos(p.data.angle);
    const sin_a = Math.sin(p.data.angle);
    const x_rot = p.data.x * cos_a - p.data.y * sin_a;
    const y_rot = p.data.x * sin_a + p.data.y * cos_a;
    // Check if answer is a 2-element array/pair
    if (!Array.isArray(p.answer) || p.answer.length !== 2) return false;
    // Allow small tolerance for numerical precision
    return Math.abs(x_rot - p.answer[0]) < 0.01 && Math.abs(y_rot - p.answer[1]) < 0.01;
  },
};
