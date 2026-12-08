/* Track 6 — Probability for ML: extra widgets used by this track's lessons. Only the Track 6 author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   A widget class: constructor(root, config), destroy(), state() — see graph.js / base.js. Names must be unique site-wide. */
import { HistogramWidget } from '../histogram.js';
import { SoftmaxWidget } from '../softmax.js';

export default {
  histogram: HistogramWidget,
  softmax: SoftmaxWidget,
};
