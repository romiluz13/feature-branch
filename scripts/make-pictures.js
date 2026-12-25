// Draws the README pictures and the page's share image from the sample posters. macOS only, like render-samples.js.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { facts } from '../site/lib/facts.js';
import { lettering, loadFonts } from '../site/lib/type.js';

const root = new URL('../', import.meta.url);
const fonts = await loadFonts(async (path) => new Uint8Array(readFileSync(new URL(`site/${path}`, root))).buffer);
const poster = (login, x, y, w, extra = '') => `<g ${extra}><rect x="${x + 6}" y="${y + 10}" width="${w}" height="${w * 1.5}" fill="#000" opacity=".35"/><image href="data:image/jpeg;base64,${readFileSync(new URL(`site/posters/${login}.jpg`, root)).toString('base64')}" x="${x}" y="${y}" width="${w}" height="${w * 1.5}"/></g>`;
const say = (text, x, y, size, fill = '#f3e6cb', font = 'league-gothic', anchor = 'start') => lettering(fonts[font], text, { x, y, size, fill, anchor, tracking: 0.02 });

function save(path, width, height, body) {
  const png = fileURLToPath(new URL(path.replace('.jpg', '.png'), root));
  writeFileSync(png, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#0f1c26"/>${body}</svg>`).render().asPng());
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', png, '--out', fileURLToPath(new URL(path, root))], { stdio: 'ignore' });
  rmSync(png);
}

const wall = ['walt--ferrous', 'juno--perigee', 'ines--nightjar', 'june--tidewater', 'dot--saturday'];
save('docs/wall.jpg', 2000, 642, wall.map((login, i) => poster(login, 44 + i * 387, 48, 364)).join(''));

save('site/share.jpg', 1200, 630, [
  poster('june--tidewater', 560, 60, 340, 'transform="rotate(-5 730 315)"'), poster('juno--perigee', 850, 60, 340, 'transform="rotate(5 1020 315)"'), poster('ines--nightjar', 690, 40, 366),
  say('YOUR 2026', 60, 230, 128, '#ffe0a0'), say('ON GITHUB', 60, 350, 128, '#ffe0a0'), say('WAS A MOVIE', 60, 470, 128, '#ffe0a0'),
  say('Every lit window is one commit.', 62, 540, 36),
].join(''));

// Each note points at the thing it explains, and its number is counted from the sample here, not typed in.
const year = JSON.parse(readFileSync(new URL('site/samples/ines--nightjar.json', root)));
const f = facts(year), W = 800, X = 600, at = (px, py) => [X + px * W / 1000, 50 + py * W / 1000];
const notes = [
  ['left', 230, [48, 205], ['THE TITLE IS A TIMESTAMP', 'The latest-night commit of the year', 'landed at 4:57.']],
  ['left', 610, [130, 660], ['THE SKYLINE IS THE CALENDAR', 'Every tower is one week.', 'A tall one was a busy week.']],
  ['left', 1130, [92, 1330], ['THE CREDITS ARE COUNTED', 'Commits, days, repositories,', 'pull requests, longest streak.']],
  ['right', 330, [792, 308], ['THE TAGLINE HAS AN ALIBI', 'The date, the weekday and the', 'repository of that commit.']],
  ['right', 700, [880, 560], ['EVERY LIT WINDOW IS A COMMIT', `${f.commits} commits, ${f.commits} windows.`, 'A test counts them.']],
  ['right', 1130, [866, 1374], ['EVEN THE CATCHPHRASE', 'Of all the classic commit messages,', '"wip" was typed most.']],
];
save('docs/how-to-read-it.jpg', 2000, 1300, poster('ines--nightjar', X, 50, W) + notes.map(([side, y, target, [head, ...lines]]) => {
  const x = side === 'left' ? 60 : 1470, [tx, ty] = at(...target), from = side === 'left' ? 540 : 1450;
  return `${say(head, x, y, 50, '#ffe0a0')}${lines.map((l, i) => say(l, x, y + 52 + i * 42, 36)).join('')}<path d="M${from} ${y - 16}L${tx} ${ty}" stroke="#ffe0a0" stroke-width="3" fill="none"/><circle cx="${tx}" cy="${ty}" r="9" fill="#ffe0a0"/>`;
}).join(''));
