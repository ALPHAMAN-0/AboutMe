# 5. Building block view

The site is built from content, Astro pages and components, styles, and static assets (slice 4a).
The director core, the pure planning and timing logic of the Swarm Rebuild, is built in slice 4b.
The DOM layer and the rebuild are planned for slice 4c. The C4 diagrams in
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
| Styles | Tokens, one block per layout variant, element styles | `src/styles/` | Built (4a) |
| Assets | Case-study screenshots (processed at build) and public files (CV, certificates, favicon, `robots.txt`) | `src/assets/projects/`, `public/` | Built (4a) |
| Build checks | Initial-JS budget and placeholder list | `scripts/check-size.mjs`, `scripts/list-placeholders.mjs` | Built (4a) |
| Test suite | Unit tests for content, styles and the director core, and e2e for the pages | `tests/unit/`, `tests/e2e/` | Built (4a, 4b) |
| Layout fixtures | Real layout snapshots of the three variants at 1440 px and 390 px, captured from the built site | `tests/fixtures/layouts/`, `scripts/capture-layouts.mjs` | Built (4b) |
| Presets | Typed motion presets. `default` is the one in use. `brisk` and `showcase` come in 4f | `src/config/choreo.ts` | Built (4b); `brisk`, `showcase` planned (4f) |
| Director core | Pure plan, schedule and motion logic, without the DOM | `src/director/core/` | Built (4b) |
| Initial script | Triggers, persistence, `aria-live`, reduced-motion switch, lazy import | `src/scripts/enhance.ts` | Planned (4c–4d) |
| Director DOM and API | Overlay, cursors, measuring, Flip, typing, and `createDirector()` | `src/director/dom/`, `src/director/index.ts` | Planned (4c) |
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

1. The DOM layer measures the page into a `LayoutState` before and after the change. This is planned
   for slice 4c. In 4b the tests read the same shape from `tests/fixtures/layouts/`.
2. `plan(before, after, options)` returns a `Task[]`. It holds a `guide`, one `move` for each block
   that changed and is on screen before or after, a `restyle` if the paint changed, a `type` for each changed copy
   slot, and a `review`. It returns `[]` when nothing changed.
3. `schedule(tasks, cast, seed, options)` puts the tasks in critical order (`criticalOrder`), hands
   each one to a cursor, times every step and fits the total to the budget. Cursors are chosen once,
   at the preset's pace. The budget search reuses that choice and changes only the durations. The
   result is a `Schedule`, whose `steps` are sorted by start time.
4. **Planned, slice 4c:** the DOM layer plays `Schedule.steps` on a GSAP timeline, one tween per step.
   It makes no timing choice of its own.

**Guarantees the unit tests check:**

- Identical states give no tasks. Two states with different blocks throw, and so does a rect that is not finite.
- A block that is more than 64 px off screen both before and after gets no task.
- A cursor does one timed step at a time. Typing starts after its block's move. The review is last.
- The total fits the budget (3000 ms at `default`), or the schedule reports `overBudget: true`.
- The same tasks, cast, seed and options give the same schedule.

**Evidence:** `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/layouts.css`, `src/director/core/*.ts`, `src/config/choreo.ts`, `tests/unit/director/*.test.ts`, `tests/fixtures/layouts/*.json`, `docs/DESIGN.md` §1.1, `docs/PLAN.md` §3 and §4b

## Important interfaces

- `Base.astro` reads `layouts` and writes `data-variant` (the first layout by `order`) and
  `data-variants` (all ids) on `<html>`. The default markup works without JavaScript.
- `index.astro` loads every collection and throws if `profile` does not hold exactly one record.
- `work/[slug].astro` builds one page per `projects` entry (`getStaticPaths`) and reads the profile
  record `siam` for the name and the email.
- `layouts.css` holds one block per `[data-variant]` id. The same breakpoint is used in each block
  (`tests/unit/styles.test.ts`).
- `plan` and `schedule` are the core's public functions. They take plain data and return plain data.
- Planned (slice 4c): `enhance.ts` imports the director after first paint. The director never reads
  content directly (inferred from ADR-0009). Its motion values come from `activePreset` in
  `src/config/choreo.ts`, which the caller passes in.

**Evidence:** `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/layouts.css`, `src/director/core/plan.ts`, `src/director/core/schedule.ts`, `docs/DESIGN.md` §1.1, `docs/PLAN.md` §3
