const API = 'https://api.github.com';
const YEAR = 2026;
const SEARCH_CAP = 1000;
const PAGE = 100;
const OWN_ENOUGH = 100;
const PARTIAL = 'GitHub only returned a partial list of commits. A poster from that would carry wrong numbers, so there is none. Trying again in a minute may work.';

export async function collect(login, { fetch = globalThis.fetch, token, now = new Date(), sleep = wait, onWait = () => {}, onPage = () => {} } = {}) {
  login = String(login).trim().replace(/^@/, '');
  if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(login)) throw new Error('A GitHub username has only letters, numbers and hyphens.');

  let waits = 0, searches = 0;
  const get = async (path) => {
    for (;;) {
      let res;
      try {
        res = await fetch(API + path, { headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) } });
      } catch {
        throw new Error('Could not reach GitHub. Check your connection, and the token if you set one.');
      }
      if (res.ok) return res.json();
      if (res.status === 422 && path.includes('%20user%3A')) return { total_count: 0, items: [] };
      if (res.status === 404 || res.status === 422) throw new Error(`There is no GitHub account called ${login}, or its activity is hidden.`);
      if (res.status === 401) throw new Error('GitHub did not accept that token.');
      const limited = res.status === 403 || res.status === 429;
      if (!limited) throw new Error(`GitHub answered with an error (${res.status}). Try again in a minute.`);
      const seconds = secondsToWait(res.headers);
      if (seconds > 90) throw new Error(`GitHub's hourly limit is used up. Try again in ${Math.ceil(seconds / 60)} minutes, or add a GitHub token.`);
      if (++waits > 3) throw new Error('GitHub keeps asking us to slow down. Try again in a few minutes, or add a GitHub token.');
      onWait(seconds);
      await sleep(seconds * 1000);
    }
  };
  // Quick bursts trip a second limit that the headers do not announce, so only the first three searches run back to back.
  // GitHub replays an incomplete answer to the same address for over a minute, so asking again takes a new address.
  const search = async (path) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (++searches > 3 || attempt) await sleep(token ? 2100 : 6500);
      const body = await get(`/search/${path}${attempt ? `&retry=${Math.random().toString(36).slice(2)}` : ''}`);
      if (!body.incomplete_results) return body;
    }
    return null;
  };

  const profile = await get(`/users/${login}`);
  const repos = await get(`/users/${login}/repos?per_page=${PAGE}&sort=pushed`);

  // A token widens search to private repositories, so both searches must say is:public.
  const commitPage = async (scope, page, pages) => {
    onPage(page, pages);
    const query = encodeURIComponent(`author:${login}${scope} is:public author-date:${YEAR - 1}-12-31..${YEAR + 1}-01-01`);
    const body = await search(`commits?q=${query}&sort=author-date&order=desc&per_page=${PAGE}&page=${page}`);
    if (!body) throw new Error(PARTIAL);
    return body;
  };
  // Copies in other people's mirrors can bury a year far past the cap. When most recent work also sits in the
  // person's own repositories, those hold the same commits without the copies.
  const everywhere = await commitPage('', 1, 1);
  let own = null, ownFirst = false;
  if (everywhere.total_count > SEARCH_CAP) {
    own = await commitPage(` user:${login}`, 1, 1);
    const shas = ({ items }) => new Set(items.filter((i) => !(i.parents?.length > 1)).map((i) => i.sha));
    const mine = shas(own), recent = [...shas(everywhere)];
    if (own.total_count < OWN_ENOUGH) own = null;
    else ownFirst = recent.filter((sha) => mine.has(sha)).length * 2 > recent.length;
  }

  const read = async (scope, first) => {
    const total = first.total_count, listed = Math.min(total, SEARCH_CAP), pages = Math.ceil(listed / PAGE);
    const items = [...first.items];
    for (let page = 2; page <= pages; page++) items.push(...(await commitPage(scope, page, pages)).items);
    if ((listed && !items.length) || items.length < listed - Math.max(1, listed * 0.02)) throw new Error(PARTIAL);
    const commits = distinct(items, login, now);
    if (total <= SEARCH_CAP) return { commits, since: null };
    if (!commits.length) return null;
    // The oldest day of a cut-off list may be cut in half, so the window starts on the day after it.
    const oldest = commits[0].at.slice(0, 10);
    const whole = commits.filter((c) => c.at.slice(0, 10) > oldest);
    return whole.length ? { commits: whole, since: whole[0].at.slice(0, 10) } : null;
  };
  const inOwn = () => read(` user:${login}`, own);
  let ownOnly = ownFirst, found = ownFirst ? await inOwn() : await read('', everywhere);
  if (own && !ownFirst && !(found?.commits.length >= OWN_ENOUGH)) {
    const mine = await inOwn();
    if (mine && mine.commits.length > (found?.commits.length ?? 0)) [ownOnly, found] = [true, mine];
  }
  if (!found) throw new Error('GitHub lists only the latest 1,000 results, and for this account they are filled by a single day, by copies or by merges, so the year cannot be counted.');
  const { commits, since } = found;

  const prs = async (field) => (await search(`issues?q=${encodeURIComponent(`author:${login} type:pr is:public ${field}:${YEAR}-01-01..${YEAR}-12-31`)}&per_page=1`))?.total_count ?? null;
  // Someone further east may already be a day ahead of UTC.
  const today = [now.toISOString().slice(0, 10), commits.at(-1)?.at.slice(0, 10) ?? ''].sort().at(-1);
  return {
    login: profile.login,
    name: profile.name,
    year: YEAR,
    since,
    ownOnly,
    over: now >= Date.UTC(YEAR + 1, 0, 1, 12),
    through: today < `${YEAR}-12-31` ? today : `${YEAR}-12-31`,
    prsOpened: await prs('created'),
    prsMerged: await prs('merged'),
    commits,
    repos: repos.map((r) => ({ name: r.full_name, language: r.language })),
  };
}

// One entry per commit, however many repositories hold a copy, credited to the person's own copy if there is one.
function distinct(items, login, now) {
  const copies = new Map();
  for (const item of items) {
    if (item.repository.private) continue;
    const at = item.commit.author.date;
    if (!at.startsWith(`${YEAR}-`) || Date.parse(at) > now || item.parents?.length > 1) continue;
    if (!copies.has(item.sha)) copies.set(item.sha, { at, message: item.commit.message, repos: new Set() });
    copies.get(item.sha).repos.add(item.repository.full_name);
  }
  const weight = new Map();
  for (const { repos } of copies.values()) for (const name of repos) weight.set(name, (weight.get(name) ?? 0) + 1);
  const own = (name) => name.toLowerCase().startsWith(`${login.toLowerCase()}/`);
  const home = (names) => [...names].sort((a, b) => own(b) - own(a) || weight.get(b) - weight.get(a) || (a < b ? -1 : 1))[0];
  return [...copies.values()].map(({ at, message, repos }) => {
    const said = catchphrase(message);
    return { at, repo: home(repos), ...(said && { said }) };
  }).sort((a, b) => (a.at < b.at ? -1 : 1));
}

const CATCHPHRASES = ['fix', 'fixes', 'wip', 'typo', 'oops', 'update', 'updates', 'tweak', 'tweaks', 'cleanup', 'final', 'test', 'minor', 'lint', 'changes', 'stuff', 'refactor', 'format', 'bump', 'more', 'fix typo', 'fix tests', 'fix lint', 'fix build', 'fix ci', 'small fix', 'minor fixes', 'update readme', 'initial commit'];
const catchphrase = (message = '') => {
  const first = message.split('\n')[0].toLowerCase().replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '');
  return CATCHPHRASES.find((phrase) => phrase === first);
};

function secondsToWait(headers) {
  if (headers.get('retry-after')) return Number(headers.get('retry-after'));
  if (headers.get('x-ratelimit-remaining') === '0') return Math.max(1, Math.ceil(Number(headers.get('x-ratelimit-reset')) - Date.now() / 1000) + 1);
  return 60;
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
