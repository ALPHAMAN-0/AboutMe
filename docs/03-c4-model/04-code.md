# C4 Level 4: Code

This page lists the key types and functions of the director core and its preset, at code level. It
describes slice 4b. The site has no domain classes. Its content types are inferred from the Zod
schemas in `src/content/schemas.ts` (`Profile`, `Experience`, `Cursor`, `Layout`). The cast roles
come from `src/config/roles.ts`.

## Types

```mermaid
classDiagram
    class Point {
        +number x
        +number y
    }
    class Size {
        +number w
        +number h
    }
    class Rect {
        +number x
        +number y
        +number w
        +number h
    }
    class BlockState {
        +string id
        +Rect rect
    }
    class CopySlot {
        +string block
        +string text
        +Point start
    }
    class LayoutState {
        +string variant
        +Size viewport
        +Array~BlockState~ blocks
        +Record copy
        +string paint
        +string swatch
    }
    class Task {
        +string id
        +string kind
    }
    class Role
    class CastMember {
        +string id
        +Role role
        +number speed
    }
    class Path {
        +Point from
        +Point c1
        +Point c2
        +Point overshoot
        +Point to
        +number settle
    }
    class Step {
        +string cursor
        +number at
        +string kind
    }
    class Schedule {
        +number seed
        +number scale
        +number budgetMs
        +number totalMs
        +boolean overBudget
        +Array~string~ cursors
        +Array~Step~ steps
    }
    class Timing {
        +number ms
        +number minMs
    }
    class Preset {
        +number budgetMs
        +number introBudgetMs
        +number swarmMs
        +number parkMs
        +number minScale
        +number moveThresholdPx
        +number offscreenMarginPx
        +number travelMinMs
        +Timing press
        +Timing drag
        +Timing review
        +number rolePenaltyMs
        +Array~Role~ mobileCast
    }

    Rect --|> Point
    Rect --|> Size
    BlockState --> Rect
    LayoutState --> Size
    LayoutState "1" --> "*" BlockState : blocks
    LayoutState "1" --> "*" CopySlot : copy
    CastMember --> Role
    Step --> Path
    Schedule "1" *-- "*" Step : steps
    Preset --> Timing

    note for Task "Five shapes, one per kind: guide, move, restyle, type, review. Each adds its own fields, such as from and to for move"
    note for Role "planner, architect, designer, writer or reviewer"
    note for Step "Twelve kinds: swarm, label, travel, flash, press, drag, release, swatch, paint, type, check, park"
    note for Preset "Key fields only. The full preset is in src/config/choreo.ts"
```

## Functions

| Function | File | Signature (simplified) | Returns, and what it does |
|----------|------|------------------------|---------------------------|
| `plan` | `src/director/core/plan.ts` | `(before: LayoutState, after: LayoutState, options: PlanOptions)` | `Task[]`: a guide, moves, a restyle, types and a review. Throws if the two states hold different blocks |
| `criticalOrder` | `src/director/core/schedule.ts` | `(tasks: Task[])` | The same tasks in hand-out order: guide, awaited moves, typing, other moves, restyle, review |
| `schedule` | `src/director/core/schedule.ts` | `(tasks, cast: CastMember[], seed: number, options: ScheduleOptions)` | `Schedule`. Throws on an empty cast or a speed that is not above 0 |
| `parkPoint` | `src/director/core/schedule.ts` | `(index, viewport: Size, park)` | `Point` where cursor `index` parks, at the bottom right |
| `swarmPoint` | `src/director/core/schedule.ts` | `(index, count, origin: Point, spreadPx)` | `Point` on a circle around the click origin |
| `createRng` | `src/director/core/rng.ts` | `(seed: number)` | `Rng`: a function that returns numbers in [0, 1), fixed by the seed |
| `signed` | `src/director/core/rng.ts` | `(rng: Rng)` | A number in [-1, 1) |
| `fittsMs` | `src/director/core/motion.ts` | `(d, width, fitts)` | Duration in ms: aMs + bMs · log2(1 + d / max(width, minWidthPx)) |
| `travelPath` | `src/director/core/motion.ts` | `(from, to, rng, path)` | `Path` with a seeded bend, a wobble and a capped overshoot |
| `glidePath` | `src/director/core/motion.ts` | `(from, to, rng, sweepPath)` | `Path` with no overshoot and no settle, for sweeps over blocks |
| `pointOnPath` | `src/director/core/motion.ts` | `(path, t)` | `Point` at progress `t` from 0 to 1 |
| `typingOffsets` | `src/director/core/motion.ts` | `(chars, rng, typing, scale)` | `number[]`: the time of each character, in ms from the start of typing |

**Option types.** `PlanOptions` is `Pick<Preset, 'moveThresholdPx' | 'offscreenMarginPx'>`.
`ScheduleOptions` is `{ origin: Point, viewport: Size, preset: Preset }`.

**Notes.** The core imports only types from `src/config/choreo.ts` and `src/config/roles.ts`. The
caller reads `activePreset` and passes the preset in. The core has no DOM, GSAP or clock calls.

**Evidence:** `src/director/core/types.ts`, `src/director/core/plan.ts`, `src/director/core/schedule.ts`, `src/director/core/motion.ts`, `src/director/core/rng.ts`, `src/config/choreo.ts`, `src/config/roles.ts`, `src/content/schemas.ts`
