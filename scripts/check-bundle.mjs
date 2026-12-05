import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'out');
if (!fs.existsSync(outDir)) {
  console.error('Error: out/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

const indexPath = path.join(outDir, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const matches = [...html.matchAll(/\/_next\/static\/[^"'\s>]+\.js/g)].map((m) => m[0]);
const scripts = [...new Set(matches)];

let totalRaw = 0;
let totalGz = 0;

for (const script of scripts) {
  const filePath = path.join(outDir, script.replace(/^\/+/, ''));
  if (!fs.existsSync(filePath)) continue;
  const buf = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(buf).length;
  totalRaw += buf.length;
  totalGz += gz;
  console.log(
    `${script}  raw=${(buf.length / 1024).toFixed(1)} KB  gz=${(gz / 1024).toFixed(1)} KB`,
  );
}

console.log(
  `Landing page JS total: raw=${(totalRaw / 1024).toFixed(1)} KB, gzipped=${(totalGz / 1024).toFixed(1)} KB`,
);
if (totalGz > 300 * 1024) {
  console.error('ERROR: Landing page gzipped JS exceeds 300 KB budget!');
  process.exit(1);
}
console.log('Landing page JS budget PASS (< 300 KB gzipped).');
