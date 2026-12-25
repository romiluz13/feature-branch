import test from 'node:test';
import assert from 'node:assert/strict';
import { gemini } from '../site/lib/paint.js';

const KEY = 'AIza-test-key-never-real';
const PIXEL = 'iVBORw0KGgo=';
// Response shape from ai.google.dev/gemini-api/docs/image-generation, read 2026-12-25.
const ok = (content = [{ type: 'image', mime_type: 'image/jpeg', data: PIXEL }]) => new Response(JSON.stringify({ status: 'completed', steps: [{ type: 'thought' }, { type: 'model_output', content }] }));

test('sends the prompt once to Google, with the key only in its header, and asks Google not to store it', async () => {
  const calls = [];
  const picture = await gemini({ key: KEY, fetch: async (url, init) => (calls.push({ url, init }), ok()) })('a wave');
  assert.deepEqual(picture, { mime: 'image/jpeg', base64: PIXEL });
  assert.equal(calls.length, 1);
  const { url, init } = calls[0], body = JSON.parse(init.body);
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(init.headers['x-goog-api-key'], KEY);
  assert.doesNotMatch(url + init.body, /AIza/);
  assert.equal(body.store, false);
  assert.equal(body.input, 'a wave');
  assert.equal(body.response_format.aspect_ratio, '2:3');
});

test('explains failures in plain words without repeating the key', async () => {
  const cases = [[400, /key/i], [403, /key/i], [429, /limit|quota/i], [500, /Google/]];
  for (const [status, expected] of cases) {
    const paint = gemini({ key: KEY, fetch: async () => new Response(JSON.stringify({ error: { message: `bad key ${KEY}` } }), { status }) });
    await assert.rejects(paint('x'), (e) => expected.test(e.message) && !e.message.includes(KEY));
  }
  const offline = gemini({ key: KEY, fetch: async () => { throw new TypeError(`failed ${KEY}`); } });
  await assert.rejects(offline('x'), (e) => /reach Google/.test(e.message) && !e.message.includes(KEY) && !e.cause);
});

test('refuses an answer with no picture, or one that is not plain image data', async () => {
  for (const content of [[{ type: 'text', text: 'no' }], [{ type: 'image', mime_type: 'image/svg+xml', data: PIXEL }], [{ type: 'image', mime_type: 'image/png', data: '"/><script>' }]]) {
    await assert.rejects(gemini({ key: KEY, fetch: async () => ok(content) })('x'), /did not return a picture/);
  }
});

test('will not start without a key', () => {
  assert.throws(() => gemini({ key: '' }), /key/i);
});
