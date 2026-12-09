---
status: accepted
date: 2026-12-09
decision-makers: project maintainers
---

# Add the site's own motion layer in `fx/`, over the kit

## Context and Problem Statement

The site read as clean but generic: the kit in `assets/` keeps motion to the hero entrance, hover
states and three scroll moments, and holds still on purpose. The owner asked for a more distinctive
site with current animation trends. The kit must stay untouched ([ADR-0005](0005-shared-design-kit-in-assets.md),
`CLAUDE.md`), and the same motion should reach the hub, the five generated case pages and the scroll
experiment. Where should that motion live?

## Decision Drivers

* Kit files in `assets/` are never edited
* One place for motion that every page shares, so it does not drift between pages
* No build step and no dependencies ([ADR-0002](0002-plain-static-site-without-build-step.md))
* Everything rests under `prefers-reduced-motion` and works without script

## Considered Options

* A shared motion layer in its own folder, `fx/fx.css` and `fx/fx.js`, linked by every page after the kit
* The same CSS and script copied into each page's inline `<style>` and `<script>`
* An animation library (GSAP, Motion) from a CDN

## Decision Outcome

Chosen option: "A shared motion layer in `fx/`", because it keeps the kit untouched, gives every
page the same motion from one file, and needs no build or dependency. It uses platform features:
cross-document view transitions, CSS scroll timelines with a script fallback, IntersectionObserver
and variable-font weight.

### Consequences

* Good, because one change to `fx/` reaches all seven pages, and `assets/` stays as it was.
* Good, because hidden starting states only apply under `html.fx-on`, which `fx/fx.js` sets only
  when motion is allowed, so pages without script or with reduced motion show everything at once.
* Good, because transforms use the single properties (`translate`, `scale`, `rotate`), so they do
  not fight the kit's `transform`-based hover and press states.
* Bad, because there are now two motion systems; a new kit release could overlap with `fx/`.
* Bad, because `fx/fx.js` waits for the kit's hero entrance (`.is-entered`) before it splits the h1
  into letters, so it depends on that class name in `assets/motion/motion.js`.

### Confirmation

Every page links `fx/fx.css` after its page CSS and `fx/fx.js` after the kit's modules (the case
pages through `scripts/build_case_pages.py`). `wpdev.html` sets `data-fx-mode="lite"` so only the
page-wide parts run beside its own canvas scene. Checked in a headless browser at 1440x900 and
390x844, with and without reduced motion.

## Pros and Cons of the Options

### Copy the CSS and script into each page

* Good, because each page stays self-contained.
* Bad, because seven copies drift apart, and the generated pages would hold a second copy in the script.

### An animation library from a CDN

* Good, because scroll and text effects come ready-made.
* Bad, because it adds a dependency and a third-party request to a site that has none, and the
  effects used here are available in the platform.

## More Information

Related: [ADR-0002](0002-plain-static-site-without-build-step.md),
[ADR-0005](0005-shared-design-kit-in-assets.md). Files: `fx/fx.css`, `fx/fx.js`, `index.html`,
`scripts/build_case_pages.py`, `wpdev.html`.
