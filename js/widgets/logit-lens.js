/* 'logit-lens' (Track 9): watch a real model's next-token prediction form layer by layer. For four prompts, the
   top-5 guesses of Qwen2.5-0.5B-Instruct after the embedding and after each of its 24 blocks, read out with the
   logit lens (final RMSNorm + unembedding applied to the hidden state of that layer), computed offline into
   assets/llm-data/logit-lens.json by tools/llm-data/export_qwen_data.py.
   Shows: a token × layer heatmap (columns = prompt tokens, rows = layers, cell = top guess for the NEXT token,
   brightness = its probability), the top-5 list for the chosen layer and token, and the probability (and rank) of
   the model's final answer at every layer.
   Config: { prompt, height, alt }
     prompt  one of the stored prompts (exact text) or its index 0–3 (default 0)
     height  height of the output pane (px; 520+ recommended), alt  description of the heatmap for screen readers */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { ensureLLMStyle, loadJSON, DATA_URLS, tokenHTML, tokenPlain, pct, visible, ATTRIBUTION } from './llm-common.js';

const PLAY_MS = 420;
const LOG_FLOOR = -8; // log10 of the smallest probability drawn in log view

const layerName = l => (l === 0 ? 'embedding' : `layer ${l}`);

export class LogitLensWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureLLMStyle();
    root.classList.add('lp', 'lp-lens-w');
    this.data = null;
    this.pi = 0; this.layer = 24; this.pos = -1; this.log = true; this.timer = 0;
    const uid = `lp${Math.random().toString(36).slice(2, 8)}`;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>Prompt</h3>
          <select data-role="prompt" aria-label="prompt"><option>loading…</option></select>
        </div>
        <div class="mal-card">
          <h3>Layer</h3>
          <div class="mal-slider"><label for="${uid}-l">layer</label><input id="${uid}-l" type="range" data-role="layer" min="0" max="24" step="1"><output data-role="lv"></output></div>
          <div class="lp-btns">
            <button type="button" class="mal-btn" data-act="prev" aria-label="previous layer">◀</button>
            <button type="button" class="mal-btn" data-act="next" aria-label="next layer">▶</button>
            <button type="button" class="mal-btn primary" data-act="play">Play from the embedding</button>
          </div>
        </div>
        <div class="mal-card">
          <h3>Token position</h3>
          <select data-role="pos" aria-label="token position"></select>
          <div class="mal-muted" style="margin-top:6px">Each position guesses the token that comes after it. The last position guesses the continuation of the whole prompt.</div>
          <div class="mal-toggles"><label><input type="checkbox" data-role="log" checked> log scale for the answer chart</label></div>
        </div>
      </div>
      <div class="mal-out lp-out">
        <div class="lp-cont" data-role="head" aria-live="polite"></div>
        <div class="mal-section" data-role="tophead">Top 5 guesses</div>
        <div class="lp-bars" data-role="top"></div>
        <div class="mal-section" data-role="charthead">Probability of the final answer at each layer</div>
        <div class="lp-colchart" data-role="chart" role="group"></div>
        <div class="mal-muted" data-role="chartnote"></div>
        <div class="mal-section">Top guess at every layer and position</div>
        <div class="mal-muted">Columns: the prompt token just read. Rows: layers, from the embedding (top) to the last layer (bottom). Brighter = more probable. Click a cell to inspect it.</div>
        <div class="lp-heat-wrap"><div class="lp-heat" data-role="heat" role="group" aria-label="${esc(cfg.alt || 'Heatmap: the top next-token guess of each prompt position at every layer of the model.')}"></div></div>
        <details class="mal-learn lp-learn"><summary>What is the logit lens?</summary>
          <p>After every layer, the model holds one vector per token (the hidden state). Normally only the last layer's vector is turned into scores for the ~150,000 possible tokens. The <b>logit lens</b> applies that same final step — the final RMSNorm and the unembedding matrix — to the vector of an <b>earlier</b> layer, and reads off what the model would say if it stopped there.</p>
          <p>Early layers mostly echo the input token (at the embedding, the input and output matrices are the same in this model, so the top guess is the token itself). The real answer usually appears only in the last few layers. The lens is an approximation: earlier layers were never trained to be read this way, so their guesses are a rough view, not the model's "real" thoughts.</p>
        </details>
        <p class="mal-muted lp-attr">${esc(ATTRIBUTION)} Logit lens = lm_head(final_norm(hidden state)).</p>
      </div>`;
    this.el = {
      prompt: this.$('[data-role="prompt"]'), layer: this.$('[data-role="layer"]'), lv: this.$('[data-role="lv"]'),
      pos: this.$('[data-role="pos"]'), log: this.$('[data-role="log"]'), head: this.$('[data-role="head"]'),
      tophead: this.$('[data-role="tophead"]'), top: this.$('[data-role="top"]'), charthead: this.$('[data-role="charthead"]'),
      chart: this.$('[data-role="chart"]'), chartnote: this.$('[data-role="chartnote"]'), heat: this.$('[data-role="heat"]'),
      play: this.$('[data-act="play"]'),
    };
    this.alive = true;
    loadJSON(DATA_URLS.lens).then(d => { if (this.alive) this.ready(d, cfg.prompt); },
      e => { if (this.alive) this.el.head.innerHTML = `<span class="mal-errtxt">Could not load the model data (${esc(e.message)}).</span>`; });
  }

  ready(data, want) {
    this.data = data;
    const list = data.prompts;
    const byText = list.findIndex(p => p.prompt === want);
    this.pi = byText >= 0 ? byText : (Number.isInteger(want) && want >= 0 && want < list.length ? want : 0);
    this.nL = data.prompts[0].layers.length - 1;
    this.el.layer.max = String(this.nL);
    this.layer = this.nL;
    this.el.prompt.innerHTML = list.map((p, i) => `<option value="${i}"${i === this.pi ? ' selected' : ''}>${esc(p.prompt)} …</option>`).join('');
    const s = this.sig;
    this.el.prompt.addEventListener('change', () => { this.stop(); this.pi = +this.el.prompt.value; this.pos = -1; this.fillPos(); this.refresh(true); this.emit(); }, s);
    this.el.layer.addEventListener('input', () => { this.stop(); this.layer = +this.el.layer.value; this.refresh(); this.emit(); }, s);
    this.el.pos.addEventListener('change', () => { this.pos = +this.el.pos.value; this.refresh(); this.emit(); }, s);
    this.el.log.addEventListener('change', () => { this.log = this.el.log.checked; this.buildChart(); this.refresh(); }, s);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !this.root.contains(b)) return;
      if (b.dataset.cell) {
        this.stop();
        const [l, t] = b.dataset.cell.split(':').map(Number);
        this.layer = l; this.pos = t; this.el.pos.value = String(t); this.refresh(); this.emit();
      } else if (b.dataset.col !== undefined) {
        this.stop(); this.layer = +b.dataset.col; this.refresh(); this.emit();
      } else if (b.dataset.act === 'prev' || b.dataset.act === 'next') {
        this.stop(); this.layer = Math.min(this.nL, Math.max(0, this.layer + (b.dataset.act === 'next' ? 1 : -1))); this.refresh(); this.emit();
      } else if (b.dataset.act === 'play') {
        if (this.timer) this.stop(); else this.play();
      }
    }, s);
    this.fillPos();
    this.refresh(true);
  }

  get cur() { return this.data.prompts[this.pi]; }
  tok(id) { return this.cur.tokens[String(id)]; }
  posIndex() { const n = this.cur.input_ids.length; return this.pos < 0 || this.pos >= n ? n - 1 : this.pos; }

  fillPos() {
    const ids = this.cur.input_ids, n = ids.length;
    this.el.pos.innerHTML = ids.map((id, t) => `<option value="${t}"${t === this.posIndex() ? ' selected' : ''}>${t + 1}. after ${esc(visible(this.tok(id).text))}${t === n - 1 ? ' (last — the real next token)' : ''}</option>`).join('');
  }

  play() {
    this.layer = 0;
    this.el.play.textContent = 'Pause ❚❚';
    this.refresh();
    this.timer = setInterval(() => {
      if (this.layer >= this.nL) { this.stop(); return; }
      this.layer++; this.refresh();
    }, PLAY_MS);
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = 0; this.emit(); }
    if (this.el && this.el.play) this.el.play.textContent = 'Play from the embedding';
  }

  /* heat=true: rebuild the heatmap and answer chart (new prompt); otherwise only update the readouts and move the
     highlights, so a focused cell or column keeps keyboard focus */
  refresh(heat = false) {
    const L = this.layer, P = this.cur, t = this.posIndex(), n = P.input_ids.length, last = t === n - 1;
    this.el.layer.value = String(L);
    this.el.lv.textContent = L === 0 ? 'emb' : String(L);
    const ans = this.tok(P.answer_id);
    this.el.head.innerHTML = `<div class="lp-ptoks">${P.input_ids.map((id, i) => `<span class="lp-ptok${i === t ? ' sel' : ''}">${tokenHTML(this.tok(id))}</span>`).join('')}<span class="lp-arrow">→</span><span class="lp-pick">${tokenHTML(ans)}</span></div>` +
      `<div class="mal-muted">The full model's answer is ${esc(tokenPlain(ans))} with ${pct(P.answer_p[this.nL])} probability. Now showing <b>${layerName(L)}</b>, position ${t + 1} of ${n}.</div>`;
    /* top-5 list */
    const top = P.layers[L][t];
    this.el.tophead.textContent = `Top 5 guesses after ${layerName(L)} (position ${t + 1}: after ${tokenPlain(this.tok(P.input_ids[t]))})`;
    this.el.top.innerHTML = top.map(([id, p]) => `<div class="lp-bar-row kept${last && id === P.answer_id ? ' ans' : ''}"><span class="lp-lab">${tokenHTML(this.tok(id))}</span><span class="lp-bar"><i style="width:${(p * 100).toFixed(2)}%"></i></span><span class="lp-val">${pct(p)}</span></div>`).join('') +
      (L === 0 ? '<div class="mal-muted lp-more">At the embedding the top guess is the input token itself: this model uses the same matrix to read tokens in and to score them out.</div>' : '');
    /* answer probability per layer (last position only) */
    const ap = P.answer_p, rk = P.answer_rank;
    if (heat) this.buildChart();
    this.$$('.lp-col').forEach(c => c.classList.toggle('sel', +c.dataset.col === L));
    const firstTop = rk.findIndex(r => r === 1);
    this.el.chartnote.innerHTML = `${layerName(L)}: <b>${pct(ap[L])}</b>, rank <b>${rk[L].toLocaleString('en-US')}</b> of ${this.data.meta.vocab_size.toLocaleString('en-US')}. ` +
      (firstTop >= 0 ? `It first becomes the top guess at ${layerName(firstTop)}. ` : '') + `Green bars = it is the top guess there. ${this.log ? `Log scale (bottom = 10<sup>${LOG_FLOOR}</sup>).` : 'Linear scale.'}`;
    if (heat) this.buildHeat();
    this.$$('.lp-cell.sel').forEach(c => c.classList.remove('sel'));
    const cell = this.$(`.lp-cell[data-cell="${L}:${t}"]`);
    if (cell) cell.classList.add('sel');
  }

  /* the answer-probability columns (rebuilt only for a new prompt or scale, so keyboard focus survives) */
  buildChart() {
    const P = this.cur, ap = P.answer_p, rk = P.answer_rank, ans = this.tok(P.answer_id);
    const h = p => (this.log ? Math.max(0, (Math.log10(Math.max(p, 1e-12)) - LOG_FLOOR) / -LOG_FLOOR) : p) * 100;
    this.el.charthead.textContent = `Probability of ${tokenPlain(ans)} (the final answer) at each layer — last position`;
    this.el.chart.setAttribute('aria-label', `Probability of the final answer ${tokenPlain(ans)} at each of the ${this.nL + 1} layers`);
    this.el.chart.innerHTML = ap.map((p, l) => `<button type="button" class="lp-col${rk[l] === 1 ? ' top1' : ''}" data-col="${l}" aria-label="${layerName(l)}: ${pct(p)}, rank ${rk[l]}" title="${layerName(l)}: ${pct(p)} (rank ${rk[l].toLocaleString('en-US')})"><i style="height:${h(p).toFixed(1)}%"></i><span>${l % 4 === 0 ? (l === 0 ? 'E' : l) : ''}</span></button>`).join('');
  }

  buildHeat() {
    const P = this.cur, n = P.input_ids.length;
    this.el.heat.style.setProperty('--lp-cols', String(n));
    let html = `<div class="lp-hrow lp-hhead"><span class="lp-hl">layer</span>${P.input_ids.map((id, t) => `<span class="lp-hc">${tokenHTML(this.tok(id))}${t === n - 1 ? '<b class="lp-star" title="last position">★</b>' : ''}</span>`).join('')}</div>`;
    P.layers.forEach((row, l) => {
      html += `<div class="lp-hrow"><span class="lp-hl">${l === 0 ? 'emb' : l}</span>` + row.map(([[id, p]], t) => {
        const tk = this.tok(id);
        return `<button type="button" class="lp-cell${t === n - 1 && id === P.answer_id ? ' ans' : ''}" data-cell="${l}:${t}" style="--p:${(p * 55).toFixed(1)}%" aria-label="${layerName(l)}, after ${esc(tokenPlain(this.tok(P.input_ids[t])))}: top guess ${esc(tokenPlain(tk))} ${pct(p)}">${tokenHTML(tk)}</button>`;
      }).join('') + '</div>';
    });
    this.el.heat.innerHTML = html;
  }

  state() {
    if (!this.data) return { prompt: null, layer: this.layer };
    const P = this.cur, t = this.posIndex();
    return { prompt: P.prompt, layer: this.layer, position: t, answer: this.tok(P.answer_id).text, answerP: P.answer_p[this.layer],
      top: P.layers[this.layer][t].map(([id, p]) => [this.tok(id).text, p]) };
  }

  destroy() { this.alive = false; this.stop(); super.destroy(); }
}
