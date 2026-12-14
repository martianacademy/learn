/* 'sampling-playground' (Track 9): how a language model picks the next token. Real next-token distributions for six
   prompts, computed offline with Qwen2.5-0.5B-Instruct (assets/llm-data/sampling.json, made by
   tools/llm-data/export_qwen_data.py: top-50 tokens with their scores and full-vocabulary probabilities).
   Controls: temperature, top-k, top-p; shows the bar chart after filtering, the share of probability kept, the
   entropy, the greedy pick, a seeded Sample button and "Sample 20 times" with a histogram of the picks.
   Maths in lib/sampling.js (temperature → top-k → top-p, the order Hugging Face uses).
   Config: { prompt, temperature, topK, topP, height, alt }
     prompt       one of the stored prompts (exact text) or its index 0–5 (default 0)
     temperature  0–2 (default 1; 0 = greedy), topK 1–50 (default 50 = off), topP 0.05–1 (default 1 = off)
     height       height of the output pane (px), alt  description of the bar chart for screen readers */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { applySampling, drawIndex } from './lib/sampling.js';
import { makeRand } from './calcprob-common.js';
import { ensureLLMStyle, loadJSON, DATA_URLS, tokenHTML, tokenPlain, pct, ATTRIBUTION } from './llm-common.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const SHOW_BARS = 15;

export class SamplingPlaygroundWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureLLMStyle();
    root.classList.add('lp', 'lp-samp-w');
    const num = (v, d) => (Number.isFinite(+v) ? +v : d);
    this.T = clamp(num(cfg.temperature, 1), 0, 2);
    this.K = Math.round(clamp(num(cfg.topK, 50), 1, 50));
    this.P = clamp(num(cfg.topP, 1), 0.05, 1);
    this.seed = 42;
    this.picks = [];      // indices drawn since the last change of prompt/settings
    this.last = null;     // the latest single draw
    this.all = false;
    this.data = null;
    this.pi = 0;
    const uid = `lp${Math.random().toString(36).slice(2, 8)}`;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Prompt</h3>
          <select data-role="prompt" aria-label="prompt"><option>loading…</option></select>
        </div>
        <div class="mal-card">
          <h3>Sampling settings</h3>
          <div class="mal-slider"><label for="${uid}-t">temperature</label><input id="${uid}-t" type="range" data-role="T" min="0" max="2" step="0.05"><output data-role="Tv"></output></div>
          <div class="mal-slider"><label for="${uid}-k">top-k</label><input id="${uid}-k" type="range" data-role="K" min="1" max="50" step="1"><output data-role="Kv"></output></div>
          <div class="mal-slider"><label for="${uid}-p">top-p</label><input id="${uid}-p" type="range" data-role="P" min="0.05" max="1" step="0.01"><output data-role="Pv"></output></div>
          <div class="mal-muted">Temperature divides the scores before softmax (low = sharper, high = flatter, 0 = always the top token). Top-k keeps the k most likely tokens. Top-p keeps the fewest top tokens whose probabilities add up to p.</div>
        </div>
        <div class="mal-card">
          <h3>Sample</h3>
          <div class="mal-row"><label class="mal-inline" for="${uid}-s">seed</label><input id="${uid}-s" type="number" data-role="seed" min="0" max="999999" step="1" value="42"></div>
          <div class="lp-btns">
            <button type="button" class="mal-btn primary" data-act="one">Sample</button>
            <button type="button" class="mal-btn" data-act="twenty">Sample 20 times</button>
            <button type="button" class="mal-btn" data-act="clear">Clear</button>
          </div>
          <div class="mal-toggles"><label><input type="checkbox" data-role="all"> show all 50 tokens</label></div>
        </div>
      </div>
      <div class="mal-out lp-out">
        <div class="lp-cont" data-role="cont" aria-live="polite"></div>
        <div class="lp-stats" data-role="stats"></div>
        <div class="lp-bars" data-role="bars" role="group" aria-label="${esc(cfg.alt || 'Bar chart of next-token probabilities after temperature, top-k and top-p.')}"></div>
        <div class="mal-section" data-role="histhead" hidden>Your samples</div>
        <div class="lp-bars" data-role="hist"></div>
        <p class="mal-muted lp-attr" data-role="note"></p>
        <p class="mal-muted lp-attr">${esc(ATTRIBUTION)}</p>
      </div>`;
    this.el = {
      prompt: this.$('[data-role="prompt"]'), T: this.$('[data-role="T"]'), Tv: this.$('[data-role="Tv"]'),
      K: this.$('[data-role="K"]'), Kv: this.$('[data-role="Kv"]'), P: this.$('[data-role="P"]'), Pv: this.$('[data-role="Pv"]'),
      seed: this.$('[data-role="seed"]'), all: this.$('[data-role="all"]'), cont: this.$('[data-role="cont"]'),
      stats: this.$('[data-role="stats"]'), bars: this.$('[data-role="bars"]'), hist: this.$('[data-role="hist"]'),
      histhead: this.$('[data-role="histhead"]'), note: this.$('[data-role="note"]'),
    };
    this.el.T.value = this.T; this.el.K.value = this.K; this.el.P.value = this.P;
    this.clearPicks();
    this.alive = true;
    loadJSON(DATA_URLS.sampling).then(d => { if (this.alive) this.ready(d, cfg.prompt); },
      e => { if (this.alive) this.el.cont.innerHTML = `<span class="mal-errtxt">Could not load the model data (${esc(e.message)}).</span>`; });
  }

  ready(data, want) {
    this.data = data;
    const list = data.prompts;
    const byText = list.findIndex(p => p.prompt === want);
    this.pi = byText >= 0 ? byText : (Number.isInteger(want) && want >= 0 && want < list.length ? want : 0);
    this.el.prompt.innerHTML = list.map((p, i) => `<option value="${i}"${i === this.pi ? ' selected' : ''}>${esc(p.prompt)} …</option>`).join('');
    const s = this.sig;
    this.el.prompt.addEventListener('change', () => { this.pi = +this.el.prompt.value; this.clearPicks(); this.refresh(); this.emit(); }, s);
    for (const [k, key] of [['T', 'T'], ['K', 'K'], ['P', 'P']]) this.el[k].addEventListener('input', () => { this[key] = +this.el[k].value; this.clearPicks(); this.refresh(); this.emit(); }, s);
    this.el.seed.addEventListener('change', () => { this.seed = Math.round(clamp(+this.el.seed.value || 0, 0, 999999)); this.el.seed.value = this.seed; this.clearPicks(); this.refresh(); this.emit(); }, s);
    this.el.all.addEventListener('change', () => { this.all = this.el.all.checked; this.refresh(); }, s);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      if (b.dataset.act === 'one') this.sample(1);
      else if (b.dataset.act === 'twenty') this.sample(20);
      else this.clearPicks();
      this.refresh(); this.emit();
    }, s);
    this.refresh();
  }

  /* new prompt/settings/seed → restart the seeded random stream so the same seed gives the same picks */
  clearPicks() { this.picks = []; this.last = null; this.rng = makeRand(this.seed + 1); }
  sample(n) {
    const r = this.result();
    for (let i = 0; i < n; i++) { this.last = drawIndex(r.final, this.rng.next()); this.picks.push(this.last); }
  }
  get cur() { return this.data.prompts[this.pi]; }
  result() { return applySampling(this.cur.tokens.map(t => t.logit), { temperature: this.T, topK: this.K, topP: this.P }); }

  bar(t, value, max, cls, extra = '') {
    const w = max > 0 ? (value / max) * 100 : 0;
    return `<div class="lp-bar-row ${cls}"><span class="lp-lab">${tokenHTML(t)}</span><span class="lp-bar"><i style="width:${w.toFixed(2)}%"></i></span><span class="lp-val">${extra}</span></div>`;
  }

  refresh() {
    this.el.Tv.textContent = this.T === 0 ? '0 (greedy)' : this.T.toFixed(2);
    this.el.Kv.textContent = this.K >= 50 ? '50 (off)' : String(this.K);
    this.el.Pv.textContent = this.P >= 1 ? '1 (off)' : this.P.toFixed(2);
    if (!this.data) return;
    const P = this.cur, toks = P.tokens, r = this.result();
    const g = toks[r.greedy];
    const lastT = this.last !== null ? toks[this.last] : null;
    this.el.cont.innerHTML = `<span class="lp-prompt">${esc(P.prompt)}</span>${lastT ? `<span class="lp-pick">${tokenHTML(lastT)}</span>` : '<span class="lp-cursor" aria-hidden="true">▍</span>'}` +
      `<div class="mal-muted">${lastT ? `Sampled ${tokenPlain(lastT)} (its chance was ${pct(r.final[this.last])}).` : 'Press Sample to let the model pick the next token.'}</div>`;
    this.el.stats.innerHTML = `<span>greedy pick <b>${tokenHTML(g)}</b></span><span><b>${r.keptCount}</b> of 50 tokens kept</span>` +
      `<span>share kept <b>${pct(r.keptShare)}</b></span><span>entropy <b>${r.entropy.toFixed(2)}</b> bits</span>`;
    const order = toks.map((_, i) => i);
    const show = this.all ? order : order.slice(0, SHOW_BARS);
    const maxP = Math.max(...r.final, ...r.tempP);
    this.el.bars.innerHTML = `<div class="lp-bar-head"><span>token</span><span>probability after the settings</span><span></span></div>` +
      show.map(i => this.bar(toks[i], r.kept[i] ? r.final[i] : r.tempP[i], maxP, r.kept[i] ? 'kept' : 'cut',
        r.kept[i] ? pct(r.final[i]) : `<s>${pct(r.tempP[i])}</s> cut`)).join('') +
      (this.all ? '' : `<div class="mal-muted lp-more">${50 - SHOW_BARS} more tokens hidden — tick "show all 50 tokens".</div>`);
    if (this.picks.length) {
      const counts = new Map();
      for (const i of this.picks) counts.set(i, (counts.get(i) || 0) + 1);
      const rows = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      const top = rows[0][1];
      this.el.histhead.hidden = false;
      this.el.histhead.textContent = `Your samples (${this.picks.length})`;
      this.el.hist.innerHTML = rows.map(([i, c]) => this.bar(toks[i], c, top, 'hist', `${c}× <span class="mal-muted">(expected ${(r.final[i] * this.picks.length).toFixed(1)})</span>`)).join('');
    } else {
      this.el.histhead.hidden = true;
      this.el.hist.innerHTML = '';
    }
    this.el.note.textContent = `The model's 50 most likely tokens hold ${pct(P.top50_mass)} of its probability at temperature 1 (full-vocabulary entropy ${P.entropy_bits_full_vocab.toFixed(2)} bits); this playground leaves out the other ${(this.data.meta.vocab_size - 50).toLocaleString('en-US')} tokens, so every setting here works on those 50. Probabilities shown are renormalised over the kept tokens. ␣ marks a space, ⏎ a new line.`;
  }

  state() {
    const base = { prompt: this.data ? this.cur.prompt : null, temperature: this.T, topK: this.K, topP: this.P, seed: this.seed, picks: this.picks.length };
    if (!this.data) return base;
    const r = this.result();
    return { ...base, greedy: this.cur.tokens[r.greedy].text, kept: r.keptCount, keptShare: r.keptShare, entropy: r.entropy,
      last: this.last !== null ? this.cur.tokens[this.last].text : null };
  }

  destroy() { this.alive = false; super.destroy(); }
}
