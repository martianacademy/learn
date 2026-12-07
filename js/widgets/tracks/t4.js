/* Track 4 — Linear algebra for ML: extra widgets used by this track's lessons. Only the Track 4 author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   A widget class: constructor(root, config), destroy(), state() — see graph.js / base.js. Names must be unique site-wide. */
import { PcaCloudWidget } from '../pca-cloud.js';
import { SvdEllipseWidget } from '../svd-ellipse.js';
import { BroadcastShapesWidget } from '../broadcast-shapes.js';

export default { 'pca-cloud': PcaCloudWidget, 'svd-ellipse': SvdEllipseWidget, 'broadcast-shapes': BroadcastShapesWidget };
