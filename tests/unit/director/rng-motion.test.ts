import { describe, expect, it } from 'vitest';
import { defaultPreset as p } from '../../../src/config/choreo';
import { distance, fittsMs, pointOnPath, travelPath, typingOffsets } from '../../../src/director/core/motion';
import { createRng, signed } from '../../../src/director/core/rng';

describe('createRng', () => {
  it('is deterministic per seed and stays in [0, 1)', () => {
    const a = createRng(42);
    const b = createRng(42);
    const values = Array.from({ length: 1000 }, () => a());
    expect(values).toEqual(Array.from({ length: 1000 }, () => b()));
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(createRng(43)()).not.toBe(createRng(42)());
  });
  it('signed() stays in [-1, 1)', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i += 1) {
      const v = signed(rng);
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('fittsMs', () => {
  it('is a at distance 0, grows with distance and shrinks with width', () => {
    expect(fittsMs(0, 100, p.fitts)).toBe(p.fitts.aMs);
    expect(fittsMs(400, 50, p.fitts)).toBeGreaterThan(fittsMs(100, 50, p.fitts));
    expect(fittsMs(400, 200, p.fitts)).toBeLessThan(fittsMs(400, 50, p.fitts));
  });
  it('follows a + b·log2(1 + D/W), with W floored at minWidthPx', () => {
    expect(fittsMs(300, 100, p.fitts)).toBeCloseTo(p.fitts.aMs + p.fitts.bMs * Math.log2(4));
    expect(fittsMs(300, 1, p.fitts)).toBeCloseTo(fittsMs(300, p.fitts.minWidthPx, p.fitts));
    expect(fittsMs(-50, 100, p.fitts)).toBe(p.fitts.aMs);
  });
});

describe('travelPath and pointOnPath', () => {
  const from = { x: 100, y: 700 };
  const to = { x: 900, y: 200 };
  it('starts and ends exactly on its endpoints', () => {
    const path = travelPath(from, to, createRng(1), p.path);
    expect(pointOnPath(path, 0)).toEqual(from);
    expect(pointOnPath(path, 1)).toEqual(to);
    expect(pointOnPath(path, -1)).toEqual(from);
    expect(pointOnPath(path, 2)).toEqual(to);
  });
  it('overshoots by no more than the preset maximum, along the direction of travel', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const path = travelPath(from, to, createRng(seed), p.path);
      expect(distance(path.overshoot, to)).toBeLessThanOrEqual(p.path.overshootPx + 1e-9);
      const dir = { x: (to.x - from.x) / distance(from, to), y: (to.y - from.y) / distance(from, to) };
      expect((path.overshoot.x - to.x) * dir.x + (path.overshoot.y - to.y) * dir.y).toBeGreaterThanOrEqual(0);
    }
  });
  it('is continuous where the curve hands over to the settle', () => {
    const path = travelPath(from, to, createRng(3), p.path);
    const split = 1 - path.settle;
    const before = pointOnPath(path, split - 1e-6);
    const after = pointOnPath(path, split + 1e-6);
    expect(distance(before, after)).toBeLessThan(0.5);
  });
  it('is deterministic per seed and handles a zero-length trip', () => {
    expect(travelPath(from, to, createRng(9), p.path)).toEqual(travelPath(from, to, createRng(9), p.path));
    const still = travelPath(from, from, createRng(9), p.path);
    expect(pointOnPath(still, 0.5)).toEqual(from);
  });
});

describe('typingOffsets', () => {
  it('keeps every gap inside the cadence range and increasing', () => {
    const offsets = typingOffsets(40, createRng(5), p.typing, 1);
    expect(offsets).toHaveLength(40);
    offsets.forEach((t, i) => {
      const gap = t - (i === 0 ? 0 : (offsets[i - 1] ?? 0));
      expect(gap).toBeGreaterThanOrEqual(p.typing.minMs);
      expect(gap).toBeLessThanOrEqual(p.typing.maxMs);
    });
  });
  it('pulls every gap to the fastest cadence at scale 0, and is deterministic', () => {
    const fastest = typingOffsets(10, createRng(5), p.typing, 0);
    expect(fastest.at(-1)).toBeCloseTo(10 * p.typing.minMs);
    expect(typingOffsets(10, createRng(5), p.typing, 1)).toEqual(typingOffsets(10, createRng(5), p.typing, 1));
  });
});
