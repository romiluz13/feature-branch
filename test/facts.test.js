import test from 'node:test';
import assert from 'node:assert/strict';
import { facts } from '../site/lib/facts.js';

const year = (commits, over = {}) => ({ login: 'sam--ple', name: null, year: 2026, since: null, through: '2026-12-25', prsOpened: 4, prsMerged: 2, commits: commits.map(([at, repo = 'sam--ple/kite', said]) => ({ at, repo, said })).sort((a, b) => (a.at < b.at ? -1 : 1)), repos: [{ name: 'sam--ple/kite', language: 'Rust' }], ...over });

test('reads days and hours in the time zone each commit was written in', () => {
  const f = facts(year([['2026-03-07T23:30:00.000-08:00'], ['2026-03-08T03:47:00.000+02:00'], ['2026-03-09T01:10:00.000+02:00']]));
  assert.equal(f.nightCommits, 2);
  assert.equal(f.weekendCommits, 2);
  assert.deepEqual(f.latest, { time: '3:47', day: '2026-03-08', repo: 'sam--ple/kite' });
  assert.deepEqual(f.streak, { days: 3, from: '2026-03-07', to: '2026-03-09' });
  assert.equal(f.activeDays, 3);
});

test('says nothing about hours when most commits carry no local time', () => {
  const f = facts(year([['2026-03-07T02:30:00.000Z'], ['2026-03-08T03:47:00.000Z'], ['2026-03-09T01:10:00.000+02:00']]));
  assert.deepEqual([f.nightCommits, f.latest, f.noonCommits], [null, null, null]);
});

test('finds the longest run across a month boundary, not the latest one', () => {
  const f = facts(year(['2026-01-30', '2026-01-31', '2026-02-01', '2026-05-01', '2026-05-02'].map((d) => [`${d}T12:00:00+00:00`])));
  assert.deepEqual(f.streak, { days: 3, from: '2026-01-30', to: '2026-02-01' });
});

test('names the busiest month, weekday and repository with their counts', () => {
  const f = facts(year([['2026-03-02T12:00:00+00:00'], ['2026-03-09T12:00:00+00:00', 'org/other'], ['2026-07-06T12:00:00+00:00'], ['2026-07-08T12:00:00+00:00'], ['2026-07-13T12:00:00+00:00']]));
  assert.deepEqual(f.peakMonth, { index: 6, commits: 3 });
  assert.deepEqual(f.peakWeekday, { index: 0, commits: 4 });
  assert.deepEqual(f.repos, [{ name: 'sam--ple/kite', commits: 4 }, { name: 'org/other', commits: 1 }]);
  assert.equal(f.language, 'Rust');
  assert.equal(f.shape.length, 52);
  assert.equal(f.shape.reduce((a, b) => a + b), 5);
});

test('a catchphrase needs three uses', () => {
  const said = (n) => facts(year(Array.from({ length: n }, (_, i) => [`2026-03-0${i + 1}T12:00:00+00:00`, undefined, 'wip']))).catchphrase;
  assert.equal(said(2), null);
  assert.deepEqual(said(3), { text: 'wip', times: 3 });
});

test('a cut-off year spreads its own window over the 52 slices', () => {
  const f = facts(year([['2026-10-04T12:00:00+00:00'], ['2026-12-25T12:00:00+00:00']], { since: '2026-10-04' }));
  assert.equal(f.shape[0], 1);
  assert.equal(f.shape[51], 1);
});

test('a window of a few days fills the slices by hour, one place per commit', () => {
  const f = facts(year([['2026-12-24T01:00:00+00:00'], ['2026-12-24T13:00:00+00:00'], ['2026-12-25T23:00:00+00:00']], { since: '2026-12-24' }));
  assert.equal(f.shape.filter(Boolean).length, 3);
  assert.equal(f.shape.reduce((a, b) => a + b), 3);
});

test('names a language only when it belongs to the main repository', () => {
  const f = facts(year([['2026-03-01T10:00:00+02:00', 'bigco/app'], ['2026-03-02T10:00:00+02:00', 'bigco/app'], ['2026-03-03T10:00:00+02:00']]));
  assert.equal(f.language, null);
});
