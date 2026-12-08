/* softmax widget (Track 6, reused in Tracks 7–8): editable scores (logits) → probabilities, with a temperature
   slider, the step-by-step table (z/T, e^(z/T), divide by the sum) and, optionally, the cross-entropy loss
   −ln p of a chosen correct class.
   Config: { labels: ['cat', 'dog', 'bird'], logits: [2, 1, 0.1], T: 1, temperature: true, table: true,
             ce: false, target: 0, editable, height, alt } */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { fx, softmax, ensureStyle } from './calcprob-common.js';

export class SoftmaxWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureStyle();
    root.classList.add('mal-softmax');
    const labels = Array.isArray(cfg.labels) && cfg.labels.length >= 2 ? cfg.labels.slice(0, 8).map(String) : ['cat', 'dog', 'bird'];
    const z = Array.isArray(cfg.logits) ? cfg.logits.map(Number) : [];
    this.labels = labels;
    this.z = labels.map((_, i) => (isFinite(z[i]) ? z[i] : 0));
    this.T = isFinite(cfg.T) && cfg.T > 0 ? +cfg.T : 1;
    this.showT = cfg.temperature !== false;
    this.opts = { table: cfg.table !== false };
    this.ce = !!cfg.ce;
    this.target = Number.isInteger(cfg.target) && cfg.target >= 0 && cfg.target < labels.length ? cfg.target : 0;
    const dis = this.editable ? '' : ' disabled';
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Scores (logits) z</h3>
          ${labels.map((l, i) => `<div class="mal-slider"><label style="min-width:44px">${esc(l)}</label><input type="range" data-i="${i}" min="-6" max="6" step="0.1" aria-label="score of ${esc(l)}"${dis}><output data-o="${i}"></output></div>`).join('')}
          ${this.editable ? '<div class="mcp-btns"><button type="button" class="mal-btn" data-act="shift">shift all scores together</button><button type="button" class="mal-btn" data-act="reset">reset</button></div>' : ''}
        </div>
        ${this.showT ? `<div class="mal-card">
          <h3>Temperature T</h3>
          <div class="mal-slider"><label>T</label><input type="range" data-role="T" min="0.1" max="5" step="0.05" aria-label="temperature"${dis}><output data-role="Tv"></output></div>
          <div class="mal-muted">Small T → sharper (the top score takes almost everything). Large T → flatter (closer to equal).</div>
        </div>` : ''}
        ${this.ce ? `<div class="mal-card">
          <h3>Correct class</h3>
          <select data-role="target" aria-label="correct class"${dis}>${labels.map((l, i) => `<option value="${i}"${i === this.target ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
        </div>` : ''}
        <div class="mal-toggles"><label><input type="checkbox" data-opt="table"> show the steps</label></div>
      </div>
      <div class="mcp-sm-out" data-role="out"></div>`;
    this.init = { z: this.z.slice(), T: this.T };
    this.el = { out: this.$('[data-role="out"]'), T: this.$('[data-role="T"]'), Tv: this.$('[data-role="Tv"]'), target: this.$('[data-role="target"]') };
    for (const inp of this.$$('input[data-i]')) inp.addEventListener('input', () => { this.z[+inp.dataset.i] = +inp.value; this.refresh(); this.emit(); }, this.sig);
    if (this.el.T) this.el.T.addEventListener('input', () => { this.T = +this.el.T.value; this.refresh(); this.emit(); }, this.sig);
    if (this.el.target) this.el.target.addEventListener('change', () => { this.target = +this.el.target.value; this.refresh(); this.emit(); }, this.sig);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      if (b.dataset.act === 'shift') { if (Math.max(...this.z) <= 5) this.z = this.z.map(v => Math.round((v + 1) * 10) / 10); else this.z = this.z.map(v => Math.round((v - 3) * 10) / 10); }
      else { this.z = this.init.z.slice(); this.T = this.init.T; }
      this.refresh(); this.emit();
    }, this.sig);
    this.bindToggles(() => this.refresh());
    this.refresh();
  }
  refresh() {
    const z = this.z, T = this.T, p = softmax(z, T);
    this.$$('input[data-i]').forEach(inp => { inp.value = z[+inp.dataset.i]; });
    this.$$('output[data-o]').forEach(o => { o.textContent = fx(z[+o.dataset.o], 1); });
    if (this.el.T) { this.el.T.value = T; this.el.Tv.textContent = fx(T, 2); }
    const M = Math.max(6, ...z.map(Math.abs));
    let h = `<div class="mcp-sm-head"><span>class</span><span>score z</span><span>probability p</span></div>`;
    z.forEach((v, i) => {
      const w = Math.abs(v) / M * 50, left = v >= 0 ? 50 : 50 - w;
      h += `<div class="mcp-sm-row${this.ce && i === this.target ? ' target' : ''}"><span class="mcp-sm-lab" title="${esc(this.labels[i])}">${esc(this.labels[i])}</span>
        <div class="mcp-bar"><span class="zero"></span><i class="${v < 0 ? 'neg' : ''}" style="left:${left}%;width:${w}%"></i><b>${fx(v, 2)}</b></div>
        <div class="mcp-bar"><i class="p" style="left:0;width:${(p[i] * 100).toFixed(2)}%"></i><b>${fx(p[i], 3)}</b></div></div>`;
    });
    h += `<div class="mal-muted" style="margin-top:8px">The probabilities always add up to ${fx(p.reduce((a, b) => a + b, 0), 6)}. The biggest score always gets the biggest probability.</div>`;
    if (this.opts.table) {
      const m = Math.max(...z.map(v => v / T)), e = z.map(v => Math.exp(v / T - m)), S = e.reduce((a, b) => a + b, 0);
      const ez = z.map(v => Math.exp(v / T)), Sz = ez.reduce((a, b) => a + b, 0);
      h += `<table class="mcp-tab"><tr><th>class</th><th>z</th>${T !== 1 ? '<th>z / T</th>' : ''}<th>e^(z${T !== 1 ? '/T' : ''})</th><th>÷ sum</th></tr>` +
        z.map((v, i) => `<tr><td>${esc(this.labels[i])}</td><td>${fx(v, 2)}</td>${T !== 1 ? `<td>${fx(v / T, 3)}</td>` : ''}<td>${fx(ez[i], 3)}</td><td>${fx(e[i] / S, 3)}</td></tr>`).join('') +
        `<tr><td>sum</td><td></td>${T !== 1 ? '<td></td>' : ''}<td>${fx(Sz, 3)}</td><td>1</td></tr></table>`;
    }
    if (this.ce) {
      const pt = p[this.target], L = -Math.log(pt);
      h += `<div class="mcp-ce">correct class: <b>${esc(this.labels[this.target])}</b>, p = ${fx(pt, 4)}\ncross-entropy loss = −ln p = <b>${fx(L, 4)}</b>\n<span class="mal-muted">${pt > 0.9 ? 'Confident and right: small loss.' : pt < 0.1 ? 'Confident and wrong: big loss.' : 'Unsure: medium loss.'}</span></div>`;
    }
    this.el.out.innerHTML = h;
  }
  state() { const p = softmax(this.z, this.T); return { logits: this.z.slice(), T: this.T, probs: p, target: this.target, loss: -Math.log(p[this.target]) }; }
}
