import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultPreset as p } from '../../../src/config/choreo';
import { plan } from '../../../src/director/core/plan';
import type { LayoutState, Task } from '../../../src/director/core/types';

const fixture = (name: string): LayoutState => JSON.parse(readFileSync(`tests/fixtures/layouts/${name}.json`, 'utf8'));
const kinds = (tasks: Task[]) => tasks.map((t) => t.kind);

describe('plan', () => {
  it('returns no tasks for identical states', () => {
    const state = fixture('index-desktop');
    expect(plan(state, state, p)).toEqual([]);
  });

  it('throws when the block sets differ', () => {
    const a = fixture('index-desktop');
    const b = { ...a, blocks: a.blocks.slice(1) };
    expect(() => plan(a, b, p)).toThrow(/same blocks/);
  });

  it('orders guide first, then moves, restyle, type, and review last', () => {
    const tasks = plan(fixture('index-desktop'), fixture('board-desktop'), p);
    const k = kinds(tasks);
    expect(k[0]).toBe('guide');
    expect(k.at(-1)).toBe('review');
    const firstNonMove = k.findIndex((kind, i) => i > 0 && kind !== 'move');
    expect(k.slice(1, firstNonMove).every((kind) => kind === 'move')).toBe(true);
    expect(k.slice(firstNonMove, -1)).toEqual(['restyle', 'type']);
  });

  it('moves the block that holds changed copy first, and makes typing wait for that move', () => {
    const tasks = plan(fixture('index-desktop'), fixture('board-desktop'), p);
    const firstMove = tasks.find((t) => t.kind === 'move');
    const type = tasks.find((t) => t.kind === 'type');
    expect(firstMove && 'block' in firstMove ? firstMove.block : '').toBe('hero');
    expect(type && type.kind === 'type' ? type.after : '').toBe('move:hero');
  });

  it('gives no task to blocks that are off screen before and after', () => {
    const before = fixture('index-desktop');
    const after = fixture('board-desktop');
    const moved = new Set(plan(before, after, p).flatMap((t) => (t.kind === 'move' ? [t.block] : [])));
    for (const [i, block] of after.blocks.entries()) {
      const from = before.blocks[i]!.rect;
      const offBefore = from.y > before.viewport.h + p.offscreenMarginPx;
      const offAfter = block.rect.y > after.viewport.h + p.offscreenMarginPx;
      if (offBefore && offAfter) expect(moved.has(block.id), block.id).toBe(false);
    }
    expect(moved.size).toBeGreaterThan(0);
  });

  it('ignores changes at or below the threshold, and skips restyle and type when paint and copy match', () => {
    const before = fixture('index-desktop');
    const nudged: LayoutState = {
      ...before,
      blocks: before.blocks.map((b, i) => (i === 1 ? { ...b, rect: { ...b.rect, x: b.rect.x + p.moveThresholdPx } } : b)),
    };
    expect(plan(before, nudged, p)).toEqual([]);
    const shifted: LayoutState = {
      ...before,
      blocks: before.blocks.map((b, i) => (i === 1 ? { ...b, rect: { ...b.rect, x: b.rect.x + 40 } } : b)),
    };
    expect(kinds(plan(before, shifted, p))).toEqual(['guide', 'move', 'review']);
  });

  it('sorts restyle and review blocks top to bottom, and includes only on-screen blocks', () => {
    const after = fixture('sheet-desktop');
    const tasks = plan(fixture('board-desktop'), after, p);
    for (const task of tasks) {
      if (task.kind !== 'restyle' && task.kind !== 'review') continue;
      const ys = task.blocks.map((b) => b.rect.y);
      expect(ys).toEqual([...ys].sort((a, b) => a - b));
      for (const b of task.blocks) expect(b.rect.y).toBeLessThan(after.viewport.h + p.offscreenMarginPx);
    }
  });

  it('skips typing and restyle for off-screen blocks, and rejects a rect that is not finite', () => {
    const before = fixture('index-desktop');
    const far = (s: LayoutState): LayoutState => ({ ...s, blocks: s.blocks.map((b) => ({ ...b, rect: { ...b.rect, y: b.rect.y + 5000 } })) });
    const changed: LayoutState = { ...far(before), paint: 'other', copy: { headline: { ...before.copy.headline!, text: 'Elsewhere' } } };
    expect(plan(far(before), changed, p)).toEqual([]);
    const broken: LayoutState = { ...before, blocks: before.blocks.map((b, i) => (i === 0 ? { ...b, rect: { ...b.rect, w: Number.NaN } } : b)) };
    expect(() => plan(before, broken, p)).toThrow(/not finite/);
  });

  it('types without waiting when the copy block does not move', () => {
    const before = fixture('index-desktop');
    const after: LayoutState = { ...before, copy: { headline: { ...before.copy.headline!, text: 'A new headline' } } };
    const tasks = plan(before, after, p);
    expect(kinds(tasks)).toEqual(['guide', 'type', 'review']);
    const type = tasks[1];
    expect(type?.kind === 'type' && type.after).toBeFalsy();
  });
});
