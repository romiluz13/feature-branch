import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const bin = new URL('../bin/feature-branch.js', import.meta.url).pathname;
const run = (args, env = {}) => new Promise((done) => {
  const cwd = mkdtempSync(join(tmpdir(), 'feature-branch-'));
  execFile(process.execPath, [bin, ...args], { cwd, env: { PATH: process.env.PATH, ...env } }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr, cwd, files: readdirSync(cwd) }));
});

test('makes a poster from an included sample with the fake painter, offline', async () => {
  const r = await run(['--sample', 'ines--nightjar', '--art', 'fake', '--out', 'poster.png']);
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.files, ['poster.png']);
  const png = readFileSync(join(r.cwd, 'poster.png'));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1600, 2400]);
});

test('writes an SVG when asked for one', async () => {
  const r = await run(['--sample', 'wren--little', '--out', 'small.svg']);
  assert.equal(r.code, 0, r.stderr);
  assert.match(readFileSync(join(r.cwd, 'small.svg'), 'utf8'), /^<svg /);
});

test('the key never reaches a file or the screen', async () => {
  const key = 'AIza-secret-that-must-not-leak';
  for (const args of [['--sample', 'wren--little', '--art', 'fake', '--out', 'a.svg'], ['--help'], ['--sample', 'nobody'], ['--key', key]]) {
    const r = await run(args, { GEMINI_API_KEY: key });
    assert.doesNotMatch(r.stdout + r.stderr + r.files.map((f) => readFileSync(join(r.cwd, f), 'latin1')).join(''), /AIza/, args.join(' '));
  }
});

test('stops before any request when the painter has no key', async () => {
  const r = await run(['--sample', 'wren--little', '--art', 'gemini']);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /GEMINI_API_KEY/);
  assert.deepEqual(r.files, []);
});

test('says how to use it when the arguments make no sense', async () => {
  for (const args of [[], ['--sample', 'nobody'], ['--art', 'crayon', 'x'], ['a', 'b'], ['--take', 'x', '--sample', 'wren--little']]) {
    const r = await run(args);
    assert.equal(r.code, 1, args.join(' '));
    assert.match(r.stderr, /feature-branch|sample|painter|take/i);
  }
});
