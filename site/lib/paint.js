// An image provider is a function: prompt in, { mime, base64 } out. With none, the house painter in scenes.js is used.
const MODEL = 'gemini-nano-banana-3';

export function gemini({ key, fetch = globalThis.fetch }) {
  if (!key) throw new Error('This needs your own Google Gemini API key.');
  return async (prompt) => {
    let res;
    try {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, input: prompt, store: false, response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: '2:3', image_size: '2K' } }),
      });
    } catch {
      throw new Error('Could not reach Google. Check your connection and try again.');
    }
    if ([400, 401, 403].includes(res.status)) throw new Error('Google refused the request. Check that the API key is right and can use image models.');
    if (res.status === 429) throw new Error('Google says this key is over its limit or quota. Try later, or check billing on the key.');
    if (!res.ok) throw new Error(`Google answered with an error (${res.status}). Try again in a minute.`);
    const { steps = [] } = await res.json();
    const image = steps.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).find((c) => c.type === 'image');
    if (!/^image\/(png|jpeg|webp)$/.test(image?.mime_type) || !/^[A-Za-z0-9+/=]+$/.test(image.data ?? '')) throw new Error('Google did not return a picture this time. Try again.');
    return { mime: image.mime_type, base64: image.data };
  };
}

// Stands in for a real provider in tests and dry runs: one flat dusk-coloured picture, no network.
export const fake = async () => ({
  mime: 'image/png',
  base64: 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAGElEQVR4nGNQMwkBIoYjCW5AxOAmZwNEADqlBXFyu5FaAAAAAElFTkSuQmCC',
});
