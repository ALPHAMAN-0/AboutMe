# 8. Crosscutting concepts

These concepts apply across several files. Each entry names the files it relies on.

## Page structure and templating

Five case-study pages share one head, navigation, footer and page frame. The generator builds them
from `PAGES` entries, using Python string templates. `index.html` and `wpdev.html` are written by
hand. The navigation is written once in the generator and again in `index.html`
([risk R-05](11-risks-and-technical-debt.md)).

## Styling and design tokens

Colours, type and spacing are CSS custom properties. The palette is a cool grey ground with a cobalt
accent and one dark footer. Headings use the Newsreader typeface and text uses Hanken Grotesk, both
from Google Fonts. The kit is described in [ADR-0005](../04-adr/0005-shared-design-kit-in-assets.md).

Responsive behaviour uses these breakpoints in the code: phone up to 639px, tablet from 640px to
1023px, desktop from 1024px. A few rules use 479px and 1279px (`assets/system.css`).

## Motion and reduced motion

Motion comes from two places. The kit gives the hero entrance, hover and press states, scroll
moments and looping UI fragments. The site's motion layer in `fx/` (ADR-0007) adds page-to-page
view transitions, a scroll progress line, heading and row reveals, screenshot curtains, a pointer
spotlight, the hero's pointer effects, magnetic buttons and the footer name. The code checks `prefers-reduced-motion` in several places:

- `assets/system.css` stops the motion of the phone layout under the query, and hides the loop pause control.
- `assets/motion/motion.js` skips the entrance, the indicator travel, the tick and the loops.
- `assets/ui/base.css` stops loops under the query.
- `assets/ui/ui.js` draws still pictures instead of driving grounds under the query.
- `wpdev.html` sets a flag from the query and changes its behaviour when it is set.
- `fx/fx.js` sets `html.fx-on` only when motion is allowed; every hidden starting state in
  `fx/fx.css` needs that class, so under the query (or without script) nothing waits to appear.
  Cross-document view transitions are declared only under `prefers-reduced-motion: no-preference`.
  The rotating facts card on the hub and the Sleep Loop agent cursors (`data-fx-agents`) each have a
  pause button and stop after two rounds (WCAG 2.2.2); under the query the agents are drawn once, at rest.

## Accessibility

- The generated case-study pages start with a "Skip to content" link (`scripts/build_case_pages.py`).
- The navigation uses `aria-label`, `aria-expanded` and `aria-current` attributes. `assets/system.js`
  sets `aria-expanded` on the phone menu and closes it on Escape.
- Images carry `alt` text in the markup, and the generator sets `width` and `height` on them.

## Metadata, search and social previews

Each page sets `title`, `description`, `canonical`, Open Graph and Twitter card tags, and a favicon.
`index.html` also has a JSON-LD `Person` block. The contact address appears only in `mailto:`
links. Its value is not copied into these docs.

## Validation

`assets/system.js` checks forms on submit, marks invalid fields with `aria-invalid`, and writes the
reason under each field. No form appears on the pages read for this review, so this code is not
exercised today (inferred). Placeholder text is outlined in red by the same script, as its header
comment describes.

## Error handling

- `assets/ui/ui.js` throws an error when a fragment file cannot be fetched.
- `assets/system.js` marks a broken picture with a red outline and counts it on the `<html>` element.
- There is no server, so no server-side error handling exists.

## Logging and monitoring

Not applicable: the site runs in the browser, and the repository has no analytics or logging code.

## Persistence

Not applicable: there is no database. The code does not use `localStorage`.

## Security

- No secrets are in the repository. A pattern search of the tracked files on 2026-12-06 for common
  token and key formats found none.
- External links that open in a new tab use `rel="noopener"` (`index.html`, `scripts/build_case_pages.py`).
- The site has no login, no cookies set by the code, and no server-side input.
- The contact address is public by design, as the `mailto:` links show ([ADR-0006](../04-adr/0006-contact-by-mailto-link.md)).

## Internationalisation

The site is in English (`lang="en"`). Some case-study copy names local payment methods as product
facts. There is no translation.

## Testing

Not applicable for an automated test suite: the repository has no test files and no test command
(inferred from `git ls-files` and `CLAUDE.md`). No checks are defined in the repository.
See [RTM coverage](../05-rtm/README.md#coverage-summary).

**Evidence:** `scripts/build_case_pages.py`, `index.html`, `assets/system.css`, `assets/system.js`, `assets/ui/ui.js`, `assets/motion/motion.js`, `wpdev.html`
