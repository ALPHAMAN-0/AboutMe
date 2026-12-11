# 5. Building block view

The site is built from content, Astro pages and components, styles, and static assets (slice 4a).
The director core, the pure planning and timing logic of the Swarm Rebuild, is built in slice 4b.
The DOM layer, the director API, the initial script and the Rebuild button are built in slice 4c.
Triggers beyond the button, persistence, the live region and the intro come in 4d. The C4 diagrams in
[section 03-c4-model](../03-c4-model/README.md) show the same blocks by zoom level.

## Level 1: whole system

Detail: [C4 Level 2: Container](../03-c4-model/02-container.md).

| Building block | Responsibility | Source path | Status |
|----------------|----------------|-------------|--------|
| Content | The owner's facts and copy: profile, experience, cursors, layouts, case studies | `src/content/`, `src/content.config.ts` | Built (4a) |
| Schemas | Zod schemas for every collection, testable without Astro | `src/content/schemas.ts` | Built (4a) |
| Pages | Home page, case-study pages and the 404 page | `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/pages/404.astro` | Built (4a) |
| Layout shell | The HTML document: language, metadata, skip link, `data-variant` | `src/layouts/Base.astro` | Built (4a) |
| Components | Sections and blocks of the pages | `src/components/` | Built (4a) |
| Styles | Tokens, one block per layout variant, element styles, and the actors' tokens and styles (4c) | `src/styles/` (`director.css`, actor tokens in `tokens.css`) | Built (4a); actors Built (4c) |
| Assets | Case-study screenshots (processed at build) and public files (CV, certificates, favicon, `robots.txt`) | `src/assets/projects/`, `public/` | Built (4a) |
| Build checks | Initial-JS budget and placeholder list | `scripts/check-size.mjs`, `scripts/list-placeholders.mjs` | Built (4a) |
| Test suite | Unit tests for content, styles, the director core and query parameters; e2e for the pages and the rebuild; a performance spec | `tests/unit/`, `tests/e2e/`, `tests/perf/` | Built (4a, 4b, 4c) |
| Layout fixtures | Real layout snapshots of the three variants at 1440 px and 390 px, captured from the built site | `tests/fixtures/layouts/`, `scripts/capture-layouts.mjs` | Built (4b) |
| Presets | Typed motion presets. `default` is the one in use. `brisk` and `showcase` come in 4f | `src/config/choreo.ts` | Built (4b); `brisk`, `showcase` planned (4f) |
| Director core | Pure plan, schedule and motion logic, without the DOM | `src/director/core/` | Built (4b) |
| Initial script | The Rebuild button, the lazy import, `data-swarm="ready"`, reading `?seed` and `?skip` | `src/scripts/enhance.ts`, `src/scripts/params.ts` | Built (4c). Background click, `R` key, persistence and `aria-live` in 4d |
| Dock | The fixed bottom control bar, hidden without JavaScript | `src/components/Dock.astro` | Built (4c): the Rebuild button. Chips, Reset and the `R` switch in 4d |
| Director DOM and API | Overlay, cursors, measuring, Flip, typing, the timeline, and `createDirector()` | `src/director/dom/`, `src/director/index.ts` | Built (4c). `intro()` in 4d |
| Developer tools | GSDevTools (`?timeline`) and the debug overlay (`?debug`) | `src/director/dev/` | Planned (4f) |

The old static site (`index.html`, the five case pages, `wpdev.html`, `assets/` kit, `fx/` motion
layer, `scripts/build_case_pages.py`, `Animation/`, the `images/` and media folders) left this branch
in slice 4a. It is still on `main` until the merge. ADR-0003, ADR-0005 and ADR-0007 described it.

## Level 2: inside the home page

Detail: [C4 Level 3: Component](../03-c4-model/03-component.md). The home page is one page built from
twelve blocks, in this DOM order. Each block is a `[data-block]` element with an inner wrapper.

| Block (`data-block`) | Component | Content from |
|----------------------|-----------|--------------|
| `masthead` | `Masthead.astro` | `profile` (name, links: Work, About, CV, Email) |
| `hero` | `Hero.astro` | `profile` (eyebrow, headline, lede, actions) and `layouts` (headline per variant) |
| `proof` | `Proof.astro` | `profile.proof` (four facts) |
| `case-pos`, `case-bots`, `case-harness`, `case-products`, `case-tools` | `CaseBlock.astro` | `projects` (by `block`, sorted by `order`) |
| `stack` | `Stack.astro` | `profile.stack` |
| `repos` | `Repos.astro` | `profile.repos` |
| `about` | `About.astro` | `profile.about` and `experience` |
| `contact` | `Contact.astro` | `profile` (email, CV) |

The five case blocks come from `CASE_BLOCKS` in `schemas.ts`. Six case studies fill them.

## Level 3: inside the director core

Detail: [C4 Level 4: Code](../03-c4-model/04-code.md) lists the key types and functions. The core is
pure. It takes two layout states and returns tasks and timed steps. It does not touch the DOM, GSAP
or the clock. It lives in `src/director/core/`, and its own `tsconfig.json` leaves out the DOM library.

| Module | Responsibility | Main exports | Depends on |
|--------|----------------|--------------|------------|
| `types.ts` | Shared types: task kinds, `LayoutState`, `Task`, `CastMember`, `Path`, `Step`, `Schedule` | `TASK_KINDS`, `TIMED_STEPS` and the types. Re-exports the roles | `roles.ts` |
| `rng.ts` | Seeded random numbers (mulberry32). The same seed gives the same numbers | `createRng`, `signed` | Nothing |
| `motion.ts` | Fitts's-law durations, curved Bézier paths with a seeded wobble and overshoot, sweep glides, typing cadence | `fittsMs`, `travelPath`, `glidePath`, `pointOnPath`, `typingOffsets` | `rng`, `types`, the `Preset` type |
| `plan.ts` | Diffs two layout states into tasks | `plan(before, after, options)` | `types`, the `Preset` type |
| `schedule.ts` | Orders tasks, assigns them to cursors, times every step and fits the budget | `schedule(tasks, cast, seed, options)`, `criticalOrder`, `parkPoint`, `swarmPoint` | All modules above |
| `src/config/roles.ts` | The five cast roles. The cursors content schema uses the same list | `ROLES`, `Role` | Nothing |
| `src/config/choreo.ts` | The `Preset` type, the `default` preset and `activePreset` | `Preset`, `Timing`, `defaultPreset`, `activePreset` | `roles.ts`. The core imports only types from it |

The caller passes the preset in. The core does not read `activePreset` itself.

**Data flow:**

1. The DOM layer measures the page into a `LayoutState` before and after the change (`dom/measure.ts`,
   built in 4c). The unit tests read the same shape from `tests/fixtures/layouts/`.
2. `plan(before, after, options)` returns a `Task[]`. It holds a `guide`, one `move` for each block
   that changed and is on screen before or after, a `restyle` if the paint changed, a `type` for each changed copy
   slot, and a `review`. It returns `[]` when nothing changed.
3. `schedule(tasks, cast, seed, options)` puts the tasks in critical order (`criticalOrder`), hands
   each one to a cursor, times every step and fits the total to the budget. Cursors are chosen once,
   at the preset's pace. The budget search reuses that choice and changes only the durations. The
   result is a `Schedule`, whose `steps` are sorted by start time.
4. **Built, slice 4c:** `dom/timeline.ts` plays `Schedule.steps` on one GSAP timeline, one tween or call
   per step. It makes no timing choice of its own. Each moved block gets one `Flip.from`, which starts
   at the block's drag time.

**Guarantees the unit tests check:**

- Identical states give no tasks. Two states with different blocks throw, and so does a rect that is not finite.
- A block that is more than 64 px off screen both before and after gets no task.
- A cursor does one timed step at a time. Typing starts after its block's move. The review is last.
- The total fits the budget (3000 ms at `default`), or the schedule reports `overBudget: true`.
- The same tasks, cast, seed and options give the same schedule.

**Evidence:** `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/layouts.css`, `src/director/core/*.ts`, `src/config/choreo.ts`, `tests/unit/director/*.test.ts`, `tests/fixtures/layouts/*.json`, `docs/DESIGN.md` §1.1, `docs/PLAN.md` §3 and §4b

## Level 3 (continued): inside the director DOM layer

The DOM layer is the only part of the director that touches the page. It is loaded after first paint
(see the [runtime view](06-runtime-view.md), Scenario 4). It reads the page, draws the actors, and
plays the schedule. It takes no timing decision.

| Module | Responsibility | Main exports | Depends on |
|--------|----------------|--------------|------------|
| `src/director/index.ts` | `createDirector()`: the click task (measure, switch, hold, plan, schedule), `rebuild:start` and `rebuild:done`, the skip triggers, `dispose()` | `createDirector`, `Director`, `DirectorOptions`, `RebuildStart`, `RebuildDone` | the modules below, `core/plan`, `core/schedule`, GSAP and Flip |
| `dom/measure.ts` | Reads the page into a `LayoutState`: block rects in viewport coordinates, the headline copy and its first character, the paint | `measure`, `blocksOf`, `rectOf`, `copyOf`, `VariantInfo` | `core/types` |
| `dom/actors.ts` | Builds the one `aria-hidden` overlay: a cursor and four crop marks per cast member, the guides, the swatch, the caret, the typing layer, and the review ticks | `createActors`, `CastEntry`, `CursorActor`, `Actors` | `core/types` |
| `dom/typing.ts` | Draws the typed copy over the transparent headline and measures where each character sits | `prepareTyping`, `Typing` | nothing (DOM only) |
| `dom/timeline.ts` | Turns a `Schedule` into one GSAP timeline: a Flip per moved block, counter-scaling, travel along the paths, press, swatch, typing, ticks, park | `buildTimeline`, `TimelineInput` | `core/motion`, the modules above, GSAP and Flip |
| `src/scripts/enhance.ts` | The initial script. Wires the Rebuild button, loads the director and the preset when idle, sets `data-swarm="ready"`, and switches at once when the director is not loaded | (a script, no exports) | `params.ts`, the director and the preset (dynamic `import()`) |
| `src/scripts/params.ts` | Reads `?seed=<n>` and `?skip=1` | `parseParams`, `Params` | nothing |

**Guarantees the e2e tests check (Chromium and WebKit unless noted):**

- The click switches the variant in the same task, and one rebuild ends within 3.1 s (the 3 s budget
  and 100 ms of slack).
- Right after the click, the blocks on screen are still within 1 px of where they were. When the rebuild
  ends, every block is within 0.5 px of the variant's positions, with no inline size, position or
  transform left behind.
- The overlay is one `aria-hidden` layer that does not catch the pointer.
- A new click ends the running rebuild first. Five fast clicks end on the fifth variant.
- A resize ends a rebuild at once.
- No layout shift after the input window, and no long task after the click (Chromium only).
- Nothing keeps animating after a rebuild.

**Evidence:** `src/director/index.ts`, `src/director/dom/*.ts`, `src/scripts/enhance.ts`, `src/scripts/params.ts`,
`src/components/Dock.astro`, `src/styles/director.css`, `tests/e2e/rebuild.spec.ts`, `tests/perf/rebuild.spec.ts`

## Important interfaces

- `Base.astro` reads `layouts` and writes `data-variant` (the first layout by `order`) and
  `data-variants` (all ids) on `<html>`. The default markup works without JavaScript.
- `index.astro` loads every collection and throws if `profile` does not hold exactly one record.
- `work/[slug].astro` builds one page per `projects` entry (`getStaticPaths`) and reads the profile
  record `siam` for the name and the email.
- `layouts.css` holds one block per `[data-variant]` id. The same breakpoint is used in each block
  (`tests/unit/styles.test.ts`).
- `plan` and `schedule` are the core's public functions. They take plain data and return plain data.
- `enhance.ts` imports the director and the preset after first paint (built, 4c). The director never
  reads content directly (inferred from ADR-0009). Its motion values come from `activePreset` in
  `src/config/choreo.ts`, which `enhance.ts` passes in as `preset`.
- `createDirector(options)` returns `rebuild(to, { origin })`, `skip()`, `dispose()` and `running`. The
  page's events are `rebuild:start` (with `from`, `to`, `seed`, `totalMs`, `tasks`, `overBudget`) and
  `rebuild:done` (with `to` and `interrupted`), both dispatched on `document`. `intro()` is planned (4d).

**Evidence:** `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/layouts.css`, `src/director/core/plan.ts`, `src/director/core/schedule.ts`, `src/director/index.ts`, `src/scripts/enhance.ts`, `docs/DESIGN.md` §1.1, `docs/PLAN.md` §3
