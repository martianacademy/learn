/* 'tokenizer-playground' (Track 9): a byte-pair-encoding (BPE) tokenizer trained live in the browser on a built-in
   short English corpus or on the learner's own text. Shows the merges list growing (slider, Step, Run), the text
   split into coloured tokens with ids, token count vs character count, how new or rare words split into pieces,
   and why digits, emoji and other scripts cost more tokens. Pure JS (maths in lib/bpe.js).
   Config: { text, merges, corpus, height, alt }
     text     text to split (default: a sentence with rare words, digits and an emoji)
     merges   number of merges to start with (default 40)
     corpus   training text (default: the built-in corpus); the learner can still switch to their own text
     height   height of the output pane (px), alt  description of the tokenized-text panel for screen readers */
import { esc } from './lib/format.js';
import { Base } from './base.js';
import { trainBPE, encodeBPE, bytesLabel, showSpaces, preTokenize, toBytes } from './lib/bpe.js';
import { ensureLLMStyle } from './llm-common.js';

const MAX_MERGES = 400;
const MAX_CORPUS = 20000;
const RUN_MS = 90;

export const BUILTIN_CORPUS = `A tokenizer cuts text into small pieces called tokens. The model never sees letters: it only sees the token ids.
Training a tokenizer is simple. Count which two pieces stand next to each other most often, and glue them into one new piece. Then count again, and glue again. Repeat this many times.
Common words like the, and, is, of and to soon become single tokens. Longer words are built from smaller pieces that repeat: learn, learns, learning, learned, learner; play, plays, playing, played, player; read, reading, reader; teach, teaching, teacher; fast, faster, fastest; slow, slower, slowest; quick, quickly; kind, kindly, kindness; happy, happier, happiest, happiness; help, helpful, helping, helped.
The more often a piece appears, the sooner it gets its own token. Rare words, new names and long numbers are left in small pieces, so they cost more tokens. The same is true for languages and symbols that were rare in the training text.
Real tokenizers do the same thing on bytes, with tens of thousands of merges learned from a huge amount of text.`;

const DEFAULT_TEXT = 'The happiest learners were reading quickly. Phobos has 2026 tokens 🙂';
const PROBES = ['learning', 'unhappiness', 'tokenization', 'Phobos', '1234567', '🙂', 'नमस्ते', '東京'];

export class TokenizerPlaygroundWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureLLMStyle();
    root.classList.add('lp', 'lp-tok-w');
    this.builtin = typeof cfg.corpus === 'string' && cfg.corpus.trim() ? cfg.corpus.slice(0, MAX_CORPUS) : BUILTIN_CORPUS;
    this.mode = 'builtin';
    this.text = typeof cfg.text === 'string' ? cfg.text : DEFAULT_TEXT;
    this.k = Number.isFinite(+cfg.merges) && +cfg.merges >= 0 ? Math.round(+cfg.merges) : 40;
    this.showIds = true;
    this.timer = 0;
    const uid = `lp${Math.random().toString(36).slice(2, 8)}`;
    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <h3>1 · Training text</h3>
          <div class="lp-seg" role="radiogroup" aria-label="training text">
            <label><input type="radio" name="${uid}-c" value="builtin" checked> built-in corpus</label>
            <label><input type="radio" name="${uid}-c" value="own"> my own text</label>
          </div>
          <textarea data-role="corpus" rows="4" aria-label="your own training text" hidden placeholder="Paste or type any text (up to ${MAX_CORPUS.toLocaleString('en-US')} characters), then press Train."></textarea>
          <div class="mcp-btns lp-btns"><button type="button" class="mal-btn" data-act="train" hidden>Train on my text</button></div>
          <div class="mal-muted" data-role="trainfo" aria-live="polite"></div>
        </div>
        <div class="mal-card">
          <h3>2 · Merges</h3>
          <div class="mal-slider"><label for="${uid}-k">merges</label><input id="${uid}-k" type="range" data-role="k" min="0" max="${MAX_MERGES}" step="1"><output data-role="kv"></output></div>
          <div class="lp-btns">
            <button type="button" class="mal-btn" data-act="reset" aria-label="Back to zero merges">0</button>
            <button type="button" class="mal-btn" data-act="step">Step +1</button>
            <button type="button" class="mal-btn primary" data-act="run">Run ▶</button>
          </div>
        </div>
        <div class="mal-card">
          <h3>3 · Text to split</h3>
          <textarea data-role="text" rows="3" aria-label="text to split into tokens"></textarea>
          <div class="mal-chips">${PROBES.map(p => `<button type="button" class="mal-chip" data-probe="${esc(p)}">${esc(p)}</button>`).join('')}</div>
          <div class="mal-toggles"><label><input type="checkbox" data-role="ids" checked> show token ids</label></div>
        </div>
      </div>
      <div class="mal-out lp-out">
        <div class="lp-stats" data-role="stats" aria-live="polite"></div>
        <div class="lp-tokens" data-role="tokens" role="group" aria-label="${esc(cfg.alt || 'The text split into tokens; each token is a coloured box with its id.')}"></div>
        <div class="mal-section">New and rare words</div>
        <div class="lp-probes" data-role="probes"></div>
        <div class="mal-section">Merges learned (newest first)</div>
        <ol class="lp-merges" data-role="merges" reversed></ol>
        <details class="mal-learn lp-learn"><summary>How real tokenizers differ</summary>
          <p>GPT, Llama and Qwen use this same idea. They also start from the 256 possible <b>bytes</b> (so any text, emoji or language can be written, with no "unknown" token) and repeat "merge the most frequent pair", but they learn <b>about 50,000 to 200,000 merges</b> from a huge amount of text. Their pre-splitting rules are more careful (Qwen splits numbers into single digits, as here). Text that was rare in their training data — rare languages, unusual symbols, long numbers — still breaks into more tokens, and more tokens cost more compute and more of the context window.</p>
          <p>Ties: when two pairs are equally frequent, this demo merges the one with the smaller first id (then smaller second id), so the result is always the same.</p>
        </details>
      </div>`;
    this.el = {
      corpus: this.$('[data-role="corpus"]'), train: this.$('[data-act="train"]'), trainfo: this.$('[data-role="trainfo"]'),
      k: this.$('[data-role="k"]'), kv: this.$('[data-role="kv"]'), run: this.$('[data-act="run"]'),
      text: this.$('[data-role="text"]'), ids: this.$('[data-role="ids"]'), stats: this.$('[data-role="stats"]'),
      tokens: this.$('[data-role="tokens"]'), probes: this.$('[data-role="probes"]'), merges: this.$('[data-role="merges"]'),
    };
    this.el.text.value = this.text;
    this.el.corpus.value = '';
    this.bind();
    this.train(this.builtin);
  }

  bind() {
    const s = this.sig;
    for (const r of this.$$('input[type="radio"]')) r.addEventListener('change', () => {
      this.mode = r.value;
      const own = this.mode === 'own';
      this.el.corpus.hidden = !own; this.el.train.hidden = !own;
      if (!own) this.train(this.builtin);
      else if (this.el.corpus.value.trim()) this.train(this.el.corpus.value);
      else this.el.trainfo.textContent = 'Type or paste your text above, then press Train.';
      this.emit();
    }, s);
    this.el.train.addEventListener('click', () => { this.train(this.el.corpus.value); this.emit(); }, s);
    this.el.k.addEventListener('input', () => { this.stop(); this.k = +this.el.k.value; this.refresh(); this.emit(); }, s);
    this.el.text.addEventListener('input', () => { this.text = this.el.text.value; this.refresh(); this.emit(); }, s);
    this.el.ids.addEventListener('change', () => { this.showIds = this.el.ids.checked; this.refresh(); }, s);
    this.root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !this.root.contains(b)) return;
      if (b.dataset.probe) {
        this.text = b.dataset.probe; this.el.text.value = this.text; this.refresh(); this.emit();
      } else if (b.dataset.act === 'step') {
        this.stop(); if (this.k < this.maxK) { this.k++; this.refresh(); this.emit(); }
      } else if (b.dataset.act === 'reset') {
        this.stop(); this.k = 0; this.refresh(); this.emit();
      } else if (b.dataset.act === 'run') {
        if (this.timer) this.stop(); else this.run();
      }
    }, s);
  }

  /* learn up to MAX_MERGES merges on `corpus`; the slider then picks how many of them to use */
  train(corpus) {
    this.stop();
    const text = String(corpus || '').slice(0, MAX_CORPUS);
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.model = trainBPE(text, MAX_MERGES);
    const ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0;
    this.maxK = this.model.merges.length;
    this.k = Math.min(this.k, this.maxK);
    this.el.k.max = String(this.maxK);
    const words = preTokenize(text).length;
    this.el.trainfo.textContent = `${text.length.toLocaleString('en-US')} characters, ${words.toLocaleString('en-US')} pre-split words → learned ${this.maxK} merges in ${Math.max(1, Math.round(ms))} ms (stopped: ${this.model.stopped}).`;
    this.refresh();
  }

  run() {
    if (this.k >= this.maxK) this.k = 0;
    this.el.run.textContent = 'Pause ❚❚';
    this.timer = setInterval(() => {
      if (this.k >= this.maxK) { this.stop(); return; }
      this.k++; this.refresh();
    }, RUN_MS);
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = 0; this.emit(); }
    if (this.el && this.el.run) this.el.run.textContent = 'Run ▶';
  }

  label(id) { return bytesLabel(this.model.vocab.get(id)); }
  chip(id, colour, withId) {
    const { text, partial } = this.label(id);
    const shown = partial ? text : showSpaces(text);
    return `<span class="lp-chip lp-c${colour}${partial ? ' lp-part' : ''}" title="token id ${id}${id < 256 ? ' (a single byte)' : ''}: ${esc(JSON.stringify(text))}">${esc(shown)}${withId ? `<sub>${id}</sub>` : ''}</span>`;
  }

  refresh() {
    const { merges } = this.model, k = this.k;
    this.el.k.value = String(k);
    this.el.kv.textContent = `${k} / ${this.maxK}`;
    const toks = encodeBPE(this.text, merges, k);
    const chars = Array.from(this.text).length, bytes = toBytes(this.text).length;
    this.el.stats.innerHTML = `<span><b>${chars}</b> characters</span><span><b>${bytes}</b> bytes</span><span><b>${toks.length}</b> tokens</span>` +
      `<span><b>${toks.length ? (chars / toks.length).toFixed(2) : '–'}</b> characters per token</span>` +
      `<span class="mal-muted">with 0 merges: ${bytes} tokens (one per byte)</span>`;
    this.el.tokens.innerHTML = toks.length
      ? toks.map((t, i) => this.chip(t.id, i % 6, this.showIds)).join('')
      : '<span class="mal-muted">Type some text in box 3.</span>';
    this.el.probes.innerHTML = PROBES.map(w => {
      const t = encodeBPE(w, merges, k);
      return `<div class="lp-probe"><span class="lp-word">${esc(w)}</span><span class="lp-pieces">${t.map((x, i) => this.chip(x.id, i % 6, false)).join('')}</span><span class="lp-n">${t.length} token${t.length === 1 ? '' : 's'}</span></div>`;
    }).join('');
    const shown = merges.slice(0, k).reverse();
    this.el.merges.innerHTML = shown.length
      ? shown.map((m, j) => `<li value="${k - j}" class="${j === 0 ? 'lp-new' : ''}">${this.chip(m.a, 0, false)} + ${this.chip(m.b, 1, false)} → ${this.chip(m.id, 2, true)} <span class="mal-muted">seen ${m.count}×</span></li>`).join('')
      : '<li class="mal-muted lp-none">No merges yet: every byte is its own token. Press Step or Run.</li>';
  }

  state() {
    const toks = encodeBPE(this.text, this.model.merges, this.k);
    return { mode: this.mode, merges: this.k, learned: this.maxK, text: this.text, tokens: toks.map(t => t.id), characters: Array.from(this.text).length };
  }

  destroy() { this.stop(); super.destroy(); }
}
