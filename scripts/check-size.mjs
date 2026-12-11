// Initial-JS budget (PLAN.md SR-NFR-07): per built page, the gzip size of the scripts the HTML loads
// (external and inline) and every chunk they reach through static `import` or `export … from`.
// Chunks reached only through dynamic import() (the director, dev tools) are excluded.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = resolve('dist');
const BUDGET = 50 * 1024;
if (!existsSync(DIST)) {
  console.error('dist/ is missing: run `npm run build` first.');
  process.exit(1);
}

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });

// Static module specifiers: `import x from "a"`, `import "a"`, `export { x } from "a"`, `export * from "a"`.
const STATIC = /(?:^|[;}\s])(?:import|export)\s*(?:[\w*{}\s,$]*?\s*from\s*)?["']([^"']+)["']/g;

const local = (specifier, fromDir) => {
  if (/^[a-z]+:/i.test(specifier) || specifier.startsWith('//')) return null; // a URL, not a file
  return specifier.startsWith('/') ? join(DIST, specifier) : resolve(fromDir, specifier);
};

const follow = (code, fromDir, seen) => {
  for (const [, specifier] of code.matchAll(STATIC)) {
    const file = local(specifier, fromDir);
    if (!file || seen.has(file)) continue;
    if (!existsSync(file)) throw new Error(`missing chunk ${specifier} imported from ${fromDir}`);
    seen.add(file);
    follow(readFileSync(file, 'utf8'), dirname(file), seen);
  }
};

let failed = false;
for (const page of htmlFiles(DIST)) {
  const html = readFileSync(page, 'utf8');
  const seen = new Set();
  let inlineBytes = 0;
  for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g)) {
    const file = local(src, DIST);
    if (!file) continue;
    seen.add(file);
    follow(readFileSync(file, 'utf8'), dirname(file), seen);
  }
  for (const [, body] of html.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*type=["']application\/(?:ld\+)?json)[^>]*>([\s\S]*?)<\/script>/g)) {
    inlineBytes += gzipSync(body).length;
    follow(body, DIST, seen);
  }
  let bytes = inlineBytes;
  for (const file of seen) bytes += gzipSync(readFileSync(file)).length;
  const over = bytes > BUDGET;
  failed ||= over;
  console.log(`${over ? 'OVER' : 'ok  '} ${(bytes / 1024).toFixed(1).padStart(6)} KB gz  ${page.slice(DIST.length + 1)}`);
}
console.log(`budget: ${BUDGET / 1024} KB gzip of initial JS per page`);
if (failed) process.exit(1);
