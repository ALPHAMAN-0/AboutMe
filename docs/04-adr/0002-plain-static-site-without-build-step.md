---
status: accepted
date: 2025-12-05
decision-makers: project maintainers
---

# Build the site as plain HTML, CSS and JavaScript with no build step

## Context and Problem Statement

The site is a personal portfolio with seven HTML pages: a hub, five case studies and one
scroll experiment. The README describes it as static HTML, CSS and JavaScript with no framework,
no build step and nothing to install. The repository has no package manifest, no lock file and
no CI workflow. The browser loads the committed files as they are. The only generator is one
Python script for the case-study pages, which the owner runs by hand. Which technology should the
site use?

## Decision Drivers

* Anyone can open and change the site with a text editor
* Nothing to install, update or secure beyond the files themselves
* Hosting needs no build pipeline

## Considered Options

* Plain HTML, CSS and ES modules with no build step
* A JavaScript framework with a bundler (for example React or Next.js)
* A static site generator (for example Jekyll, Hugo or Eleventy)

## Decision Outcome

Chosen option: "Plain HTML, CSS and ES modules with no build step", because it meets the goal of
no install and no build, and the one repeated part (the case-study pages) is covered by a small
script (see [ADR-0003](0003-generate-case-study-pages-from-one-script.md)).

### Consequences

* Good, because `python3 -m http.server 8765` in the repository root runs the whole site, as the
  README describes.
* Good, because there are no npm packages to update or audit.
* Bad, because shared markup such as the navigation and footer is written in more than one place.
* Bad, because modules must be served over HTTP. Opening the files from disk does not load them.
* Bad, because nothing checks links or references before deploy.

### Confirmation

`git ls-files` shows no `package.json`, lock file or bundler configuration. Adding one would
change this decision and needs a new ADR.

## Pros and Cons of the Options

### A JavaScript framework with a bundler

* Good, because components, routing and state come built in (inferred).
* Bad, because it needs Node.js, dependencies and a build and deploy pipeline for a site of seven
  mostly static pages (inferred).

### A static site generator

* Good, because shared layouts can be written once without hand copying (inferred).
* Bad, because it adds a generator and its configuration, and the pages are no longer plain
  files (inferred).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence:
`README.md`, `index.html` (first committed on 2025-12-05), `assets/system.js`,
`scripts/build_case_pages.py`. The original reasoning was not recorded; points marked (inferred)
are reconstructed. Related: [ADR-0003](0003-generate-case-study-pages-from-one-script.md),
[ADR-0005](0005-shared-design-kit-in-assets.md).
