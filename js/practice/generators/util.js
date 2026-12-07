/* Shared helpers for generators (pure, Node-safe). Not a generator itself. */
import { num, esc } from '../../core/format.js';

/* math text in the prompt / solution */
export const m = s => `<span class="m">${s}</span>`;
/* one solution step */
export const step = (html, note = '') => `<div class="sol-step"><div class="sol-math">${html}</div>${note ? `<div class="sol-note">${note}</div>` : ''}</div>`;
export const steps = (...items) => `<div class="sol-steps">${items.join('')}</div>`;
export const ans = html => `<div class="sol-answer">Answer: ${m(html)}</div>`;

/* a small coordinate grid (SVG) with labelled points; points = [{ x, y, label, color }] */
export function gridSVG(points = [], { range = 6, unit = 22 } = {}) {
  const size = range * 2 * unit, pad = 14, W = size + pad * 2;
  const sx = x => pad + (x + range) * unit, sy = y => pad + (range - y) * unit;
  let g = '';
  for (let k = -range; k <= range; k++) {
    const c = k === 0 ? 'axis' : 'gl';
    g += `<line class="${c}" x1="${sx(k)}" y1="${sy(range)}" x2="${sx(k)}" y2="${sy(-range)}"/>`;
    g += `<line class="${c}" x1="${sx(-range)}" y1="${sy(k)}" x2="${sx(range)}" y2="${sy(k)}"/>`;
    if (k !== 0 && k % 2 === 0) {
      g += `<text class="tk" x="${sx(k)}" y="${sy(0) + 13}" text-anchor="middle">${num(k)}</text>`;
      g += `<text class="tk" x="${sx(0) - 5}" y="${sy(k) + 4}" text-anchor="end">${num(k)}</text>`;
    }
  }
  g += `<text class="ax" x="${sx(range) - 2}" y="${sy(0) - 6}" text-anchor="end">x</text>`;
  g += `<text class="ax" x="${sx(0) + 6}" y="${sy(range) + 10}">y</text>`;
  for (const p of points) {
    g += `<circle class="pt" cx="${sx(p.x)}" cy="${sy(p.y)}" r="4.5"/>`;
    if (p.label) g += `<text class="pl" x="${sx(p.x) + 8}" y="${sy(p.y) - 8}">${esc(p.label)}</text>`;
  }
  return `<svg class="mini-grid" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="coordinate grid">${g}</svg>`;
}
