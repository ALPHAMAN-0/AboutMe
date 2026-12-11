# Swarm Rebuild: implementation plan

**Status:** approved by the owner on 2026-12-11 (STOP 1), with the recommended answers: Q1 drop the scroll experiment, Q2 delete the root notes, Q3 add a GitHub Actions check workflow, Q4 redirect stubs for the old Pages URL, Q5 an "R shortcut on/off" switch. Q6 (production address) and Q7 (preview access) stay open; until answered, the site uses its `*.vercel.app` address and Vercel's default preview protection. · **Date:** 2026-12-11 · **Branch:** `feat/swarm-rebuild`
**Inputs:** the owner's brief (kept outside the repository; its rules are restated here and, from slice 4a, in `CLAUDE.md`), [API notes](API-NOTES.md), ADR-0008 to ADR-0013.

## 1. Goal, gates and definition of done

### 1.1 Goal and scope

This plan rebuilds the portfolio as an Astro static site at the root of `feat/swarm-rebuild`. It is hosted on Vercel, with a preview deploy for each branch. The home page has one interaction, Swarm Rebuild. A cast of labelled cursors (by default Planner, Architect, Designer, Writer and Reviewer) builds the page. It then rebuilds the page into one of three CSS layout variants when the visitor clicks the background, uses the Rebuild button, presses `R` or picks a variant. Nothing else on the site moves.

Content (profile, 3–6 case studies, experience) comes from the CV and the pages on `main`. Any fact those sources do not give becomes a `[[placeholder]]`. The owner changes content, variants and motion feel without touching director code.

Out of scope:
- live presence (slice 4g, ADR-0013);
- a contact form (the mailto action stays, ADR-0006);
- porting any old code (`assets/`, `fx/`, the case-page generator).

`main` and GitHub Pages keep serving the old site until the owner merges.

### 1.2 Workflow gates

| Step | Output | Gate |
|------|--------|------|
| 0 Preflight | Plugins confirmed; [API-NOTES.md](API-NOTES.md) | Done 2026-12-11. If a plugin goes missing later: stop and print its install command |
| 1 Plan | ADR-0008–0013 (architect), this plan | **STOP**: owner approves |
| 2 Design | `docs/DESIGN.md` with two directions | **STOP**: owner picks one |
| 3 Spike | Throwaway branch, `docs/SPIKE.md` | Report, then continue if every check passes. **STOP** if one fails |
| 4 Build | Slices 4a–4h, one commit each | Slice gate (§6.0) |
| 5 Verify | e2e, Lighthouse CI, verification-loop | Every item in §1.3 passes |
| 6 Handoff | README section, placeholder list, check-first list | **STOP**: owner reviews. Merging is the owner's decision |

### 1.3 Definition of done

- [ ] LCP ≤ 2.0 s on mobile, throttled. Measured by Lighthouse CI (median of 3) and by a Playwright run with the intro playing.
- [ ] CLS ≤ 0.02, including during rebuilds. No layout shift after the 500 ms input window. Measured by Lighthouse CI and a Playwright Layout Instability observer (Chromium).
- [ ] INP ≤ 150 ms, and cursors start moving within 100 ms of a click. Measured with Playwright Event Timing and frame sampling.
- [ ] Lighthouse Performance ≥ 95, Accessibility 100, SEO 100 on every page.
- [ ] Initial JS ≤ 50 KB gzip per page, not counting the lazy director chunk (`npm run size`).
- [ ] No long task > 50 ms after load (Playwright long-task observer, Chromium).
- [ ] Rebuilds hold 60 fps on desktop (mean ≥ 58 fps) and ≥ 50 fps mean under 4× CPU throttling (`npm run perf`, headed Chromium).
- [ ] A rebuild takes ≤ 3 s at the `default` preset. The intro takes ≤ 2 s. Measured from event timestamps.
- [ ] Keyboard and screen-reader users reach all content and every action. Checked by e2e focus specs and one manual VoiceOver pass.
- [ ] No TODOs, no dead code, no tunables outside tokens and presets. Checked by lint rules and grep.
- [ ] The site is complete with JavaScript off. e2e passes on Chromium and WebKit.
- [ ] Every `[[placeholder]]` is resolved, or the owner approved the list that remains.

## 2. Prerequisites

1. **Node.** Upgrade local Node from 22.23.2 to `>=22.23.4`, which Astro 7.5.0, create-astro and `@astrojs/mdx` require. Pin it in `.nvmrc` and in `package.json` `engines.node`. Done when `node -v` prints 22.23.4 or later.
2. **Packages.** Use exact versions, except `typescript`. Commit the lockfile. No React, no adapter, no CSS framework.

| Package | Version | Source |
|---------|---------|--------|
| `astro` (scaffold with `create-astro` 5.3.3) | 7.5.0 | API-NOTES |
| `@astrojs/mdx` | 8.2.0 | API-NOTES (`npx astro add mdx`) |
| `@astrojs/check` | 0.9.12 | API-NOTES |
| `typescript` | `^6`, not 7 (the peer range of `@astrojs/check`) | API-NOTES |
| `gsap` (Flip and GSDevTools included) | 3.15.1 | API-NOTES |
| `vitest` | 5.1.2 | API-NOTES |
| `@playwright/test` with the Chromium and WebKit browsers | 1.66.0 | API-NOTES |
| `eslint`, `typescript-eslint`, `eslint-plugin-astro`, `@vitest/coverage-v8`, `@lhci/cli` | Look up with `docs-lookup` before install, then add to API-NOTES | Not verified yet |

3. **Supply chain.**
   - Read the lockfile diff of every install.
   - `npm audit` must show no high or critical issue.
   - Read every new config file before committing it. Files were injected into this repository once (arc42 R-13).
4. **`.gitignore`.** Add `dist/`, `.astro/`, `.vercel/`, `coverage/`, `test-results/`, `playwright-report/` and `.lighthouseci/`. `node_modules` and `.env*` are already ignored.
5. **Vercel** (ADR-0011).
   - Link a Vercel project to the GitHub repository. Preset Astro, build `npm run build`, output `dist`, no adapter.
   - Set the project's Node version to satisfy `>=22.23.4`. The first preview build log confirms it. If the 22.x image is older, use 24.x.
   - Every push to any branch gets a preview URL.
   - The production branch is `main`, but production builds are skipped (ignored-build-step setting) until the merge, so GitHub Pages stays the live site.
   - Check whether preview deploys sit behind Vercel Authentication. If they do, Lighthouse runs against the local `astro preview` build.
6. **Draft pull request.** Open `feat/swarm-rebuild` → `main` after 4a, so each slice's preview URL shows on it.

## 3. Target layout

```text
astro.config.mjs  package.json  tsconfig.json (astro/tsconfigs/strict)  eslint.config.js
vitest.config.ts (getViteConfig)  playwright.config.ts (chromium, webkit)  lighthouserc.json  .nvmrc
public/            favicon, social image, CV PDF (*-CV.pdf), certificates/, fonts/ (self-hosted), robots.txt
scripts/           check-size.mjs, list-placeholders.mjs
src/content.config.ts
src/content/       schemas.ts, profile.json, experience.json, cursors.json, layouts.json, projects/*.mdx
src/assets/        projects/<slug>/*  (images processed at build time)
src/styles/        tokens.css, layouts.css (one block per variant), base.css
src/config/        choreo.ts (presets)
src/components/  src/layouts/Base.astro  src/pages/{index,404}.astro  src/pages/work/[slug].astro
src/scripts/       enhance.ts (initial JS: triggers, persistence, aria-live, reduced-motion switch, lazy import)
src/director/core/ types, rng, plan, schedule, motion (+ tests; own tsconfig without the DOM lib)
src/director/dom/  overlay, actors (cursor, ring, caret, swatch, guides), measure, flip, typing
src/director/index.ts  (intro, rebuild, skip, dispose, events)    src/director/dev/ (timeline, debug)
tests/e2e/  tests/perf/  tests/fixtures/
```

## 4. Step 2: Design (STOP 2)

Run `frontend-design` on the brief's design section. It writes `docs/DESIGN.md` with two directions. Each direction contains:

1. **Tokens:** colour, type scale, spacing and radius, using the names `tokens.css` will use.
2. **Cursor and name-tag spec:**
   - pointer and tag shapes, and their sizes on desktop and mobile;
   - press squash, selection ring, caret, swatch popover and grid guides;
   - one colour per cast member.
   The cursors get their own visual language, not a copy of one product's cursors.
3. **Block inventory:** the ids of the blocks that every variant shares. This is the contract for 4a and the director.
4. **Three variants.** Each has a label, token overrides and optional headline copy, plus ASCII wireframes for desktop and mobile. A DOM-order table shows that reading order is the same in each.
5. **A self-critique** against the brief.

Constraints from engineering (ADR-0009, ADR-0010, CLS discipline):

- Every block is visible in every variant, and blocks do not nest. This keeps reading and focus order identical.
- Tokens that affect layout (type size, spacing, grid) switch at the click. The Designer's `restyle` animates paint-only properties (colour, background, border colour).
- At most 12 movable blocks on the home page. This is a planning estimate that the spike checks.
- Headline copy must be short enough for the Writer to type inside the budget. Slice 4b sets the limit and the schema enforces it.
- Name-tag text has ≥ 4.5:1 contrast. The cast never relies on colour alone, because each tag carries a name.
- No entrance or scroll animations outside the rebuild.
- Rebuild, variant chips and Reset are visible in every variant, reachable by keyboard, and within thumb reach on mobile.
- Focusable blocks keep their DOM order visually in every variant, so focus never jumps backwards on screen (ADR-0010, WCAG 2.4.3 and 1.3.2). Variants differ in size, emphasis, columns and density, not in the order of focusable blocks. Added from ADR-0010 challenge 5.
- The intro is a pass over the finished layout, transforms only: grid flash, selections, small press-and-settle moves, the Reviewer's sweep. It never clears or retypes the hero headline (ADR-0009). Added from ADR challenge 3.

Done when the owner picks a direction. The pick is recorded at the top of `DESIGN.md`.

## 5. Step 3: Spike (throwaway branch)

The spike runs on branch `spike/swarm-rebuild`, cut from `feat/swarm-rebuild`. It is never merged or pushed, and it is deleted after the report.

Its scope is one minimal Astro page:
- rough blocks from the chosen direction;
- 2 variants and 3 cursors;
- `move` and `type` tasks only;
- a hand-written schedule (not the 4b core).

Measure in headed Chromium on the dev machine, because headless frame timing is only a guide. Run the same checks in WebKit.

| ID | What it proves | Pass |
|----|----------------|------|
| S1 | One `Flip.getState`, then the variant switch, then one `Flip.from(state, { targets: block, scale: true })` per block, added to its cursor's sub-timeline at a later position (API-NOTES: `tl.add(Flip.from(...), position)`) | Each block stays within 1 px of its old rect until its sub-timeline starts, and ends within 0.5 px of its new rect |
| S2 | What `progress(1)`, `kill()` and `revert()` leave in inline styles. How `Flip.killFlipsOf(..., complete)` behaves. Whether `getState` (`kill: true`) completes running flips | Each call documented. The chosen interrupt path leaves every block equal to the `?skip=1` end state (±0.5 px), with no inline `width`, `height`, `top` or `left` |
| S3 | Counter-scaling the inner wrapper | The composed text scale stays 1 ± 0.01 on both axes in every sampled frame |
| S4 | Typing as a visual reveal of text that is already laid out at the click | No layout shift after the input window. The accessible headline is final at the click |
| S5 | Frame times | Chromium with 4× CPU throttling: mean ≥ 50 fps, ≤ 5% of frames over 33 ms. Unthrottled Chromium and WebKit: mean ≥ 58 fps |
| S6 | CLS stays 0 after the input window | Chromium: no `layout-shift` entry with `hadRecentInput: false` from click + 500 ms to `rebuild:done`. WebKit has no Layout Instability API, so compare sampled block rects with the expected FLIP positions |
| S7 | Responsiveness | Under 4×: click task (Event Timing duration) ≤ 150 ms. First cursor transform change ≤ 100 ms after the click |
| S8 | Chunking (API-NOTES) | A dynamic `import()` in a processed `<script>` becomes its own chunk. Record the gzip size of the initial JS and of the director chunk. Evaluating the director chunk under 4× must not be a task over 50 ms; otherwise split it |
| S9 | Plugin paths (API-NOTES) | `gsap/Flip`, `gsap/GSDevTools` and, if ADR-0009 keeps it, `gsap/MotionPathPlugin` resolve against the package `exports` in `astro build` and in Vitest |
| S10 | Rendering settings (API-NOTES) | The effect of `will-change`, `force3D` and `gsap.ticker.lagSmoothing` is measured, and the chosen settings are recorded |

**Report.**
- Each "verify in spike" item in API-NOTES becomes "verified (date): result".
- Measurements and decisions go in `docs/SPIKE.md`, as a docs-only commit on `feat/swarm-rebuild`.

**If a check fails.**
- S1: test the fallback. Apply inverse transforms from the recorded rects at time 0, then tween the transforms. The architect records the change in a new ADR.
- S5 to S7, after the cheap fixes have been tried (no shadow or filter animation on moving elements, fewer drags at once): **STOP** and report the numbers and the options.

## 6. Step 4: Slices

### 6.0 Slice gate (every slice "ends green")

1. `npm run check` passes (`astro check` plus `tsc -p src/director/core`).
2. `npm run lint` passes.
3. `npm test` passes, with the coverage threshold from 4b onwards.
4. `npm run build` passes, and `npm run size` reports ≤ 50 KB gzip of initial JS per page.
5. The slice's new e2e specs pass on Chromium. For 4c, 4d and 4e they also pass on WebKit.
6. `ecc:typescript-reviewer` and `ecc:code-reviewer` leave no open CRITICAL or HIGH finding.
7. The docs listed for the slice are updated in the same commit (see the docs-as-code table).
8. The staged files have been read, and `gitleaks git --staged --redact` exits 0.
9. One commit with a conventional message and no AI attribution. Push it, and confirm the Vercel preview builds green.

Every visual decision in a slice goes through `frontend-design`.

### 4a. Content model and static pages

**Scope.**
- Scaffold the project: TypeScript strict, ESLint, Vitest and Playwright config, npm scripts.
- Five content collections with Zod schemas.
- Pages: home, one page per case study under `/work/<slug>/`, and a 404 page.
- `tokens.css`, plus `layouts.css` with the 3 variant blocks from the chosen direction.
- Every block is an outer `[data-block]` with an inner wrapper, ready for counter-scaling in 4c.
- Move the media, remove the old static site, and rewrite `CLAUDE.md`, `README.md` and `ARCHITECTURE.md`.

This is the slice where the Astro pages replace the old site, so the old files leave the branch here. Every old file stays readable on `main`.

**Files.**
- Added: config files (§3), `src/**`, `public/**`, `scripts/check-size.mjs`, `scripts/list-placeholders.mjs`, `tests/e2e/static.spec.ts`.
- Moved into `src/assets/projects/<slug>/`: the Nasema screens from `parmacyShop/`, the screens from `MegaBazar/`, and the images used from `images/`.
- Moved into `public/`: the CV PDF, `Certificates/` and the favicon.
- Removed: `index.html`, `pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html`, `wpdev.html`, `assets/`, `fx/`, `scripts/build_case_pages.py`, `Animation/`, `images/pos/` (a different demo POS, Shopkeep), and the root notes (see Q2).

**Acceptance criteria.**
1. `npm run build` writes a static `dist/` with `/`, `/work/<slug>/` for each project and `404.html`. `astro.config.mjs` has no adapter.
2. `profile`, `projects` (MDX), `experience`, `cursors` and `layouts` load through `src/content.config.ts`. Their schemas live in `src/content/schemas.ts`, so they can be tested without Astro.
3. A bad entry (missing field, wrong type, unknown `reference`) fails the build with a message that names the file and the field. Record the message format in API-NOTES. A `profile` with zero or two records also fails the build (verify item from API-NOTES; add a custom check if the loader allows it).
4. `cursors` has 4–6 records with unique ids and roles. Each `color` names a custom property that exists in `tokens.css` (test).
5. `layouts` has 3 records. Each id has exactly one `[data-variant="<id>"]` block in `layouts.css` (test). `copy.headline` is within the length limit.
6. When `data-variant` is set by hand on `<html>`, each variant matches its wireframe at 375, 768 and 1440 px. There is no horizontal scroll and no overlap, and every block is visible.
7. The tab order (the list of focused elements) is the same in all 3 variants.
8. Built pages contain no JavaScript. With JavaScript off, every section and case page, the email link, the CV download and the profile links work.
9. Every page has a title, description, canonical URL, Open Graph tags and exactly one `h1`. Every image has alt text, width and height. Only the hero image loads eagerly.
10. Fonts are served from `public/fonts/`, with no third-party request.
11. `src/components/**` contains no raw colour, length or font values (lint or test).
12. Every fact traces to the CV or to a page on `main`.
    - A parity list (old section → new entry, or "dropped" with a reason) goes in the commit body.
    - Each impact number has a source and an as-of date.
    - Nasema images come only from `parmacyShop/`. `images/pos-dashboard-640.png` is not used, because its origin is unverified.
    - `npm run placeholders` lists every `[[...]]`.
13. Local Lighthouse (mobile): Accessibility 100 and SEO 100 on `/` and on one case page.
14. The branch's first Vercel preview builds and serves every page.

**Tests.**
- Unit: schemas with good and bad fixtures; consistency between tokens and variants.
- e2e: `static.spec.ts` covers variants set by hand, overflow, focus order and the no-JS run.

**Docs.**
- `CLAUDE.md` (rules and the change protocol: content goes only in `src/content/**`; a new variant is a `layouts` entry plus a `layouts.css` block plus screenshots), `README.md`, `ARCHITECTURE.md`.
- arc42 §1, §2, §3, §4, §5, §7, §8 (content validation) and §12.
- C4 Level 1, Level 2 and the deployment diagram.
- RTM: old FR and NFR rows become `Removed`, each with "superseded by SR-…"; add the SR rows for 4a.
- The docs-as-code README: drop the generator workflow, add the `SR-` prefix. Also `docs/README.md`.

**Risks.**
- Placeholders (SR-R-09).
- A very large commit. Deletions make up most of it; review it with `git diff --stat -M`.
- The `create-astro` flags and the `astro:assets` API are not in API-NOTES. Run `docs-lookup` before using them.

**Gate:** §6.0.

### 4b. Director core: plan, schedule, motion (pure)

**Scope.** Pure TypeScript modules plus the `Preset` type and the `default` preset in `src/config/choreo.ts`.

**Files.** `src/director/core/{types,rng,plan,schedule,motion}.ts` with their tests, `src/director/core/tsconfig.json`, `src/config/choreo.ts`, `tests/fixtures/layouts/*.json`.

**Acceptance criteria.**
1. The core compiles without the DOM lib, and lint forbids DOM globals in it.
2. `plan(before, after)` returns:
   - `guide` first;
   - a `move` for each block whose rect changed by more than the preset threshold;
   - a `restyle` for each changed paint token;
   - a `type` for each change of copy;
   - `review` last.
   Blocks marked off-screen get no task. Identical states return `[]`. Different block sets throw.
3. `schedule(tasks, cast, seed)` assigns tasks by role first, then by distance and load. If a role is missing from the cast, its tasks go to the fallback roles set in the preset. Order is kept: `guide` before moves, a block's `type` after its `move`, `review` last.
4. The swarm beat takes ≤ 300 ms. The total fits the preset budget (3000 ms by default) for every fixture and for 500 seeded random layouts (property test). Moves never drop below the preset's minimum duration.
5. The same inputs and seed return deep-equal output.
6. In `motion`, duration = a + b·log2(1 + D/W), with a and b from the preset.
   - Duration grows with D and shrinks with W. D = 0 gives a.
   - Paths start and end exactly on their endpoints.
   - Overshoot is no larger than the preset maximum.
   - Jitter is seeded.
   - The cursor's `speed` scales the duration.
7. Typing cadence is 25–70 ms per character, seeded.
8. `src/director/core` has ≥ 90% line and branch coverage.
9. ESLint `no-magic-numbers` (allowed: 0, 1, −1, 2) applies to core. Every tunable lives in `choreo.ts`.

**Tests.** Unit only.

**Docs.** arc42 §5, §8 (determinism) and §12 (task, beat, cast, preset, schedule); C4 Level 3 and Level 4 (types); RTM SR-FR-05–07 and SR-NFR-14; `CLAUDE.md` gets the rule "a new task type needs director changes, an ADR and unit tests".

**Risks.**
- Fitting the budget can make moves too fast. The minimum duration and the cap on movable blocks guard against it.
- Floating-point results can differ between engines. End states come from CSS, not from paths, and the tests use tolerances.

**Gate:** §6.0.

### 4c. Actors, rebuild sequence and interruption

**Scope.**
- The DOM layer and `createDirector()` with `rebuild`, `skip`, `dispose` and the `rebuild:start` and `rebuild:done` events (CustomEvents on `document`). `intro()` is built with the intro itself in 4d.
- The three beats: swarm, build, review.
- One `Flip.from` per block inside its cursor's sub-timeline, and per-frame counter-scaling.
- Typing as an `aria-hidden` visual layer.
- `?seed` and `?skip`.
- The lazy import from `enhance.ts`.
- The Rebuild button. It is wired here so the slice can be tested end to end; 4d adds the other triggers.

**Files.** `src/director/dom/**`, `src/director/index.ts`, `src/scripts/enhance.ts`, the head script in `src/layouts/Base.astro` (it only sets the JS class), `src/components/RebuildButton.astro`, `tests/e2e/{rebuild,interrupt}.spec.ts`, `tests/perf/rebuild.spec.ts`.

**Acceptance criteria.**
1. `enhance.ts` runs after first paint and imports the director when the browser is idle. GSAP appears only in the director chunk (`npm run size`).
2. The Rebuild button is hidden without JavaScript. With JavaScript it shows from first paint, because the head script sets a class, so it causes no layout shift.
3. A click captures the Flip state and sets `data-variant` in the click task itself. The test reads the attribute synchronously.
4. A click before the director loads still switches the variant at once, without cursors.
5. The `rebuild:start` detail is `{ from, to, seed, schedule summary }`. The `rebuild:done` detail is `{ to, interrupted }`.
6. Cursors reach the origin in ≤ 300 ms. The whole rebuild takes ≤ 3000 ms (+100 ms tolerance) at `default`.
7. A block keeps its old rect (±1 px) until its drag starts. At `rebuild:done`, every block equals the `?skip=1` end state (±0.5 px) and has no inline transform left.
8. Composed text scale stays 1 ± 0.01. No inline `width`, `height`, `top` or `left` is ever written on a block.
9. The accessible headline is final at the click. The caret uses the Writer's colour, at the seeded cadence.
10. There is one overlay. It is `position: fixed`, `aria-hidden="true"` and `pointer-events: none`. Links and buttons keep working during a rebuild.
11. Interruption works:
    - A click during a rebuild finishes the current rebuild to its end state, then starts the new one in the same task.
    - Five fast clicks end on the variant five steps ahead.
    - After the last `rebuild:done`, no timeline or flip is running. Nothing queues.
12. A resize, an orientation change or a hidden tab during a rebuild calls `skip()`.
13. After `rebuild:done`, cursors park and fade, and no frame callback keeps running (no idle motion).
14. `dispose()` removes the overlay and the listeners and kills the timelines. A second call does nothing.
15. `?seed=n` gives the same schedule on every reload. `?skip=1` makes rebuilds instant. Invalid values are ignored.
16. Chromium shows no shift with `hadRecentInput: false` during a rebuild and no long task over 50 ms. `npm run perf` meets the S5 and S7 thresholds.
17. After a rebuild that starts while the page is scrolled, the block nearest the origin is still in the viewport.

**Tests.** e2e rebuild, interrupt and CLS specs (Chromium and WebKit); perf spec (Chromium).

**Docs.** arc42 §5, §6 (sequence diagram of the three beats), §8 (CLS discipline, interruption) and §11; C4 Level 2 (the lazy director chunk) and Level 3; RTM SR-FR-08–11 and 19, SR-NFR-04, 05, 08, 09, 12.

**Risks.** SR-R-01, 02, 03, 06, 14, 15.

**Gate:** §6.0, with WebKit e2e.

### 4d. Intro, triggers, persistence, aria-live

**Files.** `src/scripts/{enhance,triggers,persist}.ts` (decision logic as pure functions), the head script in `Base.astro`, `src/components/{VariantChips,ResetControl,LiveRegion}.astro`, `tests/e2e/{triggers,persist,intro,a11y}.spec.ts`.

**Acceptance criteria.**
1. A primary-button click on a rebuild surface rebuilds into the next variant, starting from the pointer. A surface is a marked background element, outside blocks and interactive elements.
2. These never rebuild: clicks on links, buttons or form controls; the mouse-up that ends a text selection; right and middle clicks.
3. `R` rebuilds from the focused element, or from the centre of the viewport, but only when no Ctrl, Meta or Alt is held, the key is not a repeat, and focus is not in an editable field. Ctrl+R and Cmd+R still reload the page.
4. Each chip is a `<button>` with `aria-pressed` and rebuilds into its variant. The chip of the current variant does nothing.
5. A background tap with `pointerType: "touch"` never rebuilds. The Rebuild button and the chips do.
6. The last variant is saved in localStorage, wrapped in try/catch.
   - The blocking inline `<head>` script (`is:inline`, valid ids read from a `data-*` attribute) applies it before first paint.
   - An unknown saved id is ignored.
   - If storage throws, the site still works and no uncaught error appears.
7. A reload with a saved variant has CLS 0, and the first-paint screenshot already shows that variant.
8. Reset clears the saved key and rebuilds into the default variant.
9. One `aria-live="polite"` region reads "Layout changed to {label}" after each switch. Its text is replaced, not appended, and nothing is announced on load.
10. The intro:
    - plays at most once, in the visitor's first session;
    - never plays for a returning visitor, a bot (the rule is written in arc42 §8), `?skip=1` or reduced motion;
    - lasts ≤ 2 s and changes transforms only;
    - keeps the hero text and the LCP element at opacity 1 the whole time;
    - fast-forwards on a click.
11. On `/` (mobile, throttled), LCP is ≤ 2.0 s with the intro playing, and cursors move within 100 ms of a click.
12. Focus stays where it was after every rebuild.

**Tests.**
- Unit: `isRebuildKey`, `isRebuildSurface`, `nextVariant`, `parseParams` and the storage wrapper.
- e2e: triggers, touch (mobile emulation), persistence, aria-live, intro (an init script overrides the bot signals) and focus.

**Docs.** arc42 §6 (intro and triggers), §8 (persistence, storage keys, accessibility) and §10; RTM SR-FR-12–16 and SR-NFR-03 and 13; `CLAUDE.md`.

**Risks.** SR-R-04, 08, 16, 17.

**Gate:** §6.0, with WebKit e2e.

### 4e. Reduced-motion and mobile paths

**Files.** `src/scripts/enhance.ts`, `src/director/index.ts`, `src/config/choreo.ts`, `src/styles/layouts.css`, `tests/e2e/{reduced-motion,mobile}.spec.ts`.

**Acceptance criteria.**
1. With reduced motion:
   - the director chunk and GSAP are never requested (checked in the network log);
   - there are no cursors;
   - every trigger still switches the variant, with a 150 ms crossfade;
   - the announcement still plays;
   - the intro never runs.
2. If reduced motion turns on during a rebuild, the rebuild skips to its end. If it turns off, the next rebuild has cursors again.
3. At mobile width, 3 cursors run, using the cast set in the preset. Every task type is still covered, and the rebuild takes ≤ 3 s.
4. Cursors, tags and paths scale with the viewport. Name tags stay inside the viewport. The overlay adds no horizontal scroll at 320–430 px.
5. The mobile media query in JS equals the breakpoint in `layouts.css`. A test fails if they drift apart.
6. `npm run perf` at 375 px under 4× meets the S5 thresholds.

**Tests.** e2e reduced-motion and mobile specs (375 and 768 px, touch) on both engines; a unit test for breakpoint drift.

**Docs.** arc42 §8 (motion and reduced motion) and §10; RTM SR-FR-17–18.

**Risks.** SR-R-07, 08.

**Gate:** §6.0, with WebKit e2e.

### 4f. Presets, `?timeline`, `?debug`

**Files.** `src/config/choreo.ts`, `src/director/dev/{timeline,debug}.ts`, `tests/e2e/devtools.spec.ts`, preset unit tests.

**Acceptance criteria.**
1. `choreo.ts` exports `brisk`, `default` and `showcase` with `satisfies Record<PresetId, Preset>`, plus one `activePreset` line. Each preset sets the budget, speeds, overshoot, typing cadence, stagger, swarm time and mobile cast.
2. `brisk` and `default` fit ≤ 3 s for every fixture. The intro fits ≤ 2 s at `default`. `showcase` states its own budget.
3. Changing only `activePreset` changes the motion feel, with no other edit.
4. `?timeline` lazy-loads GSDevTools (`persist: false`) on the current master timeline. GSDevTools is in neither the initial chunk nor the director chunk.
5. `?debug` draws task assignments and cursor paths in an `aria-hidden` layer and shows the seed and the preset. It is also a lazy chunk.
6. `no-magic-numbers` covers `src/director/**` and `src/scripts/**`.

**Docs.** arc42 §8 (configuration) and §12; `CLAUDE.md` gets the rule "motion changes go only in presets"; RTM SR-FR-20–22.

**Risks.** SR-R-05.

**Gate:** §6.0.

### 4g. Live presence: skipped

LIVE_PRESENCE is off (ADR-0013). This slice has no code and no tests. SR-FR-23 stays `Not implemented`, with that reason. Turning presence on later needs a new ADR that supersedes ADR-0013, and a new slice.

### 4h. Polish against DESIGN.md

**Files.** `src/styles/**`, `src/components/**`, `src/director/dom/actors/**`, `public/**`, `tests/e2e/__screenshots__/`.

**Acceptance criteria.**
1. Every item in the chosen direction's token and cursor spec is ticked off in the commit body, after a `frontend-design` review.
2. End-state screenshots match the DESIGN.md wireframes, and the baselines are committed. That is 3 variants at 375, 768 and 1440 px, on Chromium and WebKit, with `?seed=1&skip=1`.
3. Every interactive element has a visible focus style in every variant. Text and name tags meet AA contrast.
4. The 404 page, favicon, social preview image and `robots.txt` are in place.
5. `src/`, `tests/` and `scripts/` contain no `TODO`, `FIXME` or `XXX`, and no unused exports or files.
6. Local Lighthouse: Performance ≥ 95, Accessibility 100, SEO 100.

**Docs.** arc42 §10 (measured values) and §11; README screenshots; RTM Verification column.

**Gate:** §6.0.

## 7. Step 5: Verification

**`e2e-runner`** (Playwright, skill `e2e-testing`) runs on Chromium and WebKit and covers:

1. Rebuild by background click, by the Rebuild button and by `R`.
2. Interruption during a rebuild.
3. The aria-live announcement.
4. Focus order identical across variants.
5. The reduced-motion path.
6. End-state screenshots for each variant at 375, 768 and 1440 px (`?seed=1&skip=1`).

The slice specs run too: no-JS, touch, persistence and intro.

**Lighthouse CI** (`lighthouserc.json`):
- runs against `astro preview` on `/` and every case page;
- uses the mobile preset and takes the median of 3 runs;
- asserts Performance ≥ 0.95, Accessibility = 1, SEO = 1, LCP ≤ 2000 ms and CLS ≤ 0.02;
- then runs once against the Vercel preview, if the preview is reachable.

Lighthouse does not measure INP, and it does not measure CLS during a rebuild. The Playwright perf spec measures both, along with long tasks and frame times under 4×.

**`verification-loop`** then runs:
- build, types, lint and tests;
- `gitleaks git --redact --log-opts="origin/main..HEAD"`;
- a review of the full diff.

The results go into arc42 §10 and the RTM Verification column. A manual VoiceOver pass on `/` and one case page closes the accessibility check.

## 8. Step 6: Handoff and cut-over

**Handoff (STOP).**

1. A README section, "Change the website in 5 minutes":
   - content in `src/content/**`, with one example each;
   - a new variant: a `layouts` entry, a `layouts.css` block, then `npm run e2e:update` for the screenshots;
   - motion feel: the `activePreset` line;
   - `npm run dev`;
   - preview deploys: push a branch and open its Vercel URL.
2. The placeholder list from `npm run placeholders`.
3. What to check first, in this order:
   1. the facts on every case page;
   2. the three variants on the preview at phone width;
   3. how a rebuild feels at `default`;
   4. reduced motion on your own device;
   5. the placeholders.

**Cut-over at merge** (the owner decides when):

1. Every placeholder is resolved, or the owner approved the list that remains.
2. Set `site` in `astro.config.mjs` to the production domain. Canonical and Open Graph URLs follow from it.
3. GitHub Pages must be handled before merging, because `main` will no longer have a root `index.html`. Either:
   - publish redirect stubs for `/AboutMe/` and each old page (for example `pos.html` → `/work/nasema-pos/`) with canonical links to the new URLs, or
   - turn Pages off.
4. Remove the ignored-build-step setting for `main`, merge, and check the production deploy.
5. Update the CV's Portfolio link, the GitHub profile link and the LinkedIn link.
6. Set ADR-0008–0013 to `accepted`. Mark ADR-0002, 0003, 0004, 0005 and 0007 `superseded by` their successors.

## 9. Risk register

| ID | Risk | L | I | Mitigation | Slice |
|----|------|---|---|------------|-------|
| SR-R-01 | A Flip nested in a timeline behaves differently than assumed, so blocks jump before their cursor arrives | M | H | Spike S1. Fallback: inverse transforms from the recorded rects at time 0, plus transform tweens, recorded in a new ADR | Spike, 4c |
| SR-R-02 | Text distorts under scale, or content clips when a block's aspect ratio changes | M | M | Per-frame counter-scale of the inner wrapper (S3); a design rule for moderate aspect changes; a scale check in e2e | 2, 4c |
| SR-R-03 | Layout shift during a rebuild from late copy or type changes, fonts, images or scroll anchoring | M | H | Every layout change happens in the click task; typing is a visual layer; `restyle` is paint-only; images have sizes; fonts are self-hosted; a CLS spec | 4a, 4c |
| SR-R-04 | The intro or the director delays LCP | L | H | The director loads lazily after first paint; the intro never changes opacity on the hero; the hero image is small and preloaded; LCP is measured with the intro playing | 4d |
| SR-R-05 | Initial JS goes over 50 KB gzip | M | M | `enhance.ts` stays small; GSAP lives only in lazy chunks; dev tools are separate chunks; `npm run size` is in the gate | 4c, 4f |
| SR-R-06 | WebKit differs (rect rounding, rAF timing, no Layout Instability API, private-mode storage) | M | M | Spike in WebKit; WebKit e2e from 4c; tolerances; rect checks instead of CLS | Spike, 4c–4e |
| SR-R-07 | The reduced-motion path regresses or still loads GSAP | L | H | A separate path in `enhance.ts`; a network-log assertion; e2e on both engines | 4e |
| SR-R-08 | Accidental rebuilds on touch, or while the visitor selects text | M | M | Check `pointerType` on each event; ignore the end of a text selection; on touch, rebuild only from the button or chips | 4d, 4e |
| SR-R-09 | Content placeholders block the launch | H | H | The list in §11 goes to the owner at STOP 1; `npm run placeholders`; a fact with no source is dropped, never invented | 4a, 6 |
| SR-R-10 | The GitHub Pages → Vercel cut-over breaks the old URL and the CV link, or Pages serves source files | M | H | Cut-over checklist (§8): redirect stubs or Pages off before merging; update the CV link; production builds skipped until the merge | 6 |
| SR-R-11 | Node differs between the local machine and Vercel (needs ≥ 22.23.4) | M | M | `engines` and `.nvmrc`; the Vercel Node setting; the first preview log is checked | Prereq, 4a |
| SR-R-12 | Tool versions missing from API-NOTES, or API drift | L | M | `docs-lookup` before install; exact pins | Prereq |
| SR-R-13 | Supply chain: new dependencies or injected files | L | H | Lockfile review, `npm audit`, read new config files, gitleaks | All |
| SR-R-14 | Frame budget missed under 4× | M | H | Spike S5; transforms only; no shadows or filters on moving elements; off-screen blocks skip; the settings from S10 | Spike, 4c, 4e |
| SR-R-15 | The view jumps when the variant switches while the page is scrolled | M | M | Keep the block nearest the origin in view; test it | 4c |
| SR-R-16 | A resize, a hidden tab or a click during a rebuild leaves half-finished state | M | L | `skip()` on resize and visibility change; interruption by fast-forward | 4c |
| SR-R-17 | The bot rule also matches Lighthouse and Playwright, so the intro's effect is never measured | M | M | The Playwright perf run overrides the bot signals and measures LCP and CLS with the intro playing | 4d, 5 |
| SR-R-18 | The variants feel like reshuffles, not designs | M | M | DESIGN.md self-critique, the owner's pick, the 4h review | 2, 4h |
| SR-R-19 | The click task (getState, style recalculation, timeline setup) pushes INP over 150 ms | M | M | Spike S7; only the measuring and the switch happen in the click task; sub-timelines are built in the next frame, before it paints | Spike, 4c |
| SR-R-20 | A saved variant id goes stale after a variant is renamed | L | L | The head script checks it against the current ids | 4d |

L = likelihood, I = impact (L/M/H).

## 10. Requirements (become RTM rows)

Every row comes from the owner's brief unless the row says otherwise.

| ID | Requirement | Slice | Planned verification |
|----|-------------|-------|----------------------|
| SR-FR-01 | Content lives in `profile`, `projects` (MDX), `experience`, `cursors` and `layouts`, validated by Zod. A schema error fails the build and names the file and the field | 4a | Unit: schemas; the bad-entry build |
| SR-FR-02 | The home page presents the profile, 3–6 case studies, experience and contact. Each case study has a page with its problem, architecture, impact numbers (with source and date) and stack | 4a | e2e `static` |
| SR-FR-03 | Email (mailto) is the main action on every page, with a CV download and profile links (ADR-0006) | 4a | e2e `static` |
| SR-FR-04 | Three variants are CSS under `data-variant`. DOM order is the same in each. Each renders correctly at 375, 768 and 1440 px | 4a | e2e `static`, screenshots |
| SR-FR-05 | `plan(before, after)` returns `move`, `type`, `restyle`, `guide` and `review` tasks | 4b | Unit |
| SR-FR-06 | `schedule` assigns tasks by role, distance and load, keeps dependency order and fits the budget | 4b | Unit, property test |
| SR-FR-07 | `motion` uses Fitts's-law durations, curved Bézier paths, overshoot and seeded jitter | 4b | Unit |
| SR-FR-08 | A rebuild has three beats: swarm (≤ 300 ms), build (each block flips while its cursor drags it), review. Then the cursors park, with no idle motion | 4c | e2e `rebuild` |
| SR-FR-09 | Interruption: the latest request wins, the current rebuild fast-forwards, nothing queues | 4c | e2e `interrupt` |
| SR-FR-10 | Public API `intro`, `rebuild`, `skip`, `dispose`; events `rebuild:start` and `rebuild:done` | 4c | e2e `rebuild` |
| SR-FR-11 | Actors: pointer and name tag, squash on press, selection ring, caret (25–70 ms seeded cadence), swatch popover, grid guides. All sit in one `aria-hidden`, `pointer-events: none` overlay | 4c | e2e `rebuild`, unit cadence |
| SR-FR-12 | Background click, the Rebuild button and `R` rebuild into the next variant from the origin. Chips pick a specific variant | 4c, 4d | e2e `triggers` |
| SR-FR-13 | On touch, background taps do not rebuild | 4d | e2e `triggers` (touch) |
| SR-FR-14 | The last variant persists in localStorage (try/catch) and is applied before first paint. A Reset control clears it | 4d | e2e `persist` |
| SR-FR-15 | The intro plays once in a first session (≤ 2 s) and never hides the hero. It is skipped for returning visitors, bots and `?skip=1` | 4d | e2e `intro` |
| SR-FR-16 | An `aria-live="polite"` region announces "Layout changed to {label}" | 4d | e2e `a11y` |
| SR-FR-17 | Reduced motion: no cursors, no director chunk, a 150 ms crossfade | 4e | e2e `reduced-motion` |
| SR-FR-18 | Mobile: 3 cursors and the same choreography, scaled to the viewport | 4e | e2e `mobile` |
| SR-FR-19 | `?seed=<n>` fixes all randomness; `?skip=1` jumps to the end state | 4c | e2e, unit `parseParams` |
| SR-FR-20 | Typed presets `brisk`, `default` and `showcase` in `src/config/choreo.ts` | 4b, 4f | Unit preset budgets |
| SR-FR-21 | `?timeline` mounts GSDevTools on the current rebuild | 4f | e2e `devtools` |
| SR-FR-22 | `?debug` draws task assignments and cursor paths | 4f | e2e `devtools` |
| SR-FR-23 | Live presence (off by decision, ADR-0013) | 4g, skipped | None: Not implemented |
| SR-NFR-01 | Static output, no adapter, a Vercel preview for each branch | 4a | Build output, preview URL |
| SR-NFR-02 | TypeScript strict. Content pages ship no framework JS. No React | 4a | `npm run check`, `npm run size` |
| SR-NFR-03 | LCP ≤ 2.0 s on mobile, throttled | 4a, 4d, 5 | Lighthouse CI, perf spec |
| SR-NFR-04 | CLS ≤ 0.02 including rebuilds; 0 after the input window | 4c, 5 | Perf spec, Lighthouse CI |
| SR-NFR-05 | INP ≤ 150 ms; cursors move within 100 ms | 4c, 4d | Perf spec |
| SR-NFR-06 | Lighthouse Performance ≥ 95, Accessibility 100, SEO 100 | 4h, 5 | Lighthouse CI |
| SR-NFR-07 | Initial JS ≤ 50 KB gzip, not counting the lazy director chunk | 4a–4f | `npm run size` |
| SR-NFR-08 | No long task > 50 ms after load | 4c, 5 | Perf spec |
| SR-NFR-09 | 60 fps on desktop, ≥ 50 fps under 4× CPU throttling | 4c, 4e, 5 | `npm run perf` |
| SR-NFR-10 | A rebuild takes ≤ 3 s at `default`; the intro takes ≤ 2 s | 4c, 4d | e2e event timing, unit |
| SR-NFR-11 | With JS off the site is complete. The director lazy-loads after first paint | 4a, 4c | e2e no-JS, `npm run size` |
| SR-NFR-12 | Transform-only animation; text never distorts | 4c | e2e scale and style checks |
| SR-NFR-13 | Keyboard and screen-reader users reach all content and actions; focus order is identical across variants | 4a, 4d, 5 | e2e focus specs, manual VoiceOver |
| SR-NFR-14 | The director core is pure and unit-tested without a DOM (≥ 90% coverage) | 4b | Vitest coverage |
| SR-NFR-15 | No raw values in components, no tunables outside tokens and presets, no TODOs or dead code | 4a, 4f, 4h | Lint, grep |
| SR-NFR-16 | Works in current Chromium and WebKit | 4c–4e, 5 | e2e on both engines |
| SR-NFR-17 | Facts come from the CV and the current site; unknown facts are `[[placeholders]]` listed at handoff (source: `CLAUDE.md`) | 4a, 6 | `npm run placeholders`, review |
| SR-NFR-18 | No secrets in the repository (source: docs-as-code) | All | gitleaks |

## 11. Content placeholders

The CV and the current site do not give these facts. Each one appears as `[[...]]` in content until the owner answers.

**Site and profile**
- [[production domain]]: needed for `site`, canonical URLs, Open Graph tags and the CV link.
- [[audience]]: the brief's default is CTOs, founders and hiring panels. The current site says "open to full-time, remote and contract work". Confirm which.
- [[brand constraints]]: keep or drop the current cool-grey and cobalt palette, and the Newsreader and Hanken Grotesk fonts?
- [[portrait]]: which photo, if any (`images/siam-portrait.jpg`, `images/SIAM.jpeg`, `images/siam-headshot.jpg`).
- [[social preview image]]: the old `share.jpg` shows the old design.
- [[dated figures]]: 100 public repositories, 2,867 contributions in a year, and problem counts (LeetCode 303, Codeforces 318, HackerRank 63, 2,000+ in all). Each needs its current value and capture date.
- [[variant headline copy]]: the Writer types this. It must come from facts above, and the owner approves it.

**Case studies**
- Nasema Pharmacy POS:
  - [[go-live date]];
  - [[scale numbers, e.g. medicines in stock, invoices per day, staff accounts]];
  - [[impact on the pharmacy]];
  - [[frontend stack]];
  - [[hosting]].
- AIUB Notice Bot and Email Trucker:
  - [[current scheduled-run count and capture date]] (the site says 592);
  - [[Telegram readers or subscribers]];
  - [[Email Trucker repository link, or "private"]].
- AI résumé builder:
  - [[year built]];
  - [[repository link]];
  - [[usage numbers]].
- MegaBazar:
  - [[year built]] (the site says "my second year at AIUB");
  - [[repository or live link]];
  - [[same project as the CV's 2024 MERN e-commerce platform with Stripe? The site says Next.js with a test payment screen]].
- Business tools (stock audit app, invoice generator):
  - [[stack]];
  - [[go-live dates]];
  - [[businesses served or invoices created]].
- AI harness projects (Sleep Loop, Gridwise, Claude Code workflow):
  - [[years]];
  - [[a measured result, e.g. Sleep Loop runs or repairs]].
- LLM Agents + RAG (CV, 2025):
  - [[repository link]];
  - [[include as a case study or not]].
- School ERP:
  - [["3,000+ students": a real deployment or a design target?]]

## 12. Assumptions and open questions for STOP 1

**Assumptions** (the owner corrects them at STOP 1):

- **A1.** The rebuild runs on the home page only. Case pages ship no director JS and apply only the saved variant's tokens.
- **A2.** The six `projects` entries are `nasema-pos`, `notice-bots`, `ai-harness`, `ai-resume-builder`, `megabazar` and `business-tools`. `business-tools` has no screenshots, because the tools are private.
- **A3.** The intro plays once, in a visitor's first session. A localStorage marker skips it for returning visitors, and a sessionStorage marker skips it on later pages of the same session.

**Open questions:**

- **Q1.** Drop the scroll-animation experiment (`wpdev.html`, `Animation/`)? Recommended, because the brief says everything except the rebuild stays quiet.
- **Q2.** The root notes (`AnimationFrames.md`, `CV.md`, `IndexPage.md`, `Instruction.md` and the others) describe the old site. Delete them in 4a (recommended), or move them to `docs/archive/`?
- **Q3.** Add a GitHub Actions workflow that runs the slice gate's checks on every push? It is small and covers arc42 R-04.
- **Q4.** For the old GitHub Pages URL at cut-over: redirect stubs (recommended, because the CV links to it) or switch Pages off? ADR-0011 proposes serving the stubs from a `gh-pages` branch, so Pages never builds the Astro root.

Added from the architect's review of the brief (ADR-0008 to ADR-0013):

- **Q5.** A global `R` shortcut fails WCAG 2.1.4, Character Key Shortcuts (Level A), and Lighthouse does not catch it. Options: (a) an "R shortcut on/off" switch beside Reset, saved like the variant (recommended); (b) drop `R` and keep the button and chips; (c) keep `R` as written and accept the failure. Slice 4d criterion 3 follows the answer.
- **Q6.** Production address: a custom domain, or the `*.vercel.app` address? It sets Astro's `site`, canonical URLs and Open Graph URLs. Same as the [[production domain]] placeholder.
- **Q7.** Vercel previews: public, so reviewers without a Vercel account can open them, or login-only?
