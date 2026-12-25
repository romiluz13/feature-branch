import { collect } from './lib/collect.js';
import { gemini } from './lib/paint.js';
import { makePoster } from './lib/poster.js';
import { loadFonts } from './lib/type.js';

const $ = (id) => document.getElementById(id);
const read = async (path) => {
  const res = await fetch(path);
  if (!res.ok) throw new Error('Part of this page did not load. Reload and try again.');
  return res;
};
let fonts;
const getFonts = () => (fonts ??= loadFonts(async (path) => (await read(path)).arrayBuffer()).catch((e) => { fonts = null; throw e; }));

let year = null, take = 0, picture = null, current = null, busy = false;

function say(text, kind = 'info') {
  $('status').textContent = text;
  $('status').dataset.kind = kind;
}

// One job at a time; every control that could start another is off until it ends.
async function job(work) {
  if (busy) return;
  busy = true;
  const controls = [...document.querySelectorAll('button')];
  controls.forEach((b) => { b.disabled = true; });
  try {
    await work();
  } catch (error) {
    say(error.message, 'error');
  } finally {
    busy = false;
    controls.forEach((b) => { b.disabled = false; });
  }
}

async function toPng(svg) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 1600, height: 2400 });
    canvas.getContext('2d').drawImage(image, 0, 0, 1600, 2400);
    return await new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('This browser could not draw the poster.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function show(next) {
  const poster = await makePoster(next.year, { fonts: await getFonts(), take: next.take, paint: next.picture ? async () => next.picture : undefined });
  const blob = await toPng(poster.svg);
  if (current) URL.revokeObjectURL(current.url);
  ({ year, take, picture } = next);
  current = { poster, blob, url: URL.createObjectURL(blob) };
  const img = $('poster');
  img.src = current.url;
  img.alt = `${poster.title.join(' ')}, starring ${poster.star}. ${poster.tagline}`;
  img.classList.remove('arrive');
  void img.offsetWidth;
  img.classList.add('arrive');
  document.body.dataset.room = poster.genre;
  $('caption').textContent = `${year.invented ? 'An invented account. Yours will look different.' : `Made from public activity on github.com/${year.login}.${year.since || year.ownOnly ? ` ${poster.span}.` : ''}`} ${poster.legend}`;
  $('retitle').hidden = poster.takes < 2;
  $('actions').hidden = false;
  document.querySelectorAll('#strip button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sample === year.login)));
}

$('maker').addEventListener('submit', (event) => {
  event.preventDefault();
  job(async () => {
    say('Looking up the account.');
    const found = await collect($('login').value, {
      token: $('token').value.trim() || undefined,
      onPage: (page, pages) => say(pages > 1 ? `Reading commits, page ${page} of ${pages}.` : 'Reading commits.'),
      onWait: (seconds) => say(`GitHub asked us to wait ${seconds} seconds. Keep this tab open.`),
    });
    await show({ year: found, take: 0, picture: null });
    say('Your poster is ready.');
    if (matchMedia('(max-width: 56rem)').matches) $('poster').scrollIntoView({ block: 'start' });
  });
});

$('retitle').addEventListener('click', () => job(() => show({ year, take: take + 1, picture })));

$('save').addEventListener('click', () => {
  const link = Object.assign(document.createElement('a'), { href: current.url, download: `${year.login}-2026.png` });
  link.click();
});

$('copy').addEventListener('click', async () => {
  const { title, tagline, legend, span } = current.poster;
  try {
    await navigator.clipboard.writeText(`My 2026 on GitHub was a movie: “${title.join(' ')}”. ${tagline} ${legend}${year.since || year.ownOnly ? ` ${span}.` : ''}`.trim() + '\nhttps://romiluz13.github.io/feature-branch/');
    $('copy').textContent = 'Copied';
  } catch {
    $('copy').textContent = 'Copying is blocked here';
  }
  setTimeout(() => { $('copy').textContent = 'Copy a caption'; }, 2000);
});

$('paint').addEventListener('click', () => job(async () => {
  const caption = $('caption');
  try {
    const paint = gemini({ key: $('key').value.trim() });
    caption.textContent = 'Google is painting. This can take a minute.';
    await show({ year, take, picture: await paint(current.poster.prompt) });
  } catch (error) {
    caption.textContent = error.message;
  }
}));

document.querySelectorAll('#strip button').forEach((button) => button.addEventListener('click', () => job(async () => {
  say('Free, no sign-in. It reads public activity only.');
  await show({ year: await (await read(`samples/${button.dataset.sample}.json`)).json(), take: 0, picture: null });
  document.querySelector('.stage').scrollIntoView();
})));
