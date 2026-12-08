/* Track 7 — Machine learning: practice generators and practice-hub groups. Only the Track 7 author edits this file. */
import mseCompute from '../mse-compute.js';
import gdStepLinreg from '../gd-step-linreg.js';
import l2Loss from '../l2-loss.js';
import sigmoidValue from '../sigmoid-value.js';
import logisticPredict from '../logistic-predict.js';
import reluForward from '../relu-forward.js';
import neuronOutput from '../neuron-output.js';
import layerParamCount from '../layer-param-count.js';
import backpropTiny from '../backprop-tiny.js';
import accuracyCompute from '../accuracy-compute.js';
import softmaxArgmax from '../softmax-argmax.js';

export default {
  generators: [
    mseCompute, gdStepLinreg, l2Loss,
    sigmoidValue, logisticPredict,
    reluForward, neuronOutput, layerParamCount,
    backpropTiny, accuracyCompute, softmaxArgmax,
  ],
  groups: [
    { title: 'Regression and regularization', ids: ['mse-compute', 'gd-step-linreg', 'l2-loss'] },
    { title: 'Classification and logistic regression', ids: ['sigmoid-value', 'logistic-predict', 'accuracy-compute', 'softmax-argmax'] },
    { title: 'Neural networks and backpropagation', ids: ['relu-forward', 'neuron-output', 'layer-param-count', 'backprop-tiny'] },
  ],
};
