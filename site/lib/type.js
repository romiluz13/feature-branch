import { parse } from '../vendor/opentype.mjs';

export const FONTS = ['six-caps', 'league-gothic', 'shrikhand', 'gloock', 'sancreek', 'bowlby-one', 'anton', 'unbounded'];

export async function loadFonts(read) {
  const files = await Promise.all(FONTS.map((name) => read(`fonts/${name}.woff`)));
  return Object.fromEntries(FONTS.map((name, i) => [name, parse(files[i])]));
}

export const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const canDraw = (font, text) => [...text].every((c) => font.charToGlyphIndex(c) > 0);
export const width = (font, text, size, tracking = 0) => font.getAdvanceWidth(text, size, { letterSpacing: tracking }) - tracking * size;
export const capHeight = (font) => font.charToGlyph('H').getMetrics().yMax / font.unitsPerEm;

// Lettering is drawn as outlines so it looks the same everywhere; data-text keeps the words readable to tools and tests.
export function lettering(font, text, { x, y, size, fill, anchor = 'start', tracking = 0, extra = '' }) {
  const left = x - { start: 0, middle: 0.5, end: 1 }[anchor] * width(font, text, size, tracking);
  const d = font.getPath(text, left, y, size, { letterSpacing: tracking }).toPathData(1);
  return `<path data-text="${escape(text)}" fill="${fill}" d="${d}" ${extra}/>`;
}

// Tries every way to break the words into lines and keeps the one that fills the box best.
export function setTitle(font, words, box, { justify = false, tracking = 0, leading = 0.2 } = {}) {
  const cap = capHeight(font);
  let best = null;
  for (let mask = 0; mask < 1 << (words.length - 1); mask++) {
    const lines = [[words[0]]];
    for (let i = 1; i < words.length; i++) (mask >> (i - 1)) & 1 ? lines.push([words[i]]) : lines.at(-1).push(words[i]);
    const texts = lines.map((l) => l.join(' ')), widths = texts.map((t) => width(font, t, 1, tracking));
    let sizes = widths.map((w) => box.w / w);
    const smallest = Math.min(...sizes);
    sizes = sizes.map((s) => (justify ? Math.min(s, smallest * 2.1) : smallest));
    const height = sizes.reduce((sum, s, i) => sum + s * cap * (i ? 1 + leading : 1), 0);
    const scale = Math.min(1, box.h / height);
    sizes = sizes.map((s) => s * scale);
    const area = sizes.reduce((sum, s, i) => sum + s * s * widths[i], 0);
    if (!best || area > best.area) best = { area, height: height * scale, lines: texts.map((text, i) => ({ text, size: sizes[i], width: widths[i] * sizes[i] })) };
  }
  let y = box.y;
  for (const [i, l] of best.lines.entries()) { y += l.size * cap * (i ? 1 + leading : 1); l.y = y; }
  return best;
}
