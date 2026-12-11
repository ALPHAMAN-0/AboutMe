# Siam Hossain — Portfolio

The portfolio of **Siam Hossain**, a full-stack and AI engineer in Dhaka. It is an **Astro static
site** (TypeScript strict, MDX case studies, content collections validated by Zod). It has no server
and no database. The home page presents the profile, six case studies, the experience and the
contact action. Each case study has its own page. The owner's content lives in JSON and MDX files
under `src/content/`.

The Swarm Rebuild, a cast of labelled cursors that rebuilds the home page into one of three layouts,
is built up to slice 4c: the planning and timing core (4b), and the director with the Rebuild button (4c).
Triggers and persistence come in 4d, reduced motion and mobile in 4e, and the dev tools in 4f. The
JavaScript is a small initial script (about 1.5 KB gzip) and a lazy director chunk (about 41 KiB gzip)
that loads after first paint. See [docs/PLAN.md](docs/PLAN.md).

**Status (2026-12-11):** slices 4a (content model and static pages), 4b (director core) and 4c (director and Rebuild button) are built on branch
`feat/swarm-rebuild`. The live site is still the old static site on `main`, served by GitHub Pages
at <https://alphaman-0.github.io/AboutMe/>. The production address on Vercel is not chosen yet
(PLAN Q6). Until then the site uses <https://aboutme-mauve-beta.vercel.app>.

---

## Stack

| Part | Version | Use |
|------|---------|-----|
| Astro | 7.5.0 | Static site build, no adapter |
| @astrojs/mdx | 8.2.0 | Case-study pages written in MDX |
| TypeScript | 6.0.3 | Strict, through `astro/tsconfigs/strict` |
| Zod | via `astro/zod` | Schemas for the content collections |
| @fontsource-variable/newsreader, hanken-grotesk | 5.3.1 | Self-hosted fonts, bundled at build time |
| Vitest | 5.1.2 | Unit tests |
| Playwright | 1.66.0 | End-to-end tests on Chromium and WebKit |
| ESLint | 10.16.0 | Lint, with `eslint-plugin-astro` |
| Vercel | not in the repository | Hosting and a preview per branch (ADR-0011, proposed) |

GSAP 3.15.1 with Flip is installed and loaded lazily for the Swarm Rebuild (slice 4c). GSDevTools comes in slice 4f.
Versions and their sources are in [docs/API-NOTES.md](docs/API-NOTES.md).

The site has no React and no UI framework (ADR-0008, proposed).

---

## Commands

Node 22.24.0 is pinned in `.nvmrc`. Astro needs `>=22.23.4`.

```bash
nvm use                 # reads .nvmrc
npm ci                  # install from the lockfile
npm run dev             # dev server
npm run build           # static site in dist/
npm run check           # astro check, then tsc on the director core
npm run lint            # ESLint
npm test                # Vitest unit tests with coverage (fails under 90% on the director core)
npm run e2e             # Playwright, Chromium and WebKit (builds first)
npx playwright test perf/   # frame rate and input delay under 4x CPU, Chromium only (no npm script yet)
npm run size            # initial JS per page, gzip, budget 50 KB (run after build)
npm run placeholders    # lists every [[placeholder]] in the content
npm run fixtures        # rebuilds tests/fixtures/layouts from the built site
```

---

## Folder structure

```
AboutMe/
├── astro.config.mjs        # static output, MDX, trailing slashes, site URL
├── src/
│   ├── content.config.ts   # the five collections and where they load from
│   ├── content/            # the owner's content (see below)
│   │   ├── schemas.ts      # Zod schemas, testable without Astro
│   │   ├── profile.json, experience.json, cursors.json, layouts.json
│   │   └── projects/*.mdx  # one case study per file
│   ├── pages/              # index.astro (home), work/[slug].astro, 404.astro
│   ├── layouts/Base.astro  # <html> shell, metadata, skip link
│   ├── components/         # Masthead, Hero, Proof, CaseBlock, Block, Stack, Repos, About, Contact, Dock
│   ├── config/             # choreo.ts (motion presets), roles.ts (the cast roles)
│   ├── director/           # index.ts (createDirector), core/ (pure: plan, schedule, motion, RNG), dom/ (measure, actors, typing, timeline)
│   ├── scripts/            # enhance.ts (the initial script), params.ts (?seed, ?skip)
│   ├── styles/             # tokens.css, layouts.css (one block per variant), base.css, director.css (actors)
│   └── assets/projects/    # screenshots used by case studies, processed at build time
├── public/                 # CV PDF, certificates, favicon, robots.txt (copied as is)
├── tests/
│   ├── unit/               # content, styles and params tests, and director/ (Vitest)
│   ├── fixtures/layouts/   # real layouts captured from the built site (6 JSON files)
│   ├── e2e/                # static.spec.ts (variants, focus, no-JS, metadata), rebuild.spec.ts (the rebuild)
│   └── perf/               # rebuild.spec.ts: frame rate and input delay under 4x CPU (Chromium)
├── scripts/
│   ├── check-size.mjs      # initial JS budget
│   ├── capture-layouts.mjs # writes tests/fixtures/layouts (npm run fixtures)
│   ├── list-placeholders.mjs
│   └── serve-dist.mjs      # foreground static server for the e2e run
├── docs/                   # plan, design, spike, API notes, arc42, C4, ADRs, RTM
├── ARCHITECTURE.md         # the structure in one page
└── CLAUDE.md               # working rules for the coding agent
```

---

## Where the content lives

| To change | Edit | Notes |
|-----------|------|-------|
| Name, headline, lede, email, links, proof facts, stack cards, repositories, About text | `src/content/profile.json` | One record with id `siam`. Schema: `profileSchema` |
| Work history and education | `src/content/experience.json` | Ordered by `order` |
| A case study | `src/content/projects/<slug>.mdx` | Front matter, then the sections Problem, Architecture, Impact and Stack |
| A home-page layout variant (label, tokens, headline) | `src/content/layouts.json` | Also needs a block in `src/styles/layouts.css` |
| Cast cursors (names, roles, colours) | `src/content/cursors.json` | Colours name tokens in `tokens.css` |
| Colours, type, spacing | `src/styles/tokens.css` | Components use tokens only |

Facts come from the CV and the owner's real repositories. A fact with no source is a `[[placeholder]]`.
`npm run placeholders` lists them. A schema error fails `npm run build` and names the collection,
the entry and the field.

---

## Change the website in 5 minutes

This section is completed in step 6 of the plan (see [docs/PLAN.md §8](docs/PLAN.md)).

---

## Deploy

The host is Vercel, with a preview URL for each pushed branch (ADR-0011, proposed). The plan sets
the Vercel project to run `npm run build` and serve `dist/`, with no adapter (PLAN §2.5). The
Vercel project settings are not in the repository, so this README does not check them. The plan
also skips production builds until the owner merges (PLAN §8). Before the merge, GitHub Pages must
be handled, with redirect stubs or Pages turned off (PLAN §8).

---

## Documentation

The docs follow the five pillars in [docs/README.md](docs/README.md):

- [docs/PLAN.md](docs/PLAN.md): the approved plan, slices, requirements (SR-…) and risks.
- [docs/DESIGN.md](docs/DESIGN.md): the design directions. Direction A, "Paste-up", was picked.
- [docs/SPIKE.md](docs/SPIKE.md) and [docs/API-NOTES.md](docs/API-NOTES.md): the spike results and the API facts the code relies on.
- [ARCHITECTURE.md](ARCHITECTURE.md), [docs/02-arc42](docs/02-arc42/README.md), [docs/03-c4-model](docs/03-c4-model/README.md): the architecture.
- [docs/04-adr](docs/04-adr/README.md): the decisions.
- [docs/05-rtm](docs/05-rtm/README.md): the requirement traceability matrix.
