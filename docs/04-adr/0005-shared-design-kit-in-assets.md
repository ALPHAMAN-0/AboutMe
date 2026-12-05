---
status: accepted
date: 2026-11-14
decision-makers: project maintainers
---

# Share one design kit from `assets/` across pages

## Context and Problem Statement

Every page uses the same tokens (colours, type, spacing), the same grid, the same navigation
behaviour, the same cards and the same motion. Copying them into each page would make them drift
apart. How should shared CSS, JavaScript and icons be organised?

## Decision Drivers

* A design change to tokens or the grid should reach every page
* Pages should load only the code they use
* Page-specific rules should stay easy to find

## Considered Options

* One design kit in `assets/`, split by job, loaded by each page; page-only CSS inline in the page
* One stylesheet and one script per page
* One large stylesheet and one large script for all pages

## Decision Outcome

Chosen option: "One design kit in `assets/`, split by job", because shared rules live in one place,
and the motion and moment code loads only on the pages that declare them. Page-only rules stay in
the page's inline `<style>` block, as `CLAUDE.md` requires.

### Consequences

* Good, because a change to the tokens or the grid reaches all pages.
* Good, because moments and UI fragments load only where a page declares them.
* Bad, because the kit is larger than any one page needs.
* Bad, because kit comments cite reference notes that are not in the repository.

### Confirmation

`CLAUDE.md` says kit files in `assets/` are never edited for one page. Nothing enforces this rule
in code, so it relies on review. `assets/system.js` and `assets/moments/moments.js` load the
optional code only when a page needs it.

## Pros and Cons of the Options

### One stylesheet and one script per page

* Good, because each page is self-contained and easy to read on its own (inferred).
* Bad, because shared rules are copied into every page and drift apart (inferred).

### One large stylesheet and one large script

* Good, because there is one file to load and one cache entry (inferred).
* Bad, because every page loads code it does not use, and a change in one area touches the whole
  file (inferred).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence:
`assets/system.css`, `assets/system.js` and `assets/moments/moments.js` (first committed on
2026-11-14), `ARCHITECTURE.md`, `CLAUDE.md`. The original reasoning was not recorded; points marked
(inferred) are reconstructed. Related: [ADR-0002](0002-plain-static-site-without-build-step.md).
