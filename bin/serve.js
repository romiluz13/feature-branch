import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../site', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff': 'font/woff', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

// Hands out the files in site/ to this computer only. It logs nothing and accepts no uploads.
export function serve(port = Number(process.env.PORT ?? 2026)) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT needs a number between 0 and 65535, such as 2027.');
  const server = createServer((req, res) => {
    let file;
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      file = join(root, normalize(path.endsWith('/') ? `${path}index.html` : path));
      if (!file.startsWith(root + sep) || !statSync(file).isFile()) throw new Error();
    } catch {
      return res.writeHead(404).end('Not found');
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Set PORT to another number, such as PORT=2027.` : `Could not start: ${error.code}`);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${server.address().port}`));
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) serve();
