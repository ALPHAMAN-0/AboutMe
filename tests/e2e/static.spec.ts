import { expect, test, type Page } from '@playwright/test';
import layouts from '../../src/content/layouts.json' with { type: 'json' };

const VARIANTS = layouts.map((layout) => layout.id);
const WIDTHS = [375, 768, 1440];
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

const setVariant = (page: Page, id: string) =>
  page.evaluate((v) => {
    document.documentElement.dataset.variant = v;
  }, id);

const blockBoxes = (page: Page) =>
  page.$$eval('[data-block]', (blocks) =>
    blocks.map((b) => {
      const r = b.getBoundingClientRect();
      return { id: (b as HTMLElement).dataset.block ?? '', x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height };
    }),
  );

for (const width of WIDTHS) {
  for (const variant of VARIANTS) {
    test(`${variant} at ${width}px: every block visible, no overlap, no horizontal scroll, reading order = DOM order`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await setVariant(page, variant);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(scroll, 'horizontal overflow in px').toBeLessThanOrEqual(0);

      const boxes = await blockBoxes(page);
      expect(boxes).toHaveLength(12);
      for (const box of boxes) expect(box.w * box.h, `${box.id} has an area`).toBeGreaterThan(0);
      for (const block of await page.locator('[data-block]').all()) await expect(block).toBeVisible();
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i]!;
          const b = boxes[j]!;
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          expect(overlapX > 1 && overlapY > 1, `${a.id} overlaps ${b.id}`).toBe(false);
        }
      }
      // Blocks read top to bottom, then left to right; that sequence must equal DOM order (ADR-0010).
      const visual = [...boxes].sort((a, b) => (Math.abs(a.y - b.y) < 2 ? a.x - b.x : a.y - b.y)).map((b) => b.id);
      expect(visual).toEqual(boxes.map((b) => b.id));
    });
  }
}

test('the focus sequence is identical in every variant', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const sequences: string[][] = [];
  for (const variant of VARIANTS) {
    await setVariant(page, variant);
    sequences.push(
      await page.$$eval(FOCUSABLE, (els) =>
        els
          .filter((el) => (el as HTMLElement).offsetParent !== null || el.getClientRects().length > 0)
          .map((el) => `${el.tagName}:${el.getAttribute('href') ?? el.textContent?.trim()}`),
      ),
    );
  }
  expect(sequences[0]?.length ?? 0).toBeGreaterThan(10);
  for (const sequence of sequences) expect(sequence).toEqual(sequences[0]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the home page is complete and its actions work', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('[data-block]')).toHaveCount(12);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('[data-rebuild]')).toBeHidden();
    const email = page.locator('#hero a[href^="mailto:"]');
    await expect(email).toBeVisible();
    const cv = await page.locator('#hero a.cv').getAttribute('href');
    expect(cv).toBeTruthy();
    expect((await request.get(cv as string)).status()).toBe(200);
    const caseLinks = await page.$$eval('[data-block^="case-"] h2 a', (links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(caseLinks.length).toBeGreaterThanOrEqual(3);
    for (const href of caseLinks) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
    }
  });
});

test('case pages ship no module script, and every page has its metadata and image attributes', async ({ page }) => {
  await page.goto('/');
  const pages = ['/', ...(await page.$$eval('[data-block^="case-"] h2 a', (links) => links.map((a) => a.getAttribute('href') ?? '')))];
  for (const path of pages) {
    await page.goto(path);
    if (path !== '/') await expect(page.locator('script[type="module"]'), `${path} module scripts`).toHaveCount(0);
    await expect(page.locator('h1'), `${path} h1`).toHaveCount(1);
    await expect(page, `${path} title`).toHaveTitle(/\S/);
    for (const selector of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:description"]']) {
      await expect(page.locator(selector), `${path} ${selector}`).toHaveCount(1);
    }
    const images = await page.$$eval('img', (imgs) => imgs.map((img) => ({ alt: img.getAttribute('alt'), w: img.getAttribute('width'), h: img.getAttribute('height'), loading: img.getAttribute('loading') })));
    for (const img of images) {
      expect(img.alt, `${path} img alt`).not.toBeNull();
      expect(img.w && img.h, `${path} img size`).toBeTruthy();
    }
    expect(images.filter((img) => img.loading !== 'lazy').length, `${path} eager images`).toBeLessThanOrEqual(1);
  }
});

test('the 404 page is not indexed and has no canonical URL', async ({ page }) => {
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
});
