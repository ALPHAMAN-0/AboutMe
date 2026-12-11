// Shared types of the director's pure core. No DOM: coordinates are CSS pixels relative to the
// viewport, times are milliseconds from the click.

import type { Role } from '../../config/roles';

export { ROLES, type Role } from '../../config/roles';

export const TASK_KINDS = ['guide', 'move', 'restyle', 'type', 'review'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Rect extends Point, Size {}

export interface BlockState {
  id: string;
  rect: Rect;
}

/** A layout as the director sees it: measured by the DOM layer, compared by `plan`. */
export interface LayoutState {
  variant: string;
  viewport: Size;
  /** Every block, in DOM order. */
  blocks: readonly BlockState[];
  /** Copy slots the Writer types, by key (e.g. `headline`). */
  copy: Readonly<Record<string, { block: string; text: string; start: Point }>>;
  /** Identifies the paint tokens in force. When it differs, the Designer restyles. */
  paint: string;
  /** The token name the Designer's swatch shows for this layout (e.g. `color-paper`). */
  swatch: string;
}

export type Task =
  | { kind: 'guide'; id: string }
  | { kind: 'move'; id: string; block: string; from: Rect; to: Rect }
  | { kind: 'restyle'; id: string; swatch: string; blocks: readonly BlockState[] }
  | { kind: 'type'; id: string; block: string; key: string; text: string; start: Point; after?: string }
  | { kind: 'review'; id: string; blocks: readonly BlockState[] };

export interface CastMember {
  id: string;
  role: Role;
  /** 1 is the preset's pace; 2 moves twice as fast. */
  speed: number;
}

/** A cubic Bézier from `from` to an overshoot point, then a settle onto `to`. */
export interface Path {
  from: Point;
  c1: Point;
  c2: Point;
  overshoot: Point;
  to: Point;
  /** The fraction of the travel time spent settling from `overshoot` onto `to`. */
  settle: number;
}

export type Verb = 'ruling' | 'moving' | 'inking' | 'setting' | 'proofing';

interface StepBase {
  cursor: string;
  at: number;
}

export type Step =
  | (StepBase & { kind: 'swarm'; duration: number; to: Point })
  | (StepBase & { kind: 'label'; verb: Verb; block?: string })
  | (StepBase & { kind: 'travel'; duration: number; path: Path })
  | (StepBase & { kind: 'flash'; duration: number })
  | (StepBase & { kind: 'press'; duration: number; block: string })
  | (StepBase & { kind: 'drag'; duration: number; block: string; from: Point; to: Point })
  | (StepBase & { kind: 'release'; duration: number; block: string })
  | (StepBase & { kind: 'swatch'; duration: number; token: string })
  | (StepBase & { kind: 'paint'; block: string })
  | (StepBase & { kind: 'type'; duration: number; block: string; key: string; offsets: readonly number[] })
  | (StepBase & { kind: 'check'; block: string })
  | (StepBase & { kind: 'park'; duration: number; to: Point });

/** Steps that occupy a cursor for a while; `label`, `paint` and `check` are instants. */
export const TIMED_STEPS = ['swarm', 'travel', 'flash', 'press', 'drag', 'release', 'swatch', 'type', 'park'] as const;

export interface Schedule {
  seed: number;
  /** How much task durations were compressed to fit the budget (1 = not at all). */
  scale: number;
  budgetMs: number;
  /** From the click until the last cursor has parked. */
  totalMs: number;
  overBudget: boolean;
  cursors: readonly string[];
  /** Sorted by `at`; steps at the same time keep the order they were made in. */
  steps: readonly Step[];
}
