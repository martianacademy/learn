/* Track 8 — Modern AI: extra widgets used by this track's lessons. Only the Track 8 author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   A widget class: constructor(root, config), destroy(), state() — see graph.js / base.js. Names must be unique site-wide. */
import { EmbeddingMapWidget } from '../embedding-map.js';
import { AttentionDemoWidget } from '../attention-demo.js';

export default {
  'embedding-map': EmbeddingMapWidget,
  'attention-demo': AttentionDemoWidget,
};
