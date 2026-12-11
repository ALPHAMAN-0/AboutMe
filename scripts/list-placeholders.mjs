// Lists every [[placeholder]] in the site content (PLAN.md §11). `--strict` exits 1 if any remain.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : /\.(json|mdx?|astro)$/.test(entry.name) ? [path] : [];
  });

let count = 0;
for (const file of [...files('src/content'), ...files('src/pages'), ...files('src/components')]) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      for (const match of line.matchAll(/\[\[([^\]]+)\]\]/g)) {
        count += 1;
        console.log(`${file}:${index + 1}  [[${match[1]}]]`);
      }
    });
}
console.log(`${count} placeholder(s)`);
if (process.argv.includes('--strict') && count > 0) process.exit(1);
