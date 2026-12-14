/* Shared helpers for the Track 9 LLM playground widgets (tokenizer-playground, sampling-playground, logit-lens).
   Not a widget itself. Nothing here touches the DOM at import time, so tools/build.mjs can import it in Node. */
import { esc } from './lib/format.js';

const CSS_URL = new URL('./llm-playgrounds.css', import.meta.url).href;

/** Link llm-playgrounds.css once per document. */
export function ensureLLMStyle() {
  if (typeof document === 'undefined') return;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

/* URLs of the data files written by tools/llm-data/export_qwen_data.py */
export const DATA_URLS = {
  sampling: new URL('../../assets/llm-data/sampling.json', import.meta.url).href,
  lens: new URL('../../assets/llm-data/logit-lens.json', import.meta.url).href,
};

/* one fetch per file per page; the parsed data is read-only and shared by every widget instance (a failed fetch
   is forgotten so a later widget can retry) */
const cache = new Map();
/** Fetch and parse a JSON data file (cached per URL). @param {string} url @returns {Promise<object>} */
export function loadJSON(url) {
  if (!cache.has(url)) {
    const p = fetch(url).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
      return r.json();
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return cache.get(url);
}

/** Make whitespace in a token visible: space → ␣, newline → ⏎, tab → ⇥. */
export function visible(text) {
  return String(text).replace(/ /g, '␣').replace(/\n/g, '⏎').replace(/\t/g, '⇥');
}

/**
 * HTML for one token from the exported data ({ text, bytes?, special? }): whitespace shown, partial UTF-8
 * characters shown as their bytes in hex (e.g. ‹e5 bd›), with a title explaining it.
 */
export function tokenHTML(t) {
  if (!t) return '<span class="lp-t">?</span>';
  if (t.bytes) return `<span class="lp-t lp-part" title="part of a character: bytes ${esc(t.bytes)}">‹${esc(t.bytes)}›</span>`;
  const txt = visible(t.text);
  return `<span class="lp-t" title="${esc(JSON.stringify(t.text))}">${esc(txt === '' ? '∅' : txt)}</span>`;
}

/** Plain-text version of a token for aria labels and summaries. */
export function tokenPlain(t) {
  if (!t) return '?';
  if (t.bytes) return `bytes ${t.bytes}`;
  return JSON.stringify(t.text);
}

/** Percent with sensible precision: 0.3022 → "30.2%", 0.00024 → "0.024%", tiny → "2.1e−7" (a plain probability). */
export function pct(p) {
  if (!(p > 0)) return '0%';
  const v = p * 100;
  if (v >= 10) return `${v.toFixed(1)}%`;
  if (v >= 0.1) return `${v.toFixed(2)}%`;
  if (v >= 0.001) return `${v.toPrecision(2)}%`;
  return p.toExponential(1).replace('e-', 'e−');
}

export const ATTRIBUTION = 'Probabilities computed with Qwen2.5-0.5B-Instruct (Apache-2.0), offline.';
