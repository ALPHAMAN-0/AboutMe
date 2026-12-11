import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultPreset as p, type Preset } from '../../../src/config/choreo';
import { plan } from '../../../src/director/core/plan';
import { createRng } from '../../../src/director/core/rng';
import { criticalOrder, parkPoint, schedule, swarmPoint } from '../../../src/director/core/schedule';
import { ROLES, TIMED_STEPS, type CastMember, type LayoutState, type Role, type Schedule, type Step, type Task } from '../../../src/director/core/types';

const fixture = (name: string): LayoutState => JSON.parse(readFileSync(`tests/fixtures/layouts/${name}.json`, 'utf8'));
const member = (role: Role, speed = 1): CastMember => ({ id: role, role, speed });
const FULL_CAST = ROLES.map((role) => member(role));
const MOBILE_CAST = p.mobileCast.map((role) => member(role));
const ORIGIN = { x: 700, y: 450 };
const options = (state: LayoutState, preset: Preset = p) => ({ origin: ORIGIN, viewport: state.viewport, preset });
const timed = (s: Step): s is Extract<Step, { duration: number }> => (TIMED_STEPS as readonly string[]).includes(s.kind);
const end = (s: Extract<Step, { duration: number }>) => s.at + s.duration;
const EPS = 1e-6;

/** Every rule a schedule must keep, whatever the layout, cast or seed. */
function expectValid(result: Schedule, tasks: readonly Task[], preset: Preset = p) {
  expect(result.totalMs).toBeLessThanOrEqual(preset.budgetMs);
  expect(result.overBudget).toBe(false);
  // Beat 1: every cursor reaches the origin within swarmMs (brief: at most 300 ms).
  const swarms = result.steps.filter((s) => s.kind === 'swarm');
  expect(swarms).toHaveLength(result.cursors.length);
  for (const s of swarms) expect(end(s)).toBeLessThanOrEqual(preset.swarmMs + EPS);
  expect(preset.swarmMs).toBeLessThanOrEqual(300);
  // A cursor does one timed thing at a time.
  for (const cursor of result.cursors) {
    const mine = result.steps.filter((s) => s.cursor === cursor).filter(timed);
    for (let i = 1; i < mine.length; i += 1) expect(mine[i]!.at, `${cursor} overlaps`).toBeGreaterThanOrEqual(end(mine[i - 1]!) - EPS);
  }
  // Steps are sorted, and every cursor parks last.
  for (let i = 1; i < result.steps.length; i += 1) expect(result.steps[i]!.at).toBeGreaterThanOrEqual(result.steps[i - 1]!.at);
  for (const cursor of result.cursors) expect(result.steps.filter((s) => s.cursor === cursor).at(-1)?.kind).toBe('park');
  // Moves are never compressed below their minimums.
  for (const s of result.steps) {
    if (s.kind === 'drag') expect(s.duration).toBeGreaterThanOrEqual(preset.drag.minMs - EPS);
    if (s.kind === 'press') expect(s.duration).toBeGreaterThanOrEqual(preset.press.minMs - EPS);
  }
  // Typing keeps the brief's cadence, and starts after the move it waits for (task.after) has finished.
  for (const s of result.steps.filter((x) => x.kind === 'type')) {
    s.offsets.forEach((t, i) => {
      const gap = t - (i === 0 ? 0 : s.offsets[i - 1]!);
      expect(gap).toBeGreaterThanOrEqual(preset.typing.minMs - EPS);
      expect(gap).toBeLessThanOrEqual(preset.typing.maxMs + EPS);
    });
    const task = tasks.find((t) => t.kind === 'type' && t.key === s.key);
    const awaited = task?.kind === 'type' && task.after ? tasks.find((t) => t.id === task.after) : undefined;
    if (awaited?.kind === 'move') {
      const release = result.steps.find((x) => x.kind === 'release' && x.block === awaited.block);
      expect(release, `release of ${awaited.block}`).toBeDefined();
      if (release?.kind === 'release') expect(s.at).toBeGreaterThanOrEqual(end(release) - EPS);
    }
  }
  // Each paint or check mark lands while its cursor is on that block. A block just outside the
  // viewport (still within the off-screen margin) is marked from the nearest viewport edge.
  for (const mark of result.steps.filter((s) => s.kind === 'paint' || s.kind === 'check')) {
    // Where the cursor is: the end of its last travel or drag (a drag can leave it on the spot already).
    const last = result.steps.filter((s) => s.cursor === mark.cursor && (s.kind === 'travel' || s.kind === 'drag') && end(s) <= mark.at + EPS).at(-1);
    const at = last?.kind === 'travel' ? last.path.to : last?.kind === 'drag' ? last.to : undefined;
    const block = tasks.flatMap((t) => (t.kind === 'restyle' || t.kind === 'review' ? t.blocks : [])).find((b) => b.id === mark.block);
    expect(at, `the cursor's position at ${mark.kind} ${mark.block}`).toBeDefined();
    if (at && block) {
      const r = block.rect;
      const m = preset.offscreenMarginPx + 1;
      const near = at.x >= r.x - m && at.x <= r.x + r.w + m && at.y >= r.y - m && at.y <= r.y + r.h + m;
      expect(near, `${mark.kind} ${mark.block}`).toBe(true);
    }
  }
  // Every task got done: one drag per move, one type per type task, one flash, a paint per restyled block.
  const count = (kind: Step['kind']) => result.steps.filter((s) => s.kind === kind).length;
  expect(count('drag')).toBe(tasks.filter((t) => t.kind === 'move').length);
  expect(count('type')).toBe(tasks.filter((t) => t.kind === 'type').length);
  expect(count('flash')).toBe(tasks.some((t) => t.kind === 'guide') ? 1 : 0);
  const restyle = tasks.find((t) => t.kind === 'restyle');
  expect(count('paint')).toBe(restyle && restyle.kind === 'restyle' ? restyle.blocks.length : 0);
  // The review starts after every other piece of work has ended.
  const review = result.steps.find((s) => s.kind === 'label' && s.verb === 'proofing');
  if (review) {
    const reviewing = (s: Step) => s.cursor === review.cursor && s.at >= review.at;
    const others = result.steps.filter((s) => !['swarm', 'park', 'label'].includes(s.kind) && !reviewing(s));
    for (const s of others) expect('duration' in s ? end(s) : s.at, `${s.kind} before the review`).toBeLessThanOrEqual(review.at + EPS);
  }
}

const VARIANTS = ['index', 'board', 'sheet'];
const pairs = VARIANTS.flatMap((a) => VARIANTS.filter((b) => b !== a).map((b) => [a, b] as const));

describe('schedule on the real layouts', () => {
  for (const size of ['desktop', 'phone'] as const) {
    for (const [a, b] of pairs) {
      it(`${a} → ${b} on ${size} fits the budget and keeps every rule`, () => {
        const before = fixture(`${a}-${size}`);
        const after = fixture(`${b}-${size}`);
        const tasks = plan(before, after, p);
        const cast = size === 'desktop' ? FULL_CAST : MOBILE_CAST;
        expectValid(schedule(tasks, cast, 1, options(after)), tasks);
      });
    }
  }
});

describe('schedule', () => {
  const before = fixture('index-desktop');
  const after = fixture('board-desktop');
  const tasks = plan(before, after, p);

  it('is deterministic for a seed, and a different seed changes the paths', () => {
    expect(schedule(tasks, FULL_CAST, 7, options(after))).toEqual(schedule(tasks, FULL_CAST, 7, options(after)));
    expect(schedule(tasks, FULL_CAST, 8, options(after)).steps).not.toEqual(schedule(tasks, FULL_CAST, 7, options(after)).steps);
  });

  it('returns an empty schedule for no tasks, and rejects an empty cast', () => {
    const empty = schedule([], FULL_CAST, 1, options(after));
    expect(empty.steps).toEqual([]);
    expect(empty.totalMs).toBe(0);
    expect(() => schedule(tasks, [], 1, options(after))).toThrow(/cast is empty/);
  });

  it('gives each task kind to its preferred role when that role is free', () => {
    const result = schedule(tasks, FULL_CAST, 1, options(after));
    const who = (kind: Step['kind']) => result.steps.find((s) => s.kind === kind)?.cursor;
    expect(who('flash')).toBe('planner');
    expect(who('swatch')).toBe('designer');
    expect(who('type')).toBe('writer');
    expect(who('check')).toBe('reviewer');
    expect(result.steps.find((s) => s.kind === 'drag' && s.block === 'hero')?.cursor).toBe('architect');
  });

  it('falls back to another role when a role is missing from the cast', () => {
    const result = schedule(tasks, MOBILE_CAST, 1, options(after));
    expect(result.steps.find((s) => s.kind === 'flash')?.cursor).toBe('architect');
    expect(result.steps.find((s) => s.kind === 'type')?.cursor).toBe('designer');
    // A lone cursor does every task (the brief's casts have at least 3, so no budget is asserted here).
    const alone = schedule(tasks, [member('writer')], 1, options(after));
    expect(new Set(alone.steps.map((s) => s.cursor))).toEqual(new Set(['writer']));
    expect(alone.steps.filter((s) => s.kind === 'drag')).toHaveLength(tasks.filter((t) => t.kind === 'move').length);
  });

  it('compresses durations to fit a tight budget, and reports when even the minimum does not fit', () => {
    const tight = { ...p, budgetMs: 2200 };
    const fitted = schedule(tasks, FULL_CAST, 1, options(after, tight));
    expect(fitted.scale).toBeLessThan(1);
    expectValid(fitted, tasks, tight);
    const impossible = schedule(tasks, FULL_CAST, 1, options(after, { ...p, budgetMs: 400 }));
    expect(impossible.overBudget).toBe(true);
    expect(impossible.scale).toBe(p.minScale);
  });

  it('places swarm and park points where the preset says', () => {
    const vp = { w: 1000, h: 800 };
    expect(parkPoint(0, vp, p.park)).toEqual({ x: vp.w - p.park.marginPx, y: vp.h - p.park.marginPx });
    expect(parkPoint(2, vp, p.park).x).toBe(vp.w - p.park.marginPx - 2 * p.park.spacingPx);
    const s = swarmPoint(0, 4, ORIGIN, p.swarmSpreadPx);
    expect(Math.hypot(s.x - ORIGIN.x, s.y - ORIGIN.y)).toBeCloseTo(p.swarmSpreadPx);
  });

  it('keeps the full pace when a small rebuild fits the budget', () => {
    const one = plan(before, { ...before, blocks: before.blocks.map((b, i) => (i === 1 ? { ...b, rect: { ...b.rect, x: b.rect.x + 40 } } : b)) }, p);
    const result = schedule(one, FULL_CAST, 1, options(before));
    expect(result.scale).toBe(1);
    expectValid(result, one);
  });

  it('handles sweeps over no block or one block, a missing move, and empty text', () => {
    const block = before.blocks[1]!;
    const edge: Task[] = [
      { kind: 'restyle', id: 'restyle', swatch: 'color-paper', blocks: [] },
      { kind: 'type', id: 'type:a', block: 'hero', key: 'a', text: '', start: { x: 10, y: 10 }, after: 'move:missing' },
      { kind: 'review', id: 'review', blocks: [block] },
    ];
    const result = schedule(edge, FULL_CAST, 1, options(before));
    expect(result.steps.filter((s) => s.kind === 'paint')).toHaveLength(0);
    const type = result.steps.find((s) => s.kind === 'type');
    expect(type).toMatchObject({ duration: 0, offsets: [] });
    const checks = result.steps.filter((s) => s.kind === 'check');
    expect(checks).toHaveLength(1);
    const review = result.steps.find((s) => s.kind === 'travel' && s.cursor === checks[0]!.cursor && s.at <= checks[0]!.at);
    expect(review).toBeDefined();
    const emptyReview = schedule([{ kind: 'review', id: 'review', blocks: [] }], FULL_CAST, 1, options(before));
    expect(emptyReview.steps.filter((s) => s.kind === 'check')).toHaveLength(0);
  });

  it('reports a text too long for the budget instead of breaking the cadence', () => {
    const long: Task[] = [{ kind: 'type', id: 'type:headline', block: 'hero', key: 'headline', text: 'x'.repeat(140), start: { x: 10, y: 10 } }];
    const result = schedule(long, FULL_CAST, 1, options(before));
    expect(result.overBudget).toBe(true);
    expect(result.scale).toBe(p.minScale);
  });

  it('rejects a cursor speed that is not above 0', () => {
    expect(() => schedule(tasks, [{ ...member('architect'), speed: 0 }], 1, options(after))).toThrow(/speed above 0/);
    expect(() => schedule(tasks, [{ ...member('architect'), speed: Number.NaN }], 1, options(after))).toThrow(/speed above 0/);
  });

  it('hands out the critical path first: guide, awaited move, typing, other moves, restyle, review', () => {
    const order: string[] = criticalOrder(tasks).map((t) => (t.kind === 'move' ? (t.block === 'hero' ? 'awaited-move' : 'move') : t.kind));
    const firstOf = (k: string) => order.indexOf(k);
    expect(order[0]).toBe('guide');
    expect(firstOf('awaited-move')).toBeLessThan(firstOf('type'));
    expect(firstOf('type')).toBeLessThan(firstOf('move'));
    expect(order.lastIndexOf('move')).toBeLessThan(firstOf('restyle'));
    expect(order.at(-1)).toBe('review');
  });

  it('labels each task with its verb', () => {
    const labels = schedule(tasks, FULL_CAST, 1, options(after)).steps.filter((s) => s.kind === 'label');
    expect(new Set(labels.map((l) => (l.kind === 'label' ? l.verb : '')))).toEqual(new Set(['ruling', 'moving', 'inking', 'setting', 'proofing']));
  });
});

describe('schedule property: 500 random layouts always fit and keep every rule', () => {
  const ids = fixture('index-desktop').blocks.map((b) => b.id);
  const viewports = [
    { w: 1440, h: 900 },
    { w: 768, h: 1024 },
    { w: 390, h: 844 },
  ];
  const randomState = (rng: () => number, viewport: { w: number; h: number }, variant: string, text: string): LayoutState => ({
    variant,
    viewport,
    blocks: ids.map((id) => {
      const w = 40 + rng() * viewport.w * 0.9;
      const h = 30 + rng() * 500;
      return { id, rect: { x: rng() * (viewport.w - w), y: -200 + rng() * (viewport.h * 2), w, h } };
    }),
    copy: { headline: { block: 'hero', text, start: { x: rng() * viewport.w, y: rng() * viewport.h } } },
    paint: variant,
    swatch: 'color-paper',
  });

  it('holds for random viewports, casts, headlines of up to 40 characters and seeds', () => {
    const rng = createRng(2026);
    for (let i = 0; i < 500; i += 1) {
      const viewport = viewports[i % viewports.length]!;
      const headline = 'x'.repeat(1 + Math.floor(rng() * 40));
      const before = randomState(rng, viewport, 'a', 'y'.repeat(1 + Math.floor(rng() * 40)));
      const after = randomState(rng, viewport, rng() < 0.8 ? 'b' : 'a', headline);
      // Only casts the site can have: the full five, the preset's mobile three, the five minus one
      // role (cursors.json allows 4 to 6), or six with a second architect.
      const shapes = [FULL_CAST, MOBILE_CAST, FULL_CAST.filter((_, k) => k !== i % FULL_CAST.length), [...FULL_CAST, { ...member('architect'), id: 'architect-2' }]];
      const cast = shapes[Math.floor(rng() * shapes.length)]!.map((c) => ({ ...c, speed: 0.8 + rng() * 0.6 }));
      const tasks = plan(before, after, p);
      const result = schedule(tasks, cast, Math.floor(rng() * 1e6), { origin: { x: rng() * viewport.w, y: rng() * viewport.h }, viewport, preset: p });
      expectValid(result, tasks);
    }
  });
});
