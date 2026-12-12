# Architecture Decision Records

This folder records the significant technical decisions of the AboutMe site in the
[MADR](https://adr.github.io/madr/) format: one file per decision, numbered, never deleted.

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [0001](0001-use-markdown-architectural-decision-records.md) | Use Markdown Architectural Decision Records | accepted | 2026-12-05 |
| [0002](0002-plain-static-site-without-build-step.md) | Build the site as plain HTML, CSS and JavaScript with no build step | accepted | 2025-12-05 |
| [0003](0003-generate-case-study-pages-from-one-script.md) | Generate the five case-study pages from one Python script | accepted | 2026-11-14 |
| [0004](0004-publish-repo-root-with-github-pages.md) | Publish the repository root with GitHub Pages | accepted | 2025-12-05 |
| [0005](0005-shared-design-kit-in-assets.md) | Share one design kit from `assets/` across pages | accepted | 2026-11-14 |
| [0006](0006-contact-by-mailto-link.md) | Use a mailto link as the contact action | accepted | 2026-05-28 |
| [0007](0007-site-motion-layer-in-fx.md) | Add the site's own motion layer in `fx/`, over the kit | accepted | 2026-12-09 |
| [0008](0008-swarm-intro-on-the-home-page.md) | Assemble the home page's first screen with a swarm of labelled cursors, using a vendored GSAP | accepted | 2026-12-12 |
| [0009](0009-swarm-assembles-sections-on-scroll.md) | Let the swarm assemble each home-page section on scroll, at an unhurried pace | accepted | 2026-12-12 |
| [0010](0010-swarm-on-every-page-and-every-load.md) | Play the swarm on every page that has a hero, on every load | accepted | 2026-12-12 |
| [0011](0011-swarm-builds-pieces-in-place.md) | Let the swarm build each piece in place from an empty frame, slower, with Roshni reviewing | accepted | 2026-12-12 |
| [0012](0012-no-swarm-button.md) | Give the swarm no button: no "Replay intro" and no "Skip animation"; Escape still skips | accepted | 2026-12-12 |
| [0013](0013-roshni-designs-and-reviews.md) | Let Roshni design and review: four cursors instead of five | accepted | 2026-12-12 |

The dates are the earliest git evidence for each decision. ADR-0001 is dated with the commit that
first recorded the decisions. The decisions in ADR-0002 to ADR-0006 were backfilled from the code
on 2026-12-05 and converted to this format on 2026-12-06. Their original reasoning was not
recorded, so their options and reasons marked `(inferred)` are reconstructed.

## Adding a decision

1. Copy [template.md](template.md) to the next free number: `NNNN-short-title.md`.
2. Fill it in with `status: proposed`, and commit it in the same commit (or pull request) as the
   code change it describes.
3. Set `status: accepted` when the change is merged, and add a row to this table and to
   [arc42 section 9](../02-arc42/09-architecture-decisions.md).
4. To change an accepted decision, write a new ADR and set the old one to
   `superseded by ADR-NNNN`. Do not edit the old ADR's content.
