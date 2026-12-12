---
status: accepted
date: 2026-12-12
decision-makers: project maintainers
---

# Give the swarm no button: no "Replay intro" and no "Skip animation"; Escape still skips

## Context and Problem Statement

[ADR-0008](0008-swarm-intro-on-the-home-page.md) gave the swarm one button at the bottom left: it
read "Skip animation" while a build played and "Replay intro" afterwards, so it stayed on the page
for the whole visit. The owner asked first for the replay to go, and then for the Skip button to go
too. How can a visitor still stop the swarm?

## Decision Drivers

* The owner's request: no Replay button and no Skip button
* A keyboard user must never land on a piece that is not built yet (it would be invisible)
* Reduced motion must keep turning the swarm off completely

## Considered Options

* Remove the button entirely, and keep Escape (and the skip on keyboard focus)
* Keep the button only while a build plays, as "Skip animation"
* Keep the button after the builds, disabled

## Decision Outcome

Chosen option: "Remove the button entirely, and keep Escape (and the skip on keyboard focus)",
because the owner asked for no button on the page. Escape costs nothing on screen and still lets a
keyboard user stop the swarm.

* `fx/swarm.js` adds no button, and `fx/swarm.css` has no rules for one (`.swarm-skip` and
  `.swarm-replay` are gone).
* Escape, while something is being built, ends it and stops the swarm for the rest of the visit, as
  before.
* When the keyboard's focus lands on a piece that is not built yet, the swarm skips in the same way,
  so focus never rests on something the visitor cannot see.
* The intro plays once per load; a reload plays it again
  ([ADR-0010](0010-swarm-on-every-page-and-every-load.md)).
* This replaces ADR-0008's "A "Replay intro" button plays it again" and the Skip button of ADR-0008
  to ADR-0011. Everything else in those ADRs stands.

### Consequences

* Good, because nothing is fixed to the bottom left of the page at any time.
* Good, because there is no extra tab stop.
* Bad, because a mouse or touch user has no visible way to stop a build: it runs about ten seconds
  for the first screen and about seven for each section. The ways out are reduced motion in the
  system settings (nothing plays), `?skip=1`, Escape, and scrolling past the first screen (the
  intro then ends at once). WCAG 2.2.2 (Pause, Stop, Hide) asks for a way to stop automatic motion
  that lasts more than five seconds; Escape is that way only for keyboard users, so the site meets
  it less well than with the button.
* Bad, because a visitor who wants to see the intro again has to reload the page.

### Confirmation

On 2026-12-12 a Playwright check ran in Chromium at 1440 × 900, on a Pixel 7, and in WebKit at
1440 × 900, twice: 47 of 47 checks passed both times. It covered the home page, plus the POS page
for Escape:

* No `.swarm-skip` or `.swarm-replay` element appeared during the intro, during a section's build or
  after them, and neither "Skip animation" nor "Replay intro" appeared in the page's text.
* Escape during the intro, on the home page and the POS page, showed the whole page at once, and
  nothing more was built while the page was then scrolled.
* In Chromium and WebKit on desktop, three Tab presses during the intro never left focus on a piece
  that was not built yet.
* Under reduced motion nothing played and no piece was emptied.
* There were no page errors.
