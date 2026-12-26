import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/feature-branch.js', import.meta.url));
const folders = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const run = (args, env = {}) => new Promise((done) => {
  const cwd = mkdtempSync(join(tmpdir(), 'feature-branch-'));
  folders.push(cwd);
  execFile(process.execPath, [bin, ...args], { cwd, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot ?? '', ...env } }, (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr, cwd, files: readdirSync(cwd) }));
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

test('painting with a real provider sends the key to Google only, and shows it nowhere', async () => {
  const key = 'AIza-secret-that-must-not-leak';
  const stub = `globalThis.fetch = async (url, init) => { if (new URL(url).host !== 'generativelanguage.googleapis.com' || init.headers['x-goog-api-key'] !== '${key}') throw new Error('wrong call'); return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'image', mime_type: 'image/png', data: 'iVBORw0KGgo=' }] }] })); };`;
  const r = await run(['--sample', 'wren--little', '--art', 'gemini', '--out', 'a.svg'], { GEMINI_API_KEY: key, NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(stub)}` });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.files, ['a.svg']);
  const file = readFileSync(join(r.cwd, 'a.svg'), 'utf8');
  assert.match(file, /<image href="data:image\/png/);
  assert.doesNotMatch(r.stdout + r.stderr + file, /AIza/);
});

test('checks the output folder before anything is painted', async () => {
  const stub = "globalThis.fetch = async () => { console.log('PAID'); throw new Error(); };";
  const r = await run(['--sample', 'wren--little', '--art', 'gemini', '--out', 'missing/a.png'], { GEMINI_API_KEY: 'k', NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(stub)}` });
  assert.equal(r.code, 1);
  assert.match(r.stderr, /folder/i);
  assert.doesNotMatch(r.stdout, /PAID/);
});

test('explains a PORT that is not a port', async () => {
  const r = await run(['--web'], { PORT: 'abc' });
  assert.equal(r.code, 1);
  assert.match(r.stderr, /^PORT needs a number/);
});

test('says so when the page is already running on that port', async () => {
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise((ready) => server.once('listening', ready));
  const r = await run(['--web'], { PORT: String(server.address().port) });
  server.close();
  assert.equal(r.code, 1);
  assert.match(r.stderr, /already in use/);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});
