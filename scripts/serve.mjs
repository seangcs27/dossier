// Serves a built folder (dist/astro by default) for a look in the browser:
//   npm run serve [-- <folder>]
// It always asks for port 4173 first, and takes the next free one (4174, 4175…) only while
// that one is held, by the main checkout's server or another worktree's, so a lone server is
// always at the same address. The address it got is the last line it prints.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = 4173;
const root = path.resolve(process.argv[2] ?? 'dist/astro');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.mp4': 'video/mp4',
};

if (!fs.existsSync(root)) {
  console.error(`Nothing to serve: ${root} does not exist. Build it first.`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root)) file = root;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`Port ${err.port} is in use, trying ${err.port + 1}`);
  listen(err.port + 1);
});
server.on('listening', () => console.log(`Serving ${root} at http://127.0.0.1:${server.address().port}/`));

// On 127.0.0.1, so that a port another server holds there is seen as held.
const listen = (port) => server.listen(port, '127.0.0.1');
listen(PORT);
