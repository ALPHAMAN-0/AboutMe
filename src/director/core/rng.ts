// A seeded pseudo-random generator (mulberry32), so `?seed=<n>` reproduces every rebuild.

export type Rng = () => number;

const INCREMENT = 0x6d2b79f5;
const SHIFT_A = 15;
const SHIFT_B = 7;
const SHIFT_C = 14;
const MIX = 61;
const UINT32_RANGE = 0x100000000;

/** Returns a generator of numbers in [0, 1) that is fully determined by `seed`. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + INCREMENT) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> SHIFT_A), t | 1);
    t ^= t + Math.imul(t ^ (t >>> SHIFT_B), t | MIX);
    return ((t ^ (t >>> SHIFT_C)) >>> 0) / UINT32_RANGE;
  };
}

/** A number in [-1, 1). */
export const signed = (rng: Rng): number => rng() * 2 - 1;
