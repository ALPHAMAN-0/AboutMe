import { expect, test, type Page } from '@playwright/test';
import layouts from '../../src/content/layouts.json' with { type: 'json' };

const IDS = layouts.map((l) => l.id);
const BUDGET_MS = 3000;

type Box = [number, number, number, number];

/** Loads the home page and waits until the director has loaded. */
async function ready(page: Page, query = '?seed=1') {
  await page.goto(`/${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-swarm', 'ready');
  await page.evaluate(() => {
    const w = window as unknown as { __events: Array<{ type: string; at: number; detail: unknown }> };
    w.__events = [];
    for (const type of ['rebuild:start', 'rebuild:done']) {
      document.addEventListener(type, (e) => w.__events.push({ type, at: performance.now(), detail: (e as CustomEvent).detail }));
    }
  });
}

const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { __events: Array<{ type: string; at: number; detail: Record<string, unknown> }> }).__events);

const waitForDone = (page: Page, count = 1) =>
  page.waitForFunction((n) => (window as unknown as { __events: Array<{ type: string }> }).__events.filter((e) => e.type === 'rebuild:done').length >= n, count, { timeout: 10_000 });

const boxes = (page: Page) =>
  page.$$eval('[data-block]', (els) =>
    Object.fromEntries(els.map((el) => {
      const r = el.getBoundingClientRect();
      return [(el as HTMLElement).dataset.block ?? '', [r.left, r.top, r.width, r.height]];
    })),
  ) as Promise<Record<string, Box>>;

/** The end state of a variant, set by hand on a fresh page with no director. */
async function reference(page: Page, variant: string) {
  const other = await page.context().newPage();
  await other.setViewportSize(page.viewportSize() ?? { width: 1440, height: 900 });
  await other.goto('/?skip=1');
  await other.evaluate((v) => {
    document.documentElement.dataset.variant = v;
  }, variant);
  const result = await boxes(other);
  await other.close();
  return result;
}

const maxDiff = (a: Record<string, Box>, b: Record<string, Box>) =>
  Math.max(...Object.keys(a).flatMap((k) => a[k]!.map((v, i) => Math.abs(v - (b[k]?.[i] ?? Number.NaN)))));

test('a click switches the variant in the same task and plays one rebuild inside the budget', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => {
    document.addEventListener('click', () => {
      (window as unknown as { __afterClick: string }).__afterClick = document.documentElement.dataset.variant ?? '';
    });
  });
  await page.click('[data-rebuild]');
  expect(await page.evaluate(() => (window as unknown as { __afterClick: string }).__afterClick)).toBe(IDS[1]);
  await waitForDone(page);
  const [start, done] = await events(page);
  expect(start?.type).toBe('rebuild:start');
  expect(start?.detail).toMatchObject({ from: IDS[0], to: IDS[1], seed: 1, overBudget: false });
  expect(done?.detail).toEqual({ to: IDS[1], interrupted: false });
  expect(done!.at - start!.at).toBeLessThanOrEqual(BUDGET_MS + 100);
});

test('blocks hold their place, then end exactly on the variant with no inline size or transform left', async ({ page }) => {
  await ready(page);
  const before = await boxes(page);
  const viewport = page.viewportSize()!;
  // Blocks off screen get no task and simply take their new place (plan, ADR-0009).
  const shown = (b: Box) => b[1] < viewport.height && b[1] + b[3] > 0;
  const onScreen = (all: Record<string, Box>) => Object.fromEntries(Object.entries(all).filter(([id]) => shown(before[id]!)));
  // Click and measure in the same task: the variant has switched but every block on screen still
  // sits where it was (each waits for its cursor's drag).
  const held = (await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('[data-rebuild]')?.click();
    return Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-block]')].map((el) => {
      const r = el.getBoundingClientRect();
      return [el.dataset.block ?? '', [r.left, r.top, r.width, r.height]];
    }));
  })) as Record<string, Box>;
  expect(Object.keys(onScreen(before)).length).toBeGreaterThan(2);
  expect(maxDiff(onScreen(held), onScreen(before))).toBeLessThanOrEqual(1);
  await waitForDone(page);
  expect(maxDiff(await boxes(page), await reference(page, IDS[1]!))).toBeLessThanOrEqual(0.5);
  const leftovers = await page.$$eval('[data-block], [data-block] > .inner', (els) =>
    els.flatMap((el) => {
      const style = (el as HTMLElement).style;
      const bad = ['width', 'height', 'top', 'left'].filter((p) => style.getPropertyValue(p) !== '');
      const transform = getComputedStyle(el).transform;
      return bad.length > 0 || (transform !== 'none' && transform !== 'matrix(1, 0, 0, 1, 0, 0)') ? [`${el.className}: ${bad.join(',')} ${transform}`] : [];
    }),
  );
  expect(leftovers).toEqual([]);
  await expect(page.locator('[data-hold]')).toHaveCount(0);
  await expect(page.locator('#hero h1')).not.toHaveAttribute('style', /color/);
});

test('text is never distorted while blocks are dragged', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => {
    const w = window as unknown as { __worst: number; __stop: boolean };
    w.__worst = 0;
    w.__stop = false;
    const m = (el: Element) => {
      const t = getComputedStyle(el).transform;
      return new DOMMatrix(t === 'none' ? undefined : t);
    };
    const loop = () => {
      for (const block of document.querySelectorAll('[data-block]')) {
        const inner = block.firstElementChild;
        if (!inner) continue;
        const a = m(block);
        const b = m(inner);
        w.__worst = Math.max(w.__worst, Math.abs(a.a * b.a - 1), Math.abs(a.d * b.d - 1));
      }
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.addEventListener('rebuild:done', () => {
      w.__stop = true;
    });
  });
  await page.click('[data-rebuild]');
  await waitForDone(page);
  expect(await page.evaluate(() => (window as unknown as { __worst: number }).__worst)).toBeLessThanOrEqual(0.01);
});

test('the overlay is one aria-hidden layer that never catches the pointer', async ({ page }) => {
  await ready(page);
  await page.click('[data-rebuild]');
  const overlay = page.locator('.swarm');
  await expect(overlay).toHaveCount(1);
  await expect(overlay).toHaveAttribute('aria-hidden', 'true');
  expect(await overlay.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  const link = page.locator('#hero a.cv');
  const box = await link.boundingBox();
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('a')?.className ?? '', { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
  expect(hit).toBe('cv');
  await waitForDone(page);
  const visible = await page.$$eval('.swarm-cursor', (els) => els.filter((el) => getComputedStyle(el).opacity !== '0').length);
  expect(visible).toBe(0);
});

test('a new rebuild finishes the running one first; five fast clicks end five variants on', async ({ page }) => {
  await ready(page);
  for (let i = 0; i < 5; i += 1) {
    await page.click('[data-rebuild]');
    await page.waitForTimeout(150);
  }
  await waitForDone(page, 5);
  const done = (await events(page)).filter((e) => e.type === 'rebuild:done');
  expect(done.map((e) => e.detail.interrupted)).toEqual([true, true, true, true, false]);
  const expected = IDS[5 % IDS.length]!;
  await expect(page.locator('html')).toHaveAttribute('data-variant', expected);
  expect(maxDiff(await boxes(page), await reference(page, expected))).toBeLessThanOrEqual(0.5);
  await expect(page.locator('[data-hold]')).toHaveCount(0);
});

test('?seed gives the same rebuild every time, and ?skip=1 jumps to the end', async ({ page }) => {
  const plans: unknown[] = [];
  for (let i = 0; i < 2; i += 1) {
    await ready(page, '?seed=42');
    await page.click('[data-rebuild]');
    await waitForDone(page);
    plans.push((await events(page))[0]?.detail);
  }
  expect(plans[0]).toEqual(plans[1]);

  await ready(page, '?skip=1&seed=1');
  await page.click('[data-rebuild]');
  await waitForDone(page);
  const [start, done] = await events(page);
  expect(start?.type).toBe('rebuild:start');
  expect(done?.detail).toEqual({ to: IDS[1], interrupted: false });
  expect(done!.at - start!.at).toBeLessThan(100);
  await expect(page.locator('[data-hold]')).toHaveCount(0);
  expect(maxDiff(await boxes(page), await reference(page, IDS[1]!))).toBeLessThanOrEqual(0.5);
});

test('a resize, a hidden tab or a keyboard scroll ends a rebuild at once', async ({ page }) => {
  const interrupt = {
    resize: () => page.setViewportSize({ width: 1300, height: 900 }),
    hidden: () =>
      page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
      }),
    keyboard: () => page.keyboard.press('PageDown'),
  };
  for (const [name, act] of Object.entries(interrupt)) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);
    await page.click('[data-rebuild]');
    await page.waitForTimeout(400);
    await act();
    await waitForDone(page);
    const [start, done] = await events(page);
    expect(done!.at - start!.at, name).toBeLessThan(BUDGET_MS - 1000);
    expect(done?.detail.interrupted, name).toBe(true);
  }
});

test('a click before the director has loaded switches the layout at once, with no cursors', async ({ page }) => {
  await page.route('**/_astro/director*.js', (route) => route.abort());
  await page.goto('/?seed=1');
  await page.click('[data-rebuild]');
  await expect(page.locator('html')).toHaveAttribute('data-variant', IDS[1]!);
  await expect(page.locator('.swarm')).toHaveCount(0);
  expect(maxDiff(await boxes(page), await reference(page, IDS[1]!))).toBeLessThanOrEqual(0.5);
  await page.click('[data-rebuild]');
  await expect(page.locator('html')).toHaveAttribute('data-variant', IDS[2]!);
});

test('links keep working during a rebuild', async ({ page }) => {
  await ready(page);
  await page.click('[data-rebuild]');
  await page.click('nav a[href="/#about"]');
  await expect(page).toHaveURL(/#about$/);
});

test('dispose() ends a rebuild, removes the overlay and listeners, and can be called twice', async ({ page }) => {
  await ready(page);
  const result = await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/_astro\/director[^/]*\.js$/.test(n));
    const choreo = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/_astro\/choreo[^/]*\.js$/.test(n));
    if (!url || !choreo) return { error: 'chunks not found' };
    const [{ createDirector }, { activePreset }] = await Promise.all([import(url), import(choreo)]);
    const overlays = () => document.querySelectorAll('.swarm').length;
    const start = overlays();
    const director = createDirector({
      cast: [{ id: 'architect', name: 'Architect', role: 'architect', color: 'cursor-architect', speed: 1 }],
      variants: [
        { id: 'index', label: 'Index', swatch: 'color-paper' },
        { id: 'board', label: 'Board', swatch: 'color-paper' },
        { id: 'sheet', label: 'Sheet', swatch: 'color-paper' },
      ],
      preset: activePreset,
      seed: 1,
      instant: false,
    });
    const withOne = overlays();
    let done = 0;
    document.addEventListener('rebuild:done', () => { done += 1; });
    director.rebuild('board', { origin: { x: 100, y: 100 } });
    const runningBefore = director.running;
    director.dispose();
    director.dispose();
    director.rebuild('sheet', { origin: { x: 100, y: 100 } });
    return { start, withOne, after: overlays(), runningBefore, running: director.running, done, holds: document.querySelectorAll('[data-hold]').length };
  });
  expect(result).toEqual({ start: 1, withOne: 2, after: 1, runningBefore: true, running: false, done: 1, holds: 0 });
});

test('no layout shift after the input window, and no long task (Chromium)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Layout Instability and Long Tasks APIs are Chromium-only');
  await page.addInitScript(() => {
    const w = window as unknown as { __shifts: Array<{ t: number; v: number; r: boolean }>; __long: number[] };
    w.__shifts = [];
    w.__long = [];
    new PerformanceObserver((list) => list.getEntries().forEach((e) => {
      const s = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
      w.__shifts.push({ t: s.startTime, v: s.value, r: s.hadRecentInput });
    })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => list.getEntries().forEach((e) => w.__long.push(e.startTime))).observe({ type: 'longtask', buffered: true });
  });
  await ready(page);
  await page.click('[data-rebuild]');
  await waitForDone(page);
  const [start, done] = await events(page);
  const { shifts, long } = await page.evaluate(() => {
    const w = window as unknown as { __shifts: Array<{ t: number; v: number; r: boolean }>; __long: number[] };
    return { shifts: w.__shifts, long: w.__long };
  });
  const late = shifts.filter((s) => !s.r && s.t > start!.at + 500 && s.t <= done!.at);
  expect(late.reduce((sum, s) => sum + s.v, 0)).toBe(0);
  expect(long.filter((t) => t >= start!.at - 5)).toEqual([]);
});

test('nothing keeps animating after a rebuild', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __frames: number };
    w.__frames = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      w.__frames += 1;
      return raf(cb);
    };
  });
  await ready(page);
  await page.click('[data-rebuild]');
  await waitForDone(page);
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => (window as unknown as { __frames: number }).__frames);
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => (window as unknown as { __frames: number }).__frames);
  expect(after - before).toBeLessThanOrEqual(2);
});

test('a rebuild started on a scrolled page keeps the block being read in view, without jumps', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.scrollTo(0, 900));
  const probe = await page.evaluate(() => {
    const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 3)?.closest<HTMLElement>('[data-block]');
    const y = window.scrollY;
    document.querySelector<HTMLButtonElement>('[data-rebuild]')?.click();
    return { id: el?.dataset.block ?? '', scrolled: window.scrollY - y };
  });
  expect(probe.id).not.toBe('');
  // The click never scrolls the page itself (a scroll would make every waiting block jump).
  expect(probe.scrolled).toBe(0);
  await waitForDone(page);
  const r = await page.locator(`[data-block="${probe.id}"]`).boundingBox();
  const viewport = page.viewportSize()!;
  expect(r!.y).toBeLessThan(viewport.height);
  expect(r!.y + r!.height).toBeGreaterThan(0);
});
