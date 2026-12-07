/* Track 1.1 — adding, subtracting, multiplying and dividing with negative numbers (incl. temperature / money stories). */
import { num, pn } from '../../core/format.js';
import { m, step, steps, ans } from './util.js';

const STORIES = [
  (a, b) => ({ text: `At 6 am the temperature is ${m(`${num(a)} °C`)}. By noon it is ${Math.abs(b)} degrees ${b > 0 ? 'warmer' : 'colder'}. What is the temperature at noon (in °C)?`, unit: '°C' }),
  (a, b) => ({ text: `Your bank balance is ${m(num(a))} rupees (a minus sign means you owe the bank). Then you ${b > 0 ? `pay in ${b}` : `spend ${-b}`} rupees. What is the new balance?`, unit: 'rupees' }),
  (a, b) => ({ text: `A diver is at ${m(`${num(a)} m`)} (a minus sign means below the surface). She ${b > 0 ? `swims up ${b}` : `goes down ${-b}`} metres. Where is she now (in metres)?`, unit: 'm' }),
];

export default {
  id: 'signed-numbers',
  skill: 'num.signed',
  title: 'Negative numbers',
  levels: 3,
  make(rng, level) {
    if (level === 1) {
      // a story: start at a, move by b
      const a = rng.nz(-12, 9), b = rng.nz(-9, 12), r = a + b;
      const s = rng.pick(STORIES)(a, b);
      return {
        prompt: s.text, answerType: 'number', answer: r, data: { op: '+', a, b },
        hint: 'Start at the first number on the number line. Going up (warmer, paying in, swimming up) moves right; going down moves left.',
        solution: steps(step(`${num(a)} ${b > 0 ? '+' : '−'} ${Math.abs(b)} = ${num(r)}`, b > 0 ? `move ${b} to the right` : `move ${-b} to the left`)) + ans(`${num(r)} ${s.unit}`),
      };
    }
    if (level === 2) {
      // plain sums and differences, often subtracting a negative
      const a = rng.int(-15, 15), b = rng.nz(-15, 15), op = rng.pick(['+', '−', '−']);
      const r = op === '+' ? a + b : a - b;
      const note = op === '−' && b < 0 ? `subtracting ${pn(b)} is the same as adding ${num(-b)}` : op === '+' && b < 0 ? `adding ${pn(b)} is the same as subtracting ${num(-b)}` : '';
      const rewrite = op === '−' ? `${num(a)} + ${pn(-b)}` : `${num(a)} − ${pn(-b)}`;
      return {
        prompt: `Work out ${m(`${num(a)} ${op} ${pn(b)}`)}.`, answerType: 'number', answer: r, data: { op, a, b },
        hint: 'Subtracting a negative number is the same as adding the positive one: 3 − (−2) = 3 + 2.',
        solution: (b < 0 ? steps(step(`${num(a)} ${op} ${pn(b)} = ${rewrite}`, note), step(`= ${num(r)}`)) : steps(step(`${num(a)} ${op} ${num(b)} = ${num(r)}`, op === '+' ? `move ${b} to the right` : `move ${b} to the left`))) + ans(num(r)),
      };
    }
    // level 3: multiply or divide; the sign rule
    const x = rng.nz(-9, 9), y = rng.nz(-9, 9);
    if (rng.bool()) {
      const r = x * y;
      return {
        prompt: `Work out ${m(`${pn(x)} · ${pn(y)}`)}.`, answerType: 'number', answer: r, data: { op: '·', a: x, b: y },
        hint: 'Multiply the sizes first. Then the sign: same signs give +, different signs give −.',
        solution: steps(step(`${Math.abs(x)} · ${Math.abs(y)} = ${Math.abs(r)}`, 'sizes first'), step(`signs: ${x < 0 ? '−' : '+'} and ${y < 0 ? '−' : '+'} → ${r < 0 ? '−' : '+'}`, (x < 0) === (y < 0) ? 'same signs give a positive answer' : 'different signs give a negative answer')) + ans(num(r)),
      };
    }
    const top = x * y;  // top ÷ x = y
    return {
      prompt: `Work out ${m(`${pn(top)} ÷ ${pn(x)}`)}.`, answerType: 'number', answer: y, data: { op: '÷', a: top, b: x },
      hint: 'Divide the sizes first. Then the sign: same signs give +, different signs give −.',
      solution: steps(step(`${Math.abs(top)} ÷ ${Math.abs(x)} = ${Math.abs(y)}`, 'sizes first'), step(`signs: ${top < 0 ? '−' : '+'} and ${x < 0 ? '−' : '+'} → ${y < 0 ? '−' : '+'}`, (top < 0) === (x < 0) ? 'same signs give a positive answer' : 'different signs give a negative answer')) + ans(num(y)),
    };
  },
  verify(p) {
    const { op, a, b } = p.data;
    // independent: walk along the number line one unit at a time (sums), repeated addition (products), check by multiplying back (division)
    if (op === '+' || op === '−') {
      let pos = a;
      const move = op === '+' ? b : -b;
      for (let i = 0; i < Math.abs(move); i++) pos += Math.sign(move);
      return pos === p.answer;
    }
    if (op === '·') {
      let s = 0;
      for (let i = 0; i < Math.abs(b); i++) s += a;
      return (b < 0 ? -s : s) === p.answer;
    }
    return p.answer * b === a && Number.isInteger(p.answer);
  },
};
