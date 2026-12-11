# 12. Glossary

| Term | Meaning in this repository |
|------|----------------------------|
| Astro | The static site framework the site is built with (Astro 7.5.0). See [ADR-0008](../04-adr/0008-build-with-astro-static-output.md). |
| arc42 | The architecture documentation template these docs follow. See [arc42.org](https://arc42.org). |
| Beat | A phase of the rebuild. Beat 1 is the swarm: every cursor gathers around the click origin within `swarmMs` (280 ms at `default`). The brief's third beat is the review (SR-FR-08). The preset comments also call the park drift "beat 3", so the names are not yet aligned. Built (4b) as preset values. |
| Block | A home-page section. Rendered by `Block.astro` as an element with `data-block`, and an inner wrapper. |
| Case study | A project page under `/work/<slug>/`, written as an MDX file in `src/content/projects/`. |
| Collection | A group of content entries that Astro loads and validates, such as `profile` or `projects`. |
| Content collection | See Collection. Declared in `src/content.config.ts`. |
| Compression scale | The factor, from `minScale` (0.2) up to 1, that task durations are multiplied by when a rebuild is too long for its budget. 1 means full pace. The scheduler finds it by binary search, and reports it as `Schedule.scale`. Built (4b). |
| Cast | The cursors of one rebuild. Each is a `CastMember` with an id, a role and a speed. The five roles are in `src/config/roles.ts`: Planner, Architect, Designer, Writer and Reviewer. The mobile cast is three of them (`mobileCast`). Built in the core (4b). The DOM layer picks the cast (4c). |
| Critical order | The order `criticalOrder` hands tasks to cursors: the guide, the moves that typing waits for, typing, the other moves, the restyle sweep, then the review. Typing is the longest chain, so it goes first. Built (4b). |
| Director | The module that plans, schedules and animates the rebuild. Its core (`src/director/core/`) is pure, with no DOM, and is built (4b). The DOM layer and the rebuild are planned for slice 4c. See [ADR-0009](../04-adr/0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md). |
| Dock | The planned fixed bar at the bottom of the viewport with Rebuild, the layout chips, Reset, the `R` switch and the live region (DESIGN §1.1). Planned, slice 4c–4d. |
| Flip | The GSAP Flip plugin. It moves an element from its old rectangle to its new one with transforms (planned). |
| Gate | The slice gate: checks every slice must pass before it ends (PLAN §6.0). |
| Layout variant | One of the three CSS layouts (`index`, `board`, `sheet`), chosen by `data-variant` on `<html>`. |
| Mailto | A link that opens the visitor's mail app with a new message to the owner. |
| MDX | Markdown with components. Holds the case-study pages. |
| Park | The rest point at the bottom right of the viewport. Cursors drift to their park points at the end of a rebuild, while fading (`parkPoint`, 30 px apart). Built (4b). |
| Placeholder | A fact the sources do not give, written `[[like this]]`, and listed by `npm run placeholders`. |
| Preset | A typed set of motion values in `src/config/choreo.ts`: the budget, the timings, the speeds, the typing cadence and the roles. `activePreset` is the one in use. `default` is built (4b). `brisk` and `showcase` come in 4f. |
| Reduced motion | A system setting that asks for less animation. The planned site checks `prefers-reduced-motion`. |
| Rebuild | The planned interaction. The cursors rebuild the home page into the next layout (SR-FR-08). |
| RTM | Requirements traceability matrix, in [docs/05-rtm/](../05-rtm/README.md). |
| Schedule | The result of `schedule`: the seed, the compression scale, the budget, `totalMs`, `overBudget`, the cursor ids, and the `steps` sorted by start time. Built (4b). |
| Schema | A Zod definition of a collection's fields. Lives in `src/content/schemas.ts`. |
| Slice | One step of the plan (0 to 6, with 4a to 4h inside step 4). Each slice ends with a green gate. |
| SR- | The prefix of the Swarm Rebuild requirement IDs (PLAN §10). |
| Static site | A site made of files the browser loads as they are. No server code runs for each visit. |
| Step | One timed or instant action for one cursor, such as `travel`, `press`, `drag`, `type` or `park`. There are twelve kinds (`src/director/core/types.ts`). Built (4b). |
| Swarm | Beat 1 of the rebuild. Every cursor gathers on a small circle around the click origin, within `swarmMs`. Built (4b) as steps. The cursors are drawn in 4c. |
| Task | One unit of work that `plan` returns: `guide`, `move`, `restyle`, `type` or `review` (`src/director/core/types.ts`). Built (4b). |
| Token | A named design value, such as a colour or a size, held in a CSS custom property in `src/styles/tokens.css`. |
| Variant | See Layout variant. |
| Zod | The schema library Astro uses through `astro/zod`. |

## Retired terms

These terms described the old static site. Its files left this branch in slice 4a, and `main` still has
them until the merge.

| Term | Former meaning |
|------|----------------|
| Case page generator | `scripts/build_case_pages.py`, which wrote the five case-study HTML pages. Retired (ADR-0003, superseded on merge). |
| Design kit | The shared CSS, JavaScript and icons in `assets/`. Retired (ADR-0005, superseded on merge). |
| Motion layer (`fx/`) | The site's motion over the kit, with scroll and pointer effects. Retired (ADR-0007, superseded on merge). |
| Moment | A creative scroll effect in `assets/moments/`. Retired. |
| Fragment | An animated UI piece in `assets/ui/`, loaded with `data-ui`. Retired. |
| Jekyll | The static site generator that GitHub Pages runs by default. Not used by the new site. |
| Liquid | A template language that Jekyll reads. Not used by the new site. |
