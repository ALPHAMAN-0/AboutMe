// schedule(tasks, cast, seed, options): who does what, when, and along which path (ADR-0009). Pure.
//
// Tasks are handed out in critical-path order (criticalOrder). Each goes to the cursor that would
// finish it first, with a penalty per step down the task's role list, so the preferred role wins
// unless it is busy. Dependencies hold: typing waits for its block's move, the review waits for
// everything handed out before it. The guide is handed out first but overlaps the first moves: the
// grid flashes while the others fan out.
//
// Cursors are assigned once, at the preset's pace. If that runs over the budget, durations are
// compressed by the largest factor that fits, keeping one assignment, so the total only grows with
// the factor and a binary search finds it exactly. If the full-pace assignment cannot fit even at
// the most compression, the assignment chosen at the most compression is used instead.
import type { Preset, Timing } from '../../config/choreo';
import { distance, fittsMs, glidePath, travelPath, typingOffsets } from './motion';
import { createRng, type Rng } from './rng';
import type { BlockState, CastMember, Path, Point, Rect, Schedule, Size, Step, Task, TaskKind, Verb } from './types';

export interface ScheduleOptions {
  origin: Point;
  viewport: Size;
  preset: Preset;
}

interface CursorState {
  member: CastMember;
  index: number;
  pos: Point;
  free: number;
}

interface Context {
  p: Preset;
  viewport: Size;
  scale: number;
  rng: Rng;
  steps: Step[];
  ends: Map<string, number>;
}

const VERBS: Record<TaskKind, Verb> = {
  guide: 'ruling',
  move: 'moving',
  restyle: 'inking',
  type: 'setting',
  review: 'proofing',
};

/** The hand-out order, critical path first (see criticalOrder). */
const ORDER = ['guide', 'awaited-move', 'type', 'move', 'restyle', 'review'] as const;
/** Binary-search steps when fitting the budget; 2^-14 of the scale range is finer than a frame. */
const SEARCH_STEPS = 14;
const MIDPOINT = 0.5;
/** A block's centre, and the most a grab or check point may sit in from its corner, as a share of its size. */
const CENTRE = 0.5;
const FULL_TURN = 2 * Math.PI;

const clamp = (p: Point, viewport: Size): Point => ({
  x: Math.min(Math.max(p.x, 0), viewport.w),
  y: Math.min(Math.max(p.y, 0), viewport.h),
});

/** Where cursor `index` rests, off to the bottom right, before the swarm and after parking. */
export function parkPoint(index: number, viewport: Size, park: Preset['park']): Point {
  return { x: viewport.w - park.marginPx - index * park.spacingPx, y: viewport.h - park.marginPx };
}

/** Where cursor `index` of `count` gathers around the click origin in beat 1. */
export function swarmPoint(index: number, count: number, origin: Point, spreadPx: number): Point {
  const angle = (index / count) * FULL_TURN;
  return { x: origin.x + Math.cos(angle) * spreadPx, y: origin.y + Math.sin(angle) * spreadPx };
}

const grabPoint = (rect: Rect, inset: Point): Point => ({
  x: rect.x + Math.min(inset.x, rect.w * CENTRE),
  y: rect.y + Math.min(inset.y, rect.h * CENTRE),
});

const checkPoint = (rect: Rect, inset: Point): Point => ({
  x: rect.x + rect.w - Math.min(inset.x, rect.w * CENTRE),
  y: rect.y + Math.min(inset.y, rect.h * CENTRE),
});

const centre = (rect: Rect): Point => ({ x: rect.x + rect.w * CENTRE, y: rect.y + rect.h * CENTRE });

/**
 * The order tasks are handed out, critical path first: the guide, the moves that typing waits
 * for, the typing (the longest chain), the other moves, then the restyle sweep (so it goes to
 * whoever frees up first), and the review.
 */
export function criticalOrder(tasks: readonly Task[]): Task[] {
  const awaited = new Set(tasks.flatMap((t) => (t.kind === 'type' && t.after ? [t.after] : [])));
  const rank = (t: Task): number => ORDER.indexOf(t.kind === 'move' && awaited.has(t.id) ? 'awaited-move' : t.kind);
  return [...tasks].sort((a, b) => rank(a) - rank(b));
}

const timed = (ctx: Context, t: Timing): number => Math.max(t.minMs, t.ms * ctx.scale);

const travelMs = (ctx: Context, from: Point, to: Point, width: number, speed: number): number =>
  Math.max(ctx.p.travelMinMs, (fittsMs(distance(from, to), width, ctx.p.fitts) * ctx.scale) / speed);

/** A travel path that never overshoots out of the viewport. */
const travel = (ctx: Context, from: Point, to: Point): Path => {
  const path = travelPath(from, to, ctx.rng, ctx.p.path);
  return { ...path, overshoot: clamp(path.overshoot, ctx.viewport) };
};

/** When a task may start: typing after its move, the review after everything handed out before it. */
function ready(ctx: Context, task: Task): number {
  if (task.kind === 'type' && task.after) return ctx.ends.get(task.after) ?? 0;
  if (task.kind === 'review') return Math.max(0, ...ctx.ends.values());
  return 0;
}

/** Where a task starts, how wide its target is (for Fitts), and about how long its work takes. */
function shape(ctx: Context, task: Task, from: Point): { to: Point; width: number; work: number } {
  const { p, viewport } = ctx;
  switch (task.kind) {
    case 'guide':
      return { to: from, width: p.fitts.minWidthPx, work: timed(ctx, p.flash) };
    case 'move':
      return {
        to: clamp(grabPoint(task.from, p.grabInsetPx), viewport),
        width: Math.min(task.from.w, task.from.h),
        work: timed(ctx, p.press) + timed(ctx, p.drag) + timed(ctx, p.release),
      };
    case 'restyle': {
      const first = task.blocks[0];
      return {
        to: first ? clamp(centre(first.rect), viewport) : from,
        width: first ? Math.min(first.rect.w, first.rect.h) : p.fitts.minWidthPx,
        work: timed(ctx, p.swatch) + (first ? timed(ctx, p.sweep) : 0),
      };
    }
    case 'type': {
      const meanGap = p.typing.minMs + ((p.typing.maxMs - p.typing.minMs) * ctx.scale) / (p.typing.skew + 1);
      return { to: clamp(task.start, viewport), width: p.fitts.minWidthPx, work: task.text.length * meanGap };
    }
    case 'review': {
      const first = task.blocks[0];
      return {
        to: first ? clamp(checkPoint(first.rect, p.grabInsetPx), viewport) : from,
        width: p.fitts.minWidthPx,
        work: first ? timed(ctx, p.review) : 0,
      };
    }
  }
}

/** The cursor that would finish `task` first, counting a penalty per step down its role list. */
function pick(ctx: Context, task: Task, cursors: readonly CursorState[]): CursorState {
  const roles = ctx.p.roles[task.kind];
  const preferred = cursors.filter((c) => roles.includes(c.member.role));
  const pool = preferred.length > 0 ? preferred : cursors;
  const score = (cursor: CursorState): number => {
    const rank = roles.includes(cursor.member.role) ? roles.indexOf(cursor.member.role) : roles.length;
    const s = shape(ctx, task, cursor.pos);
    const start = Math.max(cursor.free, ready(ctx, task));
    return start + travelMs(ctx, cursor.pos, s.to, s.width, cursor.member.speed) + s.work + rank * ctx.p.rolePenaltyMs;
  };
  // `cursors` is never empty (schedule() rejects an empty cast), so neither is `pool`.
  return pool.reduce((best, cursor) => (score(cursor) < score(best) ? cursor : best));
}

/**
 * A sweep over blocks: the cursor glides from point to point, and an instant (`paint` or `check`)
 * marks each block as the cursor arrives on it. Time per leg follows its length.
 */
function sweep(
  ctx: Context,
  c: CursorState,
  at: number,
  duration: number,
  blocks: readonly BlockState[],
  point: (r: Rect) => Point,
  kind: 'paint' | 'check',
): number {
  const points = blocks.map((block) => clamp(point(block.rect), ctx.viewport));
  const legs = points.slice(1).map((to, i) => distance(points[i] ?? to, to));
  const length = legs.reduce((sum, leg) => sum + leg, 0);
  let t = at;
  blocks.forEach((block, i) => {
    const to = points[i];
    if (i > 0 && to) {
      const leg = length > 0 ? (duration * (legs[i - 1] ?? 0)) / length : duration / legs.length;
      ctx.steps.push({ kind: 'travel', cursor: c.member.id, at: t, duration: leg, path: glidePath(c.pos, to, ctx.rng, ctx.p.sweepPath) });
      t += leg;
      c.pos = to;
    }
    ctx.steps.push({ kind, cursor: c.member.id, at: t, block: block.id });
  });
  return t;
}

/** Emits the steps of one task for cursor `c`. Returns when the cursor is free again. */
function emit(ctx: Context, task: Task, c: CursorState): number {
  const { p, steps } = ctx;
  const id = c.member.id;
  const s = shape(ctx, task, c.pos);
  let t = Math.max(c.free, ready(ctx, task));
  const label: Step = { kind: 'label', cursor: id, at: t, verb: VERBS[task.kind] };
  steps.push(task.kind === 'move' || task.kind === 'type' ? { ...label, block: task.block } : label);

  if (task.kind !== 'guide' && distance(c.pos, s.to) > 0) {
    const duration = travelMs(ctx, c.pos, s.to, s.width, c.member.speed);
    steps.push({ kind: 'travel', cursor: id, at: t, duration, path: travel(ctx, c.pos, s.to) });
    t += duration;
    c.pos = s.to;
  }

  switch (task.kind) {
    case 'guide':
      steps.push({ kind: 'flash', cursor: id, at: t, duration: timed(ctx, p.flash) });
      return t + timed(ctx, p.flash);
    case 'move': {
      const drop = clamp(grabPoint(task.to, p.grabInsetPx), ctx.viewport);
      steps.push({ kind: 'press', cursor: id, at: t, duration: timed(ctx, p.press), block: task.block });
      t += timed(ctx, p.press);
      steps.push({ kind: 'drag', cursor: id, at: t, duration: timed(ctx, p.drag), block: task.block, from: c.pos, to: drop });
      t += timed(ctx, p.drag);
      steps.push({ kind: 'release', cursor: id, at: t, duration: timed(ctx, p.release), block: task.block });
      c.pos = drop;
      return t + timed(ctx, p.release);
    }
    case 'restyle':
      steps.push({ kind: 'swatch', cursor: id, at: t, duration: timed(ctx, p.swatch), token: task.swatch });
      return sweep(ctx, c, t + timed(ctx, p.swatch), timed(ctx, p.sweep), task.blocks, centre, 'paint');
    case 'type': {
      const offsets = typingOffsets(task.text.length, ctx.rng, p.typing, ctx.scale);
      const duration = offsets[offsets.length - 1] ?? 0;
      steps.push({ kind: 'type', cursor: id, at: t, duration, block: task.block, key: task.key, offsets });
      return t + duration;
    }
    case 'review':
      return sweep(ctx, c, t, timed(ctx, p.review), task.blocks, (r) => checkPoint(r, p.grabInsetPx), 'check');
  }
}

/**
 * Builds every step at compression `scale`. Without `assignment` it picks a cursor per task and
 * returns the choice; with one it reuses it, so only durations change.
 */
function build(
  tasks: readonly Task[],
  cast: readonly CastMember[],
  seed: number,
  o: ScheduleOptions,
  scale: number,
  assignment?: ReadonlyMap<string, number>,
) {
  const p = o.preset;
  const ctx: Context = { p, viewport: o.viewport, scale, rng: createRng(seed), steps: [], ends: new Map() };
  const latest = p.swarmMs * p.swarmStaggerMaxShare;
  const cursors: CursorState[] = cast.map((member, index) => {
    const at = Math.min(index * p.swarmStaggerMs, latest);
    const to = clamp(swarmPoint(index, cast.length, o.origin, p.swarmSpreadPx), o.viewport);
    ctx.steps.push({ kind: 'swarm', cursor: member.id, at, duration: p.swarmMs - at, to });
    return { member, index, pos: to, free: p.swarmMs };
  });

  const chosen = new Map<string, number>();
  for (const task of tasks) {
    const fixed = assignment?.get(task.id);
    const c = (fixed === undefined ? undefined : cursors[fixed]) ?? pick(ctx, task, cursors);
    chosen.set(task.id, c.index);
    const end = emit(ctx, task, c);
    ctx.ends.set(task.id, end);
    c.free = end;
  }

  let totalMs = 0;
  for (const c of cursors) {
    ctx.steps.push({ kind: 'park', cursor: c.member.id, at: c.free, duration: p.parkMs, to: parkPoint(c.index, o.viewport, p.park) });
    totalMs = Math.max(totalMs, c.free + p.parkMs);
  }
  // Array sort is stable, so steps at the same time keep the order they were made in.
  ctx.steps.sort((a, b) => a.at - b.at);
  return { steps: ctx.steps, totalMs, assignment: chosen };
}

/** Assigns `tasks` to `cast` and times every step, deterministically for a given `seed`. */
export function schedule(tasks: readonly Task[], cast: readonly CastMember[], seed: number, options: ScheduleOptions): Schedule {
  if (cast.length === 0) throw new Error('schedule: the cast is empty');
  for (const member of cast) {
    if (!(member.speed > 0) || !Number.isFinite(member.speed)) {
      throw new Error(`schedule: cursor "${member.id}" needs a speed above 0, got ${member.speed}`);
    }
  }
  const budgetMs = options.preset.budgetMs;
  const cursors = cast.map((member) => member.id);
  if (tasks.length === 0) return { seed, scale: 1, budgetMs, totalMs: 0, overBudget: false, cursors, steps: [] };

  const ordered = criticalOrder(tasks);
  const full = build(ordered, cast, seed, options, 1);
  if (full.totalMs <= budgetMs) {
    return { seed, scale: 1, budgetMs, totalMs: full.totalMs, overBudget: false, cursors, steps: full.steps };
  }
  const minScale = options.preset.minScale;
  let assignment = full.assignment;
  let result = build(ordered, cast, seed, options, minScale, assignment);
  if (result.totalMs > budgetMs) {
    const compressed = build(ordered, cast, seed, options, minScale);
    if (compressed.totalMs <= budgetMs) {
      assignment = compressed.assignment;
      result = compressed;
    }
  }
  if (result.totalMs > budgetMs) {
    return { seed, scale: minScale, budgetMs, totalMs: result.totalMs, overBudget: true, cursors, steps: result.steps };
  }
  let low = minScale;
  let high = 1;
  for (let i = 0; i < SEARCH_STEPS; i += 1) {
    const mid = (low + high) * MIDPOINT;
    const attempt = build(ordered, cast, seed, options, mid, assignment);
    if (attempt.totalMs <= budgetMs) {
      low = mid;
      result = attempt;
    } else {
      high = mid;
    }
  }
  return { seed, scale: low, budgetMs, totalMs: result.totalMs, overBudget: false, cursors, steps: result.steps };
}
