/* Canvas colours for theme-aware widgets (the number-line widgets of lesson 1.1).
   Most widgets are a dark "island" in the light theme (css/app.css). A widget whose host has data-themed (see
   THEMED_WIDGETS in js/lesson/markup.js) inherits the page tokens instead. Then its canvas must use light colours too.
   The widget reads its own computed color-scheme, so it follows the tokens it actually sits in: light on a light
   page, dark on a dark page or inside a dark island.
   The dark palette is exactly the colours these widgets always used. The light text colours (labels, hops, landing,
   halo-backed text) have ≥ 4.5:1 contrast on white (see dev/check-widgets-math.mjs). */

export const PALETTES = {
  dark: {
    axis: '#4b515b', tickMajor: '#5b616b', tickMinor: '#2a2f38', tickZero: '#8a919c', partTick: '#3a404a',
    tickLabel: '#6b717c', zeroLabel: '#e7e9ee', hint: '#5b616b', halo: 'rgba(10,11,13,0.92)', hoverRing: '#fff',
    text: '#e7e9ee', start: '#e7e9ee', startFill: '#0a0b0d', moving: '#cfd3da',
    land: '#4ade80', bracket: '#4ade80', hop: '#7aa2f7', amber: '#fbbf24', mirror: '#f472b6',
    shadeHop: 'rgba(122,162,247,0.38)', shadeAmber: 'rgba(251,191,36,0.38)',
    a: '#7aa2f7', b: '#fbbf24',
  },
  light: {
    axis: '#9aa1ab', tickMajor: '#7d8590', tickMinor: '#d5d9df', tickZero: '#3a404a', partTick: '#bcc2ca',
    tickLabel: '#5f6774', zeroLabel: '#1c2027', hint: '#5f6774', halo: 'rgba(255,255,255,0.92)', hoverRing: '#1c2027',
    text: '#1c2027', start: '#1c2027', startFill: '#ffffff', moving: '#555e6b',
    land: '#15803d', bracket: '#15803d', hop: '#2b5fd9', amber: '#9a5b06', mirror: '#be185d',
    shadeHop: 'rgba(43,95,217,0.22)', shadeAmber: 'rgba(154,91,6,0.24)',
    a: '#2b5fd9', b: '#9a5b06',
  },
};

/* 'light' when the element's tokens are the light ones (computed color-scheme), else 'dark' */
export function themeOf(el) {
  const cs = typeof getComputedStyle === 'function' && el ? getComputedStyle(el).colorScheme : '';
  return /\blight\b/.test(cs || '') && !/\bdark\b/.test(cs || '') ? 'light' : 'dark';
}
export const paletteFor = el => PALETTES[themeOf(el)];

/* call fn() whenever the page theme is toggled (html[data-theme]); returns the observer (disconnect it in destroy) */
export function watchTheme(fn) {
  if (typeof MutationObserver !== 'function') return { disconnect() {} };
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return mo;
}
