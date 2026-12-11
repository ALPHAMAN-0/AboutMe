---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Switch layout variants with CSS on a `data-variant` attribute

## Context and Problem Statement

The home page has three layout variants, and a rebuild switches between them. Each variant must be
a complete design. Reading and focus order must stay the same in all of them, and the page must be
complete without JavaScript. A returning visitor must see their last variant at first paint.
Cumulative Layout Shift (CLS) must stay at or below 0.02, including during rebuilds. How should a
variant be expressed, and how is it switched?

## Decision Drivers

* The same DOM order in every variant, so reading and focus order do not change
* Without JavaScript, the default variant is complete
* A saved variant shows at first paint, with no flash and no shift
* CLS ≤ 0.02 during rebuilds. The Layout Instability API leaves out of CLS any shift within 500 ms
  of a discrete input (`hadRecentInput`), and a rebuild lasts up to 3 s
* Interaction to Next Paint (INP) ≤ 150 ms
* A new variant is a `layouts` entry, a `layouts.css` block and screenshots, with no director code

## Considered Options

* A `data-variant` attribute on `<html>` that CSS reads for grid template areas and token overrides
* Separate markup per variant (three pre-rendered trees), with one shown at a time
* JavaScript layout: a script moves nodes or sets inline grid positions for each variant
* Per-block class names that a script swaps for each variant

## Decision Outcome

Chosen option: "A `data-variant` attribute on `<html>`", because it switches the whole layout with
one attribute write and no DOM change. It works in the inline head script before the body exists,
and it keeps each variant in one CSS block.

**Markup.** Every block has `data-block="<id>"` and one inner wrapper (for the counter-scale in
[ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md)). The blocks are siblings in
one page grid. Their DOM order is fixed and is the reading order.

**CSS.** `src/styles/layouts.css` has one block per variant, holding:

* the `grid-template-areas` and columns for desktop and for mobile;
* its token overrides ([ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md)).

Each block's `grid-area` is its id.

**Copy.** A variant's `copy` (for example, the headline) is rendered at build time for every
variant, as one element per variant inside the same heading. CSS shows only the active variant's
copy. A copy change is therefore also just the attribute write, and the head script can show a
saved variant's copy before first paint. Inactive copies use `display: none`, so assistive
technology reads only the active one.

**Rendered HTML.** The page ships `<html data-variant="<default>" data-variants="<id> <id> <id>">`.
The default is the first entry in `layouts.json`.

**Head script.** A blocking `<script is:inline>` in `<head>`, written in plain JavaScript, reads one
`localStorage` key inside `try/catch`. It sets `data-variant` only if the value is one of the ids in
`data-variants`. A missing, unknown or blocked value leaves the default. The script runs on every
page through the base layout, so case pages also use the visitor's variant tokens. Only the home
page has the grid and the rebuild.

**One switch function.** `applyVariant(id)` lives in the bootstrap. It sets the attribute, saves
the id (inside `try/catch`) and writes "Layout changed to {label}" into a polite `aria-live`
region. The director calls it ([ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md)),
and the paths without the director call it directly. The "Reset" control removes the key and
rebuilds into the default variant.

**Switch sequence.** All of these steps run in the task of the input event:

1. Filter the input.
   * A background click counts only if it lands outside every link, button and form control, no
     text is selected, and `pointerType` is not `touch`.
   * `R` counts only without modifier keys, and only when focus is not in an editable field.
   * The Rebuild button and the variant chips always count.
2. If the director is loaded and motion is allowed, call `director.rebuild(id, { origin })`. It
   fast-forwards any running rebuild, captures the Flip state, calls `applyVariant` and creates the
   flips before it returns.
3. Otherwise, call `applyVariant(id)` with a 150 ms CSS opacity fade. This covers reduced motion,
   and also a click that arrives before the director chunk has loaded. If motion is allowed, start
   loading the director for the next rebuild.

After that task, nothing changes layout until the next input. Timelines animate only transforms,
opacity and paint-only properties.

**Size tokens and paint tokens.**

* Tokens that change size switch for the whole page with the attribute, in the input task. These
  are type scale, font family, spacing and the grid.
* Tokens that change only paint, such as colours and shadows, may be held per block so the
  Designer can restyle blocks one at a time:
  * In the input task, the director sets `data-hold="<old id>"` on the blocks.
  * `layouts.css` applies each variant's paint tokens to `[data-hold="<id>"]` as well.
  * The restyle task removes the hold.
* A size token is never held.

**Intro.** `intro()` never changes the variant or the copy. It animates only transforms, starting
from the layout rendered at build time, and it never hides the hero, so neither LCP nor CLS is
affected.

### Consequences

* Good, because a variant is one CSS block plus one JSON entry.
* Good, because no node moves, so focus, text selection and the screen reader's position survive a
  rebuild.
* Good, because with JavaScript off the default variant is complete, and a saved variant appears at
  first paint with no shift.
* Good, because one switch function serves the director, reduced motion and the not-yet-loaded
  case, so the announcement and saving behave the same in all three.
* Bad, because the copy of every variant is in the HTML. Assistive technology does not read the
  hidden copies, but they are in the source.
* Bad, because the same DOM order is not enough on its own. If a variant's visual order differs
  from DOM order, sighted keyboard users see focus jump (WCAG 2.4.3 and 1.3.2). Variants must keep
  focusable blocks in DOM order visually, and differ in size, emphasis, columns and density rather
  than in sequence.
* Bad, because the Designer cannot change type or spacing one block at a time. Only colours and
  shadows can be restyled piece by piece.
* Bad, because a click before the director loads gets the plain switch, not cursors.
* Neutral, because scroll anchoring may move the scroll position when the layout changes on a
  scrolled page. Slice 4c decides whether a rebuild keeps the origin block in view.

### Confirmation

* Unit test: `layouts.css` has exactly one `[data-variant="<id>"]` block for each id in
  `layouts.json`, and no others. Every `[data-hold]` rule sets only paint tokens
  ([ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md) naming).
* e2e (Chromium and WebKit, `?seed=1&skip=1`, each variant reached through its chip):
  * The sequence of `[data-block]` ids and the tab order of focusable elements are identical in
    every variant.
  * Tabbing through the page, no focused element sits on a row above the previous one (visual
    order follows DOM order).
* e2e: a `PerformanceObserver` collects `layout-shift` entries during a rebuild. The sum of entries
  with `hadRecentInput === false` must be 0. Lighthouse CI asserts CLS ≤ 0.02 on load.
* e2e: with a saved variant, an init script watches the `data-variant` attribute and asserts that
  it changed before `document.body` existed, with no `layout-shift` entry on load. With
  `localStorage` throwing, or holding an unknown id, the page shows the default variant.
* e2e: the live region reads "Layout changed to {label}" after each switch. With reduced motion
  emulated, no cursor appears, and the network log shows no director chunk.
* grep: `grep -rnE "style\.(gridArea|gridTemplateAreas|order|width|height|top|left)\b" src` finds
  nothing.

## Pros and Cons of the Options

### A `data-variant` attribute on `<html>`

* Good, because one write switches grid, tokens and copy together.
* Good, because the head script can set it before the body is parsed.
* Good, because each variant is declared in one CSS block.
* Bad, because every variant must fit one shared DOM order.

### Separate markup per variant

* Good, because each variant can have any markup.
* Bad, because content and order can drift between three copies, and reading order can differ.
* Bad, because switching replaces DOM, which loses focus and breaks the single-measurement Flip
  model.

### JavaScript layout

* Good, because placement can follow any rule.
* Bad, because nothing is laid out correctly before the script runs, and a saved variant would need
  script layout before first paint.
* Bad, because layout knowledge moves into director code, against the change-surface rule.

### Per-block class swaps

* Good, because each block can be styled independently.
* Bad, because one switch needs many writes, and variant knowledge spreads across components.
* Bad, because the head script cannot reach body elements before they are parsed.

## More Information

The e2e tests reach each variant through its chip, so no `?variant=` parameter is added.
Related: [ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md),
[ADR-0012](0012-design-tokens-and-layout-styles-in-src-styles.md). The `is:inline` and `data-*`
patterns come from `docs/API-NOTES.md`.
