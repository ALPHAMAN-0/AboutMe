---
tags: [architecture, AboutMe]
---

# AboutMe — Architecture

Short overview. Detail: [arc42](docs/02-arc42/README.md) and [C4 model](docs/03-c4-model/README.md).
Status: slice 4b. Planned parts are marked **(planned, slice N)**.

## 1. Stack
- Astro 7.5.0, static output, no adapter. TypeScript strict. MDX for case studies. (ADR-0008, proposed)
- Content collections with Zod schemas: `profile`, `experience`, `cursors`, `layouts`, `projects`.
- Styles in `src/styles/`: tokens, one block per layout variant, element styles. (ADR-0012, proposed)
- Fonts self-hosted through `@fontsource-variable` packages. No third-party request at runtime.
- No React, no UI framework, no client JavaScript yet.
- The director core for the Swarm Rebuild is built: pure TypeScript, no DOM, no GSAP yet (`src/director/core/`, slice 4b). GSAP Flip and the DOM layer come in a lazy chunk. (ADR-0009, proposed; **planned, slice 4c**)

## 2. Directory map
| Path | Contents |
|------|----------|
| `src/content/` | The owner's content: `profile.json`, `experience.json`, `cursors.json`, `layouts.json`, `projects/*.mdx`, `schemas.ts` |
| `src/content.config.ts` | Declares the five collections and their loaders |
| `src/pages/` | `index.astro` (home), `work/[slug].astro` (case study), `404.astro` |
| `src/layouts/Base.astro` | The HTML shell: `lang`, metadata, skip link, `data-variant` on `<html>` |
| `src/components/` | Masthead, Hero, Proof, CaseBlock, Block, Stack, Repos, About, Contact |
| `src/styles/` | `tokens.css`, `layouts.css`, `base.css` |
| `src/assets/projects/<slug>/` | Case-study screenshots, optimised at build time |
| `public/` | CV PDF, `certificates/`, `favicon.svg`, `robots.txt` |
| `tests/unit/`, `tests/e2e/` | Vitest and Playwright tests. `tests/unit/director/` covers the director core |
| `tests/fixtures/layouts/` | Real layouts of the three variants at two widths, captured from the built site |
| `scripts/` | `check-size.mjs`, `list-placeholders.mjs`, `serve-dist.mjs`, `capture-layouts.mjs` |
| `src/config/choreo.ts`, `src/config/roles.ts` | Motion presets and the cast roles (slice 4b) |
| `src/director/core/` | The pure director core: plan, schedule, motion, RNG (slice 4b) |
| `src/director/dom/`, `src/director/index.ts`, `src/scripts/enhance.ts` | **Planned, slices 4c–4d** |

## 3. Diagram
```mermaid
flowchart TD
  Content["src/content (JSON, MDX)"] -->|validated by| Schemas["schemas.ts (Zod)"]
  Schemas --> Pages["src/pages (home, work, 404)"]
  Pages --> Components["src/components"]
  Layout["src/layouts/Base.astro"] --> Pages
  Styles["src/styles (tokens, layouts)"] --> Layout
  Assets["src/assets, public/"] --> Pages
  Pages -->|astro build| Dist["dist/ (static HTML, CSS, images)"]
  Dist -->|served by| Vercel["Vercel (preview per branch)"]
  Presets["src/config/choreo.ts"] -->|passed in to| Core["src/director/core (built, 4b)"]
  Core -.->|steps, planned| Dom["src/director/dom (planned, 4c)"]
  Dom -.->|lazy chunk, after first paint| Layout
```

## 4. Request and build flow
- **Build:** Astro reads the collections, checks each entry against its schema, and renders the
  pages. A bad entry fails the build. Output is `dist/`.
- **Visit:** the browser gets plain HTML and CSS. Nothing runs on a server.
- **Variants:** `Base.astro` sets `data-variant` to `index`, the first layout. CSS under
  `[data-variant]` sets the layout, with the same DOM order in every variant.
- **Rebuild (planned, slices 4c–4d):** a click captures state, sets the variant, and the director
  animates the cursors. The director loads after first paint.

## 5. Entry points
- **Dev and build:** `npm run dev`; `npm run build`, then `node scripts/serve-dist.mjs` (`PORT`, default 4321).
- **Tests:** `npm test` (unit), `npm run e2e` (Playwright, builds first).
- **Production:** Vercel. No production address is chosen yet (PLAN Q6). The `site` setting in
  `astro.config.mjs` is `https://aboutme-mauve-beta.vercel.app`, or `SITE_URL` when set.

## 6. Conventions
- Content changes go in `src/content/**` only. Components read content. They hold only UI labels, such as section headings (inferred from `Stack.astro` and `Repos.astro`).
- Components use tokens only. No raw colours, lengths or durations there (`tests/unit/styles.test.ts`).
- A new variant is a `layouts.json` entry plus a `layouts.css` block, with no director code.
- The page has one `h1`, a skip link, and identical focus order in every variant (`tests/e2e/static.spec.ts`).
- Facts come from the CV and the owner's real repositories. Unknown facts are `[[placeholders]]`.
- Motion lives only in the rebuild and the intro, and in presets (`src/config/choreo.ts`, built in 4b). Reduced motion gets a short fade (planned, slice 4e).

## 7. Where things go
- **Edit a fact or a case study:** `src/content/profile.json` or `src/content/projects/<slug>.mdx`.
- **Add a case study:** add an MDX file with a unique `order` (1–6) and a `block` value, then check `npm run build`.
- **Change the look:** `src/styles/tokens.css`. Change a layout: `src/styles/layouts.css`.
- **Change the motion feel:** `src/config/choreo.ts` (the `activePreset` line).

## 8. Superseded
The old static site (plain HTML, a shared kit in `assets/`, a Python generator, GitHub Pages from
the repository root) is described in ADR-0002 to ADR-0005 and ADR-0007. It stays live on `main`
until the merge. Those ADRs are superseded on merge by ADR-0008 to ADR-0013 (proposed).
