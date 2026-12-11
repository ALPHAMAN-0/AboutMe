// Motion presets: the one place to change how a rebuild feels (CLAUDE.md change protocol).
// Director code holds no tunable. Times are milliseconds, distances CSS pixels.
// Slice 4f adds the `brisk` and `showcase` presets next to `default`.
import type { TaskKind } from '../director/core/types';
import type { Role } from './roles';

export interface Timing {
  /** Duration at the preset's pace. */
  ms: number;
  /** The shortest the scheduler may compress it to when fitting the budget. */
  minMs: number;
}

export interface Preset {
  /** A rebuild, from the click until the last cursor has faded (brief: at most 3000). */
  budgetMs: number;
  /** The first-visit intro (brief: at most 2000). */
  introBudgetMs: number;
  /** Beat 1: every cursor reaches the click origin within this (brief: at most 300). */
  swarmMs: number;
  /** Delay between cursors leaving their park points for the swarm. */
  swarmStaggerMs: number;
  /** The latest a cursor may leave, as a share of swarmMs, however large the cast. */
  swarmStaggerMaxShare: number;
  /** How far apart the cursors gather around the origin. */
  swarmSpreadPx: number;
  /** The end of beat 3: after its last task, each cursor drifts to its park point and fades. Not compressed. */
  parkMs: number;
  /** Park points: distance from the bottom-right corner, and spacing between cursors. */
  park: { marginPx: number; spacingPx: number };
  /** The most the scheduler may compress task durations, as a factor (0 to 1). */
  minScale: number;
  /** A block moves only if its rect changed by more than this, summed over x, y, w and h. */
  moveThresholdPx: number;
  /** Blocks farther than this outside the viewport, before and after, get no task. */
  offscreenMarginPx: number;
  /** Travel time = aMs + bMs · log2(1 + distance / width) (Fitts's law), then divided by speed. */
  fitts: { aMs: number; bMs: number; minWidthPx: number };
  /** The shortest a travel may take when compressed. */
  travelMinMs: number;
  /**
   * Travel paths: sideways bend as a share of the distance, random wobble, the most a cursor
   * overshoots and the least share of that it uses, and the share of the travel spent settling.
   */
  path: { curvature: number; jitterPx: number; overshootPx: number; overshootMinShare: number; settle: number };
  /** Sweeps (restyle, review) glide from block to block with a gentler bend and no overshoot. */
  sweepPath: { curvature: number; jitterPx: number };
  press: Timing;
  drag: Timing;
  release: Timing;
  flash: Timing;
  swatch: Timing;
  sweep: Timing;
  review: Timing;
  /** Writer cadence per character: minMs + (maxMs - minMs) · u^skew, u uniform (brief: 25 to 70). */
  typing: { minMs: number; maxMs: number; skew: number };
  /** Where a cursor grabs a block: this far in from its top-left corner (or the block's middle if smaller). */
  grabInsetPx: Point;
  /** Score added per step down a task's role list, so the preferred role wins unless it is busy. */
  rolePenaltyMs: number;
  /**
   * Who may do each task, most preferred first. Only if none of these is in the cast does the task
   * go to whichever cursor would finish it first.
   */
  roles: Record<TaskKind, readonly Role[]>;
  /** The three cursors used on narrow screens. */
  mobileCast: readonly Role[];
  /** How the actors move and show (slice 4c): GSAP ease names, the press squash, fades, caret offset. */
  actors: {
    swarmEase: string;
    travelEase: string;
    dragEase: string;
    parkEase: string;
    /** The pointer's scale at the bottom of a press. */
    pressSquash: Point;
    /** The share of a flash, swatch or tick spent fading in, and again fading out. */
    fadeShare: number;
    /** Where the Writer's pointer sits from the caret while typing. */
    caretOffset: Point;
  };
}

interface Point {
  x: number;
  y: number;
}

export const defaultPreset: Preset = {
  budgetMs: 3000,
  introBudgetMs: 2000,
  swarmMs: 280,
  swarmStaggerMs: 20,
  swarmStaggerMaxShare: 0.5,
  swarmSpreadPx: 26,
  parkMs: 200,
  park: { marginPx: 72, spacingPx: 30 },
  minScale: 0.2,
  moveThresholdPx: 1,
  offscreenMarginPx: 64,
  fitts: { aMs: 110, bMs: 95, minWidthPx: 24 },
  travelMinMs: 40,
  path: { curvature: 0.18, jitterPx: 3, overshootPx: 10, overshootMinShare: 0.5, settle: 0.18 },
  sweepPath: { curvature: 0.06, jitterPx: 1.5 },
  press: { ms: 90, minMs: 40 },
  drag: { ms: 420, minMs: 180 },
  release: { ms: 60, minMs: 30 },
  flash: { ms: 420, minMs: 160 },
  swatch: { ms: 220, minMs: 100 },
  sweep: { ms: 700, minMs: 260 },
  review: { ms: 520, minMs: 160 },
  typing: { minMs: 25, maxMs: 70, skew: 2.2 },
  grabInsetPx: { x: 40, y: 28 },
  rolePenaltyMs: 180,
  roles: {
    guide: ['planner', 'architect', 'reviewer'],
    move: ['architect', 'planner', 'reviewer', 'designer', 'writer'],
    restyle: ['designer', 'architect', 'writer'],
    type: ['writer', 'designer', 'architect'],
    review: ['reviewer', 'planner', 'architect'],
  },
  mobileCast: ['architect', 'designer', 'reviewer'],
  actors: {
    swarmEase: 'power3.out',
    travelEase: 'power2.inOut',
    dragEase: 'power2.inOut',
    parkEase: 'power1.in',
    pressSquash: { x: 1.12, y: 0.86 },
    fadeShare: 0.3,
    caretOffset: { x: 4, y: -6 },
  },
};

/** The preset in use: point it at another preset to change the motion feel (slice 4f adds `brisk` and `showcase`). */
export const activePreset: Preset = defaultPreset;
