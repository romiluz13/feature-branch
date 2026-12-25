// Renders the sample posters shown on the page. macOS only: sips turns the PNGs into small JPEGs.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { makePoster } from '../site/lib/poster.js';
import { loadFonts } from '../site/lib/type.js';

const site = new URL('../site/', import.meta.url);
const fonts = await loadFonts(async (path) => { const b = readFileSync(new URL(path, site)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); });
mkdirSync(new URL('posters/', site), { recursive: true });
const only = process.argv[2];
for (const file of readdirSync(new URL('samples/', site))) {
  if (only && !file.startsWith(only)) continue;
  const { svg } = await makePoster(JSON.parse(readFileSync(new URL(`samples/${file}`, site))), { fonts });
  const png = fileURLToPath(new URL(`posters/${file.replace('.json', '.png')}`, site));
  writeFileSync(png, new Resvg(svg, { fitTo: { mode: 'width', value: 1000 } }).render().asPng());
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', png.replace('.png', '.jpg')], { stdio: 'ignore' });
  rmSync(png);
}
