// Captures the real LayoutState of every variant at desktop and phone widths into
// tests/fixtures/layouts/, for the director core's unit tests: `npm run fixtures` (builds first).
// Block rects and the headline come from the page. `paint` (the variant id) and `swatch` (the
// variant's first token in layouts.json) are stand-ins for what the DOM layer reads in slice 4c.
/* global document, window, setTimeout, fetch -- the evaluate() callbacks run in the browser */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = 4411;
const OUT = 'tests/fixtures/layouts';
const WIDTHS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];
const layouts = JSON.parse(readFileSync('src/content/layouts.json', 'utf8'));

const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const WAIT_STEP_MS = 100;
const WAIT_STEPS = 100;
for (let i = 0; ; i += 1) {
  try {
    if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
  } catch {
    // not listening yet
  }
  if (i === WAIT_STEPS) throw new Error(`serve-dist did not start on port ${PORT}`);
  await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS));
}
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  for (const size of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height } });
    await page.goto(`http://localhost:${PORT}/`);
    await page.evaluate(() => document.fonts.ready);
    for (const layout of layouts) {
      const state = await page.evaluate(
        ({ id, swatch }) => {
          document.documentElement.dataset.variant = id;
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
          };
          const blocks = [...document.querySelectorAll('[data-block]')].map((el) => ({ id: el.dataset.block, rect: rect(el) }));
          const span = document.querySelector(`#hero [data-copy="${id}"]`);
          const range = document.createRange();
          range.setStart(span.firstChild, 0);
          range.setEnd(span.firstChild, 1);
          const first = range.getBoundingClientRect();
          return {
            variant: id,
            viewport: { w: window.innerWidth, h: window.innerHeight },
            blocks,
            copy: { headline: { block: 'hero', text: span.textContent, start: { x: Math.round(first.left), y: Math.round(first.top) } } },
            paint: id,
            swatch,
          };
        },
        { id: layout.id, swatch: layout.tokens[0] },
      );
      writeFileSync(`${OUT}/${layout.id}-${size.name}.json`, `${JSON.stringify(state, null, 2)}\n`);
      console.log(`${OUT}/${layout.id}-${size.name}.json`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
