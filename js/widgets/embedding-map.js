/* Interactive 2-D toy embedding map (Track 8: lessons 8.1 and 8.4).
   Shows hand-made 2-D word (or character) vectors: click any word to inspect its cosine-similarity
   nearest neighbours, and drag any point to watch the scores and neighbour list update live. */
import { COLORS, esc, fmt, hexA } from './lib/format.js';
import { Base, stageHTML, togglesHTML } from './base.js';

const CSS_URL = new URL('./embedding-map.css', import.meta.url).href;
function ensureCSS() {
  if (typeof document === 'undefined') return;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

/* Default hand-made 2-D toy word embeddings (30 words across 5 clusters).
   Honestly labelled as hand-made; real embeddings have hundreds to thousands of dimensions. */
const DEFAULT_WORDS = [
  // Animals
  { w: 'cat',      x:  2.6, y:  2.2, g: 'Animals' },
  { w: 'kitten',   x:  1.8, y:  1.7, g: 'Animals' },
  { w: 'dog',      x:  3.0, y:  1.8, g: 'Animals' },
  { w: 'puppy',    x:  2.2, y:  1.3, g: 'Animals' },
  { w: 'wolf',     x:  3.6, y:  1.4, g: 'Animals' },
  { w: 'tiger',    x:  3.4, y:  2.6, g: 'Animals' },
  { w: 'bird',     x:  2.0, y:  2.9, g: 'Animals' },
  // People & royalty
  { w: 'king',     x: -2.4, y:  2.7, g: 'People' },
  { w: 'queen',    x: -1.4, y:  2.85, g: 'People' },
  { w: 'prince',   x: -2.1, y:  2.0, g: 'People' },
  { w: 'princess', x: -1.2, y:  2.2, g: 'People' },
  { w: 'man',      x: -2.7, y:  1.4, g: 'People' },
  { w: 'woman',    x: -1.8, y:  1.6, g: 'People' },
  // Food & drink
  { w: 'apple',    x: -2.9, y: -1.1, g: 'Food' },
  { w: 'banana',   x: -2.6, y: -1.7, g: 'Food' },
  { w: 'bread',    x: -2.1, y: -2.2, g: 'Food' },
  { w: 'cake',     x: -1.5, y: -2.5, g: 'Food' },
  { w: 'coffee',   x: -1.1, y: -1.9, g: 'Food' },
  { w: 'tea',      x: -0.9, y: -1.4, g: 'Food' },
  // Transport
  { w: 'car',      x:  2.8, y: -1.1, g: 'Transport' },
  { w: 'bus',      x:  2.3, y: -1.5, g: 'Transport' },
  { w: 'train',    x:  3.2, y: -1.9, g: 'Transport' },
  { w: 'bike',     x:  1.8, y: -0.9, g: 'Transport' },
  { w: 'boat',     x:  2.2, y: -2.4, g: 'Transport' },
  { w: 'plane',    x:  3.4, y: -0.6, g: 'Transport' },
  // Nature
  { w: 'river',    x:  0.4, y: -2.8, g: 'Nature' },
  { w: 'lake',     x:  0.8, y: -2.2, g: 'Nature' },
  { w: 'ocean',    x:  1.1, y: -3.2, g: 'Nature' },
  { w: 'mountain', x: -0.4, y: -3.3, g: 'Nature' },
  { w: 'forest',   x: -0.6, y: -2.4, g: 'Nature' },
];

function cosine(a, b) {
  const na = Math.hypot(a.x, a.y), nb = Math.hypot(b.x, b.y);
  if (na < 1e-9 || nb < 1e-9) return 0;
  return (a.x * b.x + a.y * b.y) / (na * nb);
}

export class EmbeddingMapWidget extends Base {
  constructor(root, cfg = {}, host = {}) {
    super(root, cfg, host);
    ensureCSS();
    root.classList.add('mal-emb');

    const src = Array.isArray(cfg.words) && cfg.words.length ? cfg.words : DEFAULT_WORDS;
    this._initial = src.map(p => ({ w: String(p.w), x: +p.x, y: +p.y, g: String(p.g || 'Words') }));
    this.pts = this._initial.map(p => ({ ...p }));
    this.groups = [...new Set(this.pts.map(p => p.g))];
    this.colorOf = g => COLORS[this.groups.indexOf(g) % COLORS.length];
    this.topK = Number(cfg.topK) > 0 ? Number(cfg.topK) : 6;
    this.hasAnalogy = cfg.showAnalogy !== false && ['king', 'man', 'woman', 'queen'].every(w => this.pts.some(p => p.w === w));
    this.opts = { rays: true, analogy: !!cfg.analogy && this.hasAnalogy };
    const wantSel = cfg.selected ? this.pts.findIndex(p => p.w === cfg.selected) : 0;
    this.sel = wantSel >= 0 ? wantSel : 0;
    this.fitted = !!cfg.view;
    const note = cfg.note || 'Hand-made 2-D toy vectors. Real embeddings are learned from text and have hundreds of dimensions.';

    const toggleDefs = [['rays', 'show direction rays from (0, 0)']];
    if (this.hasAnalogy) toggleDefs.push(['analogy', 'show king − man + woman']);

    root.innerHTML = `
      <div class="mal-side">
        <div class="mal-card">
          <div class="mal-cardhead">
            <h3>Selected token</h3>
            ${this.editable ? '<button type="button" class="mal-link" data-act="reset">reset positions</button>' : ''}
          </div>
          <div class="mal-row">
            <select data-role="sel" aria-label="Select a token"></select>
          </div>
          <div class="emb-sel-meta" data-role="meta"></div>
          ${togglesHTML(toggleDefs, this.opts)}
          <div class="emb-analogy" data-role="analogy" hidden></div>
        </div>
        <div class="mal-card">
          <h3>Nearest neighbours <span class="mal-h3note">(by cosine)</span></h3>
          <div class="emb-list" data-role="list"></div>
          <div class="emb-far" data-role="far"></div>
        </div>
        <div class="mal-card">
          <p class="emb-note">${esc(note)}</p>
          <div class="emb-legend">${this.groups.map(g => `<span class="emb-leg-item"><span class="emb-dot" style="background:${this.colorOf(g)}"></span>${esc(g)}</span>`).join('')}</div>
        </div>
      </div>
      ${stageHTML()}`;

    this.el = {
      sel: this.$('[data-role="sel"]'),
      meta: this.$('[data-role="meta"]'),
      list: this.$('[data-role="list"]'),
      far: this.$('[data-role="far"]'),
      analogy: this.$('[data-role="analogy"]'),
    };
    this.el.sel.innerHTML = this.pts.map((p, i) => `<option value="${i}">${esc(p.w)} (${esc(p.g)})</option>`).join('');

    this.bind();
    this.plot = this.mountPlot(cfg.view ? { cx: 0, cy: 0, scale: 52, ...cfg.view } : { cx: 0, cy: 0, scale: 52 });
    this.refresh();
  }

  bind() {
    this.el.sel.addEventListener('change', () => {
      this.sel = Number(this.el.sel.value) || 0;
      this.refresh();
      this.emit();
    });
    this.bindToggles(() => this.refresh());
    this.root.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.act === 'reset') {
        this.pts = this._initial.map(p => ({ ...p }));
        this.refresh();
        this.emit();
      } else if (btn.dataset.pick !== undefined) {
        this.sel = Number(btn.dataset.pick);
        this.refresh();
        this.emit();
      }
    }, this.sig);
  }

  ranked(idx = this.sel) {
    const q = this.pts[idx];
    return this.pts
      .map((p, i) => ({ i, p, cos: cosine(q, p), dist: Math.hypot(q.x - p.x, q.y - p.y) }))
      .filter(r => r.i !== idx)
      .sort((a, b) => b.cos - a.cos);
  }

  analogyTarget() {
    if (!this.hasAnalogy) return null;
    const by = w => this.pts.find(p => p.w === w);
    const king = by('king'), man = by('man'), woman = by('woman');
    if (!king || !man || !woman) return null;
    const target = { x: king.x - man.x + woman.x, y: king.y - man.y + woman.y };
    const ranked = this.pts
      .filter(p => !['king', 'man', 'woman'].includes(p.w))
      .map(p => ({ w: p.w, cos: cosine(target, p) }))
      .sort((a, b) => b.cos - a.cos);
    return { king, man, woman, target, best: ranked[0] };
  }

  refresh() {
    const q = this.pts[this.sel];
    this.el.sel.value = String(this.sel);
    const len = Math.hypot(q.x, q.y);
    this.el.meta.innerHTML = `<b>${esc(q.w)}</b> = (${fmt(q.x, 2)}, ${fmt(q.y, 2)}) &nbsp; |v| = ${fmt(len, 2)}`;

    const list = this.ranked(this.sel);
    const top = list.slice(0, this.topK);
    const far = list[list.length - 1];
    const fmtCos = c => (c < 0 ? '−' : '+') + Math.abs(c).toFixed(3);
    this.el.list.innerHTML = top.map(r => {
      const pct = Math.round(Math.abs(r.cos) * 100);
      return `<button type="button" class="emb-row" data-pick="${r.i}">
        <span class="emb-dot" style="background:${this.colorOf(r.p.g)}"></span>
        <span class="emb-word">${esc(r.p.w)}</span>
        <span class="emb-bar${r.cos < 0 ? ' neg' : ''}"><span style="width:${pct}%"></span></span>
        <span class="emb-score">${fmtCos(r.cos)}</span>
      </button>`;
    }).join('');
    if (far) {
      this.el.far.innerHTML = `Furthest direction: <b>${esc(far.p.w)}</b> (cos = ${fmtCos(far.cos)})`;
    }

    if (this.opts.analogy && this.hasAnalogy) {
      const an = this.analogyTarget();
      this.el.analogy.hidden = false;
      this.el.analogy.innerHTML = `<b>king − man + woman</b> = (${fmt(an.target.x, 2)}, ${fmt(an.target.y, 2)})<br>nearest other word: <b>${esc(an.best.w)}</b> (cos = ${fmtCos(an.best.cos)})`;
    } else {
      this.el.analogy.hidden = true;
    }
    if (this.plot) this.plot.request();
  }

  fit() {
    if (!this.plot) return;
    this.plot.fit(this.pts.map(p => [p.x, p.y]), 90);
  }

  hitTest(sx, sy) {
    if (!this.plot) return null;
    let best = -1, bestD = 16;
    for (let i = 0; i < this.pts.length; i++) {
      const [px, py] = this.plot.toS(this.pts[i].x, this.pts[i].y);
      const d = Math.hypot(px - sx, py - sy);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best >= 0 ? { idx: best } : null;
  }

  onDrag(h, wx, wy) {
    if (!this.editable) return;
    this.sel = h.idx;
    this.pts[h.idx].x = Math.round(wx * 20) / 20;
    this.pts[h.idx].y = Math.round(wy * 20) / 20;
    this.refresh();
  }

  onDragEnd(h) {
    this.sel = h.idx;
    this.refresh();
    this.emit();
  }

  render(P) {
    P.grid(0.85);
    const q = this.pts[this.sel];
    const ranked = this.ranked(this.sel);
    const top3 = new Set(ranked.slice(0, 3).map(r => r.i));

    // direction rays from origin
    if (this.opts.rays) {
      for (const r of ranked.slice(0, 3)) {
        P.seg(0, 0, r.p.x, r.p.y, hexA(this.colorOf(r.p.g), 0.45), 1.5, [4, 4]);
      }
      P.arrow(0, 0, q.x, q.y, '#7aa2f7', 2.2, 0.9);
    }

    // optional analogy vector overlay: king - man + woman
    if (this.opts.analogy && this.hasAnalogy) {
      const an = this.analogyTarget();
      P.seg(an.man.x, an.man.y, an.king.x, an.king.y, '#fbbf24', 1.6, [4, 4], 0.8);
      P.arrow(an.woman.x, an.woman.y, an.target.x, an.target.y, '#fbbf24', 2.0, 0.95);
      P.dot(an.target.x, an.target.y, '#fbbf24', 5, true);
      P.text('king−man+woman', an.target.x, an.target.y, '#fbbf24', 0, -18, 'center', 11);
    }

    // draw all points and labels
    for (let i = 0; i < this.pts.length; i++) {
      const p = this.pts[i], col = this.colorOf(p.g);
      const isSel = i === this.sel, isNear = top3.has(i);
      const [sx, sy] = P.toS(p.x, p.y);
      if (isSel) P.ring(sx, sy, '#ffffff', 9);
      P.dot(p.x, p.y, isSel ? '#ffffff' : col, isSel ? 5.5 : (isNear ? 4.8 : 4));
      P.text(p.w, p.x, p.y, isSel ? '#ffffff' : (isNear ? '#e7e9ee' : hexA(col, 0.9)), 8, -7, 'left', isSel ? 12.5 : 11.5);
    }

    // hover tooltip
    if (P.hover && !P.drag) {
      const hit = this.hitTest(P.hover.sx, P.hover.sy);
      if (hit) {
        const hi = hit.idx;
        const p = this.pts[hi];
        const lines = [
          { t: `${p.w}  (${fmt(p.x, 2)}, ${fmt(p.y, 2)})`, c: '#e7e9ee' },
          hi === this.sel
            ? { t: this.editable ? 'selected — drag to move' : 'selected', c: '#7aa2f7' }
            : { t: `cos with ${q.w}: ${fmt(cosine(q, p), 3)}`, c: '#7aa2f7' },
        ];
        P.tooltip(P.hover.sx, P.hover.sy, lines);
      }
    }
  }

  state() {
    return {
      selected: this.pts[this.sel]?.w,
      rays: this.opts.rays,
      analogy: this.opts.analogy,
      pts: this.pts.map(p => ({ ...p })),
    };
  }
}
