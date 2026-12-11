// Frame times and responsiveness under 4x CPU throttling (PLAN 4c criterion 16, SPIKE.md S5, S7).
// Chromium only (CDP throttling). Headless timing is a guide; numbers are printed for arc42 §10.
import { expect, test } from '@playwright/test';

test.skip(({ browserName }) => browserName !== 'chromium', 'CPU throttling needs Chromium');

test('a rebuild holds at least 50 fps under 4x CPU throttling, and cursors move within 100 ms', async ({ page }) => {
  await page.goto('/?seed=1');
  await expect(page.locator('html')).toHaveAttribute('data-swarm', 'ready');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __moved: number; __click: number; __done: number; __events: Array<{ name: string; start: number; duration: number }> };
    w.__frames = [];
    w.__moved = 0;
    w.__click = 0;
    w.__done = 0;
    w.__events = [];
    new PerformanceObserver((list) => list.getEntries().forEach((e) => w.__events.push({ name: e.name, start: e.startTime, duration: e.duration }))).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
    document.addEventListener('pointerdown', () => { w.__click = performance.now(); }, { capture: true });
    document.addEventListener('rebuild:done', () => { w.__done = performance.now(); });
    const cursor = () => document.querySelector('.swarm-cursor');
    let first = '';
    const loop = () => {
      const now = performance.now();
      w.__frames.push(now);
      const t = cursor() ? getComputedStyle(cursor()!).transform : '';
      if (w.__click && !w.__moved) {
        if (!first) first = t;
        else if (t !== first) w.__moved = now;
      }
      if (!w.__done) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await page.click('[data-rebuild]');
  await page.waitForFunction(() => (window as unknown as { __done: number }).__done > 0, null, { timeout: 15_000 });
  const r = await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __moved: number; __click: number; __done: number; __events: Array<{ name: string; start: number; duration: number }> };
    const f = w.__frames.filter((t) => t >= w.__click && t <= w.__done);
    const gaps = f.slice(1).map((t, i) => t - f[i]!);
    const clickEvents = w.__events.filter((e) => ['pointerdown', 'pointerup', 'click'].includes(e.name));
    return {
      fps: 1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length),
      over33: gaps.filter((g) => g > 33.4).length / gaps.length,
      moveMs: w.__moved - w.__click,
      inputMs: Math.max(0, ...clickEvents.map((e) => e.duration)),
    };
  });
  console.log(`perf 4x: ${r.fps.toFixed(1)} fps, ${(r.over33 * 100).toFixed(1)}% frames over 33 ms, cursors moved after ${r.moveMs.toFixed(0)} ms, input event ${r.inputMs.toFixed(0)} ms`);
  expect(r.fps).toBeGreaterThanOrEqual(50);
  expect(r.over33).toBeLessThanOrEqual(0.05);
  expect(r.moveMs).toBeLessThanOrEqual(100);
  expect(r.inputMs).toBeLessThanOrEqual(150);
});
