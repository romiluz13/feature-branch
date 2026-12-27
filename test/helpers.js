// A stand-in for api.github.com whose response shapes were copied from live responses on 2026-12-25.
// Like GitHub, it shows a token's private work unless the search says is:public.
export function github({ user = {}, repos = [], commits = [], commitTotal, prs = { opened: 0, merged: 0 }, incomplete = () => false, limitAfter = Infinity, secondary = false }) {
  const calls = [];
  // Seen live on 2026-12-27: an incomplete search answer is replayed for the same address for over a minute.
  const stuck = new Map();
  let searches = 0, computed = 0;
  const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    calls.push({ url: u, headers: new Headers(init.headers) });
    const [, users, login, sub] = u.pathname.split('/');
    if (users === 'users' && !sub) return user === null ? reply(404, { message: 'Not Found' }) : reply(200, { login, name: null, created_at: '2015-04-01T00:00:00Z', public_repos: repos.length, ...user });
    if (users === 'users') return reply(200, Number(u.searchParams.get('page') ?? 1) === 1 ? repos : []);
    if (++searches > limitAfter) {
      searches = 0;
      return secondary
        ? reply(403, { message: 'You have exceeded a secondary rate limit.' }, { 'x-ratelimit-remaining': '6' })
        : reply(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 30) });
    }
    if (stuck.has(u.href)) return stuck.get(u.href).clone();
    computed++;
    const answer = (kind, body) => {
      const res = reply(200, { ...body, incomplete_results: incomplete(kind, computed) });
      if (incomplete(kind, computed)) stuck.set(u.href, res.clone());
      return res;
    };
    const q = u.searchParams.get('q');
    if (u.pathname === '/search/commits') {
      const [, from, to] = q.match(/author-date:(\S+?)\.\.(\S+)/);
      const own = q.match(/user:(\S+)/)?.[1];
      const hits = commits.filter((c) => (!own || c.repo.startsWith(`${own}/`)) && !(c.private && !c.stale && q.includes('is:public')) && c.at.slice(0, 10) >= from && c.at.slice(0, 10) <= to).sort((a, b) => (a.at < b.at ? 1 : -1));
      const found = hits.splice(1000).length + hits.length;
      const per = Number(u.searchParams.get('per_page')), page = Number(u.searchParams.get('page') ?? 1);
      return answer('commits', {
        total_count: own ? found : commitTotal ?? found,
        items: hits.slice((page - 1) * per, page * per).map((c) => ({ sha: c.sha, parents: Array(c.parents ?? 1).fill({}), commit: { author: { date: c.at }, message: c.message ?? 'x' }, repository: { full_name: c.repo, private: !!c.private } })),
      });
    }
    const hidden = q.includes('is:public') ? 0 : prs.private ?? 0;
    return answer('prs', { total_count: (/merged:/.test(q) ? prs.merged : prs.opened) + hidden, items: [] });
  };
  return { fetch, calls };
}

export const commit = (i, at, repo = 'sam--ple/kite') => ({ sha: `sha${i}`, at, repo });
export const digits = (text) => (text.match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replaceAll(',', '')));
