// Writes the invented sample accounts. Double hyphens keep the logins impossible on GitHub, so no real person is shown.
import { writeFileSync } from 'node:fs';

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, weights) => {
  let left = r() * weights.reduce((a, b) => a + b, 0);
  return weights.findIndex((w) => (left -= w) <= 0);
};
const flat = (n, v = 1) => Array(n).fill(v);
const evening = [0, 0, 0, 0, 0, 0, 1, 3, 6, 9, 10, 9, 6, 8, 10, 10, 8, 6, 4, 4, 5, 5, 0, 0];

const casts = [
  { login: 'ines--nightjar', says: 'wip', name: 'Ines Nightjar', seed: 11, commits: 612, hours: [9, 10, 12, 7, 3, 1, 0, 0, 0, 1, 2, 2, 1, 2, 2, 2, 1, 1, 1, 2, 3, 5, 7, 9], days: [5, 5, 6, 7, 6, 3, 4], months: [6, 5, 9, 4, 3, 7, 8, 4, 6, 9, 11, 7], prs: [48, 41], repos: [['lamplighter', 'Rust', 9], ['fog-of-merge', 'Rust', 4], ['tiny-alibi', 'TypeScript', 3], ['wet-asphalt', 'Shell', 1]] },
  { login: 'walt--ferrous', says: 'fix', name: 'Walt Ferrous', seed: 23, commits: 431, hours: evening, days: [6, 7, 7, 6, 5, 2, 1], months: [4, 6, 8, 9, 7, 3, 2, 5, 7, 8, 5, 3], prs: [9, 9], repos: [['tumbleweed', 'Go', 40], ['spurs', 'Go', 2], ['saloon-doors', 'HTML', 1]] },
  { login: 'june--tidewater', says: 'fix build', name: 'June Tidewater', seed: 37, commits: 503, hours: evening, days: [6, 7, 7, 7, 6, 2, 2], months: [2, 2, 3, 3, 3, 4, 4, 6, 9, 40, 6, 2], prs: [63, 57], repos: [['breakwater', 'Python', 7], ['bilge', 'Python', 5], ['high-tide', 'TypeScript', 4], ['dinghy', 'C', 2], ['foghorn', 'Python', 2]] },
  { login: 'juno--perigee', says: 'tweaks', name: 'Juno Perigee', seed: 41, commits: 874, hours: evening, days: flat(7), months: [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7], every: [60, 203], prs: [121, 112], repos: [['slow-orbit', 'C++', 6], ['ground-control-tapes', 'Python', 5], ['heatshield', 'C++', 4], ['small-step', 'Zig', 3], ['telemetry-tea', 'Python', 2]] },
  { login: 'dot--saturday', says: 'oops', name: 'Dot Saturday', seed: 53, commits: 286, hours: evening, days: [1, 1, 1, 1, 2, 11, 10], months: [3, 3, 5, 7, 9, 9, 10, 9, 6, 4, 3, 3], prs: [22, 17], repos: [['glovebox', 'Swift', 6], ['rest-stop', 'Swift', 5], ['mixtape', 'JavaScript', 4], ['wrong-exit', 'JavaScript', 2]] },
  { login: 'basil--threadgold', says: 'final', name: 'Basil Threadgold', seed: 67, commits: 397, hours: evening, days: [6, 7, 7, 7, 6, 2, 2], months: flat(12, 5), prs: [88, 71], repos: ['crowbar', 'getaway-van', 'inside-job', 'velvet-rope', 'lookout', 'laser-grid', 'fake-moustache', 'blueprints', 'vault-door', 'alarm-code', 'swiss-watch', 'safehouse', 'double-cross', 'loot-table', 'air-duct', 'third-key', 'decoy', 'quiet-shoes', 'one-last-fix'].map((n, i) => [n, ['Ruby', 'JavaScript', 'Go'][i % 3], 5 + (i % 4)]) },
  { login: 'wren--little', says: 'typo', name: 'Wren Little', seed: 71, commits: 23, hours: evening, days: [3, 2, 4, 2, 3, 3, 3], months: [1, 0, 2, 1, 0, 3, 0, 2, 1, 2, 4, 1], prs: [2, 2], repos: [['bird-notes', 'Python', 5], ['kettle', 'Shell', 1]] },
];

const end = Date.UTC(2026, 11, 20);
for (const c of casts) {
  const r = random(c.seed);
  const dates = [];
  if (c.every) for (let d = c.every[0]; d < c.every[1]; d++) dates.push(Date.UTC(2026, 0, 1 + d));
  while (dates.length < c.commits) {
    const month = pick(r, c.months);
    const t = Date.UTC(2026, month, 1 + Math.floor(r() * new Date(Date.UTC(2026, month + 1, 0)).getUTCDate()));
    const weekday = (new Date(t).getUTCDay() + 6) % 7;
    if (t <= end && r() * Math.max(...c.days) < c.days[weekday]) dates.push(t);
  }
  const two = (n) => String(Math.floor(n)).padStart(2, '0');
  const commits = dates.map((t) => ({
    at: `${new Date(t).toISOString().slice(0, 10)}T${two(pick(r, c.hours))}:${two(r() * 60)}:${two(r() * 60)}.000+02:00`,
    repo: `${c.login}/${c.repos[pick(r, c.repos.map((x) => x[2]))][0]}`,
    ...(r() < 0.13 && { said: c.says }),
  })).sort((a, b) => (a.at < b.at ? -1 : 1));
  writeFileSync(new URL(`../site/samples/${c.login}.json`, import.meta.url), JSON.stringify({
    invented: true, login: c.login, name: c.name, year: 2026, since: null, through: '2026-12-20',
    prsOpened: c.prs[0], prsMerged: c.prs[1], commits,
    repos: c.repos.map(([name, language]) => ({ name: `${c.login}/${name}`, language })),
  }));
}
