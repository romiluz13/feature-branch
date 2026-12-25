#!/usr/bin/env node
import { accessSync, constants, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { collect } from '../site/lib/collect.js';
import { fake, gemini } from '../site/lib/paint.js';
import { makePoster } from '../site/lib/poster.js';
import { loadFonts } from '../site/lib/type.js';

const site = new URL('../site/', import.meta.url);
const HELP = `Your 2026 on GitHub as a movie poster.

  feature-branch <username>            make a poster from public activity
  feature-branch --sample <name>       use an included, invented account (no network)
  feature-branch --web                 open the maker on this computer

  --out <file>       .png or .svg (default: <username>-2026.png)
  --take <number>    another title for the same year (0, 1, 2)
  --art <painter>    house (default, free, offline), gemini (your key), fake (for tests)

  GITHUB_TOKEN       optional: raises GitHub's limits
  GEMINI_API_KEY     needed for --art gemini; each poster is one paid image on your Google account`;

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function main() {
  const { values, positionals } = readArgs();
  if (values.help) return console.log(HELP);
  if (values.web) return (await import('./serve.js')).serve();

  const samples = readdirSync(new URL('samples/', site)).map((f) => f.replace('.json', ''));
  if (values.sample !== undefined && !samples.includes(values.sample)) throw new Error(`There is no sample by that name. The samples are: ${samples.join(', ')}.`);
  if (values.sample === undefined ? positionals.length !== 1 : positionals.length) throw new Error(HELP);
  const take = Number(values.take);
  if (!Number.isInteger(take) || take < 0) throw new Error('--take needs a whole number, such as 1.');
  if (values.out !== undefined && !/\.(png|svg)$/i.test(values.out)) throw new Error('--out needs a name that ends in .png or .svg.');
  const folder = dirname(values.out ?? '.');
  try {
    accessSync(folder, constants.W_OK);
  } catch {
    throw new Error(`Cannot save there: the folder ${folder} does not exist or is not writable.`);
  }
  const paint = painter(values.art);

  const year = values.sample
    ? JSON.parse(readFileSync(new URL(`samples/${values.sample}.json`, site)))
    : await collect(positionals[0], {
        token: process.env.GITHUB_TOKEN,
        onPage: (page, pages) => console.error(`Reading commits, page ${page}${pages > 1 ? ` of ${pages}` : ''}`),
        onWait: (seconds) => console.error(`GitHub asked us to wait ${seconds} seconds. Waiting.`),
      });

  const fonts = await loadFonts(async (path) => new Uint8Array(readFileSync(new URL(path, site))).buffer);
  const poster = await makePoster(year, { fonts, paint, take });
  const out = values.out ?? `${year.login}-2026.png`;
  writeFileSync(out, out.toLowerCase().endsWith('.svg') ? poster.svg : await png(poster.svg));
  console.log(`${poster.title.join(' ')}\n${poster.tagline}\nSaved ${out}`);
}

function readArgs() {
  try {
    return parseArgs({ allowPositionals: true, options: { sample: { type: 'string' }, out: { type: 'string' }, take: { type: 'string', default: '0' }, art: { type: 'string', default: 'house' }, web: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  } catch {
    throw new Error(HELP);
  }
}

function painter(name) {
  if (name === 'house') return undefined;
  if (name === 'fake') return fake;
  if (name !== 'gemini') throw new Error('The painter is house, gemini or fake.');
  if (!process.env.GEMINI_API_KEY) throw new Error('Set GEMINI_API_KEY to your own Google Gemini key to use this painter.');
  return gemini({ key: process.env.GEMINI_API_KEY });
}

async function png(svg) {
  const { Resvg } = await import('@resvg/resvg-js');
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1600 }, font: { loadSystemFonts: false } }).render().asPng();
}
