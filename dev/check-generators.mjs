#!/usr/bin/env node
/* Self-check for every practice generator:  node dev/check-generators.mjs
   For each generator and level: 300 problems with fixed seeds. Each problem must
   - pass the generator's own independent verify()
   - have a valid shape (answer type, prompt, hint, solution, choices containing the answer)
   - be accepted by the real answer checker when the correct answer is typed (round trip)
   - be rejected by the answer checker when a wrong answer is typed
   - be reproducible from its seed.
   Also runs unit cases for the answer parser. Exits with code 1 on any failure. */
import { GENERATORS } from '../js/practice/generators/index.js';
import { makeRng } from '../js/core/rng.js';
import { checkAnswer, typedAnswer, typedNumber, parseNumber, ANSWER_TYPES } from '../js/practice/answer.js';

const PER_LEVEL = 300;
let failures = 0, total = 0;
const fail = (msg, p) => {
  failures++;
  if (failures <= 25) console.error('FAIL', msg, p ? JSON.stringify({ prompt: p.prompt?.slice(0, 160), answer: p.answer, data: p.data }) : '');
};

/* ---------- answer parser unit cases ---------- */
const P = (s, want) => {
  total++;
  try {
    const v = parseNumber(s).value;
    if (want === 'error' || Math.abs(v - want) > 1e-12) fail(`parseNumber("${s}") = ${v}, wanted ${want}`);
  } catch (e) { if (want !== 'error') fail(`parseNumber("${s}") threw ${e.message}`); }
};
P('3/4', 0.75); P('-3/4', -0.75); P('−2', -2); P('.5', 0.5); P('-0.25', -0.25); P('sqrt(13)', Math.sqrt(13));
P('√13', Math.sqrt(13)); P('2√3', 2 * Math.sqrt(3)); P('(1+2)/4', 0.75); P('2^3', 8); P('1 1/2', 'error'); P('abc', 'error');
P('', 'error'); P('3/0', 'error');
const C = (prob, input, want) => {
  total++;
  const r = checkAnswer(prob, input);
  if (r.ok !== want) fail(`checkAnswer(${JSON.stringify(prob.answer)}, ${JSON.stringify(input)}) = ${r.ok}, wanted ${want}`);
};
C({ answerType: 'number', answer: 1 / 3 }, '0.33', true);
C({ answerType: 'number', answer: 1 / 3 }, '0.3', false);
C({ answerType: 'number', answer: 1 / 3 }, '0.34', false);
C({ answerType: 'number', answer: 2 / 3 }, '0.67', true);
C({ answerType: 'number', answer: 2 / 3 }, '0.66', true); // cut, not rounded
C({ answerType: 'number', answer: 2 / 3 }, '4/6', true);
C({ answerType: 'number', answer: Math.sqrt(13) }, '3.61', true);
C({ answerType: 'number', answer: Math.sqrt(13) }, 'sqrt(13)', true);
C({ answerType: 'pair', answer: [2, -3] }, '(2, -3)', true);
C({ answerType: 'pair', answer: [2, -3] }, '2 −3', true);
C({ answerType: 'pair', answer: [2, -3] }, '(-3, 2)', false);
C({ answerType: 'pair', answer: 'none', allowSpecial: true }, 'no solution', true);
C({ answerType: 'pair', answer: 'none', allowSpecial: true }, 'infinite', false);
C({ answerType: 'vector', answer: [1, 0.5] }, ['1', '1/2'], true);
C({ answerType: 'matrix', answer: [[1, 2], [3, 4]] }, [['1', '2'], ['3', '4']], true);
C({ answerType: 'matrix', answer: [[1, 2], [3, 4]] }, [['1', '2'], ['4', '3']], false);
C({ answerType: 'text', answer: 'Span' }, '  span ', true);

/* ---------- generators ---------- */
function wrongInput(p) {
  const a = p.answer;
  switch (p.answerType) {
    case 'number': return typedNumber(a + 1);
    case 'pair': return Array.isArray(a) ? `(${typedNumber(a[0] + 1)}, ${typedNumber(a[1])})` : (a === 'none' ? 'infinite' : 'none');
    case 'vector': return a.map((x, i) => typedNumber(i === 0 ? x + 1 : x));
    case 'matrix': return a.map((r, i) => r.map((x, j) => typedNumber(i === 0 && j === 0 ? x + 1 : x)));
    case 'choice': return p.choices.find(c => c !== a);
    case 'text': return '___wrong___';
  }
}

const ids = new Set();
for (const g of GENERATORS) {
  if (ids.has(g.id)) fail(`duplicate generator id ${g.id}`);
  ids.add(g.id);
  for (const k of ['id', 'skill', 'title']) if (typeof g[k] !== 'string' || !g[k]) fail(`${g.id}: missing ${k}`);
  const levels = g.levels || 3;
  const counts = [];
  for (let level = 1; level <= levels; level++) {
    let ok = 0;
    const kinds = {};
    for (let i = 0; i < PER_LEVEL; i++) {
      total++;
      const seed = 1000 * level + i + 1;
      let p;
      try { p = g.make(makeRng(seed), level); } catch (e) { fail(`${g.id} L${level} seed ${seed}: make() threw ${e.stack}`); continue; }
      const tag = `${g.id} L${level} seed ${seed}`;
      if (!ANSWER_TYPES.includes(p.answerType)) { fail(`${tag}: bad answerType ${p.answerType}`, p); continue; }
      for (const k of ['prompt', 'hint', 'solution']) if (typeof p[k] !== 'string' || !p[k].trim()) fail(`${tag}: empty ${k}`, p);
      if (/NaN|undefined|Infinity/.test(p.prompt + p.solution)) fail(`${tag}: NaN/undefined/Infinity in text`, p);
      if (p.answerType === 'choice' && !(Array.isArray(p.choices) && p.choices.includes(p.answer))) fail(`${tag}: choices do not contain the answer`, p);
      const flat = [p.answer].flat(2).filter(x => typeof x === 'number');
      if (flat.some(x => !isFinite(x))) fail(`${tag}: non-finite answer`, p);
      let verified = false;
      try { verified = g.verify(p) === true; } catch (e) { fail(`${tag}: verify() threw ${e.message}`, p); }
      if (!verified) { fail(`${tag}: verify() returned false`, p); continue; }
      const right = checkAnswer(p, typedAnswer(p));
      if (!right.ok) { fail(`${tag}: typed correct answer ${JSON.stringify(typedAnswer(p))} rejected (${right.error || 'wrong'})`, p); continue; }
      if (p.answerType === 'number' && !Number.isInteger(p.answer)) {
        const dec = checkAnswer(p, p.answer.toFixed(3));
        if (!dec.ok) { fail(`${tag}: 3-decimal answer ${p.answer.toFixed(3)} rejected`, p); continue; }
      }
      const wrong = checkAnswer(p, wrongInput(p));
      if (wrong.ok) { fail(`${tag}: wrong answer ${JSON.stringify(wrongInput(p))} accepted`, p); continue; }
      const again = g.make(makeRng(seed), level);
      if (again.prompt !== p.prompt) { fail(`${tag}: not reproducible from seed`, p); continue; }
      kinds[JSON.stringify(p.answer)] = 1;
      ok++;
    }
    counts.push(`L${level} ${ok}/${PER_LEVEL} (${Object.keys(kinds).length} distinct answers)`);
  }
  console.log(`${g.id.padEnd(18)} ${counts.join('   ')}`);
}

console.log(`\n${GENERATORS.length} generators, ${total} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
