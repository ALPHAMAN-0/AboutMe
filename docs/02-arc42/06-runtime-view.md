# 6. Runtime view

The site has no server. Every scenario below runs in the visitor's browser, except the last, which
runs on the owner's machine. The home page is static HTML and CSS. Its only initial script is
`src/scripts/enhance.ts` (with the inline head script, about 1.5 KB gzip in total). The Swarm Rebuild director loads after first paint
(slice 4c). Everything that is not built yet is marked **planned, slice N**.

## Scenario 1: a visitor opens the home page

The page works without JavaScript: all the content is in the HTML, and the layout is the `index`
variant. Two things happen before and after first paint:

1. The inline head script in `Base.astro` adds the `js` class to `<html>` before paint. Only then does
   the Rebuild control in `Dock.astro` appear (it is hidden without JavaScript).
2. `enhance.ts` reads the JSON block `#swarm-data` (cast and variants). When the browser is idle it
   starts loading the director and the preset. It does not load them under `prefers-reduced-motion`.
   When the director is ready, the script sets `data-swarm="ready"` on `<html>`.

Sources: `src/layouts/Base.astro`, `src/components/Dock.astro`, `src/pages/index.astro`, `src/scripts/enhance.ts`.

## Scenario 2: a visitor clicks Rebuild

This is the main runtime path. The click handler runs one task. The layout changes inside that
task, so it is part of the input window and does not count toward CLS (ADR-0010). Cursors, GSAP
and the timeline come after, in frames that follow.

```mermaid
sequenceDiagram
  participant V as Visitor
  participant E as enhance.ts
  participant D as Director index.ts
  participant M as DOM layer measure and typing
  participant C as Core plan and schedule
  participant T as GSAP timeline timeline.ts
  participant O as Overlay swarm
  Note over E,D: Idle after first paint, enhance.ts has already loaded the director
  V->>E: click Rebuild
  E->>D: rebuild(next variant, origin at the button centre)
  Note over D,M: The click task, all synchronous
  D->>M: measure before
  D->>M: Flip.getState on every block
  D->>D: set data-variant to the new id
  D->>D: set data-hold to the old id on every block
  D->>M: measure after
  D->>D: read the scroll position as the baseline, without scrolling the page
  D->>C: plan before and after, then schedule with seed, origin and preset
  D->>M: prepareTyping when a type task exists
  D->>T: buildTimeline with one Flip.from per moved block
  D-->>V: rebuild:start with from, to, seed, totalMs, tasks, overBudget
  Note over T,O: Beat 1 swarm, about 280 ms: cursors gather round the origin
  Note over T,O: Beat 2 build: guide flash, travel, press, drag each block, swatch, paint, typing
  Note over T,O: Beat 3 review: one tick per block on screen
  Note over T,O: Park: cursors drift to their rest points and fade
  T->>D: onComplete calls finish
  D->>M: restore the headline, remove data-hold and waiting classes
  D->>O: clear ticks, hide cursors, guides, swatch and caret
  D->>T: gsap.ticker.sleep when no other animation is running
  D-->>V: rebuild:done with to and interrupted false
```

Notes:

- A block with no task (off screen, or unchanged) takes its new place at once, with no motion.
- The Designer's paint change is held per block with `data-hold`, so the old colours stay on each
  block until the restyle sweep reaches it (its `paint` step, after the swatch).
- Sizes switch at the click, so a block that a cursor has not reached yet already has its new
  layout inside its old box. It is clipped there (`swarm-waiting`) until its drag ends.
- With `?skip=1`, `rebuild` fast-forwards to the end state in the same task (`end(false)`), so the
  events are dispatched together with `interrupted: false`.
- If the schedule has no tasks (nothing changed), `rebuild:done` follows `rebuild:start` at once.
- If building the timeline throws, the director kills it, finishes at once and logs an error. The
  layout stays switched, without cursors.

**Evidence:** `src/scripts/enhance.ts`, `src/director/index.ts` (`rebuild`, `finish`), `src/director/dom/measure.ts`,
`src/director/dom/timeline.ts`, `src/director/core/plan.ts`, `src/director/core/schedule.ts`,
`src/styles/director.css` (`swarm-waiting`, `swarm-held`), `tests/e2e/rebuild.spec.ts`

## Scenario 3: a rebuild is interrupted or cut short

A new click ends the running rebuild at its end state first. Then the new rebuild starts from the
layout that is already on screen, because the variant switched at the earlier click. Five fast
clicks end on the fifth variant, and each of the four earlier rebuilds reports `interrupted: true`.

Other things end a running rebuild as well: a resize, a hidden tab, a scroll that moves the page
more than 1 px after the switch, and `dispose()`. The scroll baseline is read after the switch, so the
browser's own scroll anchoring during the switch does not count. Each of these reports
`interrupted: true`, because `skip()` ends the rebuild the same way a new click does.

```mermaid
sequenceDiagram
  participant V as Visitor
  participant E as enhance.ts
  participant D as Director
  participant T1 as Rebuild A timeline
  participant T2 as Rebuild B timeline
  Note over D,T1: Rebuild A is running, its variant is already on screen
  alt A new click
    V->>E: click Rebuild again
    E->>D: rebuild(B)
    D->>T1: end A at once, interrupting set
    T1->>D: finish A
    D-->>V: rebuild:done for A with interrupted true
    D->>T2: measure, plan, schedule and build B from the screen state
    D-->>V: rebuild:start for B
  else The visitor scrolls, resizes, hides the tab or the director is disposed
    V->>D: scroll more than 1 px, resize, visibilitychange hidden
    D->>T1: skip, which ends A at once
    T1->>D: finish A
    D-->>V: rebuild:done for A with interrupted true
  end
```

Sources: `src/director/index.ts` (`end`, `skip`, `onScroll`, `onVisibility`, `dispose`), `tests/e2e/rebuild.spec.ts`
("a new rebuild finishes the running one first", "a resize during a rebuild ends it at once").

## Scenario 4: the first click comes before the director has loaded

The idle load may not have finished when the visitor first clicks, and on a slow connection it may
not have started. The click does not wait. Without cursors, it switches the layout at once, and
then it starts the load (or joins the load that is already running). The next click uses the
director.

```mermaid
sequenceDiagram
  participant V as Visitor
  participant E as enhance.ts
  participant H as Host static files
  Note over E: The director is not loaded yet, so data-swarm is not ready
  E->>H: import director and preset, at idle or on the first click
  V->>E: first click on Rebuild
  E->>E: next variant from data-variant
  E->>E: set data-variant to the new id, with no cursors and no data-hold
  E->>H: join the load already running, or start it now
  H-->>E: director chunk and preset chunk
  E->>E: createDirector, then set data-swarm to ready
  V->>E: next click
  E->>E: director.rebuild with cursors
  Note over E,H: A failed load resets the promise, so the next click tries again
```

Under `prefers-reduced-motion` the same click switches the layout at once and never loads the
director (the switch is instant, because the 150 ms crossfade is planned for slice 4e, SR-FR-17).

Sources: `src/scripts/enhance.ts` (`load`, the click handler), `src/director/index.ts`. The first-click case
has no e2e test yet (the reduced-motion path is not tested until slice 4e).

## Scenario 5: a visitor opens a case study or uses the contact action

The case-study pages (`/work/<slug>/`) are static HTML with no script. Their images are optimised at
build time. The contact action is a plain `mailto:` link. The browser opens the visitor's mail app.
The site does not receive or store the message
([ADR-0006](../04-adr/0006-contact-by-mailto-link.md)).

Sources: `src/pages/work/[slug].astro`, `src/components/Contact.astro`, `src/components/Hero.astro`,
`tests/e2e/static.spec.ts` ("without JavaScript", "case pages ship no module script").

## Scenario 6: the owner changes content and builds

The owner edits a JSON or MDX file under `src/content/`, or a layout in `src/styles/layouts.css`,
then runs `npm run build`. Astro checks every collection entry against its Zod schema. A bad entry
fails the build and names the file and the field. `npm run size` then checks the initial JavaScript
per page against the 50 KB budget. Lazy chunks are not counted.

Sources: `src/content.config.ts`, `src/content/schemas.ts`, `scripts/check-size.mjs`.

## Test entry points

These query parameters exist for tests and for the owner. Nothing else reads them.

- `?seed=<n>` fixes the seed. Each rebuild adds one to it, so the sequence of rebuilds is repeatable.
  Without it, `enhance.ts` picks a random seed when it creates the director.
- `?skip=1` fast-forwards every rebuild to its end state (Scenario 2, last note).
- `?timeline` and `?debug` are planned for slice 4f (`src/director/dev/`).

Source: `src/scripts/params.ts`, `tests/unit/params.test.ts`.

**Evidence:** `src/layouts/Base.astro`, `src/components/Dock.astro`, `src/scripts/enhance.ts`, `src/scripts/params.ts`,
`src/director/index.ts`, `src/director/dom/*.ts`, `src/director/core/*.ts`, `src/pages/index.astro`,
`src/content.config.ts`, `scripts/check-size.mjs`, `tests/e2e/rebuild.spec.ts`, `tests/perf/rebuild.spec.ts`
