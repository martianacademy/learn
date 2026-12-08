/* Playground — the full four-tab Lab (graph, vectors, matrix, elimination) with side panels.
   Each tab is its own widget instance (own canvas/Plot); state is saved under localStorage 'mal-playground-v1'. */
import { GraphWidget } from './graph.js';
import { VectorsWidget } from './vectors.js';
import { MatrixWidget } from './matrix.js';
import { EliminationWidget } from './elimination.js';

const STORE_KEY = 'mal-playground-v1';
const TABS = [
  ['graph', 'Lines & Equations', 'drag = move the graph · scroll = zoom · hover a line = (x, y) of each point · click = pin a point'],
  ['vectors', 'Vectors', 'drag the tip of a vector · the target P can be dragged too · scroll = zoom'],
  ['matrix', 'Matrix = Transformation', 'drag the tips of î / ĵ (at t = 1) · v can be dragged too · hover = where a point lands'],
  ['elimination', 'Elimination & Matrix Calc', 'one line = one row · right-hand side (b) after "|" · fractions stay exact · Ctrl/⌘ + Enter runs again'],
];

export class Playground {
  constructor(root, cfg = {}) {
    this.root = root; this.cfg = cfg; this._t = 0; this.tools = {};
    root.classList.add('mal-pg');
    root.innerHTML = `
      <div class="mal-pg-head">
        <div class="mal-pg-tabs" role="tablist" aria-label="Playground tools">${TABS.map(([k, label]) => `<button type="button" role="tab" data-tab="${k}">${label}</button>`).join('')}</div>
        <div class="mal-pg-hint"></div>
        <button type="button" class="mal-link" data-act="reset" title="Start again with the examples">reset</button>
      </div>
      <div class="mal-pg-panes">${TABS.map(([k]) => `<div class="mal-pane" data-pane="${k}" role="tabpanel" hidden></div>`).join('')}</div>`;
    this.onClick = e => {
      const b = e.target.closest('button');
      if (!b || b.closest('.mal-pg-head') === null) return;
      if (b.dataset.tab) this.setTab(b.dataset.tab);
      else if (b.dataset.act === 'reset') this.reset();
    };
    this.onKey = e => {
      const b = e.target.closest('.mal-pg-tabs [role="tab"]');
      if (!b) return;
      const tabs = [...this.root.querySelectorAll('.mal-pg-tabs [role="tab"]')];
      const i = tabs.indexOf(b);
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      this.setTab(tabs[j].dataset.tab);
      tabs[j].focus();
    };
    root.addEventListener('click', this.onClick);
    root.addEventListener('keydown', this.onKey);
    this.build(this.load());
  }
  load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (e) { console.warn('Playground: saved state could not be read, starting fresh:', e); return {}; }
  }
  build(st) {
    const pane = k => this.root.querySelector(`[data-pane="${k}"]`);
    const host = {
      full: true,
      onSave: () => this.save(),
      openCalc: text => { this.tools.elimination.setA(text); this.setTab('elimination'); this.tools.elimination.run('solve'); },
      toGraph: rows => { this.tools.graph.addLines(rows); this.setTab('graph'); this.tools.graph.fit(); },
      getLines: () => this.tools.graph.lineItems(),
    };
    this.ready = false;
    this.tools = {
      graph: new GraphWidget(pane('graph'), { ...(st.graph || {}) }, host),
      vectors: new VectorsWidget(pane('vectors'), { ...(st.vectors || {}) }, host),
      matrix: new MatrixWidget(pane('matrix'), { ...(st.matrix || {}) }, host),
      elimination: new EliminationWidget(pane('elimination'), { ...(st.elimination || {}) }, host),
    };
    this.ready = true;
    this.setTab(this.tools[st.tab] ? st.tab : (this.tools[this.cfg.tab] ? this.cfg.tab : 'graph'));
  }
  setTab(name) {
    this.tab = name;
    for (const b of this.root.querySelectorAll('.mal-pg-tabs button')) { const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); }
    for (const p of this.root.querySelectorAll('.mal-pane')) p.hidden = p.dataset.pane !== name;
    this.root.querySelector('.mal-pg-hint').textContent = TABS.find(t => t[0] === name)[2];
    const side = this.root.querySelector(`[data-pane="${name}"] .mal-side`);
    if (side) side.scrollTop = 0;
    const t = this.tools[name];
    if (t.plot) { t.plot.hover = null; t.plot.request(); }
    this.save();
  }
  state() {
    const st = { tab: this.tab };
    for (const [k, t] of Object.entries(this.tools)) st[k] = t.state();
    return st;
  }
  save() {
    if (!this.ready) return;
    clearTimeout(this._t);
    this._t = setTimeout(() => {
      const st = this.state();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); }
      catch (e) { console.warn('Playground: could not save (localStorage):', e); }
      if (typeof this.cfg.onChange === 'function') this.cfg.onChange(st);
    }, 300);
  }
  reset() {
    clearTimeout(this._t);
    try { localStorage.removeItem(STORE_KEY); } catch (e) { console.warn('Playground: could not clear saved state:', e); }
    for (const t of Object.values(this.tools)) t.destroy();
    for (const p of this.root.querySelectorAll('.mal-pane')) p.className = 'mal-pane';
    this.build({ tab: this.tab });
  }
  destroy() {
    clearTimeout(this._t);
    for (const t of Object.values(this.tools)) t.destroy();
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('keydown', this.onKey);
    this.root.innerHTML = '';
  }
}
