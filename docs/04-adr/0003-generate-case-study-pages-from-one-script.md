---
status: accepted
date: 2026-11-14
decision-makers: project maintainers
---

# Generate the five case-study pages from one Python script

## Context and Problem Statement

Five case-study pages (`pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`,
`websites.html`) share one head, one navigation menu, one footer and the same hero layout. Each
page differs in its copy, its screenshots and a few styles. Five hand-copied navigations would
drift apart. How should the shared markup be kept in one place?

## Decision Drivers

* The navigation and footer must match on every case-study page
* A page's copy should sit next to its metadata
* No extra tool should be needed beyond Python 3, which the owner already has

## Considered Options

* One Python script with string templates; each page is one entry in its `PAGES` dictionary
* Edit each case-study HTML file by hand
* A template engine with a build step (for example Jinja, or a Node tool)

## Decision Outcome

Chosen option: "One Python script with string templates", because it keeps the shared markup in
one file, adds no dependency and no build step, and matches
[ADR-0002](0002-plain-static-site-without-build-step.md).

### Consequences

* Good, because a change to the navigation or footer reaches all five pages after one run.
* Good, because each page's copy and metadata sit in one `PAGES` entry.
* Bad, because the generated files are overwritten on each run, so hand edits are lost.
* Bad, because the navigation also exists in `index.html`, and the two copies can drift.
* Bad, because one run rewrites all five pages at once, so a reviewer must read the diff of the
  generated files as well as the script.

### Confirmation

`scripts/build_case_pages.py` defines `PAGES`. `CLAUDE.md` tells editors to change the script,
not the generated HTML. The five case-study pages are tracked in git as generated output.

## Pros and Cons of the Options

### Edit each case-study HTML file by hand

* Good, because there is no generator to learn, and the file is the page (inferred).
* Bad, because the navigation and footer exist five times and must match exactly (inferred).

### A template engine with a build step

* Good, because it uses a standard template syntax with separate template files (inferred).
* Bad, because it adds a dependency and a build command, against
  [ADR-0002](0002-plain-static-site-without-build-step.md) (inferred).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence:
`scripts/build_case_pages.py` (first committed on 2026-11-14), `CLAUDE.md`, `pos.html`,
`automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html`. The original reasoning was not
recorded; points marked (inferred) are reconstructed. `index.html` and `wpdev.html` are still
hand-written, because each is unique.
