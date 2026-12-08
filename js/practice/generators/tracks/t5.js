/* Track 5 — Calculus for ML: practice generators and practice-hub groups. Only the Track 5 author edits this file.
   To add one: import the generator module (it lives one folder up), then list it in generators and in a group (course order). */
import averageRate from '../average-rate.js';
import powerRule from '../power-rule.js';
import chainRule from '../chain-rule.js';
import partialDerivative from '../partial-derivative.js';
import gradientVector from '../gradient-vector.js';
import gdStep from '../gd-step.js';
import chainGraph from '../chain-graph.js';

export default {
  generators: [averageRate, powerRule, chainRule, partialDerivative, gradientVector, gdStep, chainGraph],
  groups: [{ title: 'Calculus for ML', ids: ['average-rate', 'power-rule', 'chain-rule', 'partial-derivative', 'gradient-vector', 'gd-step', 'chain-graph'] }],
};
