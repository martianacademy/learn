/* Shared pieces for every widget: the canvas stage, zoom buttons, toggles, change notification, destroy. */
import { esc } from './lib/format.js';
import { Plot } from './plot.js';

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function stageHTML() {
  return `<div class="mal-stage">
    <canvas></canvas>
    <div class="mal-zoom">
      <button type="button" data-z="in" title="Zoom in" aria-label="Zoom in">+</button>
      <button type="button" data-z="out" title="Zoom out" aria-label="Zoom out">−</button>
      <button type="button" data-z="fit" title="Fit everything in view" aria-label="Fit everything in view">⤢</button>
    </div>
    <div class="mal-readout"></div>
    <div class="mal-wheelhint">Hold Ctrl (⌘ on a Mac) and scroll to zoom</div>
  </div>`;
}
/* defs: [[key, label], …] → checkbox row bound to opts[key] */
export function togglesHTML(defs, opts) {
  return `<div class="mal-toggles">${defs.map(([k, label]) => `<label><input type="checkbox" data-opt="${k}"${opts[k] ? ' checked' : ''}> ${esc(label)}</label>`).join('')}</div>`;
}
export function chipsHTML(list) {
  return `<div class="mal-chips">${list.map(([eq, label]) => `<button type="button" class="mal-chip" data-eq="${esc(eq)}">${esc(label || eq)}</button>`).join('')}</div>`;
}

export class Base {
  /* host: { full: bool (playground tab), onSave(), … } */
  constructor(root, cfg = {}, host = {}) {
    this.root = root; this.cfg = cfg; this.host = host;
    this.full = !!host.full;
    this.editable = cfg.editable !== false;
    this.plot = null;
    this._ac = new AbortController();
    this.sig = { signal: this._ac.signal }; // for listeners on this.root, which may outlive the widget (playground panes)
    root.classList.add('mal-body');
    if (this.full) root.classList.add('mal-full');
  }
  $(s) { return this.root.querySelector(s); }
  $$(s) { return [...this.root.querySelectorAll(s)]; }
  /* a user-visible change happened → tell the page (config.onChange) and the playground saver */
  emit() {
    if (typeof this.cfg.onChange === 'function') this.cfg.onChange(this.state());
    if (this.host.onSave) this.host.onSave();
  }
  mountPlot(view) {
    const stage = this.$('.mal-stage');
    const plot = new Plot(stage.querySelector('canvas'), stage.querySelector('.mal-readout'), this, view, {
      wheel: this.full ? 'always' : 'modifier', hintEl: stage.querySelector('.mal-wheelhint'),
    });
    stage.querySelector('.mal-zoom').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.z === 'in') plot.zoomCenter(1.4);
      else if (b.dataset.z === 'out') plot.zoomCenter(1 / 1.4);
      else this.fit();
    });
    return plot;
  }
  onFirstSize() { if (!this.fitted) { this.fitted = true; this.fit(); } }
  onViewChange() { if (this.host.onSave) this.host.onSave(); }
  /* checkboxes with data-opt → this.opts; after(): redraw/refresh */
  bindToggles(after) {
    for (const cb of this.$$('input[data-opt]')) {
      cb.checked = !!this.opts[cb.dataset.opt];
      cb.addEventListener('change', () => { this.opts[cb.dataset.opt] = cb.checked; after(); this.emit(); });
    }
  }
  setOpt(k, v) {
    this.opts[k] = v;
    const cb = this.$(`input[data-opt="${k}"]`);
    if (cb) cb.checked = v;
  }
  destroy() {
    this._ac.abort();
    if (this.plot) this.plot.destroy();
    this.plot = null;
    this.root.innerHTML = '';
  }
}
