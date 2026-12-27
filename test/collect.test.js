import test from 'node:test';
import assert from 'node:assert/strict';
import { collect } from '../site/lib/collect.js';
import { github, commit } from './helpers.js';

const now = new Date('2026-12-25T10:00:00Z');
const sleep = async () => {};
const many = (n, from = Date.UTC(2026, 0, 2, 12)) => Array.from({ length: n }, (_, i) => commit(i, new Date(from + i * 3600e3).toISOString().replace('Z', '+00:00')));
const run = (gh, options) => collect('sam--ple', { fetch: gh.fetch, now, sleep, ...options });

test('reads every page of commits and both pull request totals', async () => {
  const year = await run(github({ user: { name: 'Sam Ple' }, commits: many(250), prs: { opened: 12, merged: 9 } }));
  assert.equal(year.commits.length, 250);
  assert.equal(year.since, null);
  assert.deepEqual([year.prsOpened, year.prsMerged, year.name, year.through], [12, 9, 'Sam Ple', '2026-12-25']);
});

test('counts a commit once when strangers mirror it, and credits the person\'s own repository', async () => {
  const at = '2026-03-01T10:00:00+02:00';
  const year = await run(github({ commits: [{ ...commit(1, at), repo: 'mirror/kite' }, commit(1, at), { ...commit(1, at), repo: 'copy/kite' }] }));
  assert.deepEqual(year.commits.map((c) => c.repo), ['sam--ple/kite']);
});

test('leaves out merge commits, and commits that were not yet 2026 where they were written', async () => {
  const gh = github({ commits: [commit(1, '2026-01-02T10:00:00+02:00'), { ...commit(2, '2026-01-03T10:00:00+02:00'), parents: 2 }] });
  const fetch = async (url, init) => {
    const res = await gh.fetch(url, init);
    if (!String(url).includes('/search/commits')) return res;
    const body = await res.json();
    body.items.push({ sha: 'late', parents: [{}], commit: { message: 'x', author: { date: '2025-12-31T20:00:00-08:00' } }, repository: { full_name: 'a/b' } });
    return new Response(JSON.stringify({ ...body, total_count: 3 }));
  };
  assert.equal((await collect('sam--ple', { fetch, now, sleep })).commits.length, 1);
});

test('above 1000 results it covers whole days since a stated date, never GitHub\'s inflated total', async () => {
  const commits = many(1500, Date.UTC(2026, 3, 1, 12));
  const year = await run(github({ commits, commitTotal: 1938675 }));
  assert.ok(year.since > '2026-04-01');
  assert.equal(year.commits.length, commits.filter((c) => c.at.slice(0, 10) >= year.since).length);
});

test('when mirrors push a year past 1000 results, it reads the whole year of the person\'s own repositories', async () => {
  const year = await run(github({ commits: many(300), commitTotal: 1938675 }));
  assert.deepEqual([year.commits.length, year.ownOnly, year.since], [300, true, null]);
});

test('keeps the recent window for someone who works mostly in other people\'s repositories', async () => {
  const commits = many(1500, Date.UTC(2026, 3, 1, 12)).map((c) => ({ ...c, repo: 'bigco/monolith' }));
  const year = await run(github({ commits }));
  assert.equal(year.ownOnly, false);
  assert.ok(year.since);
});

test('a side project does not displace the main job', async () => {
  const job = many(1500, Date.UTC(2026, 3, 1, 12)).map((c) => ({ ...c, repo: 'bigco/app' }));
  const side = many(150, Date.UTC(2026, 3, 3, 12)).map((c, i) => ({ ...c, sha: `side${i}`, repo: 'sam--ple/dotfiles' }));
  const year = await run(github({ commits: [...job, ...side] }));
  assert.equal(year.ownOnly, false);
  assert.ok(year.commits.some((c) => c.repo === 'bigco/app'));
});

test('an account GitHub cannot search by owner still gets its recent window', async () => {
  const gh = github({ commits: many(1500, Date.UTC(2026, 3, 1, 12)).map((c) => ({ ...c, repo: 'bigco/app' })) });
  const fetch = (url, init) => (decodeURIComponent(url).includes(' user:') ? new Response('{}', { status: 422 }) : gh.fetch(url, init));
  assert.ok((await collect('sam--ple', { fetch, now, sleep })).since);
});

test('accepts a list a hair short of GitHub\'s total', async () => {
  assert.equal((await run(github({ commits: many(199), commitTotal: 200 }))).commits.length, 199);
});

test('one commit copied into a thousand mirrors does not hide a year of own work', async () => {
  const copies = Array.from({ length: 1200 }, (_, i) => ({ ...commit('org', '2026-12-20T10:00:00+02:00'), repo: `mirror${i}/app` }));
  const year = await run(github({ commits: [...many(300), ...copies] }));
  assert.deepEqual([year.commits.length, year.ownOnly], [300, true]);
});

test('a small list may be one short', async () => {
  assert.equal((await run(github({ commits: many(11), commitTotal: 12 }))).commits.length, 11);
  await assert.rejects(run(github({ commits: many(10), commitTotal: 12 })), /partial list/i);
});

test('a list filled with merges is not called a private year', async () => {
  const merges = many(1500, Date.UTC(2026, 6, 1, 12)).map((c, i) => ({ ...c, sha: `merge${i}`, repo: 'bigco/app', parents: 2 }));
  await assert.rejects(run(github({ commits: merges })), /cannot be counted/);
  const year = await run(github({ commits: [...merges, ...many(300)] }));
  assert.deepEqual([year.commits.length, year.ownOnly], [300, true]);
});

test('one newer commit elsewhere does not shrink a mirrored year to a day', async () => {
  const copies = Array.from({ length: 1200 }, (_, i) => ({ ...commit('org', '2026-12-20T10:00:00+02:00'), repo: `mirror${i}/app` }));
  const year = await run(github({ commits: [...many(900), ...copies, { ...commit('late', '2026-12-22T10:00:00+02:00'), repo: 'bigco/app' }] }));
  assert.deepEqual([year.commits.length, year.ownOnly], [900, true]);
});

test('an announced commit that never arrives is an error, not an empty year', async () => {
  await assert.rejects(run(github({ commits: [], commitTotal: 1 })), /partial list/i);
});

test('refuses to make a poster from commit results GitHub calls incomplete', async () => {
  await assert.rejects(run(github({ commits: many(3), incomplete: (kind) => kind === 'commits' })), /partial list/i);
});

test('gets past an incomplete search that GitHub replays for the same address', async () => {
  const slept = [];
  const gh = github({ commits: many(21), incomplete: (kind, computed) => computed === 1 });
  const year = await run(gh, { sleep: async (ms) => slept.push(ms) });
  assert.equal(year.commits.length, 21);
  assert.ok(slept.length && slept.every((ms) => ms >= 2000), `the retry did not pause: ${slept}`);
});

test('after a refusal, the next try is not handed the same stale answers', async () => {
  const gh = github({ commits: many(21), incomplete: (kind, computed) => computed <= 4 });
  await assert.rejects(run(gh), /partial list.*in a minute/i);
  assert.equal((await run(gh)).commits.length, 21);
});

test('leaves out a pull request number GitHub calls incomplete', async () => {
  const year = await run(github({ commits: many(3), prs: { opened: 7, merged: 5 }, incomplete: (kind) => kind === 'prs' }));
  assert.deepEqual([year.prsOpened, year.prsMerged, year.commits.length], [null, null, 3]);
});

for (const secondary of [false, true]) {
  test(`waits out GitHub's ${secondary ? 'secondary' : 'per-minute'} limit, says so, and finishes`, async () => {
    const waits = [];
    const year = await run(github({ commits: many(350), limitAfter: 3, secondary }), { onWait: (s) => waits.push(s) });
    assert.equal(year.commits.length, 350);
    assert.ok(waits.length >= 1 && waits.every((s) => s > 0 && s <= 65));
  });
}

test('explains an unknown account, and refuses a malformed one before any request', async () => {
  const gh = github({ user: null });
  await assert.rejects(run(gh), /no GitHub account called sam--ple/i);
  const before = gh.calls.length;
  await assert.rejects(collect('../x?y', { fetch: gh.fetch, now }), /letters, numbers and hyphens/i);
  assert.equal(gh.calls.length, before);
});

test('asks only api.github.com, and sends a token only when given one', async () => {
  const gh = github({ commits: many(5) });
  await run(gh, { token: 'tkn' });
  assert.deepEqual([...new Set(gh.calls.map((c) => c.url.host))], ['api.github.com']);
  assert.equal(gh.calls[0].headers.get('authorization'), 'Bearer tkn');
  const bare = github({ commits: many(5) });
  await run(bare);
  assert.equal(bare.calls[0].headers.get('authorization'), null);
});

test('a token that can see private repositories adds none of that work', async () => {
  const commits = [commit(1, '2026-03-01T10:00:00+02:00'), { ...commit(2, '2026-03-02T10:00:00+02:00', 'sam--ple/secret'), private: true }];
  const year = await run(github({ commits, prs: { opened: 2, merged: 1, private: 5 } }), { token: 'tkn' });
  assert.deepEqual(year.commits.map((c) => c.repo), ['sam--ple/kite']);
  assert.deepEqual([year.prsOpened, year.prsMerged], [2, 1]);
});

test('a commit GitHub marks as private is dropped even if the search lets it through', async () => {
  const commits = [commit(1, '2026-03-01T10:00:00+02:00'), { ...commit(2, '2026-03-02T10:00:00+02:00', 'sam--ple/secret'), private: true, stale: true }];
  const year = await run(github({ commits }), { token: 'tkn' });
  assert.deepEqual(year.commits.map((c) => c.repo), ['sam--ple/kite']);
});

test('keeps a catchphrase from our own list and throws away every other message', async () => {
  const messages = ['Fix.', 'fix', 'password is hunter2', 'wip\n\nlong secret body', 'fix: 修复登录页面', 'Fix #4521'];
  const year = await run(github({ commits: messages.map((message, i) => ({ ...commit(i, `2026-02-0${i + 1}T10:00:00+02:00`), message })) }));
  assert.deepEqual(year.commits.map((c) => c.said), ['fix', 'fix', undefined, 'wip', undefined, undefined]);
  assert.doesNotMatch(JSON.stringify(year), /hunter2|secret/);
});

test('refuses a list that is shorter than GitHub says it is', async () => {
  await assert.rejects(run(github({ commits: many(120), commitTotal: 480 })), /partial list/i);
});

test('refuses to guess when one day holds more than GitHub will list', async () => {
  const commits = Array.from({ length: 1500 }, (_, i) => commit(i, `2026-11-03T${String(i % 24).padStart(2, '0')}:00:00+02:00`));
  await assert.rejects(run(github({ commits })), /single day/i);
});

test('a broken token or connection never shows the token', async () => {
  for (const fetch of [async (u, i) => { new Headers(i.headers); }, async () => { throw new TypeError('fetch failed ghp_SECRET1'); }]) {
    await assert.rejects(collect('sam--ple', { fetch, now, sleep, token: 'ghp_SECRET1\nghp_SECRET2' }), (e) => /reach GitHub/.test(e.message) && !/ghp_/.test(e.message + e.cause));
  }
});

test('drops commits from the future, and keeps a day that has already begun further east', async () => {
  const commits = [commit(1, '2026-12-24T10:00:00+02:00'), commit(2, '2026-12-29T10:00:00+02:00'), commit(3, '2026-12-25T21:30:00+13:00')];
  assert.equal((await run(github({ commits }))).commits.length, 2);
  const late = await run(github({ commits: [commit(1, '2026-12-26T01:00:00+13:00')] }), { now: new Date('2026-12-25T13:00:00Z') });
  assert.equal(late.through, '2026-12-26');
});

test('the year is over only when it has ended everywhere', async () => {
  const over = async (iso) => (await run(github({ commits: many(3) }), { now: new Date(iso) })).over;
  assert.deepEqual([await over('2026-12-31T00:05:00Z'), await over('2027-01-01T05:00:00Z'), await over('2027-01-01T12:00:00Z')], [false, false, true]);
});
