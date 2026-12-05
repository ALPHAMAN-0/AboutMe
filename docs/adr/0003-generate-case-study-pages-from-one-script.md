# ADR-0003: Generate the five case-study pages from one Python script

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context

Five case-study pages (`pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`,
`websites.html`) share one head, one navigation menu, one footer and the same hero layout. Each
page differs in its copy, its screenshots and a few styles. Editing five copies of the same
navigation by hand would drift quickly. `CLAUDE.md` says the case pages are generated and must be
edited in the script.

## Decision

We keep the shared head, navigation, footer and section markup in `scripts/build_case_pages.py`.
Each page is one entry in its `PAGES` dictionary. Running the script writes the HTML files.

## Alternatives Considered

### Alternative 1: Edit each case-study HTML file by hand
- **Pros**: no generator to learn. What you see in the file is the page.
- **Cons**: the same navigation and footer exist five times and must match exactly.
- **Why not**: (inferred) the repository puts the shared markup in one script, so the five pages stay
  in step. `index.html` and `wpdev.html` are still hand-written, because each one is unique.

### Alternative 2: A template engine with a build step (for example Jinja or a Node tool)
- **Pros**: standard templating syntax, with separate template files.
- **Cons**: adds a dependency and a build command. It goes against [ADR-0002](0002-plain-static-site-without-build-step.md).
- **Why not**: (inferred) Python is already present, and the script uses plain string templates.

## Consequences

### Positive
- A change to the navigation or footer reaches all five pages after one run.
- Each page's copy sits in one place, next to its metadata.

### Negative
- The generated files are overwritten on each run. Hand edits to them are lost, as the script's
  docstring warns.
- The navigation also exists in `index.html`. The two copies can drift.

### Risks
- A run of the script rewrites all five pages at once. A reviewer must check the diff of the
  generated files as well as the script.
