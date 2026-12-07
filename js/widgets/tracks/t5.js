/* Track 5 — Calculus for ML: extra widgets used by this track's lessons. Only the Track 5 author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   A widget class: constructor(root, config), destroy(), state() — see graph.js / base.js. Names must be unique site-wide. */
import { DerivativeSlopeWidget } from '../derivative-slope.js';
import { GradientDescentWidget } from '../gradient-descent.js';
import { CompGraphWidget } from '../comp-graph.js';

export default {
  'derivative-slope': DerivativeSlopeWidget,
  'gradient-descent': GradientDescentWidget,
  'comp-graph': CompGraphWidget,
};
