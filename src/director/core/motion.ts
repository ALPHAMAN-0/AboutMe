// Human-like cursor motion, pure: Fitts's-law durations, curved Bézier paths with a seeded wobble
// and overshoot, and the Writer's typing cadence.
import type { Preset } from '../../config/choreo';
import { signed, type Rng } from './rng';
import type { Path, Point } from './types';

const CUBIC = 3;
/** Control points sit a third and two thirds of the way along, so an unbent path is a straight line. */
const THIRD = 1 / CUBIC;
const TWO_THIRDS = 2 / CUBIC;

export const distance = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Fitts's law: aMs + bMs · log2(1 + D / W), with W at least `minWidthPx`. */
export function fittsMs(d: number, width: number, fitts: Preset['fitts']): number {
  const w = Math.max(width, fitts.minWidthPx);
  return fitts.aMs + fitts.bMs * Math.log2(1 + Math.max(0, d) / w);
}

const direction = (from: Point, to: Point): Point => {
  const d = distance(from, to);
  return d > 0 ? { x: (to.x - from.x) / d, y: (to.y - from.y) / d } : { x: 0, y: 0 };
};

/** Bézier control points bent sideways by a seeded amount, with a little wobble. */
function controls(from: Point, to: Point, rng: Rng, curvature: number, jitterPx: number): { c1: Point; c2: Point } {
  const d = distance(from, to);
  const dir = direction(from, to);
  const normal = { x: -dir.y, y: dir.x };
  const bend = d * curvature * signed(rng);
  const wobble = Math.min(jitterPx, d * curvature);
  const control = (t: number): Point => {
    const base = lerp(from, to, t);
    return { x: base.x + normal.x * bend + signed(rng) * wobble, y: base.y + normal.y * bend + signed(rng) * wobble };
  };
  return { c1: control(THIRD), c2: control(TWO_THIRDS) };
}

/** A curved path from `from` to `to` that overshoots slightly along its direction, then settles. */
export function travelPath(from: Point, to: Point, rng: Rng, p: Preset['path']): Path {
  const d = distance(from, to);
  const dir = direction(from, to);
  const { c1, c2 } = controls(from, to, rng, p.curvature, p.jitterPx);
  const amount = Math.min(p.overshootPx, d * p.curvature) * (p.overshootMinShare + (1 - p.overshootMinShare) * rng());
  return { from, c1, c2, overshoot: { x: to.x + dir.x * amount, y: to.y + dir.y * amount }, to, settle: p.settle };
}

/** A gentle path with no overshoot and no settle, for sweeps that must pass exactly over blocks. */
export function glidePath(from: Point, to: Point, rng: Rng, p: Preset['sweepPath']): Path {
  const { c1, c2 } = controls(from, to, rng, p.curvature, p.jitterPx);
  return { from, c1, c2, overshoot: to, to, settle: 0 };
}

const cubic = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const u = 1 - t;
  const a = u * u * u;
  const b = CUBIC * u * u * t;
  const c = CUBIC * u * t * t;
  const e = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + e * p3.x, y: a * p0.y + b * p1.y + c * p2.y + e * p3.y };
};

const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

/** The point at progress `t` (0 to 1): along the curve to the overshoot, then settling onto `to`. */
export function pointOnPath(path: Path, t: number): Point {
  if (t <= 0) return path.from;
  if (t >= 1) return path.to;
  const split = 1 - path.settle;
  if (t < split) return cubic(path.from, path.c1, path.c2, path.overshoot, t / split);
  return lerp(path.overshoot, path.to, easeOut((t - split) / path.settle));
}

/**
 * When each character appears, in ms from the start of typing. Each gap lies within the preset's
 * cadence range; `scale` below 1 pulls gaps toward the fastest cadence to fit the budget.
 */
export function typingOffsets(chars: number, rng: Rng, typing: Preset['typing'], scale: number): number[] {
  let t = 0;
  return Array.from({ length: chars }, () => {
    const raw = typing.minMs + (typing.maxMs - typing.minMs) * rng() ** typing.skew;
    t += typing.minMs + (raw - typing.minMs) * scale;
    return t;
  });
}
