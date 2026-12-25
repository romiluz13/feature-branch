const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const num = (x) => x.toLocaleString('en-US');
const some = (x, one, many = `${one}s`) => `${num(x)} ${x === 1 ? one : many}`;
export const date = (day) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
const short = (repo) => {
  const name = repo.split('/').at(-1);
  return name.length > 24 ? `${name.slice(0, 22)}...` : name;
};
const share = (part, whole) => part / Math.max(1, whole);
const percent = (part, whole) => `${Math.round(share(part, whole) * 100)}%`;
const next = (day) => new Date(Date.parse(day) + 86400e3).toISOString().slice(0, 10);
const weekday = (day) => WEEKDAYS[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7];

// First match wins. A share means little on a handful of commits, so small years are settled first.
const GENRES = [
  ['arthouse', (f) => f.commits <= 30],
  ['noir', (f) => f.nightCommits !== null && share(f.nightCommits, f.commits) >= 0.2],
  ['western', (f) => share(f.repos[0].commits, f.commits) >= 0.6],
  ['disaster', (f) => !f.since && !f.ownOnly && share(f.peakMonth.commits, f.commits) >= 0.35],
  ['space', (f) => f.streak.days >= 14],
  ['road', (f) => share(f.weekendCommits, f.commits) >= 0.35],
  ['heist', (f) => f.repos.length >= 10],
  ['noir', (f) => share(f.nightCommits ?? 0, f.commits) >= 0.08],
  ['road', (f) => share(f.weekendCommits, f.commits) >= 0.2],
  ['heist', (f) => f.repos.length >= 3],
  ['western', () => true],
];

const TITLES = {
  noir: (f) => {
    const { latest } = f;
    return [
      latest && { title: ['The', latest.time, 'Commit'], tagline: `${weekday(latest.day)}, ${date(latest.day)}. ${short(latest.repo)}. It could have waited.` },
      { title: ['Committed', 'After Dark'], tagline: `${some(f.nightCommits, 'commit')} between midnight and five.` },
      f.noonCommits === 0 && { title: ['Nothing', 'Happens', 'at Noon'], tagline: `${some(f.commits, 'commit')}. None of them at lunch.` },
    ];
  },
  western: (f) => {
    const [top, ...others] = f.repos, rest = f.commits - top.commits;
    return [
      share(top.commits, f.commits) >= 0.6 && { title: ['One', 'Repo', 'Town'], tagline: `${num(top.commits)} of ${some(f.commits, 'commit')} in ${short(top.name)}.` },
      others.length >= 2 && share(top.commits, f.commits) > 0.5 && { title: ['There', 'Were Other', 'Repos'], tagline: `${num(others.length)} of them. They got ${some(rest, 'commit')}.` },
      { title: [short(top.name), 'or Nothing'], tagline: rest ? `${num(top.commits)} of ${some(f.commits, 'commit')} never left.` : `${some(f.commits, 'commit')}, all in one repository.` },
    ];
  },
  disaster: (f) => {
    const { index, commits } = f.peakMonth, month = MONTHS[index];
    return [
      { title: [month, 'Was', 'Load-Bearing'], tagline: `Take it out and ${percent(commits, f.commits)} of the year falls down.` },
      index > 0 && f.months.slice(0, index).every((m) => m < commits / 3) && { title: ['It Was', 'Quiet Until', month], tagline: `Then ${some(commits, 'commit')}.` },
      { title: ['All Hands', 'on', month], tagline: `${some(commits, 'commit')} in one month. ${num(f.commits)} in all.` },
    ];
  },
  space: (f) => {
    const { days, from, to } = f.streak, back = next(to);
    return [
      { title: [`Day\u00a0${days},`, 'Still\u00a0Green'], tagline: `${date(from)} to ${date(to)}. A commit every day.` },
      { title: [`${days}\u00a0Days`, 'Without', 'Touching\u00a0Down'], tagline: `${date(from)} to ${date(to)}. A commit every day.` },
      back < f.through && !f.ownOnly && { title: ['Re-entry', 'Was a', weekday(back)], tagline: `After ${days} straight days, one without a public commit.` },
    ];
  },
  road: (f) => [
    { title: ['The Long', 'Way to', 'Monday'], tagline: `${some(f.weekendCommits, 'commit')} on Saturdays and Sundays.` },
    f.saturdayWins && { title: ['Saturday', 'Is a', 'Workday'], tagline: `${some(f.peakWeekday.commits, 'commit')} on Saturdays. The busiest day of the week.` },
    f.weekendRepo && { title: ['Out of Office,', 'Into', short(f.weekendRepo)], tagline: `${some(f.weekendCommits, 'weekend commit')}. ${num(f.commits)} in all.` },
  ],
  heist: (f) => {
    const single = f.repos.find((r) => r.commits === 1);
    return [
      { title: ['The', `${f.repos.length}\u00a0Repo`, 'Job'], tagline: `In and out. ${some(f.repos.length, 'time')}.` },
      { title: ['Everyone', 'Gets a', 'Commit'], tagline: `${some(f.repos.length, 'repository', 'repositories')}. One suspect.` },
      single && { title: ['Nobody', 'Suspected', short(single.name)], tagline: `${some(f.repos.length, 'repository', 'repositories')}. This one took a single commit.` },
    ];
  },
  arthouse: (f) => {
    if (!f.commits) return [{ title: ['Shot Entirely', 'in\u00a0Private'], tagline: 'No public commits to show, which is not the same as none.' }];
    const { index, commits } = f.peakMonth;
    return [
      { title: [`${some(f.commits, 'Commit')},`.replace(' ', '\u00a0'), 'Unhurried'], tagline: `A film in ${some(f.commits, 'part')}.` },
      share(commits, f.commits) > 0.5 && { title: [`${MONTHS[index]},`, 'Mostly'], tagline: `${num(commits)} of ${some(f.commits, 'commit')}. The rest is landscape.` },
      f.repos.length === 1 && { title: [`${short(f.repos[0].name)},`, 'a Small Work'], tagline: `${some(f.commits, 'commit')}. No sequel announced.` },
      { title: ['Mostly', 'Sky'], tagline: `${some(f.activeDays, 'day')} with a commit. The others were lovely too.` },
    ];
  },
};

// `text` in a credit is printed as given; `role` is the small lettering beside it.
export function script(f, { take = 0 } = {}) {
  const genre = GENRES.find(([, fits]) => fits(f))[0];
  const titles = TITLES[genre](f).filter(Boolean);
  const { title, tagline } = titles[((take % titles.length) + titles.length) % titles.length];
  const scoped = f.ownOnly ? `${tagline} Own repositories only.` : tagline;
  const star = f.name?.trim() || f.login;
  const cast = f.repos.slice(0, 4).map((r) => short(r.name));
  const credit = (role, text) => ({ role, text });
  const scope = f.since ? ` in ${f.year}` : '';
  const credits = [
    [
      credit('starring', star),
      cast[0] && credit('and', cast[0]),
      ...cast.slice(1).map((name, i) => credit(i ? '' : 'with', name)),
    ],
    [
      f.language && credit('written in', f.language),
      f.commits > 0 && credit('', f.ownOnly ? `${some(f.commits, 'commit')} in own repositories` : some(f.commits, 'public commit')),
      f.activeDays > 0 && credit('filmed on', some(f.activeDays, 'day')),
      f.repos.length > 1 && credit('on location in', some(f.repos.length, 'repository', 'repositories')),
      !f.ownOnly && f.prsOpened > 0 && credit('', `${some(f.prsOpened, 'pull request')} opened${scope}`),
      !f.ownOnly && f.prsMerged > 0 && credit('', `${some(f.prsMerged, 'pull request')} merged${scope}`),
      f.streak?.days > 2 && credit('longest take', some(f.streak.days, 'day')),
      f.latest && credit('last seen at', f.latest.time),
      f.catchphrase && credit('catchphrase', `“${f.catchphrase.text}” ${some(f.catchphrase.times, 'time')}`),
    ],
  ].map((group) => group.filter(Boolean));

  const span = f.since ? `Since ${date(f.since)}, through ${date(f.through)} ${f.year}` : f.over ? `The whole of ${f.year}` : `${f.year}, through ${date(f.through)}`;

  return {
    genre, takes: titles.length, title: title.map((l) => l.replaceAll('\u00a0', ' ')), words: title.join(' ').split(' '), tagline: scoped, star, credits,
    span: f.ownOnly ? `Own repositories. ${span}` : span,
    address: `github.com/${f.login}`,
  };
}
