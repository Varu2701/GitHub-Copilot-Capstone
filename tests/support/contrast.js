/** WCAG 2.x contrast helpers for computed CSS colours (NFR-9). */

/** Parses an rgb() or rgba() string as returned by getComputedStyle. */
export function parseRgb(text) {
  const match = /rgba?\(([^)]+)\)/.exec(text);
  if (!match) {
    throw new Error(`parseRgb: unsupported colour "${text}"`);
  }
  const [r, g, b, a = 1] = match[1].split(',').map((part) => Number.parseFloat(part));
  return { r, g, b, a };
}

function linearChannel(value) {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }) {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

/** Contrast ratio between two colours given as rgb() or rgba() text (alpha is ignored). */
export function contrastRatio(foregroundText, backgroundText) {
  const first = relativeLuminance(parseRgb(foregroundText));
  const second = relativeLuminance(parseRgb(backgroundText));
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}
