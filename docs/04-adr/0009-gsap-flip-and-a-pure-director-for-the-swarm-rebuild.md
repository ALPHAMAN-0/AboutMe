---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Choreograph the Swarm Rebuild with GSAP Flip and a pure director

## Context and Problem Statement

In the Swarm Rebuild, labelled cursors drag the page's blocks from one layout variant to another,
one block at a time. A rebuild takes at most 3 s, holds 60 fps, can be interrupted, and repeats
exactly under `?seed=<n>`. The old site's motion layer in `fx/`
([ADR-0007](0007-site-motion-layer-in-fx.md)) used platform features for many small effects. The
brief asks for one orchestrated motion and nothing else.

Two questions follow. Which animation runtime moves the blocks and the cursors? How is the
choreography code structured so that its logic is tested without a browser?

## Decision Drivers

* Each block moves exactly while its cursor drags it. Blocks not yet picked up stay where they were
* After the input task, only transforms animate (CLS ≤ 0.02, [ADR-0010](0010-layout-variants-as-css-data-variant.md)),
  and text never distorts
* Budgets: a rebuild ≤ 3 s at the default preset, the intro ≤ 2 s, the swarm beat ≤ 300 ms. Cursors
  start moving within 100 ms of a click
* 60 fps on desktop, at least 50 fps at 4× CPU throttling, no long task over 50 ms
* Interruptible: the latest request wins and nothing queues
* `?seed=<n>` fixes all randomness, and `?skip=1` jumps to the end state
* `plan`, `schedule` and `motion` are unit-tested without a DOM
* `?timeline` scrubs any rebuild with GSDevTools, and `?debug` draws task assignments and paths
* The owner changes motion only through presets in `src/config/choreo.ts`

## Considered Options

Animation runtime:

* GSAP core and Flip, driven by a director with a pure core and a thin DOM layer
* Web Animations API with hand-written FLIP
* View Transitions API (same-document) for the blocks, with the cursors animated separately

Cursor paths (a sub-decision inside the chosen runtime):

* The pure `motion` module computes Bézier points and positions, and a GSAP tween drives progress
* MotionPathPlugin follows the points that the `motion` module provides

## Decision Outcome

Chosen option: "GSAP core and Flip, driven by a director with a pure core and a thin DOM layer".
One `Flip.getState` can feed one `Flip.from` per block through `targets`, with `scale: true`, and
each of those timelines can be placed anywhere in a cursor's timeline (`docs/API-NOTES.md`). GSAP
timelines nest, fast-forward and revert. GSDevTools, which `?timeline` needs, works only with GSAP.

For cursor paths, the chosen option is "The pure `motion` module computes Bézier points and
positions". MotionPathPlugin is not used (reasons below).

### Engine layout

```
src/director/
  core/              pure: no DOM, no gsap import
    types.ts         LayoutState, Task, Step, CastMember, Schedule, Path
    plan.ts          plan(before, after, options) -> Task[]
    schedule.ts      schedule(tasks, cast, seed, { origin, viewport, preset }) -> Schedule
    motion.ts        fittsMs, travelPath, glidePath, pointOnPath(path, t), typingOffsets
    rng.ts           seeded random numbers (mulberry32)
  dom/               thin layer: reads the DOM, writes transforms
    measure.ts       DOM -> LayoutState (block rects in viewport coordinates, paint state, active copy)
    actors/          cursor, selection ring, caret, swatch popover, grid guides
    timeline.ts      Schedule -> GSAP master timeline
  index.ts           createDirector(): the public API
```

* `plan` diffs two layout states into tasks of the five types `move`, `type`, `restyle`, `guide`
  and `review`. Blocks off screen before and after get no task. A new task type needs director
  changes, an ADR and unit tests.
* `schedule` hands tasks out in critical-path order (the guide, the move typing waits for, the
  typing, the other moves, the restyle sweep, the review). Each goes to the cursor that would finish
  it first, with a penalty per step down the task's role list in the preset, so the preferred role
  wins unless it is busy. Only when none of a task's roles is in the cast (3 cursors on mobile) does
  it go to whichever cursor would finish it first. Typing waits for its block's move and the review
  for everything else. The guide is handed out first but overlaps the first moves: the grid flashes
  while the other cursors fan out.
* Budget: cursors are assigned once at the preset's pace. If that runs over the budget, every
  duration is compressed by the largest factor that fits, down to the preset's minimums, with the
  same assignment, so a binary search finds the factor exactly. Typing gaps stay inside the brief's
  25 to 70 ms. If even the most compression cannot fit, the schedule says so (`overBudget`) and the
  DOM layer still plays it.
* The preset supplies the budget, speeds, overshoot, typing cadence, stagger, minimums and roles,
  inside the fourth argument.
* `timeline.ts` adds each tween at the start time the schedule computed. It makes no timing choice
  of its own, so the schedule's tests cover the real timing.

### Public API

```ts
createDirector(options: {
  root: HTMLElement;               // the page grid that holds the blocks
  cast: CastMember[];              // from the cursors collection
  preset: ChoreoPreset;            // from src/config/choreo.ts
  seed: number;                    // ?seed=<n>, or a random number
  instant: boolean;                // ?skip=1
  applyVariant(id: string): void;  // the one switch function (ADR-0010)
}): Director;

interface Director {
  intro(): Promise<void>;
  rebuild(variantId: string, options: { origin: { x: number; y: number } }): Promise<void>;
  skip(): void;
  dispose(): void;
}
```

* `rebuild:start` and `rebuild:done` are `CustomEvent`s dispatched on `document`, with
  `detail: { variantId, kind: 'rebuild' | 'intro' }`. `rebuild:done` adds `interrupted: boolean`.
* `rebuild()` must be called inside the input event handler. Before it returns, it does five things
  in order:
  1. fast-forwards any running rebuild;
  2. calls `Flip.getState` once on all blocks;
  3. calls `applyVariant`;
  4. creates one `Flip.from(state, { targets: block, scale: true, simple: true, zIndex })` per
     moving block, inside that block's cursor sub-timeline;
  5. starts the master timeline.

  From then on the DOM is in its final state, and the timeline only presents it.
* The master timeline has three beats. In the swarm beat, all cursors converge on the origin within
  300 ms. In the build beat, each cursor's sub-timeline runs travel, press, drag (the block's
  `Flip.from`) and release. In the review beat, the Reviewer sweeps, then the cursors park and fade
  out. No motion runs after that.
* Transform-only: Flip uses `scale: true`, and width, height, top and left are never animated. Each
  block's inner wrapper gets the inverse of the block's current scale on every update, so text keeps
  its size. Cursors, rings and the caret are transformed children of one `aria-hidden`,
  `pointer-events: none` overlay. The overlay is positioned over the page grid, so it scrolls with
  the blocks.
* Interruption: a new `rebuild()` fast-forwards the running master timeline to its end, clears what
  that timeline leaves behind (inline transforms and actors), and then starts. `skip()` does the
  same without starting a new rebuild. Nothing is queued. `getState`'s default `kill: true` also
  completes running flips. With `instant: true`, every `intro()` and `rebuild()` fast-forwards at
  once, so `?skip=1` shows the director's own end state.
* Determinism: all randomness comes from `rng.ts`, seeded with `seed` plus a counter per rebuild.
  `Math.random` is not used in `src/director/`. Jitter is baked into a path when the path is
  computed. It is never sampled per frame, so scrubbing backwards replays the same path.
* Cleanup: every animation is created inside a `gsap.context`. `dispose()` reverts it and removes
  the overlay and the listeners. If reduced motion turns on mid-session, the bootstrap calls
  `skip()`, then `dispose()`.
* Loading: GSAP, Flip and the engine form one lazy chunk, imported after first paint. GSDevTools is
  imported only behind `?timeline` (`gsap/GSDevTools`), and the `?debug` drawing only behind
  `?debug`. Under reduced motion the director is never loaded
  ([ADR-0010](0010-layout-variants-as-css-data-variant.md)). The bootstrap decides whether the intro
  plays: once per session, never for bots, never with `?skip=1`. The director only plays it.

### Cursor paths

For each travel or drag, `motion.ts` computes four things:

* the duration, by Fitts's law, `T = a + b · log2(1 + D / W)`. D is the distance and W is the
  target's width along the direction of travel. `a` and `b` come from the preset and are scaled by
  the cursor's `speed`;
* a cubic Bézier path, whose control points bend away from the straight line by a seeded amount;
* an overshoot: a short last segment past the target and back, sized by the preset;
* `pointAt(path, t)`, the position for any progress `t` from 0 to 1.

The actor animates one number, the progress, with a normal GSAP tween inside its cursor's
sub-timeline. On each update it writes the transform that `pointAt` returns.

MotionPathPlugin is not used. The brief requires the path maths to be unit-tested without a DOM, so
`motion.ts` must compute the control points either way. With `type: 'cubic'` the plugin only reads
those same anchor and control points back (`docs/API-NOTES.md`). It would add a second
implementation of the curve, one more plugin import path to verify, and more bytes in the lazy
chunk. With `pointAt`, the runtime, the unit tests and the `?debug` overlay draw the curve from the
same function. Position is a pure function of progress, so scrubbing in GSDevTools and a
`progress(1)` fast-forward land on exactly the right point.

### Why not the View Transitions API

During a view transition, the browser paints snapshot images of the old and new states in a
pseudo-element layer above the page, and animates those snapshots. A cursor that is not part of the
transition is either frozen inside the root snapshot or painted under that layer. A cursor with its
own transition name becomes a snapshot itself and can only move from its old box to its new one.
Either way, a live cursor cannot travel, press and drag a block along a computed path while the
block moves. The update callback also runs asynchronously, after the old state is captured, which
works against the same-task switch in ADR-0010. The reduced-motion fade does not use the API
either, so there is one switch path.

### Consequences

* Good, because `plan`, `schedule` and `motion` are plain functions with unit tests in Node, which
  catches most choreography bugs without a browser.
* Good, because one measurement per rebuild drives every block, and each block moves only while it
  is dragged.
* Good, because the DOM is final once the input task ends, so interruption only has to finish the
  presentation.
* Good, because the runtime and the debug overlay share one path function.
* Bad, because GSAP is a runtime dependency in the lazy chunk. It is free to use, including its
  plugins, under its own licence, not an OSI open-source licence. Read the licence file in the
  installed package before release.
* Bad, because GSAP writes inline transforms on the main thread every frame, unlike
  compositor-driven CSS or WAAPI animations. With up to about 10 blocks and 6 cursors this is
  expected to fit the frame budget, and the spike measures it at 4× throttling.
* Bad, because counter-scaling is hand-written, and long text can overflow its block while the
  block is small mid-flip.
* Bad, because several GSAP behaviours are not covered by the docs and must be settled in the spike
  before any slice depends on them (listed below).

### Confirmation

* Unit tests (Vitest, `environment: 'node'`) for `src/director/core/`:
  * `plan`: an unchanged block gives no task, a moved block one `move`, a copy change one `type`
    and a paint change one `restyle`. There is always one `guide` first and one `review` last.
  * `schedule`: the same seed gives an identical schedule, roles are respected, and dependencies
    are ordered. Over 500 random layouts with seeded casts, and every real layout pair, the total
    stays within the preset's budget and the swarm beat within 300 ms (slice 4b).
  * `motion`: duration rises with D and falls with W, paths start and end exactly on their points,
    overshoot and jitter stay within the preset's bounds, and the same seed gives the same path.
* Boundary check (grep in CI): no file in `src/director/core/` imports `gsap` or mentions
  `document`, `window` or `HTMLElement`, and `grep -rn "Math.random" src/director` finds nothing.
* e2e (Playwright, Chromium and WebKit):
  * A rebuild by click, by the button and by `R` ends with the right `data-variant`, no inline
    `transform` on any block, and an empty overlay.
  * A second click mid-rebuild ends in the second variant, and the first rebuild's `rebuild:done`
    has `interrupted: true`.
  * `?seed=1&skip=1` gives identical screenshots on repeated runs.
* Performance script (run in the spike and before the merge, not on every push, because shared CI
  runners give noisy frame times):
  * Playwright on Chromium, with CPU throttling at 4×, records frame intervals during a seeded
    rebuild. The 95th percentile must be ≤ 20 ms throttled and ≤ 16.7 ms unthrottled.
  * No `longtask` entry may exceed 50 ms.
  * The first cursor transform must come within 100 ms of the click.

## Pros and Cons of the Options

### GSAP core and Flip with a pure director

* Good, because `Flip.getState` once, then `Flip.from` with a `targets` subset per block, is exactly
  the brief's model, and each `Flip.from` returns a timeline that nests in a cursor's sub-timeline.
* Good, because `scale: true`, `zIndex` and `simple` cover transform-only moves, the dragged block
  on top, and cheaper maths.
* Good, because timelines fast-forward with `progress(1)`, `gsap.context` reverts everything, and
  GSDevTools scrubs the master timeline.
* Bad, because it is a dependency with its own licence, and some behaviours still need the spike.

### Web Animations API with hand-written FLIP

* Good, because there is no dependency, and transform animations can run on the compositor.
* Bad, because measurement, inversion, nesting, interruption and per-block timing inside one master
  sequence must all be written and tested by hand.
* Bad, because keyframes interpolate scale linearly, and the inverse of a linear scale is not
  linear. Counter-scaling needs either a script on every frame or many keyframes.
* Bad, because there is no scrubbing tool like GSDevTools for `?timeline`.

### View Transitions API for the blocks

* Good, because it is built into the browser, its snapshots animate cheaply, and a crossfade comes
  free.
* Bad, because live cursors cannot be animated together with the snapshots (see above).
* Bad, because the update callback is asynchronous, which works against the same-task variant
  switch.

### Cursor paths: the pure `motion` module and a progress tween

* Good, because one function serves the runtime, the tests and `?debug`.
* Good, because position depends only on progress, so scrubbing and fast-forward are exact.
* Good, because there is no extra plugin to import or verify.
* Bad, because the Bézier evaluation and the per-update transform write are our own code (a few
  lines, unit-tested).
* Neutral, because the Bézier parameter is not arc length, so speed varies along the curve. Here
  that reads as natural acceleration and is shaped by the ease on progress.

### Cursor paths: MotionPathPlugin

* Good, because path following and `curviness` smoothing come ready-made.
* Bad, because the pure module must compute the points anyway for the tests. The plugin repeats the
  curve maths in a second place, so the tests and the debug overlay could drift from what renders.
* Bad, because it adds another import path to verify and more bytes to the lazy chunk.

## More Information

When accepted, this ADR supersedes [ADR-0007](0007-site-motion-layer-in-fx.md): set it to
`superseded by ADR-0009`. All of `fx/` goes, including the cross-document view transitions, the
scroll and pointer effects, and the Sleep Loop README cursors. The brief allows one orchestrated
motion moment and no scattered entrance animations. Hover and focus states stay as CSS transitions
that use tokens.

The spike (PLAN.md step 3) settles these before slice 4c, and adds the results to
`docs/API-NOTES.md`:

* whether `tl.add(Flip.from(...), position)` leaves a block in its old place until its sub-timeline
  starts, and whether a paused `Flip.from` applies its starting state when it is created;
* what `progress(1)`, `kill()` and `revert()` leave in inline styles;
* the `gsap/Flip` import path against the installed package's `exports`;
* the per-update callback, and how to read a block's current scale for the counter-scale;
* whether the dynamic `import()` of the director becomes its own chunk;
* the input task's length at 4× throttling.

If the input task exceeds 50 ms, split it. Keep `getState`, the switch, the per-block `Flip.from`
(holding blocks at their old place) and the swarm beat in the input task. Then plan, schedule and
build the rest in the next task, inside the 300 ms swarm beat.

Revisit if the spike cannot hold the frame budgets, or if GSAP's licence changes in a way that
blocks this use. Related: [ADR-0008](0008-build-with-astro-static-output.md),
[ADR-0010](0010-layout-variants-as-css-data-variant.md),
[ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md).
