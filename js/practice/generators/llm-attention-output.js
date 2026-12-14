import { num, fmt } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

/* Attention output: given attention weights and value vectors, compute weighted sum (lesson 9.4).
   Level 1: 2 positions, 1 value dimension.
   Level 2: 3 positions, 2 value dimensions.
   Level 3: 3 positions, 3 value dimensions. */

export default {
  id: 'llm-attention-output',
  skill: 'llm.attention.output',
  title: 'Attention output: weighted sum of values',
  levels: 3,
  make(rng, level) {
    let T, d_v, weights, values, output;
    
    if (level === 1) {
      // Level 1: 2 positions, 1 dimension
      T = 2;
      d_v = 1;
      
      // Weights: 2x2 stochastic matrix (sums to 1 per row)
      const w1 = rng.next();
      const w2 = 1 - w1;
      weights = [[w1, w2], [0.3, 0.7]];
      
      // Values: 2x1
      values = [[2], [4]];
      
      // Output: 2x1
      output = [];
      for (let i = 0; i < T; i++) {
        let val = 0;
        for (let j = 0; j < T; j++) {
          val += weights[i][j] * values[j][0];
        }
        output.push([val]);
      }
      
      // Question: what is output[0, 0]?
      const target_val = output[0][0];
      
      return {
        prompt: `Attention weights and values:<br>Weights W (2 × 2): <span class="m">[[${fmt(weights[0][0], 2)}, ${fmt(weights[0][1], 2)}], [${fmt(weights[1][0], 2)}, ${fmt(weights[1][1], 2)}]]</span><br>Values V (2 × 1): <span class="m">[[2], [4]]</span><br>Compute the output of position 0: <span class="m">output[0] = W[0] · V</span> (weighted sum).`,
        answerType: 'number',
        answer: target_val,
        tol: 0.01,
        data: { T, d_v, weights, values },
        hint: `output[0] = ${fmt(weights[0][0], 2)} × 2 + ${fmt(weights[0][1], 2)} × 4. Add and round to 2 decimals.`,
        solution: steps(
          step(`W[0] = [${fmt(weights[0][0], 2)}, ${fmt(weights[0][1], 2)}]`),
          step(`V = [[2], [4]]`),
          step(`output[0] = ${fmt(weights[0][0], 2)} × 2 + ${fmt(weights[0][1], 2)} × 4 = ${fmt(weights[0][0] * 2, 2)} + ${fmt(weights[0][1] * 4, 2)} = ${fmt(target_val, 2)}`),
        ) + ans(fmt(target_val, 2)),
      };
    } else if (level === 2) {
      // Level 2: 3 positions, 2 dimensions
      T = 3;
      d_v = 2;
      
      // Weights: 3x3, each row sums to 1
      weights = [
        [1.0, 0, 0],
        [0.4, 0.6, 0],
        [0.2, 0.3, 0.5],
      ];
      
      // Values: 3x2
      values = [
        [1, 0],
        [0, 1],
        [2, 3],
      ];
      
      // Output
      output = [];
      for (let i = 0; i < T; i++) {
        const row = [];
        for (let d = 0; d < d_v; d++) {
          let val = 0;
          for (let j = 0; j < T; j++) {
            val += weights[i][j] * values[j][d];
          }
          row.push(val);
        }
        output.push(row);
      }
      
      // Ask for output[1] (the vector)
      const target_vec = output[1];
      
      return {
        prompt: `Attention weights (3 × 3):<br><span class="m">W = [[1, 0, 0], [0.4, 0.6, 0], [0.2, 0.3, 0.5]]</span><br>Values (3 × 2):<br><span class="m">V = [[1, 0], [0, 1], [2, 3]]</span><br>Compute output[1] = W[1] · V (weighted sum of value vectors for position 1).`,
        answerType: 'vector',
        answer: target_vec,
        tol: 0.01,
        data: { T, d_v, weights, values },
        hint: `output[1, 0] = 0.4 × 1 + 0.6 × 0 + 0 × 2 = ...<br>output[1, 1] = 0.4 × 0 + 0.6 × 1 + 0 × 3 = ...`,
        solution: steps(
          step(`W[1] = [0.4, 0.6, 0]`),
          step(`output[1, 0] = 0.4 × V[0,0] + 0.6 × V[1,0] + 0 × V[2,0] = 0.4 × 1 + 0.6 × 0 + 0 × 2 = ${fmt(target_vec[0], 2)}`),
          step(`output[1, 1] = 0.4 × V[0,1] + 0.6 × V[1,1] + 0 × V[2,1] = 0.4 × 0 + 0.6 × 1 + 0 × 3 = ${fmt(target_vec[1], 2)}`),
          step(`output[1] = [${fmt(target_vec[0], 2)}, ${fmt(target_vec[1], 2)}]`),
        ) + ans(`[${fmt(target_vec[0], 2)}, ${fmt(target_vec[1], 2)}]`),
      };
    } else {
      // Level 3: 3 positions, 3 dimensions, more complex weights
      T = 3;
      d_v = 3;
      
      // Weights: 3x3
      weights = [
        [0.5, 0.3, 0.2],
        [0.2, 0.5, 0.3],
        [0.1, 0.1, 0.8],
      ];
      
      // Values: 3x3
      values = [
        [2, 1, 0],
        [1, 2, 1],
        [0, 1, 2],
      ];
      
      // Output
      output = [];
      for (let i = 0; i < T; i++) {
        const row = [];
        for (let d = 0; d < d_v; d++) {
          let val = 0;
          for (let j = 0; j < T; j++) {
            val += weights[i][j] * values[j][d];
          }
          row.push(val);
        }
        output.push(row);
      }
      
      // Ask for output[2]
      const target_vec = output[2];
      
      return {
        prompt: `Attention weights (3 × 3):<br><span class="m">W = [[0.5, 0.3, 0.2], [0.2, 0.5, 0.3], [0.1, 0.1, 0.8]]</span><br>Values (3 × 3):<br><span class="m">V = [[2, 1, 0], [1, 2, 1], [0, 1, 2]]</span><br>Compute output[2] = W[2] · V.`,
        answerType: 'vector',
        answer: target_vec,
        tol: 0.01,
        data: { T, d_v, weights, values },
        hint: `W[2] = [0.1, 0.1, 0.8]. For each dimension d, multiply row-wise and sum: output[2, d] = 0.1 × V[0, d] + 0.1 × V[1, d] + 0.8 × V[2, d].`,
        solution: steps(
          step(`W[2] = [0.1, 0.1, 0.8]`),
          step(`output[2, 0] = 0.1 × 2 + 0.1 × 1 + 0.8 × 0 = ${fmt(target_vec[0], 2)}`),
          step(`output[2, 1] = 0.1 × 1 + 0.1 × 2 + 0.8 × 1 = ${fmt(target_vec[1], 2)}`),
          step(`output[2, 2] = 0.1 × 0 + 0.1 × 1 + 0.8 × 2 = ${fmt(target_vec[2], 2)}`),
        ) + ans(`[${fmt(target_vec[0], 2)}, ${fmt(target_vec[1], 2)}, ${fmt(target_vec[2], 2)}]`),
      };
    }
  },
  verify(p) {
    const { T, d_v, weights, values } = p.data;
    const output = [];
    for (let i = 0; i < T; i++) {
      const row = [];
      for (let d = 0; d < d_v; d++) {
        let val = 0;
        for (let j = 0; j < T; j++) {
          val += weights[i][j] * values[j][d];
        }
        row.push(val);
      }
      output.push(row);
    }
    // Determine which row to check based on level
    // Level 1: check output[0], Level 2: check output[1], Level 3: check output[2]
    const targetRow = output[d_v === 1 ? 0 : (d_v === 2 ? 1 : 2)];
    
    if (!Array.isArray(p.answer) && d_v === 1) {
      // Single value answer
      return Math.abs(targetRow[0] - p.answer) < 0.01;
    } else if (Array.isArray(p.answer)) {
      // Vector answer
      if (p.answer.length !== targetRow.length) return false;
      for (let d = 0; d < targetRow.length; d++) {
        if (Math.abs(targetRow[d] - p.answer[d]) >= 0.01) return false;
      }
      return true;
    }
    return false;
  },
};
