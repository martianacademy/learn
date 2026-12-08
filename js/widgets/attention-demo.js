/* Interactive scaled dot-product self-attention widget (Track 8: lessons 8.2 and 8.3).
   Shows editable small 2-D/3-D Q, K, V vectors for a short sentence, live score matrix (Q·Kᵀ / √d)
   as a heatmap, row-wise softmax weights, output vectors (weights·V), causal mask toggle, and a
   step-by-step readout for the selected query token. */
import { esc, fmt, num } from './lib/format.js';
import { Base } from './base.js';

const CSS_URL = new URL('./attention-demo.css', import.meta.url).href;
function ensureCSS() {
  if (typeof document === 'undefined') return;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

/* Hand-made toy presets with clean integer Q, K, V vectors so learners can check the arithmetic by hand. */
const PRESETS = {
  cat: {
    label: 'the cat sat here (2-D)',
    note: 'Toy 2-D Q, K, V vectors with small integers so you can verify every dot product by hand.',
    tokens: ['the', 'cat', 'sat', 'here'],
    Q: [[1, 0], [2, 1], [1, 2], [0, 2]],
    K: [[1, 0], [2, 1], [0, 2], [1, 1]],
    V: [[1, 0], [0, 2], [2, 1], [1, 3]],
  },
  bank: {
    label: 'bank by the river (3-D)',
    note: 'Toy 3-D vectors: "bank" queries for context and attends strongly to "river", pulling its output toward the water value (0, 0, 3).',
    tokens: ['bank', 'by', 'the', 'river'],
    Q: [[0, 1, 2], [1, 0, 0], [1, 0, 0], [0, 0, 2]],
    K: [[1, 1, 0], [1, 0, 0], [1, 0, 0], [0, 1, 3]],
    V: [[1, 1, 0], [0, 1, 0], [0, 0, 1], [0, 0, 3]],
  },
  pronoun: {
    label: 'Maya saw her cat (3-D)',
    note: 'Toy 3-D vectors: turn on the causal mask so each token can only attend to itself and earlier tokens (as in a language model).',
    tokens: ['Maya', 'saw', 'her', 'cat'],
    Q: [[2, 0, 0], [1, 2, 0], [3, 0, 1], [0, 1, 2]],
    K: [[3, 0, 0], [0, 2, 0], [1, 0, 1], [0, 1, 3]],
    V: [[3, 0, 0], [0, 2, 0], [1, 1, 0], [0, 0, 3]],
  },
};

function cloneMat(M) { return M.map(r => r.slice()); }
function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

export function computeAttention(Q, K, V, { scale = true, causal = false } = {}) {
  const T = Q.length, d = Q[0].length, dv = V[0].length;
  const denom = scale ? Math.sqrt(d) : 1;
  const rawScores = [], scores = [], weights = [];
  for (let i = 0; i < T; i++) {
    const rRaw = [], rSc = [];
    for (let j = 0; j < T; j++) {
      const s = dot(Q[i], K[j]);
      rRaw.push(s);
      rSc.push(causal && j > i ? -Infinity : s / denom);
    }
    rawScores.push(rRaw);
    scores.push(rSc);
    const maxS = Math.max(...rSc.filter(isFinite));
    const ex = rSc.map(x => (isFinite(x) ? Math.exp(x - maxS) : 0));
    const Z = ex.reduce((a, b) => a + b, 0) || 1;
    weights.push(ex.map(e => e / Z));
  }
  const out = [];
  for (let i = 0; i < T; i++) {
    const row = Array(dv).fill(0);
    for (let j = 0; j < T; j++) {
      for (let c = 0; c < dv; c++) row[c] += weights[i][j] * V[j][c];
    }
    out.push(row);
  }
  return { rawScores, scores, weights, out, denom, d };
}

export class AttentionDemoWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureCSS();
    root.classList.add('mal-attn');
    // overrides fixed mal-body height so grids never clip inside .mal-body
    root.style.height = 'auto';

    this.presetKey = cfg.preset && PRESETS[cfg.preset] ? cfg.preset : 'cat';
    this.opts = {
      scale: cfg.scale !== false,
      causal: !!cfg.causal,
    };
    this.selRow = Number.isInteger(cfg.selectedRow) ? cfg.selectedRow : 0;
    this._loadPreset(this.presetKey);

    root.innerHTML = `
      <div class="attn-bar">
        <div class="attn-presets" data-role="presets">
          ${Object.entries(PRESETS).map(([k, p]) =>
            `<button type="button" class="mal-btn${k === this.presetKey ? ' active' : ''}" data-preset="${k}">${esc(p.label)}</button>`
          ).join('')}
        </div>
        <div class="attn-flags">
          <label><input type="checkbox" data-opt="scale"${this.opts.scale ? ' checked' : ''}> scale by 1/√d</label>
          <label><input type="checkbox" data-opt="causal"${this.opts.causal ? ' checked' : ''}> causal mask</label>
          ${this.editable ? '<button type="button" class="mal-link" data-act="reset">reset</button>' : ''}
        </div>
      </div>
      <div class="attn-main">
        <div class="attn-col">
          <div class="attn-panel">
            <h3>Tokens &amp; Q, K, V vectors <span class="mal-h3note">(click a token row to inspect; edit any number)</span></h3>
            <p class="attn-cap" data-role="note"></p>
            <div data-role="qkv"></div>
          </div>
          <div class="attn-panel">
            <h3>Step-by-step for selected query</h3>
            <div class="attn-walk" data-role="walk"></div>
          </div>
        </div>
        <div class="attn-col">
          <div class="attn-grid-wrap">
            <div class="attn-panel">
              <h3>Scores <span class="attn-sub" data-role="scoreLabel"></span></h3>
              <div data-role="scores"></div>
            </div>
            <div class="attn-panel">
              <h3>Weights <span class="attn-sub">softmax per row</span></h3>
              <div data-role="weights"></div>
            </div>
          </div>
          <div class="attn-panel">
            <h3>Output vectors <span class="attn-sub">weights · V</span></h3>
            <div data-role="out"></div>
          </div>
        </div>
      </div>`;

    this.el = {
      presets: this.$('[data-role="presets"]'),
      note: this.$('[data-role="note"]'),
      qkv: this.$('[data-role="qkv"]'),
      scores: this.$('[data-role="scores"]'),
      scoreLabel: this.$('[data-role="scoreLabel"]'),
      weights: this.$('[data-role="weights"]'),
      out: this.$('[data-role="out"]'),
      walk: this.$('[data-role="walk"]'),
    };
    this.bind();
    this.renderInputs();
    this.updateOutputs();
  }

  _loadPreset(key) {
    const p = PRESETS[key] || PRESETS.cat;
    this.presetKey = key;
    this.tokens = p.tokens.slice();
    this.note = p.note;
    this.Q = cloneMat(p.Q);
    this.K = cloneMat(p.K);
    this.V = cloneMat(p.V);
    this.selRow = Math.min(this.selRow, this.tokens.length - 1);
  }

  bind() {
    this.bindToggles(() => { this.updateOutputs(); });
    this.root.addEventListener('click', e => {
      const pbtn = e.target.closest('[data-preset]');
      if (pbtn) {
        this._loadPreset(pbtn.dataset.preset);
        for (const b of this.$$('[data-preset]')) b.classList.toggle('active', b.dataset.preset === this.presetKey);
        this.renderInputs();
        this.updateOutputs();
        this.emit();
        return;
      }
      if (e.target.closest('[data-act="reset"]')) {
        this._loadPreset(this.presetKey);
        this.renderInputs();
        this.updateOutputs();
        this.emit();
        return;
      }
      const rowEl = e.target.closest('[data-row]');
      if (rowEl) {
        this.selRow = Number(rowEl.dataset.row) || 0;
        this._syncSelRow();
        this.updateOutputs();
        this.emit();
      }
    }, this.sig);

    this.el.qkv.addEventListener('input', e => {
      const inp = e.target.closest('input[data-mat]');
      if (!inp) return;
      const val = parseFloat(inp.value);
      if (!isFinite(val)) return;
      const mat = inp.dataset.mat, i = Number(inp.dataset.i), j = Number(inp.dataset.j);
      this[mat][i][j] = val;
      this.selRow = i;
      this._syncSelRow();
      this.updateOutputs();
      this.emit();
    });
  }

  _syncSelRow() {
    for (const tr of this.el.qkv.querySelectorAll('tr[data-row]')) {
      tr.classList.toggle('is-sel', Number(tr.dataset.row) === this.selRow);
    }
  }

  renderInputs() {
    this.el.note.textContent = this.note;
    const ro = this.editable ? '' : ' readonly';
    const vecInputs = (mat, i, arr) => `<div class="attn-vec">${arr.map((v, j) =>
      `<input type="text" inputmode="decimal" class="attn-num" data-mat="${mat}" data-i="${i}" data-j="${j}" value="${v}" aria-label="${esc(this.tokens[i])} ${mat}[${j}]"${ro}>`
    ).join('')}</div>`;
    this.el.qkv.innerHTML = `<table class="attn-qkv">
      <thead><tr><th>Token</th><th>Query (Q)</th><th>Key (K)</th><th>Value (V)</th></tr></thead>
      <tbody>${this.tokens.map((t, i) => `<tr data-row="${i}" class="${i === this.selRow ? 'is-sel' : ''}">
        <td><button type="button" class="attn-tokbtn" data-row="${i}">${esc(t)}</button></td>
        <td>${vecInputs('Q', i, this.Q[i])}</td>
        <td>${vecInputs('K', i, this.K[i])}</td>
        <td>${vecInputs('V', i, this.V[i])}</td>
      </tr>`).join('')}</tbody></table>`;
  }

  updateOutputs() {
    const res = computeAttention(this.Q, this.K, this.V, this.opts);
    const T = this.tokens.length;
    this.el.scoreLabel.textContent = this.opts.scale ? `Q·Kᵀ / √${res.d}` : 'Q·Kᵀ (unscaled)';

    // score range for heatmap tint
    const finite = res.scores.flat().filter(isFinite);
    const maxAbs = Math.max(1, ...finite.map(Math.abs));
    const scoreBg = v => {
      if (!isFinite(v)) return '';
      const a = Math.min(0.45, (Math.abs(v) / maxAbs) * 0.42);
      return v >= 0 ? `rgba(122,162,247,${a.toFixed(3)})` : `rgba(248,113,113,${a.toFixed(3)})`;
    };
    const weightBg = w => `rgba(74,222,128,${(w * 0.44).toFixed(3)})`;

    const headCols = this.tokens.map(t => `<th>${esc(t)}</th>`).join('');
    this.el.scores.innerHTML = `<table class="attn-hm"><thead><tr><th></th>${headCols}</tr></thead><tbody>${
      this.tokens.map((t, i) => `<tr data-row="${i}" class="${i === this.selRow ? 'is-sel' : ''}">
        <th class="rowh" data-row="${i}">${esc(t)}</th>
        ${res.scores[i].map(v => isFinite(v)
          ? `<td data-row="${i}" style="background:${scoreBg(v)}">${fmt(v, 2)}</td>`
          : `<td data-row="${i}" class="masked">−∞</td>`).join('')}
      </tr>`).join('')
    }</tbody></table>`;

    this.el.weights.innerHTML = `<table class="attn-hm"><thead><tr><th></th>${headCols}</tr></thead><tbody>${
      this.tokens.map((t, i) => `<tr data-row="${i}" class="${i === this.selRow ? 'is-sel' : ''}">
        <th class="rowh" data-row="${i}">${esc(t)}</th>
        ${res.weights[i].map((w, j) => (this.opts.causal && j > i)
          ? `<td data-row="${i}" class="masked">0.00</td>`
          : `<td data-row="${i}" style="background:${weightBg(w)}">${w.toFixed(2)}</td>`).join('')}
      </tr>`).join('')
    }</tbody></table>`;

    this.el.out.innerHTML = `<table class="attn-out"><thead><tr><th>Token</th><th>Output vector</th><th>Top focus</th></tr></thead><tbody>${
      this.tokens.map((t, i) => {
        const ws = res.weights[i];
        const bestJ = ws.reduce((bi, w, j) => (w > ws[bi] ? j : bi), 0);
        const vec = '(' + res.out[i].map(x => fmt(x, 2)).join(', ') + ')';
        return `<tr data-row="${i}" class="${i === this.selRow ? 'is-sel' : ''}">
          <td><b>${esc(t)}</b></td>
          <td>${vec}</td>
          <td>${esc(this.tokens[bestJ])} (${Math.round(ws[bestJ] * 100)}%)</td>
        </tr>`;
      }).join('')
    }</tbody></table>`;

    // step-by-step walkthrough for the selected query row
    const i = this.selRow, tok = this.tokens[i];
    const qStr = '(' + this.Q[i].map(num).join(', ') + ')';
    const scoreStr = res.scores[i].map((s, j) => `${this.tokens[j]}: ${isFinite(s) ? fmt(s, 2) : '−∞'}`).join('  ·  ');
    const wStr = res.weights[i].map((w, j) => `${this.tokens[j]}: ${w.toFixed(2)}`).join('  ·  ');
    const sumTerms = res.weights[i]
      .map((w, j) => (this.opts.causal && j > i) ? null : `${w.toFixed(2)}·(${this.V[j].map(num).join(', ')})`)
      .filter(Boolean)
      .join(' + ');
    const outStr = '(' + res.out[i].map(x => fmt(x, 2)).join(', ') + ')';
    const scaleTxt = this.opts.scale ? ` ÷ √${res.d} (${fmt(res.denom, 2)})` : ' (unscaled)';
    this.el.walk.innerHTML =
      `Query <b class="hl">${esc(tok)}</b> = ${qStr}\n` +
      `1. Scores (q·k${scaleTxt}):\n   ${esc(scoreStr)}\n` +
      `2. Softmax weights (sum = 1):\n   ${esc(wStr)}\n` +
      `3. Output = Σ weight·V:\n   ${esc(sumTerms)}\n   = <b>${outStr}</b>`;
  }

  state() {
    return {
      preset: this.presetKey,
      scale: this.opts.scale,
      causal: this.opts.causal,
      selectedRow: this.selRow,
      Q: cloneMat(this.Q),
      K: cloneMat(this.K),
      V: cloneMat(this.V),
    };
  }
}
