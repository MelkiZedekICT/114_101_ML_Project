import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const artifactDir =
  process.argv[2] ??
  'C:\\Users\\hp\\.gemini\\antigravity\\brain\\e012c090-bda8-4bf2-91dd-34e12af48ee0';
const outDir = path.resolve(process.cwd(), 'out');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function resolveFile(reqPath) {
  const clean = decodeURIComponent(reqPath.split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  for (const c of [
    path.join(outDir, rel),
    path.join(outDir, `${rel}.html`),
    path.join(outDir, rel, 'index.html'),
  ]) {
    if (c.startsWith(outDir) && fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const filePath = resolveFile(req.url ?? '/');
  if (!filePath) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(4179, '127.0.0.1', resolve));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(artifactDir, 'landing.png') });

  await page.goto('http://127.0.0.1:4179/techniques', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(artifactDir, 'techniques.png') });

  await page.goto('http://127.0.0.1:4179/paper', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(artifactDir, 'paper.png') });

  await page.goto('http://127.0.0.1:4179/differences', { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(artifactDir, 'differences.png') });

  await page.goto('http://127.0.0.1:4179/comparison', { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(artifactDir, 'comparison.png') });
} finally {
  await browser.close();
  server.close();
}
