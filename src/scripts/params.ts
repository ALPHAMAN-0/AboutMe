// Query parameters for tests and the owner (brief: ?seed, ?skip; ?timeline and ?debug from 4f).

export interface Params {
  /** A fixed seed for every rebuild's randomness, or undefined for a random one. */
  seed: number | undefined;
  /** Jump every rebuild straight to its end state. */
  skip: boolean;
}

/** Reads `?seed=<non-negative integer>` and `?skip=1`; anything else is ignored. */
export function parseParams(search: string): Params {
  const q = new URLSearchParams(search);
  const raw = q.get('seed');
  const seed = raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
  return { seed: seed !== undefined && Number.isSafeInteger(seed) ? seed : undefined, skip: q.get('skip') === '1' };
}
