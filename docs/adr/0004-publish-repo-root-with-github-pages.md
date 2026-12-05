# ADR-0004: Publish the repository root with GitHub Pages

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context

The README says the site "is live on GitHub Pages; any static host works", and that hosting serves
"the repo root". The repository has no GitHub workflow file, no Jekyll configuration file and no
file that turns Jekyll off. The Pages source setting is not in the repository, so the exact setting is not
visible here. (inferred) Pages serves the `main` branch root with its default Jekyll processing.

## Decision

We publish the repository root as the site, so `index.html` at the root is the home page and each
case-study file is served at its own path.

## Alternatives Considered

### Alternative 1: Publish from a `docs/` folder or a separate `gh-pages` branch
- **Pros**: keeps the site files apart from the rest of the repository.
- **Cons**: the site paths would change. Every relative link and image path would need updating.
- **Why not**: (inferred) the repository root was chosen from the start, and all links are relative
  to it.

### Alternative 2: Another static host (for example Netlify or Vercel)
- **Pros**: more deploy options and preview builds.
- **Cons**: another account and another setting to keep. The README says any static host works, but
  names no other host.
- **Why not**: (inferred) GitHub Pages needs no extra account.

## Consequences

### Positive
- Deploy is a push to `main`. There is no pipeline to maintain.

### Negative
- Every committed file in the root is public, including the notes and the `docs/` folder.
- (inferred) The Pages build processes the Markdown files too. The root contains several Markdown
  notes, so they may be served as pages as well.

### Risks
- A personal or secret value committed anywhere in the repository is published. Keep secrets out
  of the repository, and keep contact details to what the site already shows.
- The site has no tests before deploy. A broken link reaches the live site.
