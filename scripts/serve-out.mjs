import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.argv[2] ?? 4173);
const outDir = path.resolve(process.cwd(), 'out');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.data': 'text/plain; charset=utf-8',
};

function resolveFile(reqPath) {
  const clean = decodeURIComponent(reqPath.split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const candidates = [
    path.join(outDir, rel),
    path.join(outDir, `${rel}.html`),
    path.join(outDir, rel, 'index.html'),
  ];
  for (const candidate of candidates) {
    if (!candidate.startsWith(outDir)) continue;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url ?? '/').split('?')[0] ?? '/';
  if (reqPath === '/_vercel/insights/script.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end('/* local static preview no-op for Vercel Analytics */\n');
    return;
  }
  if (reqPath.startsWith('/_vercel/')) {
    res.writeHead(204);
    res.end();
    return;
  }

  const filePath = resolveFile(req.url ?? '/');
  if (!filePath) {
    const notFound = path.join(outDir, '404.html');
    if (fs.existsSync(notFound)) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(notFound).pipe(res);
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Stereo static preview serving ${outDir} at http://127.0.0.1:${port}`);
});
