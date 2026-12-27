import { facts } from './facts.js';
import { script } from './script.js';
import { artPrompt } from './prompt.js';
import { random, scenes } from './scenes.js';
import { canDraw, capHeight, escape, lettering, setTitle, width } from './type.js';

export const WIDTH = 1000, HEIGHT = 1500;

const LOOKS = {
  noir: { font: 'league-gothic', upper: true, box: { x: 60, y: 128, w: 880, h: 270 }, ink: '#ffe0a0', soft: '#f3e6cb', credits: '#c9d3d2', star: 92 },
  western: { font: 'sancreek', upper: true, justify: true, box: { x: 80, y: 122, w: 840, h: 300 }, ink: '#4a0f14', soft: '#4a0f14', credits: '#f0c98a', name: '#fbe8bd', star: 88 },
  disaster: { font: 'anton', upper: true, justify: true, box: { x: 60, y: 118, w: 880, h: 280 }, ink: '#fbeccb', soft: '#fbeccb', credits: '#bcd6cc', star: 84 },
  space: { font: 'unbounded', upper: true, box: { x: 60, y: 1046, w: 880, h: 160 }, ink: '#fff0d2', soft: '#ffd79a', credits: '#e9c3dc', star: 92, tagline: 1006, leading: 0.4 },
  road: { font: 'shrikhand', upper: false, box: { x: 70, y: 138, w: 860, h: 330 }, ink: '#a32a33', soft: '#5b1f33', credits: '#fbf0d2', star: 90, leading: 0.42, shadow: '#f9b347' },
  heist: { font: 'bowlby-one', upper: true, box: { x: 50, y: 112, w: 900, h: 150 }, ink: '#f3b61f', soft: '#f7ecd0', credits: '#f7ecd0', star: 82 },
  arthouse: { font: 'gloock', upper: false, box: { x: 90, y: 178, w: 640, h: 150 }, ink: '#22343c', soft: '#22343c', credits: '#eef0e6', billing: 44, star: 118, left: true, leading: 0.5 },
};

export async function makePoster(year, { fonts, paint, take = 0 }) {
  const f = facts(year);
  if (f.name && !canDraw(fonts['six-caps'], f.name)) f.name = null;
  const s = script(f, { take });
  const prompt = artPrompt(s.genre, f);
  const picture = paint ? await paint(prompt) : null;
  return { ...s, prompt, ...draw(f, s, fonts, picture) };
}

function draw(f, s, fonts, picture) {
  const look = LOOKS[s.genre];
  const scene = scenes[s.genre](f, random(f.shape.reduce((h, v, i) => (Math.imul(h, 31) + v * (i + 7)) | 0, 17)));
  const art = picture
    ? `<image href="data:${picture.mime};base64,${picture.base64}" width="${WIDTH}" height="${HEIGHT}" preserveAspectRatio="xMidYMid slice"/><rect width="1000" height="560" fill="url(#top)"/><rect y="900" width="1000" height="600" fill="url(#bottom)"/>`
    : scene.art;
  const ink = picture ? { ink: '#fff1d6', soft: '#fff1d6', credits: '#e8e0d2' } : look;
  const { font: face, box, left } = look;
  const font = fonts[face], text = fonts['league-gothic'], x = left ? box.x : WIDTH / 2, anchor = left ? 'start' : 'middle';

  const star = s.star.toUpperCase(), starSize = Math.min(62, 62 * (820 / width(fonts['six-caps'], star, 62, 0.09)));
  const out = [lettering(fonts['six-caps'], star, { x, y: look.star, size: starSize, fill: ink.name ?? ink.soft, anchor, tracking: 0.09 })];
  const words = s.words.map((w) => (look.upper ? w.toUpperCase() : w).replaceAll('\u00a0', ' '));
  const title = setTitle(font, words, box, { justify: look.justify, leading: look.leading });
  for (const l of title.lines) {
    const at = { x, y: l.y, size: l.size, anchor };
    if (look.shadow && !picture) out.push(lettering(font, l.text, { ...at, x: x + 7, y: l.y + 7, fill: look.shadow }).replace('data-text', 'data-shadow'));
    out.push(lettering(font, l.text, { ...at, fill: ink.ink }));
  }
  const tag = Math.min(38, 38 * (880 / width(text, s.tagline, 38, 0.02)));
  out.push(lettering(text, s.tagline, { x, y: look.tagline ?? box.y + title.height + (look.leading > 0.35 ? 74 : 56), size: tag, fill: ink.soft, anchor, tracking: 0.02 }));

  if (scene.labels && !picture) {
    for (const l of scene.labels.items) {
      const size = Math.min(23, 23 * (l.width / width(text, l.text, 23, 0.02)));
      out.push(lettering(text, l.text, { x: l.x, y: l.y, size, fill: l.dark ? '#0f1b2b' : scene.labels.color, anchor: 'middle', tracking: 0.02 }));
    }
  }
  out.push(billing(s.credits, fonts['six-caps'], ink.credits, look.billing));

  // The line that explains the art is the reason to look twice, so it is set larger than the date and account.
  if (!picture) out.push(lettering(text, scene.legend, { x: 500, y: 1424, size: Math.min(28, 28 * (880 / width(text, scene.legend, 28, 0.03))), fill: ink.credits, anchor: 'middle', tracking: 0.03 }));
  const wide = (t) => width(text, t, 18, 0.03);
  const foot = { y: 1451, size: Math.min(18, 18 * (840 / (wide(s.span) + wide(s.address)))), fill: ink.credits, tracking: 0.03 };
  out.push(lettering(text, s.span, { ...foot, x: 60 }), lettering(text, s.address, { ...foot, x: 940, anchor: 'end' }));
  // A feed shows the poster a quarter of its size, so the address of this page gets a line of its own, large.
  out.push(lettering(text, 'romiluz13.github.io/feature-branch', { x: 500, y: 1488, size: 36, fill: ink.credits, anchor: 'middle', tracking: 0.03 }));

  const title1 = `${s.title.join(' ')}, starring ${s.star}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="${escape(`${title1}. ${s.tagline}`)}"><title>${escape(title1)}</title>
<defs>${picture ? shades : scene.defs}<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 .9 0 0 -.78"/></filter></defs>
${art}<rect width="${WIDTH}" height="${HEIGHT}" filter="url(#grain)" opacity=".34" style="mix-blend-mode:overlay"/>
${out.join('\n')}</svg>`;
  return { svg, legend: picture ? '' : scene.legend };
}

const shades = '<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070c" stop-opacity=".78"/><stop offset="1" stop-color="#05070c" stop-opacity="0"/></linearGradient><linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070c" stop-opacity="0"/><stop offset=".62" stop-color="#05070c" stop-opacity=".82"/><stop offset="1" stop-color="#05070c" stop-opacity=".94"/></linearGradient>';

// The credit block: tall names with small stacked roles, set in as few centred lines as fit.
function billing(groups, font, fill, largest = 60) {
  const top = 1262, bottom = 1392, measure = 890, cap = capHeight(font), track = 0.045;
  for (let size = largest; ; size -= 1) {
    const small = size * 0.48, gap = size * 0.42;
    const wide = (c) => (c.role ? Math.max(...stack(c.role).map((r) => width(font, r, small, 0.08))) + size * 0.13 : 0) + width(font, c.text.toUpperCase(), size, track);
    const wrap = (group, limit) => {
      const lines = [[]];
      for (const c of group) {
        const used = lines.at(-1).reduce((w, x) => w + wide(x) + gap, 0);
        if (used && used + wide(c) > limit) lines.push([]);
        lines.at(-1).push(c);
      }
      return lines;
    };
    // Narrow the block until it would need another line, so no credit is left alone on the last one.
    const all = groups.flat(), full = wrap(all, measure).length;
    let limit = measure;
    while (limit > 300 && wrap(all, limit - 10).length === full) limit -= 10;
    const lines = wrap(all, limit);
    const pitch = size * cap + size * 0.2;
    const widest = Math.max(0, ...lines.map((l) => l.reduce((w, x) => w + wide(x) + gap, -gap)));
    if ((lines.length * pitch > bottom - top || widest > measure) && size > 18) continue;
    let y = top + (bottom - top - lines.length * pitch) / 2 + size * cap, out = '';
    for (const l of lines) {
      let x = WIDTH / 2 - l.reduce((w, c) => w + wide(c) + gap, -gap) / 2;
      for (const c of l) {
        const start = x;
        if (c.role) {
          const roles = stack(c.role), w = wide(c) - width(font, c.text.toUpperCase(), size, track) - size * 0.13;
          roles.forEach((r, i) => { out += lettering(font, r, { x: x + w, y: roles.length === 1 ? y : y - (1 - i) * size * cap * 0.54, size: small, fill, anchor: 'end', tracking: 0.08 }); });
          x += w + size * 0.13;
        }
        out += lettering(font, c.text.toUpperCase(), { x, y, size, fill, tracking: track });
        x = start + wide(c) + gap;
      }
      y += pitch;
    }
    return `<g>${out}</g>`;
  }
}

const stack = (role) => {
  const words = role.toUpperCase().split(' ');
  return words.length < 2 ? words : [words.slice(0, -1).join(' '), words.at(-1)];
};
