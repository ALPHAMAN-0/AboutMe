# AboutMe — CLAUDE.md

Personal portfolio, rebuilt as an Astro static site on branch `feat/swarm-rebuild`. The old
static site on `main` stays live until the owner merges. Plan: `docs/PLAN.md`. Status: slice 4a
(content and static pages) is done; no JavaScript ships yet.

## Build, test, lint
- `nvm use` reads `.nvmrc` (Node 22.24.0). Astro needs Node `>=22.23.4`; the build refuses older.
- `npm ci` installs from the lockfile. `npm run dev` starts the dev server.
- `npm run build` writes the static site to `dist/`. Do not edit `dist/` or `.astro/`.
- `npm run check`: `astro check` (types and Astro files).
- `npm run lint`: ESLint. Passes at slice 4a.
- `npm test`: Vitest unit tests in `tests/unit/`.
- `npm run e2e`: Playwright on Chromium and WebKit. It builds, then serves `dist/` with `scripts/serve-dist.mjs`.
- `npm run size`: gzip size of initial JS per page, budget 50 KB. Run after `npm run build`.
- `npm run placeholders`: lists every `[[placeholder]]`.

## Rules
- Astro static output, no adapter, no React, no UI framework. Content pages ship no framework JS (ADR-0008).
- Content changes go only in `src/content/**`. Schemas are in `src/content/schemas.ts`. A bad entry fails the build.
- A new layout variant is a `layouts.json` entry, one `[data-variant="<id>"]` block in `layouts.css`, and screenshots. It needs no director code (ADR-0010, ADR-0012).
- Components, pages and layouts use tokens only (`src/styles/tokens.css`). No raw colours, lengths or durations there (ADR-0012; `tests/unit/styles.test.ts`).
- Motion feel changes only in presets in `src/config/choreo.ts` (from slice 4b), never in director code.
- A new director task type needs director changes, an ADR and unit tests.
- Facts come from the CV and the owner's real repositories. A fact with no source becomes `[[placeholder]]`. Never invent one. Each impact number needs a source and an as-of date.
- `images/pos/` (removed from this branch) was a different demo POS (Shopkeep), not Nasema. Never use it for the Nasema case. Nasema screenshots live in `src/assets/projects/nasema-pos/`.
- Never write "Software Architect" or "13 years".
- The main action is "Email" (mailto) on every page (ADR-0006).
- No `TODO`, `FIXME` or `XXX` in `src/`, `tests/` or `scripts/`.
- No secrets in the repository. Config reads environment variables; `SITE_URL` optionally overrides `site` in `astro.config.mjs`.

## Change protocol
- Content change: edit `src/content/**` only. Run `npm run build` and `npm run placeholders`.
- New variant: a `layouts` entry, a `layouts.css` block, then new screenshots (`npm run e2e:update` once the screenshot specs exist, from slice 4c).
- Motion feel: edit the `activePreset` line in `src/config/choreo.ts` (from slice 4b).
- New director task type: director changes, an ADR, and unit tests.
- Architecture change: read `ARCHITECTURE.md` and the affected arc42 or C4 file first, then update it in the same commit.

## Read first
- `README.md`: what the site is, the commands, the folder map.
- `ARCHITECTURE.md`: the current structure and where things go.
- `docs/PLAN.md`: the approved plan, slices and requirements (SR-…).
- `docs/DESIGN.md`: the chosen design direction ("Paste-up").
