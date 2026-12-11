# 2. Architecture constraints

The constraints below come from the code, the plan and the accepted or proposed ADRs. Each one limits
how the site can change.

## Technical constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| Astro 7.5.0 with static output and no adapter. The build writes `dist/`. | `astro.config.mjs`, [ADR-0008](../04-adr/0008-build-with-astro-static-output.md) (proposed) |
| Node `>=22.23.4`. The local pin is 22.24.0. Astro refuses to build on older Node. | `package.json` (`engines`), `.nvmrc`, `docs/API-NOTES.md` |
| TypeScript strict, through `astro/tsconfigs/strict`. TypeScript 6, not 7, because of `@astrojs/check`. | `tsconfig.json`, `docs/API-NOTES.md` |
| No React and no UI framework. Content pages ship no framework JavaScript. | `package.json`, [ADR-0008](../04-adr/0008-build-with-astro-static-output.md) (proposed) |
| Initial JavaScript at most 50 KB gzip per page, not counting the lazy director chunk (planned). | `scripts/check-size.mjs`, [SR-NFR-07](../05-rtm/README.md#non-functional-requirements) |
| Every page is complete with JavaScript off. | `tests/e2e/static.spec.ts` (without JavaScript), [SR-NFR-11](../05-rtm/README.md#non-functional-requirements) |
| Components use tokens only. No raw colour, length or duration in `src/components`, `src/pages` or `src/layouts`. | `tests/unit/styles.test.ts`, [ADR-0012](../04-adr/0012-design-tokens-and-layout-styles-in-src-styles.md) (proposed) |
| Layout variants switch on `data-variant` on `<html>`. Size tokens switch at once, and paint tokens can be held per block. | [ADR-0010](../04-adr/0010-layout-variants-as-css-data-variant.md) (proposed), `src/styles/tokens.css` |
| Motion is GSAP Flip with a pure director (planned, slice 4b). Only transforms animate after the input. | [ADR-0009](../04-adr/0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md) (proposed) |
| Fonts are self-hosted through the `@fontsource-variable` packages. The build bundles them, and no third-party font request is made. | `src/layouts/Base.astro`, `dist/_astro/` (checked for `googleapis` and `gstatic`: none) |
| Hosting is Vercel, with a preview per branch and no adapter. | [ADR-0011](../04-adr/0011-host-on-vercel-with-preview-deploys.md) (proposed) |

## Organisational constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| Facts come from the CV and the owner's real repositories. A fact with no source is `[[placeholder]]`. | `CLAUDE.md`, [SR-NFR-17](../05-rtm/README.md#non-functional-requirements), `npm run placeholders` (26 at slice 4a) |
| `images/pos/` is a different demo POS and must not be used for the Nasema case. Nasema images come only from the old `parmacyShop/` folder. | `CLAUDE.md`, [PLAN §6](../PLAN.md) (4a, criterion 12) |
| The main call to action is an email link (`mailto:`) on every page. | `CLAUDE.md`, [ADR-0006](../04-adr/0006-contact-by-mailto-link.md) (accepted) |
| The old site on `main` stays live until the owner merges. GitHub Pages must be handled before the merge. | `docs/PLAN.md` §8, [ADR-0011](../04-adr/0011-host-on-vercel-with-preview-deploys.md) (proposed) |
| The repository is public. Everything committed is visible. | `README.md`, `.gitignore` |
| The owner decides when to merge and which production address to use (PLAN Q6, open). | `docs/PLAN.md` §1.2 and §8 |

## Conventions

- Content changes go in `src/content/**` only. Schemas are in `src/content/schemas.ts`.
- A new layout variant is a `layouts.json` entry plus one `[data-variant="<id>"]` block in
  `src/styles/layouts.css`, and no director code (ADR-0010).
- Headline copy is at most 40 characters (`HEADLINE_MAX`), so the Writer can type it in the rebuild.
- Each cursor colour names a `--cursor-<role>` token in `tokens.css`.
- Motion feel changes only in presets in `src/config/choreo.ts` (planned, slice 4b).
- Generated output (`dist/`, `.astro/`) is never edited.
- Every block is an outer `[data-block]` element with an inner wrapper (`src/components/Block.astro`).

**Evidence:** `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/content/schemas.ts`, `src/styles/layouts.css`, `tests/unit/styles.test.ts`, `docs/PLAN.md`, `docs/DESIGN.md`, `CLAUDE.md`
