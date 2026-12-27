import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { makePoster } from '../site/lib/poster.js';
import { loadFonts } from '../site/lib/type.js';
import { random } from '../site/lib/scenes.js';
import { fake } from '../site/lib/paint.js';

const site = new URL('../site/', import.meta.url);
const fonts = await loadFonts(async (p) => new Uint8Array(readFileSync(new URL(p, site))).buffer);
const samples = readdirSync(new URL('samples/', site)).map((f) => JSON.parse(readFileSync(new URL(`samples/${f}`, site))));
const lettered = (svg) => [...svg.matchAll(/data-text="([^"]*)"/g)].map((m) => m[1].replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>'));

// Where a piece of the drawing really lands on the sheet, as the renderer sees it.
const box = (drawing) => new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500">${drawing}</svg>`, { font: { loadSystemFonts: false } }).getBBox();
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Counts the raw commits again, by different means than the product, and lists every sentence with a number that would be true.
function truths(y) {
  const c = y.commits, n = c.length, set = new Set();
  const add = (...texts) => texts.forEach((t) => set.add(t.toLowerCase()));
  const c1 = (k, one, many = one + 's') => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`;
  const dates = c.map((x) => x.at.split('T')[0]);
  const unique = dates.filter((d, i) => dates.indexOf(d) === i).sort();
  const say = (d) => `${+d.split('-')[2]} ${MONTHS[+d.split('-')[1] - 1]}`;
  const weekday = (d) => WEEK[new Date(d + 'T12:00:00Z').getUTCDay()];
  const addDays = (d, k) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };

  let run = [];
  for (const d of unique) { const r = [d]; while (unique.includes(addDays(r.at(-1), 1))) r.push(addDays(r.at(-1), 1)); if (r.length > run.length) run = r; }
  add(c1(run.length, 'day'), `day ${run.length},`, `day ${run.length}, still green`, `${run.length} days`, `${run.length} days without`, `${say(run[0])} to ${say(run.at(-1))}. a commit every day.`, `after ${run.length} straight days, one without a public commit.`);

  const perRepo = {};
  for (const x of c) perRepo[x.repo.split('/')[1]] = (perRepo[x.repo.split('/')[1]] ?? 0) + 1;
  const repos = Object.keys(perRepo).length, [topName, top] = Object.entries(perRepo).sort((a, b) => b[1] - a[1])[0];
  add(c1(n, 'public commit'), c1(unique.length, 'day'), c1(repos, 'repository', 'repositories'), `${y.prsOpened} pull requests opened`, `${y.prsMerged} pull requests merged`);
  add(`${top} of ${n} commits in ${topName}.`, `${repos - 1} of them. they got ${n - top} commits.`, `${top} of ${n} commits never left.`);
  add(`${repos} repo`, `the ${repos} repo`, `the ${repos} repo job`, `${repos} repo job`, `in and out. ${repos} times.`, `${repos} repositories. one suspect.`);
  if (repos === 1) add(`${n} commits, all in one repository.`);
  if (Object.values(perRepo).includes(1)) add(`${repos} repositories. this one took a single commit.`);

  const night = c.filter((x) => +x.at.split('T')[1].split(':')[0] <= 4).sort((a, b) => a.at.split('T')[1].localeCompare(b.at.split('T')[1]));
  add(`${night.length} commits between midnight and five.`);
  if (!c.some((x) => x.at.includes('T12:'))) add(`${n} commits. none of them at lunch.`);
  if (night.length) {
    const last = night.at(-1), clock = last.at.split('T')[1].slice(1, 5);
    add(clock, `the ${clock}`, `the ${clock} commit`, `${clock} commit`, `${weekday(dates[c.indexOf(last)])}, ${say(last.at.split('T')[0])}. ${last.repo.split('/')[1]}. it could have waited.`);
  }
  const inMonth = MONTHS.map((_, m) => dates.filter((d) => +d.split('-')[1] === m + 1).length), most = Math.max(...inMonth);
  add(`take it out and ${((most / n) * 100).toFixed(0)}% of the year falls down.`, `then ${most} commits.`, `${most} commits in one month. ${n} in all.`, `${most} of ${n} commits. the rest is landscape.`);
  const on = (...w) => dates.filter((d) => w.includes(weekday(d))).length;
  add(`${on('saturday', 'sunday')} commits on saturdays and sundays.`, `${on('saturday', 'sunday')} weekend commits. ${n} in all.`);
  if (WEEK.every((w) => w === 'saturday' || on(w) < on('saturday'))) add(`${on('saturday')} commits on saturdays. the busiest day of the week.`);
  add(`${n} commits,`, `${n} commits, unhurried`, `a film in ${n} parts.`, `${unique.length} days with a commit. the others were lovely too.`);
  const said = {};
  for (const x of c) if (x.said) said[x.said] = (said[x.said] ?? 0) + 1;
  for (const [text, times] of Object.entries(said)) if (times === Math.max(...Object.values(said))) add(`“${text}” ${times} times`);
  add(`2026, through ${say(y.through)}`);
  return set;
}

const invent = (seed) => {
  const r = random(seed), pick = (list) => list[Math.floor(r() * list.length)], n = 31 + Math.floor(r() * 260);
  const [nightly, weekendly, spike, repos] = [r(), r(), r() < 0.3 ? 1 + Math.floor(r() * 12) : 0, 1 + Math.floor(r() ** 2 * 24)];
  const commits = [];
  while (commits.length < n) {
    const day = new Date(Date.UTC(2026, spike && r() < 0.6 ? spike - 1 : Math.floor(r() * 12), 1 + Math.floor(r() * 28)));
    if (day > Date.UTC(2026, 11, 20) || ([0, 6].includes(day.getUTCDay()) ? r() > weekendly : r() < weekendly * 0.6)) continue;
    const hour = r() < nightly * 0.4 ? Math.floor(r() * 5) : pick(seed % 2 ? [9, 10, 11, 14, 15] : [9, 11, 12, 13]);
    commits.push({ at: `${day.toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:${String(10 + Math.floor(r() * 50))}:00.000+02:00`, repo: `invented--${seed}/tool-${'abcdefghijklmnopqrstuvwxyz'[Math.floor(r() ** 1.5 * repos)]}` });
  }
  return { login: `invented--${'abcdefghijklmnopqrstuvwxyz'[seed]}`, name: null, year: 2026, since: null, through: '2026-12-20', prsOpened: 20 + seed, prsMerged: 10 + seed, repos: [], commits: commits.sort((a, b) => (a.at < b.at ? -1 : 1)) };
};

for (const y of [...samples, ...Array.from({ length: 24 }, (_, i) => invent(i + 1))]) {
  test(`every number on every take for ${y.login} matches a separate count of the source data`, async () => {
    const allowed = truths(y).add('romiluz13.github.io/feature-branch');
    const { takes } = await makePoster(y, { fonts });
    let numbers = 0;
    for (let take = 0; take < takes; take++) {
      const texts = lettered((await makePoster(y, { fonts, take })).svg).filter((t) => /\d/.test(t));
      numbers += texts.length;
      for (const t of texts) assert.ok(allowed.has(t.toLowerCase()), `not backed by the data: "${t}"`);
    }
    assert.ok(numbers >= takes * 4);
  });
}

test('nothing in the picture or its hidden text is markup from an account', async () => {
  const y = structuredClone(samples[0]);
  y.name = '<script>alert(1)</script>';
  y.login = '"><img src=x onerror=1>';
  y.commits.forEach((c) => { c.repo = 'x/"><image href="http://evil.test/a.png'; });
  const { svg } = await makePoster(y, { fonts });
  assert.doesNotMatch(svg, /<script|<img|<image|href="http/);
});

test('a name the lettering cannot draw falls back to the username', async () => {
  const { star, svg } = await makePoster({ ...samples[0], name: '晓明 🎬' }, { fonts });
  assert.equal(star, samples[0].login);
  assert.ok(lettered(svg).includes(samples[0].login.toUpperCase()));
});

test('a painted picture replaces the house art, and the lettering stays the same', async () => {
  const prompts = [];
  const house = await makePoster(samples[0], { fonts });
  const painted = await makePoster(samples[0], { fonts, paint: (p) => (prompts.push(p), fake()) });
  assert.deepEqual(prompts, [house.prompt]);
  assert.match(painted.svg, /<image href="data:image\/png;base64,/);
  const numbers = (svg) => lettered(svg).filter((t) => /\d/.test(t)).sort();
  assert.deepEqual(numbers(painted.svg), numbers(house.svg));
});

const edges = ({ x, y, width: w, height: h }) => ({ left: x, top: y, right: x + w, bottom: y + h });
const letterBoxes = (svg) => [...svg.matchAll(/data-text="([^"]*)" fill="[^"]*" d="([^"]*)"/g)].map(([, text, d]) => ({ text, ...edges(box(`<path d="${d}"/>`)) }));
const touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('the bottom lines never overlap, even with a long date range and username', async () => {
  const y = { ...samples.find((s) => s.login.startsWith('dot')), since: '2026-01-02', ownOnly: true, login: 'a'.repeat(39) };
  const [legend, span, account, mark] = letterBoxes((await makePoster(y, { fonts })).svg).slice(-4);
  assert.match(span.text, /^Own repositories/);
  assert.deepEqual([account.text.slice(0, 11), mark.text.slice(0, 4)], ['github.com/', 'romi']);
  const lines = [legend, span, account, mark];
  for (const [i, a] of lines.entries()) {
    assert.ok(a.left >= 0 && a.right <= 1000 && a.bottom <= 1500, `off the sheet: ${a.text}`);
    for (const b of lines.slice(i + 1)) assert.ok(!touch(a, b), `${a.text} touches ${b.text}`);
  }
});

test('a poster says where to make one', async () => {
  assert.ok(lettered((await makePoster(samples[0], { fonts })).svg).includes('romiluz13.github.io/feature-branch'));
});

// A feed shows the sheet about 400 px wide. There, the tall letters of a 14 px typeface are 10 px: less is not comfortably read.
test('the address of the page is readable at feed size', async () => {
  for (const y of samples) {
    const { svg } = await makePoster(y, { fonts });
    const address = letterBoxes(svg).find((line) => line.text === 'romiluz13.github.io/feature-branch');
    const tall = (address.bottom - address.top) * (400 / 1000);
    assert.ok(tall >= 10, `${y.login}: ${tall.toFixed(1)} px tall`);
  }
});

test('the astronaut stays clear of the lettering on every space poster', async () => {
  const juno = samples.find((s) => s.login.startsWith('juno'));
  for (const y of [juno, { ...juno, ownOnly: true }, { ...juno, since: '2026-02-01' }]) {
    const { takes } = await makePoster(y, { fonts });
    for (let take = 0; take < takes; take++) {
      const { svg, genre } = await makePoster(y, { fonts, take });
      assert.equal(genre, 'space');
      const astronaut = edges(box(svg.match(/<g data-astronaut[^>]*>.*?<\/g>/)[0]));
      for (const line of letterBoxes(svg)) assert.ok(!touch(astronaut, line), `over "${line.text}"`);
    }
  }
});

test('extreme accounts still fit on the sheet', async () => {
  const at = (i) => new Date(Date.UTC(2026, 0, 1, 9) + i * 7 * 3600e3).toISOString().replace('Z', '+02:00');
  const base = { login: 'a'.repeat(39), name: null, year: 2026, since: null, through: '2026-12-31', prsOpened: 12345, prsMerged: 11111, repos: [] };
  const cases = [
    { ...base, commits: [] },
    { ...base, commits: [{ at: at(1), repo: 'x/y' }] },
    { ...base, name: 'Maximiliana Featherstonehaugh-Cholmondeley the Third of Somewhere', commits: Array.from({ length: 1000 }, (_, i) => ({ at: at(i), repo: `x/${'long-repository-name-'.repeat(4)}${i % 90}` })) },
    { ...base, since: '2026-11-02', commits: Array.from({ length: 900 }, (_, i) => ({ at: `2026-11-${String(2 + (i % 20)).padStart(2, '0')}T10:00:00.000+02:00`, repo: 'x/y' })) },
  ];
  for (const y of cases) {
    const { svg } = await makePoster(y, { fonts });
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    for (const [, d] of svg.matchAll(/data-text="[^"]*" fill="[^"]*" d="([^"]*)"/g)) {
      const xs = [...d.matchAll(/[ML](-?[\d.]+)/g)].map((m) => Number(m[1]));
      if (xs.length) assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= 1000, `off the sheet: ${Math.min(...xs)}..${Math.max(...xs)}`);
    }
  }
});

test('the noir skyline lights exactly one window per commit', async () => {
  const y = samples.find((s) => s.login.startsWith('ines'));
  const { svg } = await makePoster(y, { fonts });
  assert.equal(svg.match(/data-lit/g).length, 1);
  const lit = [...svg.matchAll(/<path data-lit="" [^>]*d="([^"]*)"/g)].flatMap((m) => m[1].match(/M/g)).length;
  assert.equal(lit, y.commits.length);
});
