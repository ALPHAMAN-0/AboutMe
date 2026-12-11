# Swarm Rebuild spike report

**Date:** 2026-12-11 · **Branch:** `spike/swarm-rebuild` (throwaway, never pushed, deleted after this
report) · **Plan:** [PLAN.md §5](PLAN.md#5-step-3-spike-throwaway-branch)

**Result: every check passes.** One check (S6) failed on the first run because of a spike bug; the
fix is a rule for slice 4c. The hand-written schedule ran over the 3 s budget at first; the timing
rules below bring it to 3.24 s with a structure that slice 4b's scheduler can compress further.

## Setup

- One Astro 7.5.0 page (static build, `astro preview`), GSAP 3.15.1 with Flip, Node 22.24.0.
- 6 blocks (masthead, hero, proof and three cases), 2 variants (`index`: one column; `board`: a
  12-column bento), 3 cursors (two movers and the Writer), `move` and `type` tasks only, a
  hand-written schedule. 5 of the 6 blocks move.
- One `Flip.getState` on all blocks, the `data-variant` switch, then one
  `Flip.from(state, { targets: block, scale: true, zIndex: 10 })` per block, added to the master
  timeline at that block's drag time. The inner wrapper is counter-scaled in each flip's `onUpdate`.
- Typing: the character positions are measured in the click task from an `aria-hidden` clone of the
  final headline in an absolutely positioned layer; the real headline is `color: transparent` until
  the typing ends. The reveal, the caret and the Writer's moves are `set` tweens on the master
  timeline.
- Measured with Playwright 1.66.0: Chromium 160 (headless shell) with CDP
  `Emulation.setCPUThrottlingRate`, and WebKit 27.2 (headless, no CPU throttling available),
  viewport 1440 × 900. Headless frame timing is only a guide; slice 4c repeats `npm run perf` on the
  real page.

## Results

| ID | Check | Pass criterion | Result | Verdict |
|----|-------|----------------|--------|---------|
| S1 | Nested `Flip.from` holds each block until its drag starts | ≤ 1 px before, ≤ 0.5 px at the end | Max hold error 0.56 px (Chromium), 0.71 px (WebKit); end error 0 px | Pass |
| S2 | Interruption at 700 ms, then a second rebuild | End state equals the plain variant (±0.5 px), no inline width, height, top or left | `progress(1)`, `kill()` and `revert()` all end at 0 px difference. Inline styles left on blocks: only `translate: none; rotate: none; scale: none;` (GSAP's individual transform properties), no `transform`, no size or position | Pass |
| S3 | Counter-scale keeps text undistorted | Composed scale 1 ± 0.01 | Max error 0.0002 in every sampled frame, both engines | Pass |
| S4 | Typing as a reveal over final text | No shift after the input window; accessible text final at the click | Headline text is final in the DOM at the click; see S6 | Pass |
| S5 | Frame times | 4× CPU: mean ≥ 50 fps, ≤ 5% frames > 33 ms. Unthrottled: ≥ 58 fps | 4×: 60.4 fps, 0% over 33 ms, worst 21.5 ms. 1×: 60.3 fps. WebKit: 74.9 fps (not vsync-locked headless), worst 24 ms | Pass |
| S6 | CLS after the input window | 0 | First run 0.0002: the caret was moved with `left`/`top`, a layout shift per character. After moving it with transforms: **0**. The only shift is the variant switch itself, which has `hadRecentInput: true` | Pass after fix |
| S7 | Responsiveness under 4× | Click task ≤ 150 ms; first cursor move ≤ 100 ms after input | Event duration 56–104 ms; first cursor move 46–93 ms (3 runs); work in the click task 25–38 ms; no long task after the click | Pass, thin margin |
| S8 | Dynamic `import()` is its own chunk | Separate chunk; record sizes | Director chunk (GSAP core and Flip) 37.5 KB gzip, loaded lazily; initial script 1.2 KB gzip | Pass |
| S9 | Plugin paths | `gsap/Flip`, `gsap/GSDevTools` resolve in the build and in Vitest | Resolve through the package `exports` map (`./*` → `./*.js`) in `astro build` and in Vitest with `getViteConfig` | Pass, see note |
| S10 | Rendering settings | Measure and record | `will-change: transform` on moving blocks: no measurable difference (60.4 fps both). `lagSmoothing` and `force3D` left at GSAP's defaults | Recorded |

Rebuild duration: 3.66 s with the first timings, **3.24 s** after the changes below (budget 3.0 s).

## Decisions for the slices

1. **Interrupt path: `progress(1)`.** It fast-forwards the running rebuild and fires its callbacks
   and `onComplete`, so clean-up runs in one place. `kill()` and `revert()` also reached the right
   end state, but only because the spike ran the clean-up by hand. The director dispatches
   `rebuild:done` with `interrupted: true` in this case.
2. **Nothing in the typing layer, the caret or the overlay may change a layout property.** Every
   moving actor uses transforms (`x`, `y`, `scale`). This is the S6 fix and becomes a lint or grep
   check in slice 4c.
3. **Build typing from `set` tweens measured in the click task**, not from callbacks that measure
   later: `progress(1)` and `?skip=1` then render the end state reliably.
4. **Timing rules for the 4b scheduler.** With 5 moved blocks the critical path is the Writer:
   swarm (0.3 s) + hero move (travel 0.26 s, press 0.1 s, drag 0.42 s) + typing + park (0.28 s).
   - The hero always moves first, so typing can start early.
   - Typing cadence stays inside the brief's 25–70 ms per character but is skewed fast
     (`25 + 45·u^2.2` ms, mean ≈ 39 ms, seeded).
   - To fit 3.0 s, the scheduler must also overlap each cursor's travel with the previous release,
     shorten travel for short distances (Fitts), and use three movers on desktop. The headline cap
     of 40 characters (DESIGN.md §1.2) stays, but 4b's property test must prove the budget holds
     with the longest headline.
5. **The click task is the INP risk.** It already takes 25–38 ms at 4× with 6 blocks; 12 blocks plus
   planning and scheduling may pass 50 ms. Slice 4c keeps only `getState`, the switch, measuring and
   the flips in the click task, and moves planning and scheduling into the next task inside the
   300 ms swarm beat (the split ADR-0009 names).
6. **`will-change` is not set by default.** It made no difference here; 4c re-measures with 12
   blocks before deciding.

## Notes

- `gsap/GSDevTools` resolves at runtime, but its type file is `types/gs-dev-tools.d.ts`, not the
  `types/GSDevTools.d.ts` the exports map points to. Slice 4f checks `astro check` and adds a type
  declaration if it fails.
- `npm audit` on the spike: 4 moderate advisories in `css-what` 7.0.0, pulled in by
  `astro` → `svgo` → `css-select` (build-time SVG optimisation only); no high or critical. The
  suggested fix downgrades Astro to 5.x, so it is not applied. Re-check at slice 4a.
- Not measured here: mobile, a scrolled page, 12 blocks, the Designer's restyle. Those belong to
  slices 4c and 4e.
- The spike code is kept outside the repository as a reference for slice 4c.
