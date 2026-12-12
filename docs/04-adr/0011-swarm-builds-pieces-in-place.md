---
status: accepted
date: 2026-12-12
decision-makers: project maintainers
---

# Let the swarm build each piece in place from an empty frame, slower, with Roshni reviewing

## Context and Problem Statement

In [ADR-0008](0008-swarm-intro-on-the-home-page.md) and [ADR-0009](0009-swarm-assembles-sections-on-scroll.md)
the pieces of the first screen and of each section paint slightly scattered, moved by `transform`
alone, and the cursors drag them home. The owner asked for the cursors to build the page rather
than rearrange it, for the reviewing cursor to be called Roshni, and for a slower animation. How
does a piece start and how is it built, without moving the layout or hiding the text from
assistive technology, and what does the slower pace cost?

## Decision Drivers

* The page must look built from nothing, in each piece's own place, not moved into place
* No layout shift; the text stays in the page for assistive technology and search
* Reduced motion, no script, `?skip=1` and the 2.5 s CSS safety mark still show everything
* Nothing may stay hidden: any failure shows the plain page
* Skip (the button or Escape) always works, and the swarm never blocks a click

## Considered Options

* Empty each piece with `clip-path`, drag out a frame for it, then sweep it into the frame
* Keep the scatter and only slow it down
* Hide each piece with `opacity` and fade it in
* Grow each piece from its corner with a `scale` transform

## Decision Outcome

Chosen option: "Empty each piece with `clip-path`, drag out a frame for it, then sweep it into the
frame", because it is the only option where each piece visibly appears where it belongs, from
nothing. A `clip-path` never changes the layout and leaves the text in the page. A fade reads as a
fade, not as a build. A scale distorts the text and moves it. Keeping the scatter does not do what
the owner asked.

* A piece starts clipped to nothing, `inset(0 100% 100% 0)`. On the first screen fx/swarm.css does
  this before the first paint, and for each section fx/swarm.js does it inline just before the
  section comes into view.
* The builders first drag out a dashed frame for every piece, corner to corner. Each frame is
  labelled with the piece's name, and shows its size while it is drawn, so the first screen
  becomes a wireframe. Then the builders sweep each piece into its frame. The clip opens left to
  right across a wide piece and top to bottom down a tall one.
* The Writer types the heading into its frame: a copy in the cursors' layer, while the real heading
  stays in place at `opacity: 0` until the copy is done. The Designer inks the main button.
* Roshni (the cursor formerly called Reviewer, still `reviewer` in code) comes in only once
  everything is built, and ticks each piece from top to bottom: at least 1.3 s in all, 240 ms more
  for each further piece. She rests on the last piece for 0.7 s, so its tick shows too, before the
  ticks fade.
* On phones the menu button is a piece too. A first-screen piece that is mostly below the screen
  when the intro starts (the home page's picture on a small phone) is not built out of sight: it
  waits, emptied, and is built like a section's piece when it scrolls into view.
* This replaces the rule of ADR-0008 and ADR-0009 that pieces move only by `transform`. Pieces now
  never move: only their `clip-path` changes. The cursors, frames and ticks move by `transform` in
  their own layer.
* Pace: the intro's budget is 9.5 s (it was 5.2 s), and a section's is 7.5 s (it was 4.2 s). Dragging
  a frame takes 820 ms, sweeping a piece in takes 950 ms, and each letter takes 60 to 120 ms to type.
  fx/fx.js waits up to 14 s (it was 7 s) for the intro before measuring the headline's letters.
* A section builds when any of its emptied pieces comes a quarter of the way up the screen. That is
  the topmost piece when scrolling down. Scrolling back up, or a link that lands mid-section,
  builds the section as soon as any piece shows. Once the page can scroll no further, whatever is
  still waiting on the screen builds.
* While the intro plays and the first screen still fills half the screen, a section that comes into
  view waits for the intro to end: the team finishes the first screen first. A visitor who scrolls
  further than that ends the intro at once, and the section builds.
* Nothing may stay hidden: a build that has not ended 4 s after its last step (a step that threw)
  is ended and the page shown, as Skip and Escape also do even then. A build whose steps cannot all
  be set up never starts, and its pieces are shown. A keyboard user whose focus lands on a piece
  not built yet skips the swarm, so the focus is never out of sight.
* A cursor's name tag goes on the cursor's left near the page's right edge. On a screen too narrow
  for either side, the tag slides just enough to stay on the screen.

### Consequences

* Good, because the page reads as built by the team, piece by piece in its own place, which is what
  the owner asked for.
* Good, because the layout never moves and the text is in the page throughout.
* Bad, because the intro now takes about 10 s (about 11 s on a phone) where it took about 5 s, so
  the first screen stays partly empty for longer. Skip and Escape end it at once.
* Bad, because animating `clip-path` repaints the piece on every frame, where `transform` was
  composited. Only a few pieces sweep at any one time.
* Neutral: a section emptied while it was near, and then jumped past (for example, straight to the
  end of the page), stays empty above the screen until the visitor scrolls back to it.
* Neutral: a section that comes into view during the intro, while the first screen still fills half
  the screen, stays empty until the intro ends (up to about 10 s).

### Confirmation

On 2026-12-12 the ECC code-reviewer reviewed the change and found no blocker. Its findings are
fixed above: a step that throws, Roshni's last tick (it faded out as it faded in), scrolling during
the intro, the pace of the review, the keyboard's focus, and fx/fx.js's wait when the swarm never
takes over (it now stops waiting at the 2.5 s safety mark).

The ECC e2e-runner then ran a Playwright matrix, run again after the fixes: the six pages in
Chromium at 1440 × 900 and on a Pixel 7, and the home and POS pages in WebKit at 1440 × 900 and on an
iPhone 13. On every page each intro ran in 10.3 to 12.0 s with no errors, and the headline was typed
letter by letter. Nothing was left hidden, nothing moved, and nothing overflowed. Every section
outside the kit's moments was built on scroll. Escape, Replay, reload, Back, `?skip=1`, reduced
motion and `#about` all behaved as described.

On phones 320 to 412 px wide, the name tags never went past the sides of the screen and went at most
30 px below it. Targeted checks confirmed four more things:

* The hold: a scroll of 0.42 or 0.47 of the screen during the intro let the intro run to its end,
  and the section built after it. A scroll of 0.75 ended the intro, and the section built at once.
* Every tick showed.
* Tabbing into a piece not built yet skipped the swarm.
* The watchdog: with a step made to throw, the page showed 4 s after the build's last step.

## More Information

Supersedes, in [ADR-0008](0008-swarm-intro-on-the-home-page.md) and
[ADR-0009](0009-swarm-assembles-sections-on-scroll.md), the scattered start, the "transform only"
rule, the pace, and the reviewing cursor's name. Everything else stands: the vendored GSAP, the
cursors' layer in page coordinates, sections built once per page load, the kit's moments left
alone, and [ADR-0010](0010-swarm-on-every-page-and-every-load.md)'s every load on every page with
a hero.
