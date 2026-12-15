/* Extra canvas colours for the coordinate-plane step widget (plane-steps), on top of lib/theme.js.
   Same rule as theme.js: the dark values are the colours the dark graph widgets already use (plot.js grid,
   format.js COLORS), the light colours used for text have ≥ 4.5:1 contrast on white (dev/check-widgets-math.mjs). */
import { PALETTES, themeOf } from './theme.js';

export const PLANE_PALETTES = {
  dark: {
    gridMinor: '#14171c', gridMajor: '#1f232b', axisName: '#8a919c', muted: '#8a919c',
    line1: '#a78bfa', line2: '#f472b6', tableHead: '#8a919c',
  },
  light: {
    gridMinor: '#f0f2f5', gridMajor: '#dfe3e8', axisName: '#555e6b', muted: '#636b78',
    line1: '#6d28d9', line2: '#be185d', tableHead: '#555e6b',
  },
};

/* the full palette (theme.js keys + plane keys) for the theme the element sits in */
export const planePaletteFor = el => { const t = themeOf(el); return { ...PALETTES[t], ...PLANE_PALETTES[t] }; };
