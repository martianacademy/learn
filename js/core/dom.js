/* Tiny DOM helpers. */

/* one element from an HTML string */
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* run cleanup functions safely (a failing destroy() must not break navigation) */
export function runAll(fns) {
  for (const fn of fns.splice(0)) {
    try { fn(); } catch (e) { console.error('cleanup failed:', e); }
  }
}
