# API notes for the Swarm Rebuild

Verified on 2026-12-11 from current documentation through Context7 (`/websites/gsap`,
`/withastro/docs`) and from the npm registry. Code that uses these APIs follows these notes, not
memory. Items the docs did not answer were settled by the spike ([SPIKE.md](SPIKE.md),
2026-12-11) and are marked **Verified**.

## Versions (npm registry, 2026-12-11)

| Package | Version | Note |
|---------|---------|------|
| `astro` | 7.5.0 | Needs Node `>=22.23.4`. Ships Zod `^4.6.7` and Vite `^8.4.1`. |
| `create-astro` | 5.3.3 | Needs Node `>=22.23.4`. |
| `@astrojs/mdx` | 8.2.0 | Needs Node `>=22.23.4`. |
| `@astrojs/check` | 0.9.12 | Peer `typescript: ^5.0.0 \|\| ^6.0.0`: pin TypeScript 6, not 7. |
| `typescript` | 7.0.2 latest | Use `^6` because of `@astrojs/check`. |
| `gsap` | 3.15.1 | All plugins, Flip and GSDevTools included, are in the public npm package (3.13+). |
| `vitest` | 5.1.2 | Node `^22.12.0 \|\| ^24 \|\| >=26`. |
| `@playwright/test` | 1.66.0 | Node `>=20`. |

Local Node: 22.24.0 installed with nvm on 2026-12-11 (the old default, 22.23.2, is below Astro's minimum). The project pins it in `.nvmrc`.

## Astro

**Static output and hosting.** A project is static by default (`output: 'static'` prerenders every
page). Vercel deploys a static Astro site with no adapter and no extra configuration. The
`@astrojs/vercel` adapter is only needed for on-demand rendering or extra Vercel services such as
Web Analytics or Image Optimization.

**Content collections.** Config in `src/content.config.ts`, exporting `collections`.

```ts
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.{md,mdx}' }),
  schema: z.object({ title: z.string(), author: reference('profile') }),
});
const cursors = defineCollection({
  loader: file('src/content/cursors.json'), // a JSON array; each record has an `id`
  schema: z.object({ name: z.string(), role: z.string(), color: z.string(), speed: z.number() }),
});
export const collections = { projects, cursors };
```

- `glob({ pattern, base })`: micromatch pattern; ids come from file names (`generateId` overrides).
- `file(path)`: one JSON file holding an array of records with `id`.
- `reference('collection')`: a field that must name an entry id of another collection; validated.
- Zod is v4 (`z.url()` exists as a top-level schema).
- A single-entry collection (`profile`) has no documented pattern. Model it as a `file()` collection
  with one record and read it with `getEntry('profile', '<id>')`. **Verify in slice 4a** that a
  missing or extra record fails the build.

**Querying and rendering.**

```astro
---
import { getCollection, getEntry, render } from 'astro:content';
const entry = await getEntry('projects', 'nasema-pos');
if (!entry) throw new Error('Entry not found');
const { Content } = await render(entry);
---
<Content />
```

**MDX.** `npx astro add mdx`.

**TypeScript.** Templates `astro/tsconfigs/base`, `strict` and `strictest`. `create astro` uses
`strict`. `astro check` needs `@astrojs/check` and `typescript` installed.

**Scripts.**

- A `<script>` with no attributes (other than `src`) is processed: TypeScript, import bundling,
  `type="module"`, deduplicated, and inlined automatically when small.
- `<script is:inline>` is emitted exactly as written: no TypeScript, no imports. Use it for the
  blocking `<head>` script that applies the saved variant before first paint (plain JS only).
- `define:vars` on a script implies `is:inline`. Prefer passing build-time data through `data-*`
  attributes (documented pattern) or a `<script type="application/json">` block.
- Whether a dynamic `import()` inside a processed script becomes its own chunk is not in the docs.
  **Verified 2026-12-11 ([SPIKE.md](SPIKE.md) S8):** it becomes its own lazy chunk (the director
  with GSAP and Flip: 37.5 KB gzip; the processed script itself: 1.2 KB gzip).

**Vitest.**

```ts
// vitest.config.ts
/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';
export default getViteConfig({ test: { /* options */ } });
```

**Verified in slice 4a (2026-12-11).**

- The project was scaffolded by hand, so the `create astro` flags were not needed.
- A bad entry fails `astro build` with a readable message that names the collection, the entry, the
  field and the schema's own message, then the file:
  `[InvalidContentEntryDataError] cursors → planner data does not match collection schema.` /
  `color: color must name a --cursor-<role> token, e.g. "cursor-planner"` / `…/src/content/cursors.json`.
- A single-entry collection (`profile`) is a `file()` collection with one record. The home page
  throws at build time unless there is exactly one record, and a unit test checks the file.
- Images in content: the schema is a function, `schema: ({ image }) => z.object({ cover: image() })`,
  and `cover` is a path relative to the entry file. `<Image src widths={[…]} sizes="…" alt>` from
  `astro:assets` writes `srcset`, `width`, `height`, `loading="lazy"` and `decoding="async"`
  (`widths` needs `sizes`).
- `astro preview` in Astro 7 moves itself to the background when it has no terminal and has
  `stop`, `status` and `logs` subcommands plus a lock file. Test runners read that as the server
  exiting, so Playwright serves `dist/` with `scripts/serve-dist.mjs` instead.

## Tooling (npm registry and docs, 2026-12-11)

| Package | Version | Note |
|---------|---------|------|
| `typescript` | 6.0.3 | `typescript-eslint` 8.75 accepts `>=4.8.4 <6.1.0`; `@astrojs/check` accepts `^5 \|\| ^6` |
| `eslint` / `@eslint/js` | 10.16.0 / 10.0.1 | Flat config with `defineConfig` from `eslint/config` |
| `typescript-eslint` | 8.75.0 | `tseslint.configs.recommended` inside `extends` |
| `eslint-plugin-astro` | 3.2.3 | `...eslintPluginAstro.configs.recommended`; peers on `typescript-eslint` are optional |
| `@vitest/coverage-v8` | 5.1.2 | Peer `vitest` 5.1.2 |
| `@types/node` | 22.20.8 | For tests and config files |
| `@fontsource-variable/newsreader` | 5.3.1 | Family `'Newsreader Variable'`; `opsz.css` adds the optical-size axis |
| `@fontsource-variable/hanken-grotesk` | 5.3.1 | Family `'Hanken Grotesk Variable'` |

Fontsource CSS is imported in `src/layouts/Base.astro`; Vite copies the `woff2` files into
`dist/_astro`, so fonts are self-hosted with no third-party request.

## GSAP

**Install and register.** `npm install gsap`, then register plugins once before use:

```ts
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
gsap.registerPlugin(Flip);
// dev only, behind ?timeline:
const { GSDevTools } = await import('gsap/GSDevTools');
```

The `gsap/GSDevTools` path is documented. The `gsap/Flip` and `gsap/MotionPathPlugin` paths follow
the same pattern. **Verified 2026-12-11 (S9):** the `exports` map (`./*` → `./*.js`) resolves
`gsap/Flip` and `gsap/GSDevTools` in `astro build` and in Vitest. The GSDevTools type file is
`types/gs-dev-tools.d.ts`, not the `types/GSDevTools.d.ts` the map points to; check `astro check`
in slice 4f.

**`Flip.getState(targets, vars)`** records size, position, rotation, skew and opacity, plus any
camelCased `props`. Options: `props`, `simple` (skip rotation/scale/skew maths), `kill` (default
`true`: finishes running flips of the targets before recording), `batch`.

**`Flip.from(state, vars)`** returns a timeline. It moves the targets to their old state at once,
then animates them to their current state. Options used here:

- `targets`: a subset of the state's targets. This is what lets one `getState` feed one
  `Flip.from` per block. A target not in the state goes to `onEnter` instead.
- `scale: true`: changes size with `scale` instead of `width`/`height`. Required (transform-only).
- `simple: true`: safe while no ancestor is rotated, scaled or skewed.
- `prune: true`: drops targets whose position and size did not change.
- `zIndex`: set for the whole flip, reverted at the end (the dragged block on top).
- `nested`: stops compounding when a parent and a child both flip.
- `absolute`: can collapse the layout, so it is not used.
- Plus normal tween vars: `duration`, `ease`, `onComplete`.

Flip does not counter-scale children. The director counter-scales each block's inner wrapper so
text never distorts.

**Interruption.**

- `Flip.killFlipsOf(targets, complete?)` kills the flips of those targets and, by default, forces
  them to completion. The docs describe the `complete` parameter inconsistently.
- `Flip.isFlipping(target)` returns whether a flip is running.
- `getState` with the default `kill: true` already completes running flips.

**Verified 2026-12-11 ([SPIKE.md](SPIKE.md) S1–S3):**

- `Flip.from` applies the old state when it is created. Added to a master timeline at a later
  position (`master.add(Flip.from(state, { targets: block, scale: true }), t)`), each block stays
  within 0.71 px of its old place until its drag starts, and lands exactly (0 px).
- Read the current scale with `gsap.getProperty(block, 'scaleX')` / `'scaleY'` in the flip's
  `onUpdate`, and set the inner wrapper to `1 / scale` (composed scale stays 1 ± 0.0002). Apply it
  once right after creating the flip too, because the block is already scaled before it starts.
- `progress(1)`, `kill()` and `revert()` on the master all leave the correct end state. Inline styles
  left on blocks: only `translate: none; rotate: none; scale: none;`. The director uses
  `progress(1)`, which also fires `onComplete` and the callbacks.

**Contexts.** `gsap.context(fn)` collects every animation created inside, and `ctx.revert()` undoes
them all. `gsap.matchMedia()` with `mm.add(query, fn)` runs `fn` while the query matches, and the
cleanup that `fn` returns runs when it stops. `mm.revert()` reverts everything.

**MotionPathPlugin.** `motionPath: { path, curviness, type: 'cubic', autoRotate, start, end }`.
With `type: 'cubic'` the path is anchor, control, control, anchor. The director computes its own
Bézier points in the pure `motion` module, so the plugin is optional. The architect decides in
ADR-0009.

**GSDevTools.** `GSDevTools.create({ animation: tl, id, globalSync, persist })`. `animation`
selects a timeline or tween (default: the global timeline). `persist: false` stops it remembering
in and out points between reloads.

**Setters and the ticker** (verified 2026-12-11 from Context7 and the installed package's types
and source). `gsap.quickSetter(target, 'x', 'px')` returns a fast setter (typed as `Function`).
The ticker sleeps on its own only at its `autoSleep` check, every 120 frames, once nothing is
active; `gsap.ticker.sleep()` stops it at once, and any new animation wakes it.

**Performance.** `gsap.ticker.lagSmoothing(threshold, adjustedLag)` is on by default (500 ms,
33 ms). `gsap.ticker.lagSmoothing(0)` turns it off. The docs fetched say nothing on
`will-change` or `force3D`. Measure in the spike.
