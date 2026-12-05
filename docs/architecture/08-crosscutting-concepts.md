# 8. Crosscutting concepts

## Page structure and templating

Five pages share one head, navigation, footer and page frame. The generator builds them from
`PAGES` entries, using Python string templates. `index.html` and `wpdev.html` are written by hand.
The navigation is written once in the generator and again in `index.html`.

## Styling and design tokens

Colours, type and spacing are CSS custom properties. The palette is a cool grey ground with a cobalt
accent and one dark footer. Headings use the Newsreader typeface and text uses Hanken Grotesk, both
from Google Fonts. The kit is described in [ADR-0005](../adr/0005-shared-design-kit-in-assets.md).

Responsive behaviour uses these breakpoints in the code: phone below 640px, tablet from 640px to
1023px, and desktop from 1024px. Some rules use 1280px.

## Motion and reduced motion

Motion is limited to a few effects: the hero entrance, hover and press states, scroll moments and
looping UI fragments. The code checks `prefers-reduced-motion` in several places:

- `assets/system.css` hides the loop pause control under the query.
- `assets/ui/base.css` stops loops under the query.
- `assets/ui/ui.js` draws still pictures instead of driving grounds under the query.
- `wpdev.html` sets a flag from the query and changes its behaviour when it is set.

## Accessibility

- The generated case-study pages start with a "Skip to content" link (`scripts/build_case_pages.py`).
- The navigation has `aria-label`, `aria-expanded` and `aria-current` attributes, and the phone menu
  closes on Escape (`assets/system.js`).
- Images carry `alt` text in the markup. The generator sets `width` and `height` on them.

## Metadata, search and social previews

Each page sets `title`, `description`, `canonical`, Open Graph and Twitter card tags, and a favicon.
`index.html` also has a JSON-LD `Person` block. The contact address appears in `mailto:` links. Its
value is not copied into these docs.

## Validation

`assets/system.js` checks forms on submit, marks invalid fields with `aria-invalid`, and writes the
reason under each field. No form appears on the pages read for this review, so this code is not
exercised today (inferred). Placeholder text is outlined in red by the same script, as its header comment describes.

## Error handling

- `assets/ui/ui.js` throws an error when a fragment file cannot be fetched.
- `assets/system.js` marks a broken picture with a red outline and counts it on the `<html>` element.
- There is no server, so no server-side error handling exists.

## Logging and monitoring

Not applicable: the site runs in the browser and the repository has no analytics or logging code.

## Persistence

Not applicable: there is no database. A search of the repository found no use of `localStorage`.

## Security

- No secrets are in the repository. A manual search on 2026-12-05 for common token and key formats
  found none.
- External links that open in a new tab use `rel="noopener"`.
- The site has no login, no cookies set by the code, and no server-side input.
- The contact address is public by design. It is visible in plain text in `README.md` and the generator.

## Internationalisation

The site is in English (`lang="en"`). Some case-study copy names local payment methods, for example
bKash and Nagad, as product facts. There is no translation.

## Testing

Not applicable for an automated test suite: the repository has no test files and no test command
(inferred from the file listing and `CLAUDE.md`). No checks are defined in the repository.
