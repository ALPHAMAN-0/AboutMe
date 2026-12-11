import { describe, expect, it } from 'vitest';
import { parseParams } from '../../src/scripts/params';

describe('parseParams', () => {
  it('reads a non-negative integer seed and skip=1', () => {
    expect(parseParams('?seed=42&skip=1')).toEqual({ seed: 42, skip: true });
    expect(parseParams('?seed=0')).toEqual({ seed: 0, skip: false });
  });
  it('ignores seeds that are not plain non-negative safe integers, and skip values other than 1', () => {
    for (const bad of ['-1', '1.5', 'abc', '', '1e3', ' 7', '99999999999999999999']) {
      expect(parseParams(`?seed=${encodeURIComponent(bad)}`).seed, bad).toBeUndefined();
    }
    expect(parseParams('?skip=true').skip).toBe(false);
    expect(parseParams('').skip).toBe(false);
  });
});
