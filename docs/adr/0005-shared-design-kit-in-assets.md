# ADR-0005: Share one design kit from `assets/` across pages

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context

Every page uses the same tokens (colours, type, spacing), the same grid, the same navigation
behaviour, the same cards and the same motion. `ARCHITECTURE.md` and `CLAUDE.md` both say the kit
files in `assets/` are never edited for one page. Page-only styling sits in an inline `<style>`
block in the page itself. The kit is loaded with `<link>` and `<script type="module">` tags.

## Decision

We keep the shared CSS, JavaScript and icons in `assets/`, organised by job: `system`, `layout`,
`ui`, `motion`, `moments`, `backgrounds`, `icons`. Every page loads the kit. Page-specific rules
stay in that page.

## Alternatives Considered

### Alternative 1: One stylesheet and one script per page
- **Pros**: each page is self-contained and easy to read on its own.
- **Cons**: shared rules are copied into every page and drift apart.
- **Why not**: (inferred) the repository's rules keep shared rules in one place.

### Alternative 2: One large stylesheet and one large script for all pages
- **Pros**: one file to load, one cache entry.
- **Cons**: every page loads code it does not use, and a change to one area touches the whole file.
- **Why not**: (inferred) the kit is split by job, and the moments load only on the pages that use
  them (`assets/system.js`, `assets/moments/moments.js`).

## Consequences

### Positive
- A design change to the tokens or the grid reaches all pages.
- Moments and UI fragments load only where a page declares them.

### Negative
- The kit's comments refer to reference notes (about cards, motion and icons) that are not in the
  repository. Readers cannot follow those references here.
- The kit is larger than any one page needs.

### Risks
- A kit file edited for one page changes every page. The rule in `CLAUDE.md` guards against this, but
  nothing enforces it.
