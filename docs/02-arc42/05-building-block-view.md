# 5. Building block view

The site is built from content, Astro pages and components, styles, and static assets. Slice 4a
delivers these blocks. The director and the rebuild are planned for slices 4b to 4c. The C4 diagrams
in [section 03-c4-model](../03-c4-model/README.md) show the same blocks by zoom level.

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
| Test suite | Unit tests for content and styles, and e2e for the pages | `tests/unit/`, `tests/e2e/` | Built (4a) |
| Presets | Typed motion presets: `brisk`, `default`, `showcase` | `src/config/choreo.ts` | Planned (4b) |
| Director core | Pure plan, schedule and motion logic, without the DOM | `src/director/core/` | Planned (4b) |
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

## Important interfaces

- `Base.astro` reads `layouts` and writes `data-variant` (the first layout by `order`) and
  `data-variants` (all ids) on `<html>`. The default markup works without JavaScript.
- `index.astro` loads every collection and throws if `profile` does not hold exactly one record.
- `work/[slug].astro` builds one page per `projects` entry (`getStaticPaths`) and reads the profile
  record `siam` for the name and the email.
- `layouts.css` holds one block per `[data-variant]` id. The same breakpoint is used in each block
  (`tests/unit/styles.test.ts`).
- Planned: `enhance.ts` imports the director after first paint. The director reads
  `src/config/choreo.ts`. The director never reads content directly (inferred from ADR-0009).

**Evidence:** `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/layouts.css`, `docs/DESIGN.md` §1.1, `docs/PLAN.md` §3
