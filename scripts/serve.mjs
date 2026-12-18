import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const portArg = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArg > 0 ? process.argv[portArg + 1] : 8080));
const host = process.argv.includes('--host') ? '0.0.0.0' : '127.0.0.1';
const root = fileURLToPath(new URL('../public/', import.meta.url));
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
};
createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    let f = decodeURIComponent(u.pathname);
    if (f === '/') f = '/index.html';
    const path = resolve(root, '.' + f);
    if (!path.startsWith(resolve(root) + sep) || !types[extname(path)]) throw new Error();
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, host, () => console.log('http://' + host + ':' + port));
