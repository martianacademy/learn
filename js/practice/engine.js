/* Practice engine — public entry (contract in docs/ARCHITECTURE.md). Same as exercise.js, but `generator` may also be a
   generator id or an array of ids (mixed review); ids are looked up in the full registry (generators/index.js).
   Pages that already hold the generator objects (lesson pages) import exercise.js directly and skip the registry.

   mountExercise(el, { generator, count, seed, level, title, showTitle, onComplete }) → { destroy() } */
import { getGenerator } from './generators/index.js';
import { mountExercise as mountWithGenerators } from './exercise.js';

export function mountExercise(el, opts = {}) {
  const ids = Array.isArray(opts.generator) ? opts.generator : [opts.generator];
  const gens = ids.map(g => (typeof g === 'string' ? getGenerator(g) : g));
  return mountWithGenerators(el, { ...opts, generator: gens });
}
