---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Build the site with Astro static output, strict TypeScript and content collections

## Context and Problem Statement

The portfolio is being rebuilt around one interaction, the Swarm Rebuild, on the branch
`feat/swarm-rebuild`, with Astro at the repository root. The old site stays live on `main` until
the merge. It is plain HTML, CSS and JavaScript with no build step
([ADR-0002](0002-plain-static-site-without-build-step.md)), and one Python script writes its five
case pages ([ADR-0003](0003-generate-case-study-pages-from-one-script.md)).

The rebuild needs things that setup cannot give:

* content in typed collections, where a wrong entry fails the build with a readable message;
* a choreography engine in strict TypeScript whose core is unit-tested without a DOM;
* that engine in a lazy chunk, outside an initial JavaScript budget of 50 KB gzipped;
* every page rendered at build time and complete with JavaScript off.

Which tool builds the site, and how is its content modelled?

## Decision Drivers

* Content changes happen only in `src/content/**`, and a schema error fails the build
* Content pages ship no framework JavaScript. Initial JS is at most 50 KB gzipped, not counting the
  lazy director chunk
* Strict TypeScript and unit tests for the director core ([ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md))
* Static output with no server code, deployable without an adapter ([ADR-0011](0011-host-on-vercel-with-preview-deploys.md))
* The site is complete and readable with JavaScript off
* Few dependencies to install, update and review (the repository once had injected files: risk R-13)

## Considered Options

* Astro with static output, strict TypeScript, content collections with Zod, MDX, and no UI framework
* Keep plain HTML, CSS and JavaScript, and extend the Python generator
* Next.js (React) with static export
* Eleventy for the pages, plus a separate Vite or esbuild bundle for the director

## Decision Outcome

Chosen option: "Astro with static output, strict TypeScript, content collections with Zod, MDX,
and no UI framework", because it is the only option that gives schema-checked content, strict
TypeScript, per-page bundles with lazy chunks, and pages with no framework runtime, from one tool.

**Output.** `output: 'static'`, Astro's default: every page is prerendered to `dist/`. No adapter.

**TypeScript.** `tsconfig.json` extends `astro/tsconfigs/strict`. `astro check` runs before every
build.

**No UI framework.** Components are `.astro` files. There is no React, Preact, Vue, Svelte or Solid
integration and no `client:*` directive. Client code is TypeScript in processed `<script>` tags.
On the home page that is a small bootstrap that lazy-loads the director
([ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md)). The only other script is
the blocking `is:inline` head script that applies a saved variant
([ADR-0010](0010-layout-variants-as-css-data-variant.md)). Case pages ship no module script.

**Content.** Collections are declared in `src/content.config.ts`. Their Zod schemas (Zod v4 from
`astro/zod`, not a separate `zod` package) live in `src/lib/content-schemas.ts`, so unit tests can
import them.

| Collection | Loader | Source | Holds |
|---|---|---|---|
| `profile` | `file()` | `src/content/profile.json`, one record | name, role line, one-liner, links, email |
| `projects` | `glob()` | `src/content/projects/*.mdx` | 3 to 6 case studies |
| `experience` | `file()` | `src/content/experience.json` | roles, places and dates |
| `cursors` | `file()` | `src/content/cursors.json` | the cast: `name`, `role`, `color`, `speed` |
| `layouts` | `file()` | `src/content/layouts.json` | the 3 variants: `id`, `label`, `tokens`, `copy?` |

`cursors.color` and `layouts.tokens` hold token names, not CSS values
([ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md)).

Some rules span several entries: exactly one `profile` record, 3 to 6 projects, 4 to 6 cursors
with known roles, and exactly 3 layouts with unique ids. `src/lib/content-rules.ts` checks them.
The base layout calls it, so every build runs it. On a broken rule it throws a message that names
the file and the rule.

Facts come from the CV and the current site. A missing fact is written as a `[[placeholder]]` and
listed at handoff. It is never invented.

**Old code.** On the branch, the old pages, `assets/`, `fx/` and `scripts/build_case_pages.py` are
deleted once their content is in `src/content/`. Images, the CV PDF and the certificates move under
`public/`. `main` keeps the old files until the merge.

**Versions** (npm registry on 2026-12-11, from `docs/API-NOTES.md`):

| Package | Range | Reason |
|---|---|---|
| Node.js | `>=22.23.4` in `engines` | Needed by `astro`, `create-astro` and `@astrojs/mdx`. The local Node is 22.23.2: upgrade before scaffolding. |
| `astro` | `^7.5.0` | Ships Zod `^4.6.7` and Vite `^8.4.1`. Neither is added separately. |
| `@astrojs/mdx` | `^8.2.0` | MDX for `projects`. |
| `@astrojs/check` | `^0.9.12` | Its peer range is `typescript ^5.0.0 \|\| ^6.0.0`. |
| `typescript` | `^6` | 7.0.2 is the latest, but it is outside that peer range. |
| `vitest` | `^5.1.2` | Needs Node `^22.12.0 \|\| ^24 \|\| >=26`. Configured through `getViteConfig` from `astro/config`. |
| `@playwright/test` | `^1.66.0` | e2e tests on Chromium and WebKit. |

`package-lock.json` is committed, and CI installs with `npm ci`. A project `.npmrc` holds only
`engine-strict=true`, never an auth token, so an old Node fails the install. `.gitignore` gains
`dist/`, `.astro/` and `.vercel/`.

### Consequences

* Good, because a wrong content entry stops the build with a message instead of reaching the live
  site (part of risk R-04).
* Good, because the navigation and footer become one component each, which removes the two copies
  in risk R-05.
* Good, because only `dist/` is published. Root notes and `docs/` are no longer served (R-12), and
  no file passes through Jekyll's Liquid (R-07).
* Good, because each page gets only the scripts it imports, and the director is a separate lazy
  chunk.
* Good, because the owner edits JSON and MDX in `src/content/**` and never touches director code.
* Bad, because the site now needs Node, npm packages and a build. `npm run dev` replaces
  `python3 -m http.server`.
* Bad, because dependencies need updates and review, and an Astro major release can change the
  content APIs.
* Bad, because TypeScript stays on 6 until `@astrojs/check` accepts 7.
* Neutral, because a collection with a single record (`profile`) has no documented pattern. Slice
  4a confirms that a missing or extra record fails the build.

### Confirmation

* `npm run build` runs `astro check`, then `astro build`, and fails on any type or schema error.
  CI runs it on every push.
* Unit tests import the schemas from `src/lib/content-schemas.ts`. Good fixtures must pass, and bad
  fixtures must fail with the field path in the message. Slice 4a also records the build's error
  text for one deliberately bad entry.
* Unit tests cover `src/lib/content-rules.ts` (counts, unique ids, known roles).
* Framework guard (grep in CI): `package.json` lists none of `react`, `react-dom`, `preact`, `vue`,
  `svelte`, `solid-js` or `@astrojs/react`, and `grep -rE "client:(load|idle|visible|media|only)" src`
  finds nothing.
* No module scripts on case pages (build check): no built page other than the home page contains
  `<script type="module"`.
* Initial JS budget (build check): a script adds up the gzipped size of the JavaScript each built
  page runs at start. That covers inline scripts, `<script src>` and `modulepreload` links. The
  check fails above 50 KB. The director chunk is excluded by name.
* `npm ls typescript` reports 6.x, and `engine-strict` makes `npm ci` fail on Node below 22.23.4.

## Pros and Cons of the Options

### Astro with static output, strict TypeScript, content collections, MDX, no UI framework

* Good, because content collections validate every entry with Zod, and `reference()` checks links
  between collections.
* Good, because pages are static HTML by default, and processed scripts get TypeScript, imports
  and per-page bundling.
* Good, because MDX lets a case study use components.
* Good, because Vercel serves a static Astro build with no adapter (`docs/API-NOTES.md`).
* Neutral, because the docs do not say whether a dynamic `import()` in a processed script becomes
  its own chunk. The spike checks the build output.
* Bad, because it brings a Node toolchain and its updates.

### Keep plain HTML, CSS and JavaScript, and extend the Python generator

* Good, because nothing is installed and the current workflow stays.
* Bad, because there is no schema check and no type check, so content errors reach the live site.
* Bad, because TypeScript and a lazy chunk would need a bundler anyway, which is a build step.
* Bad, because the generated HTML must be committed and reviewed beside the script
  ([ADR-0003](0003-generate-case-study-pages-from-one-script.md)).

### Next.js (React) with static export

* Good, because it is widely used and has a static export.
* Bad, because every page ships the React runtime, which breaks "no framework JS on content pages"
  and takes a large share of the 50 KB budget.
* Bad, because the brief allows React only if an ADR proves the need, and nothing here needs it.

### Eleventy plus a separate bundle

* Good, because it is a small static generator with plain templates.
* Bad, because it has no built-in typed content schema, so the Zod checks and the TypeScript
  bundling must be wired by hand.
* Bad, because two tools must be configured and kept in step.

## More Information

When accepted, this ADR supersedes [ADR-0002](0002-plain-static-site-without-build-step.md) and
[ADR-0003](0003-generate-case-study-pages-from-one-script.md): set both to
`superseded by ADR-0008`. The rebuild on `feat/swarm-rebuild` and Astro at the root were decided by
the owner on 2026-12-11. API facts: `docs/API-NOTES.md` (Context7 and the npm registry,
2026-12-11). Slice 4a settles three items the docs do not cover: the non-interactive `create astro`
flags, the exact schema-error text, and the single-record `profile` check. The lint tool is chosen
in slice 4a. Revisit if a page needs client-side state that `.astro` components and plain scripts
cannot handle well. That would need an ADR for a framework island.
Related: [ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md),
[ADR-0010](0010-layout-variants-as-css-data-variant.md),
[ADR-0011](0011-host-on-vercel-with-preview-deploys.md),
[ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md).
