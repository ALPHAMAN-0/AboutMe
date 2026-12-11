# 8. Crosscutting concepts

These concepts apply across several files. Each entry names the files it relies on. Items marked
**planned** are not built yet.

## Content model and validation

Five content collections hold the site's facts (`src/content.config.ts`):

| Collection | Source | Schema | Rule |
|------------|--------|--------|------|
| `profile` | `profile.json` | `profileSchema` | Exactly one record (`siam`). Four proof facts, three stack cards, 1 to 6 repositories |
| `experience` | `experience.json` | `experienceSchema` | Work and education, ordered by `order` |
| `cursors` | `cursors.json` | `cursorSchema` | Role from a fixed list. `color` names a `--cursor-<role>` token |
| `layouts` | `layouts.json` | `layoutSchema` | Layout id, order and paint tokens. Headline at most 40 characters |
| `projects` | `projects/*.mdx` | inline `z.object` with an image helper | Order 1 to 6, one of five home-page blocks, a result with its source and an optional as-of date |

A bad entry fails `astro build`. API-NOTES records the message format: the collection, the entry,
the field and the schema's message. This pass did not build a bad entry to see the message. Unit
tests check the JSON files against the schemas without Astro (`tests/unit/content.test.ts`).

Facts with no source are `[[placeholders]]` (26 at slice 4a, from `npm run placeholders`). Each
impact number has a `source` and, when it changes over time, an `asOf` date.

## Page structure and templating

Pages are Astro files. `Base.astro` is the one HTML shell: language, viewport, title, description,
canonical link, Open Graph and Twitter card tags, favicon, and a "Skip to content" link. The home
page and each case page are built from components (`src/components/`). Each home-page section is a
`Block`, which renders an outer `[data-block]` element with an inner wrapper. During a drag, the director
counter-scales the inner wrapper so its text keeps its size (built in slice 4c, `timeline.ts`).

## Styling and design tokens

Three layers (ADR-0012, proposed):
- `src/styles/tokens.css` holds the values: paint (`--color-*`, `--shadow-*`, `--radius-*`,
  `--cursor-*`) and size (`--font-*`, `--type-*`, `--space-*`, `--size-*`, `--grid-*`).
- `src/styles/layouts.css` holds one block per variant (`index`, `board`, `sheet`). Each block sets
  size and grid tokens on `:root[data-variant]`. All blocks use the same mobile breakpoint.
- `src/styles/base.css` holds element styles. It uses tokens only.

Components use tokens only. `tests/unit/styles.test.ts` fails on a hex colour, a colour function, a
raw length or duration, or a percentage other than 100% in component styles.

Size tokens switch all at once at the click. Paint tokens can be held per block for the Designer's
restyle (ADR-0010, planned). Typography: Newsreader (display) and Hanken Grotesk (text), self-hosted.

## Layout variants

`Base.astro` sets `data-variant` on `<html>` to the first layout by `order`, which is `index`. A
visitor's saved variant (planned, slice 4d) is applied before first paint. The DOM order does not
change between variants. Focus order is checked in every variant (`tests/e2e/static.spec.ts`).

## Motion and reduced motion

Motion runs only in a rebuild (built, slice 4c). The intro is planned (slice 4d). The rules as built:

- Motion uses transforms and opacity only. The overlay is one `position: fixed` layer with
  `contain: strict` and `pointer-events: none` (`src/styles/director.css`). Cursors and crop marks
  move with `x` and `y`, which GSAP writes as transforms. Blocks move with Flip scale.
- Nothing animates after a rebuild (see No idle motion below).
- **Planned, slice 4e:** under `prefers-reduced-motion`, a 150 ms crossfade (SR-FR-17). Today the
  reduced path switches at once and never loads the director (`src/scripts/enhance.ts`). No test
  covers that path yet, so SR-R-07 stays open until 4e.

## Layout shift discipline

The rule: the layout changes once, in the input task, and nothing that moves changes the page layout.

- **The switch is in the click task.** `rebuild()` takes the Flip state, sets `data-variant` and
  `data-hold`, and measures the new layout, all in the task of the click (ADR-0010). The browser
  exempts that shift from CLS (`hadRecentInput`). The page is not scrolled in this task.
- **Actors do not affect layout.** The overlay is fixed to the viewport and holds every actor. Cursors
  and crop marks move with transforms. The typing layer is inside the overlay.
- **Blocks are counter-scaled.** A dragged block is scaled by Flip. Its inner wrapper gets the inverse
  scale on every frame (`counterScale`), so its text keeps its true size and shape. Test: "text is never
  distorted while blocks are dragged" (SR-R-02).
- **Waiting blocks are clipped.** A block whose cursor has not reached it yet already shows its new
  layout, inside its old box. It is clipped with `overflow: clip` (`swarm-waiting`) until its drag ends.
  A block under a cursor is lifted above its neighbours (`swarm-held`).
- **Paint is held.** `data-hold` keeps the old paint tokens on each block until the restyle sweep reaches
  it (`layouts.css`, `[data-hold]` rules).
- **Typing is a visual layer.** The real headline already holds the new text at the click, so assistive
  technology reads it at once. For the typing, the director draws a copy over the headline in the
  overlay, one character at a time. The copy takes the headline's font and line breaks. The real
  headline is transparent while the copy runs, then restored (`src/director/dom/typing.ts`).
- **Scroll position is left to the browser.** The director does not scroll the page in the click task.
  Flip holds each waiting block relative to its parent, so a scroll there would make every waiting block
  jump. The browser's own scroll anchoring keeps the block the visitor reads in view when the layout
  switches (SR-R-15). The director then ends a rebuild on any later scroll of more than 1 px (see
  Interruption). The e2e test checks that the anchor block stays on screen, not that it stays at the
  same position.
- **Result.** CLS is 0 after the input window in the Chromium e2e test. See [arc42 §10](10-quality-requirements.md).

## Interruption

A new click, a resize, a hidden tab, a scroll of more than 1 px after the switch, and `dispose()` each
end the running rebuild. The timeline is played to its end state (`progress(1)`), so the page never stops
in the middle of a tween. The newest request then starts from the state on screen.

- `rebuild:done` carries `interrupted: true` when the rebuild was cut short, for any of these reasons.
- `interrupted` is `false` when the rebuild played to its end, or when `?skip=1` fast-forwarded it.
- Nothing queues. Five fast clicks end on the fifth variant (e2e test).
- The scroll baseline is read after the switch, so the scroll that the browser's anchoring causes during
  the switch does not end the rebuild. A later scroll does.

## No idle motion

After each rebuild, `finish()` removes the holds and the waiting classes, clears the ticks, hides every
actor, and calls `gsap.ticker.sleep()` unless another GSAP animation is still active. GSAP's own ticker
would otherwise stop only at its auto-sleep check, up to 120 frames later. The next rebuild wakes it.
Test: "nothing keeps animating after a rebuild" counts animation frames for 1 s after a rebuild and
allows at most 2.

## Lazy loading and the JS budget

- **Initial JS** is `src/scripts/enhance.ts`, about 1.5 KB gzip on the home page, including the inline head
  script. The budget is 50 KB gzip per page (SR-NFR-07).
- **Lazy:** the director (GSAP and Flip, about 41 KiB gzip) and the preset chunk (587 bytes gzip) are
  dynamic `import()`s. They load on an idle callback, or on the first click. Under reduced motion they are
  never loaded. `enhance.ts` imports them together, so the page never has half of the director.
- **Failure:** a failed chunk load resets the load, and the next click tries again. The click that
  failed still switches the layout, without cursors.
- **Check:** `scripts/check-size.mjs` counts static imports only. Dynamic chunks are excluded by design.

## Accessibility

- One `h1` per page, checked by `tests/e2e/static.spec.ts`.
- A skip link on every page, first in the DOM. The home page skips to `#hero`; the others to `#content`.
- Visible focus: `:focus-visible` in `base.css` draws a 2 px outline with an offset.
- Images have `alt` text, `width` and `height`. Only the hero image may load eagerly
  (checked in `static.spec.ts`).
- The Masthead has a labelled primary `nav`. The Rebuild button is built (slice 4c). Its `aria-live`
  region is planned (slice 4d).
- The overlay is `aria-hidden` and ignores the pointer. The e2e test "the overlay is one aria-hidden
  layer that never catches the pointer" checks both, and that a link under it is still hit.
- Focus order is the same in every variant (SR-FR-04, SR-NFR-13).

## Metadata, search and social previews

Every page sets `title`, `description`, `og:type`, `og:title`, `og:description`, `twitter:card` and
the favicon (`src/layouts/Base.astro`). Every page except the 404 page also sets `canonical`, `og:url`.
The 404 page passes `noindex` to the layout, so it gets `<meta name="robots" content="noindex">`
and no canonical link. `static.spec.ts` checks the description, canonical link, `og:title` and
`og:description` on the home page and each case page, and the `noindex` and missing canonical on the
404 page. The social preview image is not set yet: it is a placeholder (PLAN §11, `[[social preview image]]`).

`robots.txt` allows all crawlers (`public/robots.txt`).

## Persistence

- **Today:** none. The site stores nothing in the browser.
- **Planned (slice 4d):** the last layout is saved in `localStorage`, with try and catch around the
  access. A stale id is checked against the current ids in the head script (SR-FR-14, SR-R-20). The
  intro's "played" marker goes in `localStorage` and the session marker in `sessionStorage` (PLAN §12 A3).

## Security and privacy

- The repository holds no secrets. The staged set was scanned with gitleaks on 2026-12-11: no leaks.
  The scan is run by hand before each commit (CLAUDE.md, PLAN §6.0).
- No server code, no database, no login, no cookies set by the site, no analytics.
- The contact address is public on purpose, through `mailto:` links (ADR-0006).
- The site reads no secret. Its one environment variable is `SITE_URL` (optional).
- New dependencies get a lockfile review and `npm audit` (PLAN §2.3). This pass did not run `npm audit`.

## Determinism

- **Built (slice 4b):** the director core takes a seed, and nothing else in it is random. `createRng(seed)`
  is mulberry32 (`src/director/core/rng.ts`). It draws the bends, the wobble, the overshoot and the
  typing cadence. The same tasks, cast, seed and options give the same schedule. A different seed
  changes the paths (`tests/unit/director/schedule.test.ts`). The core does not call `Math.random`,
  `Date` or `performance`.
- **Built (slice 4c):** `?seed=<n>` sets the seed of the first rebuild (SR-FR-19). Each later rebuild
  adds one, so a visit replays the same sequence. With no `?seed`, `enhance.ts` picks a random seed
  when it creates the director. The seed is chosen in the DOM layer, never in the core. The e2e test
  compares the `rebuild:start` summary for two runs with the same seed. It does not compare every
  path. The core's schedule tests compare the steps.
- **Built (slice 4c):** `?skip=1` fast-forwards each rebuild to its end state in the same task (SR-FR-19).

## Time budget and compression

- **Budget.** `budgetMs` (3000 ms at `default`) covers the rebuild, from the click until the last cursor
  has parked. The park drift (`parkMs`, 200 ms) counts in the total.
- **Full pace first.** The scheduler builds the rebuild at scale 1. If that fits, nothing is compressed.
- **What compression changes.** Each task duration becomes `max(minMs, ms × scale)`. Travel times follow
  the Fitts duration, but never drop below `travelMinMs` (40 ms). The Writer's cadence moves toward
  `typing.minMs` (25 ms). The swarm beat and the park drift are never compressed.
- **Search.** If the full pace is over budget, the scheduler tries the smallest allowed scale, `minScale`
  (0.2). If that is also over, it keeps `minScale` and reports `overBudget: true`. Nothing throws.
  Otherwise a binary search over 14 steps finds the largest scale that fits.
- **Same cursors.** Cursors are chosen once, at full pace. The search reuses that choice and changes only
  the durations. The total grows with the scale, which is what makes the binary search work.
- **Result.** `Schedule.scale` is the scale used (1 means full pace). `Schedule.overBudget` says whether
  the total is still over budget.
- **Check.** The property test runs 500 random layouts and checks the budget on each. Its current status
  is in the [RTM](../05-rtm/README.md) (SR-FR-06).

## Critical path order

- `criticalOrder` sorts the tasks before they are handed out: the guide, then the moves that a typing task
  waits for, then typing, then the other moves, then the restyle sweep, then the review. Typing is the
  longest chain, so it gets the first free cursor.
- Dependencies hold. Typing starts after its block's move ends. The review starts after every task handed
  out before it. A cursor does one timed step at a time.
- Each task goes to the cursor that would finish it first. A penalty of 180 ms (`rolePenaltyMs`) for each
  step down the task's role list makes the preferred role win unless it is busy. If no preferred role is
  in the cast, any cursor may take the task.
- The guide goes first, but its flash does not hold up the other cursors.

## Pure director core, no DOM

The director core (`src/director/core/`) imports no DOM, GSAP or browser API. Three checks keep it that way:

1. `src/director/core/tsconfig.json` leaves out the DOM library (`lib` is ES2023, `types` is empty).
   `npm run check` compiles it.
2. ESLint (`eslint.config.js`) forbids these globals in the core: `window`, `document`, `navigator`,
   `location`, `performance`, `localStorage`, `sessionStorage`, `requestAnimationFrame`,
   `getComputedStyle` and `matchMedia`.
3. The unit tests run the core in Node, with no browser. `vitest.config.ts` sets a 90% coverage gate on
   the core.

The core holds no tunables. ESLint `no-magic-numbers` applies to it (allowed: 0, 1, -1 and 2). Every
tunable is in the preset in `src/config/choreo.ts`. The code keeps only algorithm constants, such as the
14 search steps. Coordinates are CSS pixels relative to the viewport. Times are milliseconds from the click.

## Error handling

- Build time: a bad content entry fails the build (Zod). Pages throw when a required record is
  missing: `Base.astro` needs one layout, `index.astro` needs exactly one profile, and
  `work/[slug].astro` needs the project and the profile. These throws stop the build.
- **Run time (slice 4c):** a click before the director has loaded switches the variant at once, without
  cursors (runtime view, Scenario 4). A failed chunk load resets the load, so the next click tries again.
  If building a rebuild's timeline throws, the director kills it, finishes at once, logs the error and
  leaves the layout switched (`src/director/index.ts`, `rebuild`). A missing `#swarm-data` block or
  Rebuild button leaves the page static. No other run-time error is handled, and no error is sent anywhere.
- **Director core (slice 4b):** `plan` throws when the two layouts do not hold the same blocks in the same
  order, or when a rect has a value that is not finite. `schedule` throws on an empty cast and on a cursor speed that is not above 0. A budget that even
  the minimum scale cannot fit does not throw. The schedule reports `overBudget: true`.

## Logging and monitoring

Not applicable today: the site has no server and no analytics. Vercel provides build logs and
deployment logs. No logging code is in the repository.

## Testing

| Layer | Tool | What it covers | Command |
|-------|------|----------------|---------|
| Unit | Vitest 5.1.2 | Schemas, cursor and layout consistency, style rules, the director core (plan, schedule, motion, RNG), and the query parameters | `npm test`. `vitest list` at slice 4c shows 49 test cases in 6 files (the 4c report's figure of 73 was not reproduced) |
| End to end | Playwright 1.66.0 | Static: the 3 variants at 3 widths, focus order, the no-JS home page, metadata, the 404 page. Rebuild: one click, blocks hold and end on the variant, text not distorted, the overlay, interruption, `?seed` and `?skip=1`, resize, CLS and long tasks (Chromium), no idle motion, a scrolled page | `npm run e2e`. `playwright test --list` shows 20 rebuild cases (10 tests on each engine), 26 static, and 2 perf. The 4c run reported 46 passing and 2 skipped (the Chromium-only CLS test and perf test on WebKit) |
| Performance | Playwright, Chromium only | Frame rate, cursor start and input delay under 4x CPU throttling (`tests/perf/rebuild.spec.ts`) | `npx playwright test perf/` (see [arc42 §10](10-quality-requirements.md)) |
| Initial JS | `scripts/check-size.mjs` | Gzip size of the scripts each page loads: 1.5 KB on the home page at slice 4c | `npm run size` (after `npm run build`) |
| Types | `@astrojs/check`, and `tsc` on the director core | Astro and TypeScript. The core's tsconfig has no DOM library (slice 4b) | `npm run check` |

Planned for later slices: the triggers, persistence, intro and `aria-live` specs (4d), the
reduced-motion and mobile specs (4e), the devtools spec (4f), and Lighthouse CI (PLAN §7).

## Internationalisation

The site is in English (`lang="en"`). It has no translation. Some copy names local payment methods as
facts from the case studies. Those facts stay as the owner wrote them.

**Evidence:** `src/content.config.ts`, `src/content/schemas.ts`, `src/layouts/Base.astro`, `src/styles/*.css`, `tests/unit/*.test.ts`, `tests/e2e/static.spec.ts`, `scripts/check-size.mjs`, `public/robots.txt`, `docs/PLAN.md` §6 to §12, `docs/DESIGN.md` §1.2, `docs/API-NOTES.md`
