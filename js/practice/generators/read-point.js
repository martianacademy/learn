import { num, vecStr } from '../../core/format.js';
import { m, step, steps, ans, gridSVG } from './util.js';

const QUADS = ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV', 'On an axis'];

function quadrantOf(x, y) {
  if (x === 0 || y === 0) return 'On an axis';
  if (x > 0) return y > 0 ? 'Quadrant I' : 'Quadrant IV';
  return y > 0 ? 'Quadrant II' : 'Quadrant III';
}

export default {
  id: 'read-point',
  skill: 'coord.read',
  title: 'Read a point',
  levels: 3,
  make(rng, level) {
    if (level === 2) {
      // which quadrant? numbers may be fractions/decimals, sometimes zero
      const onAxis = rng.bool(0.2);
      const v = () => rng.nz(-9, 9) + rng.pick([0, 0, 0.5, -0.5]);
      let x = v(), y = v();
      if (onAxis) { if (rng.bool()) x = 0; else y = 0; }
      const answer = quadrantOf(x, y);
      return {
        prompt: `Where is the point ${m(vecStr([x, y]))}?`,
        answerType: 'choice', choices: QUADS, answer, data: { x, y },
        hint: 'Look at the signs. x &gt; 0 means right of the y-axis, y &gt; 0 means above the x-axis. A zero puts the point on an axis.',
        solution: steps(
          step(`x = ${num(x)} → ${x > 0 ? 'right of' : x < 0 ? 'left of' : 'on'} the y-axis`),
          step(`y = ${num(y)} → ${y > 0 ? 'above' : y < 0 ? 'below' : 'on'} the x-axis`),
          step('Quadrant I is (+, +), II is (−, +), III is (−, −), IV is (+, −).'),
        ) + ans(answer),
      };
    }
    // levels 1 and 3: read the coordinates from the picture (level 3 allows points on an axis)
    let x = rng.nz(-5, 5), y = rng.nz(-5, 5);
    if (level >= 3 && rng.bool(0.4)) { if (rng.bool()) x = 0; else y = 0; }
    return {
      prompt: `What are the coordinates of point <b>P</b>? Write them as ${m('(x, y)')}.<div class="prompt-figure">${gridSVG([{ x, y, label: 'P' }])}</div>`,
      answerType: 'pair', answer: [x, y], data: { x, y },
      hint: 'First count how far P is left or right of the y-axis (that is x). Then count how far it is up or down from the x-axis (that is y).',
      solution: steps(
        step(`Across: P is ${Math.abs(x)} step${Math.abs(x) === 1 ? '' : 's'} ${x > 0 ? 'right' : x < 0 ? 'left' : '(on the y-axis)'} → x = ${num(x)}`),
        step(`Up/down: P is ${Math.abs(y)} step${Math.abs(y) === 1 ? '' : 's'} ${y > 0 ? 'up' : y < 0 ? 'down' : '(on the x-axis)'} → y = ${num(y)}`),
      ) + ans(vecStr([x, y])),
    };
  },
  verify(p) {
    const { x, y } = p.data;
    if (p.answerType === 'choice') {
      // independent: use the angle of the point
      if (Math.abs(x) < 1e-12 || Math.abs(y) < 1e-12) return p.answer === 'On an axis';
      const deg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
      return p.answer === QUADS[Math.floor(deg / 90)] && p.choices.includes(p.answer);
    }
    // independent: read the dot back out of the drawn SVG (range 6, unit 22, pad 14)
    const c = p.prompt.match(/class="pt" cx="([-\d.]+)" cy="([-\d.]+)"/);
    if (!c || !Array.isArray(p.answer)) return false;
    const px = (Number(c[1]) - 14) / 22 - 6, py = 6 - (Number(c[2]) - 14) / 22;
    return Math.abs(p.answer[0] - px) < 1e-9 && Math.abs(p.answer[1] - py) < 1e-9 && x === p.answer[0] && y === p.answer[1];
  },
};
