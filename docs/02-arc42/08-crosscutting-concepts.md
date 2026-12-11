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
`Block`, which renders an outer `[data-block]` element with an inner wrapper. The inner wrapper is
where the counter-scaling goes in slice 4c.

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

Today the site has no motion and no JavaScript. Two rules apply to the planned work:

- **planned:** motion runs only in the rebuild and the intro, and only with transforms after the
  first input (ADR-0009, ADR-0010).
- **planned:** under `prefers-reduced-motion`, the director is not loaded, and the switch is a
  150 ms crossfade (SR-FR-17, slice 4e).

## Accessibility

- One `h1` per page, checked by `tests/e2e/static.spec.ts`.
- A skip link on every page, first in the DOM. The home page skips to `#hero`; the others to `#content`.
- Visible focus: `:focus-visible` in `base.css` draws a 2 px outline with an offset.
- Images have `alt` text, `width` and `height`. Only the hero image may load eagerly
  (checked in `static.spec.ts`).
- The Masthead has a labelled primary `nav`. The Rebuild button and its `aria-live` region are planned (slice 4c–4d).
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
- **Planned (slice 4c):** `?seed=<n>` passes the seed to the core (SR-FR-19). How the DOM layer picks a
  seed when the URL has none is not decided yet.
- **Planned (slice 4c):** `?skip=1` jumps the rebuild to its end state.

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
- Run time: no JavaScript runs, so no run-time error handling exists today. **Planned (slice 4c):**
  a click before the director loads still switches the variant at once, without cursors (PLAN §6, 4c
  criterion 4).
- **Director core (slice 4b):** `plan` throws when the two layouts do not hold the same blocks in the same
  order, or when a rect has a value that is not finite. `schedule` throws on an empty cast and on a cursor speed that is not above 0. A budget that even
  the minimum scale cannot fit does not throw. The schedule reports `overBudget: true`.

## Logging and monitoring

Not applicable today: the site has no server and no analytics. Vercel provides build logs and
deployment logs. No logging code is in the repository.

## Testing

| Layer | Tool | What it covers | Command |
|-------|------|----------------|---------|
| Unit | Vitest 5.1.2 | Schemas with good and bad records, cursor and layout consistency, styles rules, and the director core (plan, schedule, motion, RNG) | `npm test` (70 tests in 5 files at slice 4b, 44 of them on the director core; 26 at slice 4a) |
| End to end | Playwright 1.66.0 | The 3 variants at 375, 768 and 1440 px (no overflow, no overlap, reading order), focus order, the no-JS home page, scripts and metadata on the home and case pages, and the 404 page's `noindex` | `npm run e2e` (26 tests: 13 each on Chromium and WebKit) |
| Initial JS | `scripts/check-size.mjs` | Gzip size of the scripts each page loads (0.0 KB at slice 4a, since no script ships) | `npm run size` |
| Types | `@astrojs/check`, and `tsc` on the director core | Astro and TypeScript (0 errors at slice 4a). The core's tsconfig has no DOM library (slice 4b) | `npm run check` |

Planned for later slices: the rebuild, interruption, triggers, persistence, intro and reduced-motion
specs; the perf spec for INP, CLS and long tasks; Lighthouse CI (PLAN §7).

## Internationalisation

The site is in English (`lang="en"`). It has no translation. Some copy names local payment methods as
facts from the case studies. Those facts stay as the owner wrote them.

**Evidence:** `src/content.config.ts`, `src/content/schemas.ts`, `src/layouts/Base.astro`, `src/styles/*.css`, `tests/unit/*.test.ts`, `tests/e2e/static.spec.ts`, `scripts/check-size.mjs`, `public/robots.txt`, `docs/PLAN.md` §6 to §12, `docs/DESIGN.md` §1.2, `docs/API-NOTES.md`
