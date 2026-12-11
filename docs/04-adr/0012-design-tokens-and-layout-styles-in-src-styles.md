---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Keep design tokens and variant styles in `src/styles/`

## Context and Problem Statement

[ADR-0005](0005-shared-design-kit-in-assets.md) shared one design kit from `assets/`. The rebuild
takes content from the old site, not code. The brief makes two files the place where the owner
changes the look: `src/styles/tokens.css` and `src/styles/layouts.css`. It allows no raw values in
components, and no tunable values outside tokens and presets.

Variants switch tokens through `data-variant`
([ADR-0010](0010-layout-variants-as-css-data-variant.md)), and the Designer cursor restyles blocks
one at a time. How should the styles be organised so that the look changes in two files, and
nothing else holds a raw value?

## Decision Drivers

* The look changes in `tokens.css` and `layouts.css` only
* No raw values in components
* A new variant is one `layouts.json` entry and one `layouts.css` block
* Size tokens switch all at once, while paint tokens can be held per block (ADR-0010)
* One source for each value: CSS for the look, `src/config/choreo.ts` for motion feel, content for
  words

## Considered Options

* Two global files in `src/styles/`, with scoped component styles that use only custom properties
* Port the old kit from `assets/`
* A utility-first CSS framework with a theme config
* Tokens written in TypeScript and generated into CSS at build time

## Decision Outcome

Chosen option: "Two global files in `src/styles/` with scoped component styles", because it matches
the brief's change surfaces, needs no extra tool, and custom properties cascade. A variant override
on `:root[data-variant]`, or a hold on `[data-hold]`, therefore reaches every component.

**`tokens.css`.** All base tokens, as custom properties on `:root`:

* colours, type families and scale, spacing, radii, shadows and z-index layers;
* the durations of CSS transitions, including hover and the 150 ms reduced-motion fade;
* the cursor colours (`--cursor-<role>`);
* `--cast-size`, the number of cursors.

**Naming.** Token names show whether a change can move layout:

* Paint tokens start with `--color-`, `--shadow-`, `--radius-` or `--cursor-`.
* Size tokens start with `--font-`, `--type-`, `--space-`, `--size-` or `--grid-`.

**`layouts.css`.** One block per variant, in the same order as `layouts.json`. Each block has three
parts:

1. size tokens and the grid (`grid-template-areas`, columns) on `:root[data-variant="<id>"]`, with
   the mobile layout and `--cast-size: 3` in a media query inside the block;
2. paint tokens on `:root[data-variant="<id>"], [data-hold="<id>"]`;
3. the rule that shows this variant's copy.

**Components.** Scoped `<style>` blocks in `.astro` files use only `var(--…)` and the keywords
`0`, `auto`, `none`, `100%`, `inherit`, `currentColor` and `transparent`. They use no hex,
`rgb()`, `hsl()`, `oklch()` or named colours, and no px, rem or em lengths, durations or numeric
z-index. A `style` attribute may only set a custom property.

**Content refers to tokens by name.** A cursor's `color` names a token (for example
`cursor-planner`), and a layout's `tokens` field lists the token names the Designer's swatch
popover shows. The values live only in CSS.

**Breakpoints.** Breakpoints appear only in `src/styles/`. Scripts never repeat one. The director
reads `--cast-size` to choose the mobile cast.

**Order.** The styles load in this order: `tokens.css`, then base element styles
(`src/styles/base.css`, also tokens only), then `layouts.css`, then component styles. Overrides win
because their selectors are more specific than `:root`. There is no `!important`.

**Motion.** Director timings live in the presets in `src/config/choreo.ts`, not in CSS. CSS
durations cover only CSS transitions.

**The old kit** in `assets/` is not ported, and it is deleted on the branch. Its palette and type
may inform `docs/DESIGN.md`.

### Consequences

* Good, because the owner changes the look in two files, and a new variant is one block.
* Good, because a check can prove that no component holds a raw value.
* Good, because the paint and size prefixes make the CLS rule in ADR-0010 checkable.
* Bad, because media queries cannot read custom properties, so the mobile breakpoint is written once
  in each variant block. A test keeps the copies equal.
* Bad, because token names in content are strings checked by a test, not by the type system.
* Bad, because one-off values (a hairline, an icon size) also need tokens, so `tokens.css` grows.

### Confirmation

* Token lint (part of `npm run lint`): a script scans the `<style>` blocks in `src/**/*.astro`, and
  every `src/**/*.css` file except `tokens.css` and `layouts.css`. It fails on a raw colour, length,
  duration or numeric z-index. It also fails on any `style="` attribute that sets more than a
  custom property.
* grep: `grep -rn "!important" src` finds nothing.
* Unit tests:
  * Every token named in `src/content/cursors.json` and `src/content/layouts.json` is declared in
    `tokens.css`.
  * Every `var(--name)` used in `src/` is declared in `tokens.css` or `layouts.css`.
  * Every `[data-hold]` rule sets only paint-prefixed tokens.
  * Every variant block's mobile media query uses the same breakpoint.
* e2e: with the timeline paused mid-rebuild (`?timeline`), name-tag contrast is checked in each
  variant, because the overlay is empty at the end state. Lighthouse CI asserts accessibility = 100
  on each variant's end state.

## Pros and Cons of the Options

### Two files in `src/styles/` with scoped component styles

* Good, because it matches the change surfaces the brief names, with no extra tool.
* Good, because variant overrides and per-block holds work through the cascade.
* Bad, because the "no raw values" rule needs a custom lint script.

### Port the old kit

* Good, because its tokens and grid are already tested on the old site.
* Bad, because the brief says to take content, not code.
* Bad, because the kit is larger than any page needs ([ADR-0005](0005-shared-design-kit-in-assets.md))
  and carries dead imports and broken references (R-01 to R-03).

### A utility-first CSS framework

* Good, because a theme config limits the values that can be used.
* Bad, because it adds a dependency and a build plugin, and moves the look into a config file and
  class strings, not the two files the brief names.
* Bad, because switching variants by a data attribute needs custom variants for every token.

### Tokens in TypeScript, generated into CSS

* Good, because the director and the CSS could share one typed source.
* Bad, because changing a colour means editing TypeScript and running a generator.
* Bad, because the head script and the CSS would depend on generated output.

## More Information

When accepted, this ADR supersedes [ADR-0005](0005-shared-design-kit-in-assets.md). Font files and
their loading (risk R-10) are decided with `docs/DESIGN.md`. Related:
[ADR-0008](0008-build-with-astro-static-output.md),
[ADR-0010](0010-layout-variants-as-css-data-variant.md).
