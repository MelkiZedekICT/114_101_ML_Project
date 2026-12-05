import fs from 'node:fs';
import path from 'node:path';

/**
 * Workaround for Next.js 16.4.6 static export on Windows where `collectSegmentPaths`
 * preserves `\` separators, producing `.../__next.seg/__PAGE__.txt` directories
 * instead of flat `.../__next.seg.__PAGE__.txt` files expected by the App Router.
 * No-op on POSIX platforms (Vercel / Linux CI).
 */
const outDir = path.resolve(process.cwd(), 'out');

function walkAndFix(dir) {
  if (!fs.existsSync(dir)) return 0;
  let fixed = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;

    if (entry.name.startsWith('__next.')) {
      const files = [];
      const collect = (sub, relParts) => {
        for (const item of fs.readdirSync(sub, { withFileTypes: true })) {
          const itemPath = path.join(sub, item.name);
          if (item.isDirectory()) {
            collect(itemPath, [...relParts, item.name]);
          } else if (item.isFile()) {
            files.push({ src: itemPath, parts: [...relParts, item.name] });
          }
        }
      };
      collect(full, [entry.name]);
      for (const file of files) {
        const flatName = file.parts.join('.');
        const dest = path.join(dir, flatName);
        fs.copyFileSync(file.src, dest);
        fixed += 1;
      }
      fs.rmSync(full, { recursive: true, force: true });
    } else {
      fixed += walkAndFix(full);
    }
  }
  return fixed;
}

const count = walkAndFix(outDir);
if (count > 0) {
  console.log(`Normalized ${count} Windows static-export segment payload file(s) in out/.`);
}
