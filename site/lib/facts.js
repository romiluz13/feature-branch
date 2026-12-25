const DAY = 86400e3;
const SLICES = 52;

const tally = (list, key) => {
  const out = new Map();
  for (const x of list) out.set(key(x), (out.get(key(x)) ?? 0) + 1);
  return [...out].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
};
const peak = (counts) => {
  const commits = Math.max(...counts);
  return commits > 0 ? { index: counts.indexOf(commits), commits } : null;
};
export const weekdayOf = (day) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

// Hours and dates come from the text of the timestamp, so they stay in the zone the author worked in.
export function facts(year) {
  const { commits } = year;
  const day = (c) => c.at.slice(0, 10);
  const hour = (c) => Number(c.at.slice(11, 13));
  const clock = (c) => c.at.slice(11, 19);

  const start = Date.parse(year.since ?? `${year.year}-01-01`);
  const span = year.since ? (Date.parse(year.through) - start) / DAY + 1 : SLICES * 7;
  const slice = (c) => Math.max(0, Math.min(SLICES - 1, Math.floor((((Date.parse(day(c)) - start) / DAY + hour(c) / 24) / span) * SLICES)));

  const months = Array(12).fill(0), weekdays = Array(7).fill(0), shape = Array(SLICES).fill(0);
  for (const c of commits) {
    months[Number(c.at.slice(5, 7)) - 1]++;
    weekdays[weekdayOf(day(c))]++;
    shape[slice(c)]++;
  }

  const days = [...new Set(commits.map(day))].sort();
  let streak = null, from = null;
  days.forEach((d, i) => {
    if (!i || Date.parse(d) - Date.parse(days[i - 1]) !== DAY) from = d;
    const length = (Date.parse(d) - Date.parse(from)) / DAY + 1;
    if (length > (streak?.days ?? 0)) streak = { days: length, from, to: d };
  });

  const repos = tally(commits, (c) => c.repo).map(([name, commits]) => ({ name, commits }));
  const languageOf = new Map(year.repos.map((r) => [r.name, r.language]));
  const phrase = tally(commits.filter((c) => c.said), (c) => c.said)[0];

  const zoned = commits.filter((c) => !c.at.endsWith('Z')).length * 2 > commits.length;
  const local = commits.filter((c) => !c.at.endsWith('Z'));
  const night = local.filter((c) => hour(c) < 5);
  const last = night.reduce((a, c) => (!a || clock(c) >= clock(a) ? c : a), null);

  return {
    login: year.login, name: year.name, year: year.year, since: year.since, ownOnly: Boolean(year.ownOnly), over: Boolean(year.over), through: year.through,
    commits: commits.length, prsOpened: year.prsOpened, prsMerged: year.prsMerged,
    language: languageOf.get(repos[0]?.name) ?? null,
    repos, days, activeDays: days.length, streak, months, weekdays, shape,
    peakMonth: peak(months), peakWeekday: peak(weekdays),
    weekendCommits: weekdays[5] + weekdays[6],
    weekendRepo: tally(commits.filter((c) => weekdayOf(day(c)) > 4), (c) => c.repo)[0]?.[0] ?? null,
    saturdayWins: weekdays.every((n, i) => i === 5 || n < weekdays[5]),
    nightCommits: zoned ? night.length : null,
    noonCommits: local.length === commits.length ? local.filter((c) => hour(c) === 12).length : null,
    latest: zoned && last ? { time: clock(last).slice(1, 5), day: day(last), repo: last.repo } : null,
    catchphrase: phrase && phrase[1] >= 3 ? { text: phrase[0], times: phrase[1] } : null,
  };
}
