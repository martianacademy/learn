/* Deep-dive panels (lesson block type 'deepdive', markup in js/lesson/markup.js): <details class="blk-deep">.
   Without JavaScript they are plain native <details> (open/close, keyboard, find-in-page all work).
   wireDeepDives(page) adds:
   - a slide animation of the panel height on open and close (skipped with prefers-reduced-motion)
   - a 'resize' event after opening: widgets inside a closed panel have size 0; the ones that watch their own size
     (ResizeObserver) redraw anyway, the others listen to window resize
   - opening the panel when the page is opened at, or a link points to, #<panel id> or an element inside it */
import { $$ } from '../core/dom.js';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MS = 280;

function animate(d, opening) {
  const body = d.querySelector('.deep-body');
  if (!body || reduced() || typeof body.animate !== 'function') { d.open = opening; return; }
  d._anim?.cancel();
  if (opening) d.open = true;
  const h = body.scrollHeight;
  d.classList.add('is-animating');
  const a = body.animate(
    [{ height: `${opening ? 0 : h}px`, opacity: opening ? 0 : 1 }, { height: `${opening ? h : 0}px`, opacity: opening ? 1 : 0 }],
    { duration: MS, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  d._anim = a;
  a.onfinish = () => { d._anim = null; d.classList.remove('is-animating'); if (!opening) d.open = false; };
  a.oncancel = () => { d.classList.remove('is-animating'); };
}

/* open the panel that holds the element with this id (or is it), without animation; true if one was opened */
function openFor(id) {
  if (!id) return false;
  let el = null;
  try { el = document.getElementById(decodeURIComponent(id)); } catch { return false; }
  const d = el?.closest('details.blk-deep');
  if (!d || d.open) return false;
  d.open = true;
  return true;
}

export function wireDeepDives(page) {
  const panels = $$('details.blk-deep', page);
  if (!panels.length) return () => {};
  const ac = new AbortController(), sig = { signal: ac.signal };
  for (const d of panels) {
    const sum = d.querySelector(':scope > summary');
    sum.addEventListener('click', e => {
      e.preventDefault();
      const opening = d._anim ? d.classList.contains('closing') : !d.open; // a click mid-animation reverses it
      d.classList.toggle('closing', !opening);
      animate(d, opening);
    }, sig);
    // (the <summary> already tells screen readers whether the panel is open)
    d.addEventListener('toggle', () => { if (d.open) requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }, sig);
  }
  const fromHash = () => { if (openFor(location.hash.slice(1))) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); };
  fromHash();
  addEventListener('hashchange', fromHash, sig);
  // a link to #id on this page (e.g. "On this page"): open the panel first, then let the browser scroll to it
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    openFor(a.hash.slice(1));
  }, { ...sig, capture: true });
  return () => ac.abort();
}
