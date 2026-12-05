# ADR-0002: Build the site as plain HTML, CSS and JavaScript with no build step

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context

The site is a personal portfolio with a small number of pages. The README says it is "a static
site in plain HTML, CSS and JavaScript: no framework, no build step, nothing to install." There is
no package manifest, no lock file and no CI workflow in the repository. The browser loads the pages
as they are committed. The only generator is the Python script for the case pages
(`scripts/build_case_pages.py`), which the owner runs by hand.

## Decision

We write the site as plain HTML pages, CSS files and ES modules that the browser loads directly.
We use no framework and no bundler.

## Alternatives Considered

### Alternative 1: A JavaScript framework with a bundler (for example React or Next.js)
- **Pros**: components, routing and state come built in.
- **Cons**: needs Node.js, dependencies, a build and a deploy pipeline for a site of seven
  HTML pages with little state.
- **Why not**: (inferred) the repository states the goal of no install and no build step.

### Alternative 2: A static site generator (for example Jekyll, Hugo or Eleventy)
- **Pros**: templates and shared layouts without hand-copying.
- **Cons**: adds a generator and its configuration. Pages would no longer be plain files.
- **Why not**: (inferred) the one generator needed is a small Python script, so a full generator was
  not needed. See [ADR-0003](0003-generate-case-study-pages-from-one-script.md).

## Consequences

### Positive
- Anyone can run the site with `python3 -m http.server 8765` from the repository root, as
  `README.md` describes.
- No dependency updates and no supply-chain surface from npm packages.

### Negative
- Shared markup, such as the navigation and footer, is written in more than one place.
- Modules must be served over HTTP. Opening the files from disk does not load them.

### Risks
- Without a build, broken references are not caught before deploy. There are no tests that catch them.
  See [risks and technical debt](../architecture/11-risks-and-technical-debt.md).
