/* Generic widget mounting, shared by the full registry (index.js → mountWidget) and by pages that load only the
   one widget module they need (js/lesson/render.js, js/app.js playground — the build tells them which module).

   mountWidgetClass(el, name, W, config) → { destroy(), state() }
     el      host element; the widget is appended inside it
     name    widget name (CSS hook .mal-w-<name>)
     W       widget class: new W(root, config) with destroy() and state()
     config  the widget config; config.height sets the stage height, config.alt describes the picture

   Accessibility: every <canvas> the widget draws on gets role="img" and an aria-label (config.alt, else a generic
   description), because a canvas has no text of its own for screen readers. */

const CSS_URL = new URL('./widgets.css', import.meta.url).href;

/* pages link widgets.css in <head>; if one forgot, add it once */
function ensureCSS() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_URL)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = CSS_URL;
  document.head.appendChild(link);
}

/* label canvases now and whenever the widget adds new ones (the playground swaps tabs) */
function labelCanvases(wrap, label) {
  const apply = () => wrap.querySelectorAll('canvas:not([role])').forEach(c => {
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
  });
  apply();
  const mo = new MutationObserver(apply);
  mo.observe(wrap, { childList: true, subtree: true });
  return mo;
}

export function mountWidgetClass(el, name, W, config = {}) {
  if (!(el instanceof Element)) throw new Error('mountWidget: el must be a DOM element');
  ensureCSS();
  const height = Number(config.height) > 0 ? Number(config.height) : (name === 'playground' ? 640 : 420);
  const wrap = document.createElement('div');
  wrap.className = `mal-w mal-w-${name}`;
  wrap.style.setProperty('--mal-h', `${height}px`);
  const root = document.createElement('div');
  wrap.appendChild(root);
  el.appendChild(wrap);
  const widget = new W(root, config);
  const mo = labelCanvases(wrap, String(config.alt || `Interactive ${name} diagram. Drag or use the controls to change it.`));
  let alive = true;
  return {
    destroy() { if (!alive) return; alive = false; mo.disconnect(); widget.destroy(); wrap.remove(); },
    state() { return widget.state(); },
  };
}
