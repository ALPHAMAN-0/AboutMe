# 7. Deployment view

The site is built into static files, and Vercel serves them. Nothing runs on a server. The old site
on `main` is still served by GitHub Pages until the owner merges (PLAN §8).

## Infrastructure

| Piece | Role | Status |
|-------|------|--------|
| Vercel | Builds each pushed branch and serves a preview URL for it. Production is the `main` branch | Decided (ADR-0011, proposed). The Vercel project is not in the repository (not checked here) |
| GitHub repository | Stores the source. Pushes trigger Vercel builds | In use |
| GitHub Pages | Serves the old site from the repository root of `main` | In use until the cut-over |
| GitHub Actions | A check workflow that runs the slice gate on each push | Approved (PLAN Q3), not built. No `.github/` folder exists yet |

The diagram is in [C4 deployment](../03-c4-model/05-deployment.md).

## Environments

| Environment | How it is reached | Status |
|-------------|-------------------|--------|
| Local development | `npm run dev` (Astro dev server) | Scripted. Not run in the 2026-12-11 docs pass |
| Local build check | `npm run build` (checked on 2026-12-11 with Node 22.24.0). Then `node scripts/serve-dist.mjs` (default port 4321), not run in that pass | Build works. Use Node 22.24.0 (from `.nvmrc`) |
| Preview | The Vercel URL of the branch | Not checked from here. Planned to build on every push (PLAN §2.5) |
| Production | `https://aboutme-alphaman-0.vercel.app` (the default `site`). A custom domain is open (PLAN Q6) | Not yet the live site. The old site on GitHub Pages is still live |

## Build and run

```bash
nvm use                 # Node 22.24.0 from .nvmrc (Astro needs >= 22.23.4)
npm ci                  # install from the lockfile
npm run build           # writes dist/
npm run size            # initial JS per page (run after build)
npm run e2e             # Playwright; builds, then serves dist/ and runs the tests
npm run dev             # dev server
```

The Vercel build command is `npm run build` with output `dist` and no adapter (PLAN §2.5). That
setting is not in the repository. The build needs Node `>=22.23.4`. The plan asks Vercel to use a
matching Node version, and to use 24.x if the 22.x image is older (PLAN §2.5). The first preview log
must confirm the Node version (SR-R-11).

## Publish

- **Branch push:** Vercel builds the branch and gives it a preview URL (planned; PLAN §2.5).
- **Merge to `main`:** production. Before the merge, the owner must resolve the placeholders, set
  `site` to the production address, and handle GitHub Pages (PLAN §8). The plan skips production
  builds until then.

## Configuration

| Environment variable | Purpose | Required |
|----------------------|---------|----------|
| `SITE_URL` | Sets `site` in `astro.config.mjs` (canonical and Open Graph URLs). Default `https://aboutme-alphaman-0.vercel.app` | No |
| `PORT` | Port for `scripts/serve-dist.mjs`. Default 4321 | No |

No secret is used. The repository holds none, and the site reads none.

## Containers and infrastructure

Not applicable: there is no Dockerfile, no compose file and no Kubernetes manifest. Vercel runs the
build and hosts the static output.

## Hosts and third-party services

| Service | Used for | Where it is referenced |
|---------|----------|------------------------|
| Vercel | Build and hosting (planned, ADR-0011) | `astro.config.mjs` (site address); `.vercel/` in `.gitignore` |
| GitHub Pages | The old site, until the cut-over | `README.md`, `docs/PLAN.md` §8 |
| AI résumé builder demo | Live demo link, outside the repository | `src/content/projects/ai-resume-builder.mdx` |
| Google Fonts | Not used. Fonts are self-hosted through `@fontsource-variable` | `src/layouts/Base.astro` |

**Evidence:** `README.md`, `astro.config.mjs`, `package.json`, `.nvmrc`, `scripts/serve-dist.mjs`, `docs/PLAN.md` §2, §8 and Q3, `docs/04-adr/0011-host-on-vercel-with-preview-deploys.md`, `git ls-files` (no workflow or Vercel configuration)
