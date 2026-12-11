---
status: accepted
date: 2026-12-12
decision-makers: project maintainers
---

# Assemble the home page's first screen with a swarm of labelled cursors, using a vendored GSAP

## Context and Problem Statement

The owner wants the site to keep its design exactly, and to add one signature moment: when the home
page loads, a small team of labelled, multiplayer-style cursors (Planner, Architect, Designer,
Writer, Reviewer) assembles the first screen in front of the visitor. The site has no build step
and no dependencies ([ADR-0002](0002-plain-static-site-without-build-step.md)); its own motion lives
in `fx/` and uses platform features only ([ADR-0007](0007-site-motion-layer-in-fx.md)). The intro
needs a timeline that runs many timed moves, can be fast-forwarded at once, and leaves nothing
behind. Where should it live, and with what?

## Decision Drivers

* The design stays exactly as it is; kit files in `assets/` are never edited
* No layout shift and no hidden text: the first screen is readable at its first paint
* Reduced motion and no script show the plain page; nothing waits on the intro
* Still no build step: the browser loads the committed files as they are
* The intro is over in about three seconds and nothing moves afterwards

## Considered Options

* `fx/swarm.js` and `fx/swarm.css` with GSAP vendored as one file, `fx/vendor/gsap.min.js`
* The same choreography with the Web Animations API only
* GSAP from a CDN

## Decision Outcome

Chosen option: "`fx/swarm.js` with a vendored GSAP", because a GSAP timeline gives exact
fast-forward (`progress(1)`) and nested timing for free, and a vendored copy keeps the site free of
a build step and of third-party requests.

How it works:

* A head line in `index.html` decides before the first paint: the intro plays once per tab session
  (sessionStorage `swarm-intro`), never under reduced motion, `data-motion="off"` or `?skip=1`. It
  then sets `html.swarm-intro` and preloads GSAP; otherwise it starts the kit's hero entrance exactly
  as before (`m-enter`), so only one entrance ever runs.
* `fx/swarm.css` paints eight first-screen pieces (logo, menu, actions, kicker, headline, lead,
  buttons, photo) slightly scattered by `transform` alone, and brings them home by CSS after 2.5 s
  if the script never takes over (`swarm-safe`).
* `fx/swarm.js` (an ES module after `fx/fx.js`) loads GSAP, schedules the cast (a swarm beat, the
  Planner's grid flash, greedy drags by Fitts's-law travel times on curved paths with overshoot, the
  Writer inking a copy of the headline over the dimmed real one, the Designer's ink chip on the main
  button, the Reviewer's ticks) inside a 2.8 s budget, and plays it as one timeline. A resize or a
  hidden tab fast-forwards it. Afterwards it clears every inline transform, removes its layer and
  puts GSAP's ticker to sleep.
* A "Replay intro" button plays it again (not shown under reduced motion).

### Consequences

* Good, because the design and the kit are untouched; the intro only adds `fx/swarm.*`,
  `fx/vendor/` and three lines in `index.html`.
* Good, because the text is readable throughout (pieces are only offset, the headline only dimmed
  under its inked copy) and the transforms cause no layout shift.
* Good, because GSAP (28 KB gzip) is fetched only when the intro plays or Replay is pressed.
* Bad, because the site now carries a vendored library that must be updated by hand
  (`fx/vendor/README.md`).
* Bad, because the intro's selectors name the kit's classes (`.nav__logo`, `.hero__lead` and so on);
  a markup change in the hero needs the list in `fx/swarm.js` and the offsets in `fx/swarm.css`
  checked.

### Confirmation

* Chromium and WebKit, desktop and phone (checked 2026-12-12 with Playwright): the intro plays once,
  ends in about 2.9 s with no inline transform left, Replay plays it again, a reload in the same tab
  does not, reduced motion shows the plain page with no button, no horizontal overflow, no errors.
* Layout shift during the intro (0.005) matches the page without it (0.003): both come from the web
  fonts swapping in.

## Pros and Cons of the Options

### The Web Animations API only

* Good, because it needs no library.
* Bad, because the cursors follow computed curves frame by frame and the timing of many cursors has
  to be sequenced and fast-forwarded together, which would mean writing a small timeline engine.

### GSAP from a CDN

* Good, because nothing is stored in the repository.
* Bad, because it adds a third-party request on load, which ADR-0007 already rejected.

## More Information

Related: [ADR-0002](0002-plain-static-site-without-build-step.md),
[ADR-0007](0007-site-motion-layer-in-fx.md). The choreography and its numbers come from the Swarm
Rebuild work on the paused branch `feat/swarm-rebuild`.
