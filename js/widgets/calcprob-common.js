/* Shared helpers for the Track 5–6 widgets (derivative-slope, gradient-descent, histogram, softmax).
   Not a widget itself. Pure helpers + one scoped stylesheet injected once per document. */

/* plain number for readouts: up to d decimals, real minus sign, no "-0" */
export function fx(n, d = 3) {
  if (!isFinite(n)) return isNaN(n) ? '?' : (n > 0 ? '∞' : '−∞');
  if (Math.abs(n) >= 1e6) return n.toExponential(2).replace('-', '−').replace('e+', 'e');
  let r = Number(n.toFixed(d));
  if (r === 0) r = 0;
  return String(r).replace('-', '−');
}

/* seeded random numbers (mulberry32), one generator per widget instance */
export function makeRand(seed = 1) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare = null;
  return {
    next,
    /* standard normal by Box–Muller */
    normal() {
      if (spare !== null) { const s = spare; spare = null; return s; }
      let u = 0; while (u === 0) u = next();
      const v = next(), r = Math.sqrt(-2 * Math.log(u));
      spare = r * Math.sin(2 * Math.PI * v);
      return r * Math.cos(2 * Math.PI * v);
    },
  };
}

/* mean, population variance and standard deviation (divide by n) */
export function stats(xs) {
  const n = xs.length;
  if (!n) return { n: 0, mean: NaN, variance: NaN, std: NaN };
  const mean = xs.reduce((s, x) => s + x, 0) / n;
  const variance = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
  return { n, mean, variance, std: Math.sqrt(variance) };
}

/* softmax with temperature, numerically stable (subtract the largest score first) */
export function softmax(z, T = 1) {
  const s = z.map(v => v / T), m = Math.max(...s);
  const e = s.map(v => Math.exp(v - m)), sum = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / sum);
}

/* "nice" tick step for an axis covering `span` with about `target` ticks */
export function niceTick(span, target = 6) {
  const raw = span / target, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

const CSS = `
.mal-w .mcp-sub{font-size:12px;color:var(--muted);margin:2px 0 6px}
.mal-w .mcp-sub .mal-link{color:var(--accent);font-size:12px}
.mal-w .mcp-sub .mal-link:hover{text-decoration:underline}
.mal-w .mcp-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mal-w .mcp-btns .mal-btn{padding:5px 10px;font-size:12.5px}
.mal-w .mcp-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font:12.5px/1.6 var(--mono);margin:4px 0}
.mal-w .mcp-kv span:nth-child(odd){color:var(--muted)}
.mal-w .mcp-status{font-size:12.5px;margin-top:6px;min-height:1.4em}
.mal-w .mcp-chart{display:block;width:100%;height:110px;margin-top:6px;background:var(--bg);border:1px solid var(--line);border-radius:8px}
.mal-w .mcp-svgwrap{position:relative;height:var(--mal-h,420px);background:var(--bg);min-width:0;overflow:hidden}
.mal-w .mcp-svgwrap svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.mal-w .mcp-svgwrap svg text{font:11px var(--mono);fill:var(--muted)}
.mal-w .mcp-sm-out{height:var(--mal-h,420px);overflow:auto;padding:14px 16px;background:var(--bg);min-width:0}
.mal-w .mcp-sm-row{display:grid;grid-template-columns:64px 1fr 1fr;gap:12px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
.mal-w .mcp-sm-row:first-of-type{border-top:none}
.mal-w .mcp-sm-row.target .mcp-sm-lab{color:var(--ok)}
.mal-w .mcp-sm-lab{font:13px var(--mono);overflow:hidden;text-overflow:ellipsis}
.mal-w .mcp-sm-head{display:grid;grid-template-columns:64px 1fr 1fr;gap:12px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:4px}
.mal-w .mcp-bar{position:relative;height:22px;background:var(--panel);border:1px solid var(--line);border-radius:6px;overflow:hidden}
.mal-w .mcp-bar i{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--accent) 45%,transparent);border-right:1px solid var(--accent)}
.mal-w .mcp-bar i.neg{background:color-mix(in srgb,var(--bad) 35%,transparent);border-right:none;border-left:1px solid var(--bad)}
.mal-w .mcp-bar i.p{background:color-mix(in srgb,var(--ok) 35%,transparent);border-right:1px solid var(--ok)}
.mal-w .mcp-bar .zero{position:absolute;top:0;bottom:0;left:50%;border-left:1px dashed var(--dim)}
.mal-w .mcp-bar b{position:absolute;right:6px;top:2px;font:12px var(--mono);font-weight:500;color:var(--text)}
.mal-w table.mcp-tab{border-collapse:collapse;font:12.5px var(--mono);margin-top:12px;width:100%}
.mal-w table.mcp-tab th{color:var(--muted);font-weight:500;text-align:right;padding:3px 8px;border-bottom:1px solid var(--line)}
.mal-w table.mcp-tab td{text-align:right;padding:3px 8px;border-bottom:1px solid var(--line)}
.mal-w table.mcp-tab th:first-child,.mal-w table.mcp-tab td:first-child{text-align:left}
.mal-w .mcp-ce{white-space:pre-wrap;margin-top:12px;padding:8px 10px;border:1px solid var(--line2);border-radius:8px;font:13px/1.6 var(--mono)}
@container (min-width: 900px){.mal-w .mcp-svgwrap,.mal-w .mcp-sm-out{flex:1;height:auto}}
.mal-w input[type=number]{background:var(--bg);border:1px solid var(--line2);border-radius:8px;padding:5px 7px;font:12.5px var(--mono);width:74px;outline:none}
.mal-w input[type=number]:focus{border-color:var(--accent)}
`;

export function ensureStyle(doc = document) {
  if (doc.getElementById('mal-calcprob-css')) return;
  const st = doc.createElement('style');
  st.id = 'mal-calcprob-css';
  st.textContent = CSS;
  doc.head.appendChild(st);
}
