# 12. Glossary

| Term | Meaning in this repository |
|------|----------------------------|
| Astro | The static site framework the site is built with (Astro 7.5.0). See [ADR-0008](../04-adr/0008-build-with-astro-static-output.md). |
| arc42 | The architecture documentation template these docs follow. See [arc42.org](https://arc42.org). |
| Block | A home-page section. Rendered by `Block.astro` as an element with `data-block`, and an inner wrapper. |
| Case study | A project page under `/work/<slug>/`, written as an MDX file in `src/content/projects/`. |
| Collection | A group of content entries that Astro loads and validates, such as `profile` or `projects`. |
| Content collection | See Collection. Declared in `src/content.config.ts`. |
| Cast | The five labelled cursors of the Swarm Rebuild: Planner, Architect, Designer, Writer and Reviewer (planned, slice 4c). |
| Director | The planned module that plans, schedules and animates the rebuild. Its core is pure (no DOM). Planned, slices 4b–4c. See [ADR-0009](../04-adr/0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md). |
| Dock | The planned fixed bar at the bottom of the viewport with Rebuild, the layout chips, Reset, the `R` switch and the live region (DESIGN §1.1). Planned, slice 4c–4d. |
| Flip | The GSAP Flip plugin. It moves an element from its old rectangle to its new one with transforms (planned). |
| Gate | The slice gate: checks every slice must pass before it ends (PLAN §6.0). |
| Layout variant | One of the three CSS layouts (`index`, `board`, `sheet`), chosen by `data-variant` on `<html>`. |
| Mailto | A link that opens the visitor's mail app with a new message to the owner. |
| MDX | Markdown with components. Holds the case-study pages. |
| Placeholder | A fact the sources do not give, written `[[like this]]`, and listed by `npm run placeholders`. |
| Preset | A typed set of motion values in `src/config/choreo.ts` (`brisk`, `default`, `showcase`). Planned, slice 4b. |
| Reduced motion | A system setting that asks for less animation. The planned site checks `prefers-reduced-motion`. |
| Rebuild | The planned interaction. The cursors rebuild the home page into the next layout (SR-FR-08). |
| RTM | Requirements traceability matrix, in [docs/05-rtm/](../05-rtm/README.md). |
| Schema | A Zod definition of a collection's fields. Lives in `src/content/schemas.ts`. |
| Slice | One step of the plan (0 to 6, with 4a to 4h inside step 4). Each slice ends with a green gate. |
| SR- | The prefix of the Swarm Rebuild requirement IDs (PLAN §10). |
| Static site | A site made of files the browser loads as they are. No server code runs for each visit. |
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
