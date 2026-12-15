/* Track 1 — Foundations: extra widgets used by this track's lessons. Only the Track 1 author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   A widget class: constructor(root, config), destroy(), state() — see graph.js / base.js. Names must be unique site-wide. */
import { NumberLineWidget } from '../numberline.js';
import { NumberLineOpsWidget } from '../numberline-ops.js';
import { PlaneStepsWidget } from '../plane-steps.js';
import { NumLineStepsWidget } from '../numline-steps.js';

export default { numberline: NumberLineWidget, 'numberline-ops': NumberLineOpsWidget, 'plane-steps': PlaneStepsWidget, 'numline-steps': NumLineStepsWidget };
