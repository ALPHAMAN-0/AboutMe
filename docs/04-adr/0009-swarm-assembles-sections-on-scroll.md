---
status: accepted
date: 2026-12-12
decision-makers: project maintainers
---

# Let the swarm assemble each home-page section on scroll, at an unhurried pace

## Context and Problem Statement

[ADR-0008](0008-swarm-intro-on-the-home-page.md) added the swarm intro: labelled cursors assemble
the home page's first screen on load. After seeing it live, the owner asked for two changes: the
cursors should also assemble the sections further down as the visitor scrolls to them, and the
whole animation should be slower. How should sections join in without fighting the site's own
scroll reveals, and without the cursors drifting while the visitor keeps scrolling?

## Decision Drivers

* The design and the kit in `assets/` stay unchanged; no hidden text, no layout shift
* A section must never visibly jump apart in front of the visitor
* The visitor keeps scrolling during an assembly
* The kit's own scroll moments (the statement's word highlight, the developing portrait) keep working
* Reduced motion and no script show the plain page

## Considered Options

* Scatter each section just before it comes into view, assemble it as it enters, with the cursors'
  layer in page coordinates
* Scatter and assemble each section only once it is on screen
* Keep the swarm on the first screen only

## Decision Outcome

Chosen option: "Scatter just before, assemble as it enters, in page coordinates", because the
scatter happens while the section is still below the screen (so nothing jumps where the visitor can
see it), and cursors placed in page coordinates scroll with the content they are working on.

* `fx/swarm.js` watches `main > section.section` (not the statement) with two IntersectionObservers:
  within 60% of a screen below the viewport it scatters the section's pieces inline (heading block,
  lists, cards, screenshot frames, closing link; seeded offsets, transform only) and marks fx.js's
  reveals in it as done; once the section is a quarter of the way up the screen it assembles it. The
  Writer inks the section's heading. Each section plays once per page load; sections already on
  screen when the page opens are left alone.
* One assembly at a time: a new one fast-forwards the one before (`progress(1)`).
* The cursors' layer is absolutely positioned in page coordinates and clipped to the page width.
* Pace: every step is about 1.7× slower than in ADR-0008 (for example a drag takes 700 ms, typing
  45 to 95 ms a character); the intro takes about 5.5 s and a section 4 to 5.5 s.
* `fx/fx.js` waits for the intro's own `swarm:done` before measuring the headline's letters.

### Consequences

* Good, because each section now arrives the same way as the first screen, which makes the swarm the
  page's one recurring motion idea.
* Good, because scrolling during an assembly no longer separates the cursors from the pieces.
* Bad, because the swarm replaces fx.js's own reveals in the sections it assembles.
* Bad, because the piece selectors name the kit's classes (`.section-head`, `.rows`, `.card`,
  `.frame`); a markup change in a section needs `SECTION_PIECES` in `fx/swarm.js` checked.

### Confirmation

Checked on 2026-12-12 with Playwright on Chromium, WebKit and an iPhone profile: scrolling the whole
page assembles all six sections after the intro, with no error, no horizontal overflow and no inline
transform or layer left behind; with reduced motion nothing plays and nothing is scattered.

## More Information

Extends [ADR-0008](0008-swarm-intro-on-the-home-page.md), which stays in force for the intro.
