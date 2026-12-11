---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Host on Vercel with per-branch preview deploys

## Context and Problem Statement

[ADR-0004](0004-publish-repo-root-with-github-pages.md) publishes the root of `main` with GitHub
Pages, and there is no build. The rebuilt site needs `astro build`, and its `dist/` folder is what
gets published. The owner wants a preview URL for every branch, to review changes before they reach
`main`. The old site must stay live on `main` until the merge.

GitHub Pages runs Jekyll over the root of `main`. Commit 082e8ec fixed a Pages build that a
front-matter date had broken. Once `main` holds Astro source, Pages would publish the source files
and the README, not the site (inferred). Where should the site be hosted, and how does the
cut-over work?

## Decision Drivers

* A preview URL for every branch push, without writing a deploy pipeline
* Static output, with no server code and no adapter
* The old site stays live until the merge, and old links keep working after it
* No secret in the repository or in workflow files (owner rule)
* Low lock-in: `dist/` can move to any static host
* No cost for a personal site

## Considered Options

* Vercel Git integration, building the Astro static output
* GitHub Pages, with a GitHub Actions workflow that runs `astro build`
* Netlify or Cloudflare Pages Git integration

## Decision Outcome

Chosen option: "Vercel Git integration", decided by the owner on 2026-12-11. It gives a preview
deployment for every push and every branch without a pipeline in the repository. It serves a
static Astro build with no adapter (`docs/API-NOTES.md`), and it needs no secret in the repository.

**Setup.**

* Link the GitHub repository in the Vercel dashboard. No deploy token is stored in the repository
  or in GitHub secrets.
* Framework: Astro. Build command `npm run build`, output `dist/`. No adapter, and no `vercel.json`
  until a header or a redirect needs one.
* Production branch: `main`. Every other branch and pull request gets preview deployments.
* The Node version in the project settings must satisfy `>=22.23.4`
  ([ADR-0008](0008-build-with-astro-static-output.md)). Confirm it in the first build log.
* `.vercel/`, which the CLI creates if it is ever used, is gitignored.
* The checks (typecheck, lint, unit tests, e2e, Lighthouse CI) run in a GitHub Actions workflow
  against a local build (`astro build`, then `astro preview`). They need no Vercel token and no
  bypass for deployment protection. Vercel only builds and serves.

**Before the merge.** `main` stays the Pages source, and Pages serves the old site. Vercel also
deploys `main` to production. Until the merge that is the old static files served as they are,
with canonical links still pointing at GitHub Pages. Check the first production deployment. If it
is unwanted, skip production builds until the merge.

**Cut-over (in this order).**

1. Choose the production address (a custom domain or the `*.vercel.app` name), and set it as
   Astro's `site`, so canonical and Open Graph URLs are right.
2. Create a `gh-pages` branch from the current `main` (the old site, unchanged). Switch the Pages
   source to `gh-pages`, root folder. Pages keeps serving the same site, now independent of `main`.
   This can be done at any time before the merge, and it changes nothing visible.
3. Merge `feat/swarm-rebuild` into `main`. Vercel deploys production. Pages is unaffected and never
   runs Jekyll over the Astro root.
4. Run the e2e smoke tests against the production address.
5. Replace the contents of `gh-pages` with redirect stubs and a `.nojekyll` file. There is one HTML
   file per old path: `index.html`, `pos.html`, `automation.html`, `ecommerce.html`,
   `ai-dev.html`, `websites.html`, `wpdev.html` and `404.html`. Each holds three things:
   * a `meta refresh` to the new page;
   * a canonical link to it;
   * a visible link.

   GitHub Pages cannot send HTTP redirects, so this is the closest option.
6. Update the links that point at the old address: the CV PDF, the GitHub profile, LinkedIn and the
   README.
7. Disable Pages when the old links no longer matter (owner's call).
8. Set ADR-0004 to `superseded by ADR-0011`. Update arc42 section 7, the C4 deployment view,
   `CLAUDE.md` and `README.md`.

### Consequences

* Good, because each push gets a URL to review before anything reaches `main`.
* Good, because there is no deploy pipeline file, and the checks run in CI with no secrets.
* Good, because only `dist/` is public on the new host: root notes and `docs/` are no longer served
  (R-12). They stay visible in the GitHub repository if it is public.
* Good, because at no point during the cut-over does either address serve source files or a broken
  build.
* Bad, because there is another account, and its project settings live outside the repository and
  are not versioned.
* Bad, because until the merge two hosts serve the old site.
* Bad, because old URLs get a `meta refresh`, not an HTTP 301. Direct links to old files, such as
  the CV PDF, break unless a copy stays on `gh-pages`.
* Bad, because a workflow file is a new kind of file to review on every change (R-13).
* Neutral, because preview deployments may need a Vercel login by default. Whether reviewers
  without an account can open them is a project setting to check.
* Neutral, because if previews are marked `noindex`, Lighthouse's SEO audit fails on them. That is
  one reason Lighthouse CI runs on the local production build.

### Confirmation

* Every branch push shows a Vercel deployment check on the commit, and `gh pr checks` lists it.
* grep in CI: `package.json` has no `@astrojs/vercel`, `astro.config.*` has no `adapter`, and
  `dist/` has no `server/` folder after `npm run build`.
* After step 5, a script requests each old path on the Pages address. It asserts a
  `meta http-equiv="refresh"` whose target returns 200 on the production address.
* `gitleaks git --redact --log-opts="origin/main..HEAD"` is clean before every push. No deploy token
  appears in the repository.

## Pros and Cons of the Options

### Vercel Git integration

* Good, because every push and every branch gets a preview, reported as a GitHub status check.
* Good, because a static Astro build needs no adapter.
* Bad, because the account and its settings live outside the repository, and plan limits and terms
  apply (the Hobby plan is for personal use: the owner confirms it fits).

### GitHub Pages with an Actions workflow

* Good, because the host and the address stay the same, with no new account.
* Bad, because there is one Pages site per repository, so per-branch previews need extra tooling.
* Bad, because it needs a workflow file with Pages deploy permissions.

### Netlify or Cloudflare Pages

* Good, because both offer similar deploy previews.
* Neutral, because nothing in this site needs a feature that only they have.
* Bad, because they also need another account, with no gain over the owner's choice.

## More Information

When accepted, this ADR supersedes [ADR-0004](0004-publish-repo-root-with-github-pages.md).
Check these when the Vercel project is linked:

* the Node version in the build log;
* the preview and branch URL format;
* the default deployment protection on previews;
* whether previews send `noindex`.

Revisit if the site ever needs server code (that would need an adapter ADR), or if the plan terms
change. Related: [ADR-0008](0008-build-with-astro-static-output.md),
[ADR-0013](0013-live-presence-off.md).
