/* histogram widget (Track 6): a list of numbers drawn as a histogram with the mean (a line) and the band
   mean ± 1 standard deviation. The learner edits the numbers, clicks on the chart to add a value, or samples
   from a uniform or normal distribution.
   Config: { data: [..numbers], dist: 'normal' | 'uniform', mu: 0, sigma: 1, lo: 0, hi: 1, n: 100, sample: false (sample
             at start instead of using data), sampler: true (show the sampling card), binWidth, range: [xmin, xmax],
             decimals: 1, seed: 1, editable, height, alt } */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { fx, makeRand, stats, niceTick, ensureStyle } from './calcprob-common.js';

const parseList = s => String(s).split(/[\s,;]+/).map(t => t.replace('−', '-')).filter(Boolean).map(Number);

export class HistogramWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureStyle();
    root.classList.add('mal-hist');
    this.rand = makeRand(Number(cfg.seed) || 1);
    this.dist = cfg.dist === 'uniform' ? 'uniform' : 'normal';
    this.mu = isFinite(cfg.mu) ? +cfg.mu : 0;
    this.sigma = isFinite(cfg.sigma) && cfg.sigma > 0 ? +cfg.sigma : 1;
    this.lo = isFinite(cfg.lo) ? +cfg.lo : 0;
    this.hi = isFinite(cfg.hi) && +cfg.hi > this.lo ? +cfg.hi : this.lo + 1;
    this.n = Number(cfg.n) > 0 ? Math.min(100000, Math.round(cfg.n)) : 100;
    this.dec = Number.isInteger(cfg.decimals) ? cfg.decimals : 1;
    this.range = Array.isArray(cfg.range) && cfg.range[1] > cfg.range[0] ? cfg.range.map(Number) : null;
    this.binW = Number(cfg.binWidth) > 0 ? Number(cfg.binWidth) : null;
    const sampler = cfg.sampler !== false && this.editable;
    const nOpts = [10, 100, 1000, 10000];
    if (!nOpts.includes(this.n)) nOpts.push(this.n), nOpts.sort((a, b) => a - b);
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <div class="mal-cardhead"><h3>Data</h3>${this.editable ? '<button type="button" class="mal-link" data-act="clear">clear</button>' : ''}</div>
          <textarea data-role="data" spellcheck="false" aria-label="data values" style="min-height:64px"${this.editable ? '' : ' readonly'}></textarea>
          <div class="mal-err" data-role="err"></div>
          ${this.editable ? '<div class="mal-muted">Type numbers separated by spaces or commas, or click on the chart to add a value there.</div>' : ''}
        </div>
        ${sampler ? `<div class="mal-card">
          <h3>Sample from a distribution</h3>
          <div class="mal-row"><select data-role="dist" aria-label="distribution"><option value="normal">normal (bell curve)</option><option value="uniform">uniform (flat)</option></select>
          <select data-role="n" aria-label="sample size">${nOpts.map(v => `<option value="${v}"${v === this.n ? ' selected' : ''}>n = ${v}</option>`).join('')}</select></div>
          <div data-role="pnormal">
            <div class="mal-slider"><label>μ</label><input type="range" data-role="mu" min="-10" max="10" step="0.5" aria-label="mean mu"><output data-role="muv"></output></div>
            <div class="mal-slider"><label>σ</label><input type="range" data-role="sigma" min="0.5" max="5" step="0.1" aria-label="standard deviation sigma"><output data-role="sigmav"></output></div>
          </div>
          <div data-role="puniform">
            <div class="mal-slider"><label>from</label><input type="range" data-role="lo" min="-10" max="10" step="0.5" aria-label="lowest value"><output data-role="lov"></output></div>
            <div class="mal-slider"><label>to</label><input type="range" data-role="hi" min="-10" max="10" step="0.5" aria-label="highest value"><output data-role="hiv"></output></div>
          </div>
          <div class="mcp-btns"><button type="button" class="mal-btn primary" data-act="sample">Sample</button></div>
        </div>` : ''}
        <div class="mal-card">
          <h3>Summary</h3>
          <div class="mcp-kv" data-role="stats"></div>
        </div>
      </div>
      <div class="mcp-svgwrap"><svg role="img" aria-label="${esc(cfg.alt || 'histogram')}"></svg></div>`;
    const r = k => this.$(`[data-role="${k}"]`);
    this.el = { data: r('data'), err: r('err'), stats: r('stats'), svg: this.$('svg'), dist: r('dist'), n: r('n'),
      mu: r('mu'), muv: r('muv'), sigma: r('sigma'), sigmav: r('sigmav'), lo: r('lo'), lov: r('lov'), hi: r('hi'), hiv: r('hiv'),
      pnormal: r('pnormal'), puniform: r('puniform') };
    if (this.el.dist) {
      this.el.dist.value = this.dist;
      const sync = () => {
        this.el.mu.value = this.mu; this.el.muv.textContent = fx(this.mu, 1);
        this.el.sigma.value = this.sigma; this.el.sigmav.textContent = fx(this.sigma, 1);
        this.el.lo.value = this.lo; this.el.lov.textContent = fx(this.lo, 1);
        this.el.hi.value = this.hi; this.el.hiv.textContent = fx(this.hi, 1);
        this.el.pnormal.hidden = this.dist !== 'normal'; this.el.puniform.hidden = this.dist !== 'uniform';
      };
      this.syncSampler = sync;
      sync();
      this.el.dist.addEventListener('change', () => { this.dist = this.el.dist.value; sync(); this.sample(); }, this.sig);
      this.el.n.addEventListener('change', () => { this.n = +this.el.n.value; this.sample(); }, this.sig);
      for (const k of ['mu', 'sigma', 'lo', 'hi']) this.el[k].addEventListener('input', () => {
        this[k] = +this.el[k].value;
        if (k === 'lo' && this.hi <= this.lo) this.hi = Math.min(10, this.lo + 0.5);
        if (k === 'hi' && this.hi <= this.lo) this.lo = Math.max(-10, this.hi - 0.5);
        sync(); this.sample();
      }, this.sig);
    }
    this.el.data.addEventListener('input', () => this.readText(), this.sig);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      if (b.dataset.act === 'sample') this.sample();
      else { this.data = []; this.writeText(); this.draw(); this.emit(); }
    }, this.sig);
    this.el.svg.addEventListener('click', e => this.addAt(e), this.sig);
    this._ro = new ResizeObserver(() => this.draw());
    this._ro.observe(this.el.svg.parentElement);
    const start = Array.isArray(cfg.data) ? cfg.data.map(Number).filter(isFinite) : [];
    if (cfg.sample || !start.length) this.sample(false);
    else { this.data = start; this.writeText(); this.draw(); }
  }
  sample(notify = true) {
    const R = this.rand, out = [], k = Math.pow(10, this.dec);
    for (let i = 0; i < this.n; i++) {
      const v = this.dist === 'uniform' ? this.lo + (this.hi - this.lo) * R.next() : this.mu + this.sigma * R.normal();
      out.push(Math.round(v * k) / k);
    }
    this.data = out;
    this.writeText(); this.draw();
    if (notify) this.emit();
  }
  writeText() {
    const d = this.data;
    this.el.data.value = d.length > 400 ? d.slice(0, 400).join(', ') + ', … (' + d.length + ' values)' : d.join(', ');
    this.el.err.textContent = '';
  }
  readText() {
    const raw = this.el.data.value;
    if (raw.includes('…')) return; // the shortened list of a big sample: leave the data as it is
    const xs = parseList(raw);
    if (xs.some(v => !isFinite(v))) { this.el.err.textContent = 'Only numbers, separated by spaces or commas.'; return; }
    this.el.err.textContent = '';
    this.data = xs; this.draw(); this.emit();
  }
  addAt(e) {
    if (!this.editable || !this.geo) return;
    const rect = this.el.svg.getBoundingClientRect(), sx = e.clientX - rect.left;
    const g = this.geo, v = g.x0 + (sx - g.L) / (g.R - g.L) * (g.x1 - g.x0);
    if (sx < g.L || sx > g.R) return;
    const k = Math.pow(10, this.dec);
    if (this.data.length > 400) return;
    this.data = this.data.concat(Math.round(v * k) / k);
    this.writeText(); this.draw(); this.emit();
  }
  draw() {
    const svg = this.el.svg, W = svg.clientWidth, H = svg.clientHeight;
    const st = stats(this.data);
    this.el.stats.innerHTML = st.n
      ? `<span>n</span><span>${st.n}</span><span>mean</span><span>${fx(st.mean)}</span><span>variance</span><span>${fx(st.variance)}</span><span>std</span><span>${fx(st.std)}</span>` +
        `<span>within ±1 std</span><span>${fx(100 * this.data.filter(x => Math.abs(x - st.mean) <= st.std + 1e-12).length / st.n, 1)}%</span>`
      : '<span>n</span><span>0</span>';
    if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let x0, x1;
    if (this.range) [x0, x1] = this.range;
    else if (st.n) {
      let lo = Math.min(...this.data), hi = Math.max(...this.data);
      if (st.n > 1 && st.std > 0) { lo = Math.min(lo, st.mean - 2 * st.std); hi = Math.max(hi, st.mean + 2 * st.std); }
      const pad = Math.max((hi - lo) * 0.08, 1);
      x0 = lo - pad; x1 = hi + pad;
    } else { x0 = 0; x1 = 10; }
    const bw = this.binW || niceTick(x1 - x0, Math.max(6, Math.min(40, Math.round(Math.sqrt(st.n || 1) * 1.5))));
    const b0 = Math.floor(x0 / bw) * bw, nb = Math.max(1, Math.ceil((x1 - b0) / bw));
    const counts = new Array(nb).fill(0);
    for (const v of this.data) { const i = Math.floor((v - b0) / bw + 1e-9); if (i >= 0 && i < nb) counts[i]++; }
    const cmax = Math.max(1, ...counts);
    const L = 40, R = W - 14, T = 34, B = H - 30;
    const X = v => L + (v - x0) / (x1 - x0) * (R - L), Y = c => B - c / cmax * (B - T);
    this.geo = { L, R, x0, x1 };
    let g = '';
    /* ±1 std band and mean */
    if (st.n) {
      const a = X(st.mean - st.std), b = X(st.mean + st.std);
      g += `<rect x="${Math.max(L, a)}" y="${T - 14}" width="${Math.max(0, Math.min(R, b) - Math.max(L, a))}" height="${B - T + 14}" fill="rgba(122,162,247,0.10)" stroke="rgba(122,162,247,0.45)" stroke-dasharray="4 4"/>`;
    }
    /* y ticks */
    const yt = Math.max(1, niceTick(cmax, 4)); // counts are whole numbers
    for (let c = 0; c <= cmax + 1e-9; c += yt) {
      g += `<line x1="${L}" x2="${R}" y1="${Y(c)}" y2="${Y(c)}" stroke="#1a1d23"/><text x="${L - 6}" y="${Y(c) + 4}" text-anchor="end">${Math.round(c)}</text>`;
    }
    /* bars */
    counts.forEach((c, i) => {
      if (!c) return;
      const a = X(b0 + i * bw), b = X(b0 + (i + 1) * bw);
      const xa = Math.max(L, a), xb = Math.min(R, b);
      if (xb <= xa) return;
      g += `<rect x="${xa + 0.5}" y="${Y(c)}" width="${Math.max(0.5, xb - xa - 1)}" height="${B - Y(c)}" fill="rgba(96,165,250,0.35)" stroke="#60a5fa" stroke-width="1"><title>${fx(b0 + i * bw)} to ${fx(b0 + (i + 1) * bw)}: ${c}</title></rect>`;
    });
    /* x axis */
    g += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="#4b515b"/>`;
    const xt = niceTick(x1 - x0, Math.max(3, Math.floor((R - L) / 70)));
    for (let v = Math.ceil(x0 / xt) * xt; v <= x1 + 1e-9; v += xt) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${B}" y2="${B + 4}" stroke="#4b515b"/><text x="${X(v)}" y="${B + 17}" text-anchor="middle">${fx(v, 3)}</text>`;
    if (st.n) {
      const m = X(st.mean);
      if (m >= L && m <= R) g += `<line x1="${m}" x2="${m}" y1="${T - 14}" y2="${B}" stroke="#fbbf24" stroke-width="2"/>`;
      g += `<text x="${L}" y="16" style="fill:#fbbf24">mean ${fx(st.mean, 2)}</text><text x="${L + 110}" y="16" style="fill:#7aa2f7">band: mean ± 1 std (std ${fx(st.std, 2)})</text>`;
    } else g += `<text x="${(L + R) / 2}" y="${(T + B) / 2}" text-anchor="middle">No data yet. Click here to add values.</text>`;
    svg.innerHTML = g;
  }
  state() { const s = stats(this.data); return { data: this.data.slice(), mean: s.mean, variance: s.variance, std: s.std }; }
  destroy() { this._ro.disconnect(); super.destroy(); }
}
