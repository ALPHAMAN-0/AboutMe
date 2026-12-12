# Requirements Traceability Matrix

The requirements below come from three sources: the README and the rules in `CLAUDE.md` and
`ARCHITECTURE.md` (written requirements), behaviour that the source files clearly implement
(`Inferred from code`), and non-functional properties visible in the code. They were traced on
2026-12-06 against commit `dd0073c`. The repository has no test suite, no issue tracker export and
no requirements document, so no row has an automated test.

**Status legend:** `Implemented` (code exists and does what the requirement says) ·
`Partial` (some of it exists) · `Not implemented` (stated but missing in code) ·
`Unverified` (code exists, but reading it cannot tell whether it works) · `Removed`
(dropped, kept for history).

## Functional requirements

| ID | Requirement | Source | Design | Implementation | Verification | Status |
|----|-------------|--------|--------|----------------|--------------|--------|
| FR-01 | The home page shows one section per topic: hero, clients, projects, statement, automation, stack, repositories, about and contact | `README.md` | [§5](../02-arc42/05-building-block-view.md), [C4 Level 2](../03-c4-model/02-container.md) | `index.html` | None (no automated test) | Implemented |
| FR-02 | Five case-study pages present the owner's projects: pharmacy POS, bots, storefronts, AI tools and business tools | `README.md` | [§5](../02-arc42/05-building-block-view.md), [ADR-0003](../04-adr/0003-generate-case-study-pages-from-one-script.md) | `pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html` | None (no automated test) | Implemented |
| FR-03 | The case-study pages are rebuilt from one script, for all five or for one page | `README.md`, `CLAUDE.md` | [ADR-0003](../04-adr/0003-generate-case-study-pages-from-one-script.md), [§6 Scenario 3](../02-arc42/06-runtime-view.md) | `scripts/build_case_pages.py` | None (no automated test) | Implemented |
| FR-04 | Every page shares the same navigation menu, the same footer and the same email action | `README.md`, `CLAUDE.md` | [§8 Page structure](../02-arc42/08-crosscutting-concepts.md#page-structure-and-templating) | `scripts/build_case_pages.py`, `index.html` | None (no automated test) | Implemented |
| FR-05 | The CV can be downloaded from the navigation, the hero and the footer | `README.md`, `CLAUDE.md` | [§5](../02-arc42/05-building-block-view.md), [C4 Level 2](../03-c4-model/02-container.md) | `scripts/build_case_pages.py`, `index.html`, `*-CV.pdf` | None (no automated test) | Implemented |
| FR-06 | A scroll-driven experiment shows 52 frames on a canvas | `README.md` | [§6 Scenario 2](../02-arc42/06-runtime-view.md#scenario-2-a-visitor-scrolls-the-scroll-animation-page) | `wpdev.html`, `Animation/` | None (no automated test) | Implemented |
| FR-07 | Creative moments load only on the pages that declare them | `README.md` | [ADR-0005](../04-adr/0005-shared-design-kit-in-assets.md), [C4 Level 3](../03-c4-model/03-component.md) | `assets/system.js`, `assets/moments/moments.js`, `assets/moments/word-highlight/moment.js`, `assets/moments/picture-develops/moment.js`, `assets/moments/pinned-chapters/moment.js` | None (no automated test) | Implemented |
| FR-08 | Code excerpts on the automation page are animated UI fragments | `Inferred from code` | [§5](../02-arc42/05-building-block-view.md), [C4 Level 3](../03-c4-model/03-component.md) | `assets/ui/ui.js`, `assets/ui/code/fragment.html`, `automation.html` | None (no automated test) | Implemented |
| FR-09 | The AI tools page links to a live résumé builder demo and to project repositories | `Inferred from code` | [§3](../02-arc42/03-context-and-scope.md), [C4 Level 1](../03-c4-model/01-system-context.md) | `ai-dev.html`, `index.html` | None (no automated test) | Unverified |
| FR-10 | On phones, the navigation opens as a sheet, and a tap on a link or Escape closes it | `Inferred from code` | [§5](../02-arc42/05-building-block-view.md), [§8 Accessibility](../02-arc42/08-crosscutting-concepts.md#accessibility) | `assets/system.js` | None (no automated test) | Implemented |
| FR-11 | Visitors can reach the owner's project repositories and profile links from the hub and the footer | `Inferred from code` | [§3](../02-arc42/03-context-and-scope.md), [C4 Level 1](../03-c4-model/01-system-context.md) | `index.html` | None (no automated test) | Implemented |
| FR-12 | On every load of the home page and the case pages (a reload too), four labelled cursors build the first screen from empty frames, Roshni inks the main button and reviews it (about ten seconds); there is no button on the page (no Skip, no Replay), and Escape ends a build | Owner, 2026-12-12 | [ADR-0008](../04-adr/0008-swarm-intro-on-the-home-page.md), [ADR-0010](../04-adr/0010-swarm-on-every-page-and-every-load.md), [ADR-0011](../04-adr/0011-swarm-builds-pieces-in-place.md), [ADR-0012](../04-adr/0012-no-swarm-button.md), [ADR-0013](../04-adr/0013-roshni-designs-and-reviews.md) | `index.html` (head line), `fx/swarm.js`, `fx/swarm.css`, `fx/vendor/gsap.min.js` | Manual Playwright check, Chromium and WebKit, desktop and phone (2026-12-12) | Implemented |
| FR-13 | On the home page and the case pages, each section below the first screen (except the kit's scroll moments) is built by the cursors as it scrolls into view, once per page load | Owner, 2026-12-12 | [ADR-0009](../04-adr/0009-swarm-assembles-sections-on-scroll.md), [ADR-0010](../04-adr/0010-swarm-on-every-page-and-every-load.md), [ADR-0011](../04-adr/0011-swarm-builds-pieces-in-place.md) | `fx/swarm.js`, `fx/swarm.css`, `scripts/build_case_pages.py` | Manual Playwright check, Chromium, WebKit and iPhone profile: all six sections (2026-12-12) | Implemented |

## Non-functional requirements

| ID | Requirement | Source | Design | Implementation | Verification | Status |
|----|-------------|--------|--------|----------------|--------------|--------|
| NFR-01 | The site runs with no build step and nothing to install | `README.md` | [ADR-0002](../04-adr/0002-plain-static-site-without-build-step.md), [§7](../02-arc42/07-deployment-view.md) | `README.md`, `index.html`, `wpdev.html`, `assets/` (no package manifest in the repository) | None (no automated test) | Implemented |
| NFR-02 | Motion stops for visitors who ask for reduced motion | `README.md`, `Inferred from code` | [§8 Motion](../02-arc42/08-crosscutting-concepts.md#motion-and-reduced-motion), [§10](../02-arc42/10-quality-requirements.md) | `assets/system.css`, `assets/motion/motion.js`, `assets/ui/base.css`, `assets/ui/ui.js`, `wpdev.html` | None (no automated test) | Implemented |
| NFR-03 | Each section fits one or two screens on phone, tablet and desktop widths | `README.md`, `CLAUDE.md` | [§10 QS-01](../02-arc42/10-quality-requirements.md#quality-scenarios) | `assets/system.css`, `assets/layout/layout.css`, `index.html` | None (no automated test) | Unverified |
| NFR-04 | Each page has title, description, canonical and social-preview metadata | `Inferred from code` | [§8 Metadata](../02-arc42/08-crosscutting-concepts.md#metadata-search-and-social-previews) | `index.html`, `scripts/build_case_pages.py` | None (no automated test) | Implemented |
| NFR-05 | Images carry alt text and intrinsic size, and most load lazily | `Inferred from code` | [§10 QS-04](../02-arc42/10-quality-requirements.md#quality-scenarios) | `scripts/build_case_pages.py`, `index.html` | None (no automated test) | Partial |
| NFR-06 | The repository holds no secrets and no server-side code | `Inferred from code` | [§8 Security](../02-arc42/08-crosscutting-concepts.md#security), [ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md) | `README.md` (no server code in the repository) | None (no automated test) | Implemented |
| NFR-07 | Generated case-study pages start with a skip link to the content, and keyboard focus reaches it first | `Inferred from code` | [§8 Accessibility](../02-arc42/08-crosscutting-concepts.md#accessibility), [§10 QS-03](../02-arc42/10-quality-requirements.md#quality-scenarios) | `scripts/build_case_pages.py` | None (no automated test) | Implemented |
| NFR-08 | The swarm intro causes no layout shift, hides no text, never plays under reduced motion, and leaves no inline style or running animation behind | Owner, 2026-12-12; [ADR-0008](../04-adr/0008-swarm-intro-on-the-home-page.md) | [ADR-0008](../04-adr/0008-swarm-intro-on-the-home-page.md) | `fx/swarm.js`, `fx/swarm.css`, `index.html` | Manual Playwright check (layout shift 0.005 with the intro, 0.003 without; both from font swap) | Implemented |

## Coverage summary

| Measure | Count |
|---------|-------|
| Requirements | 18 (11 FR, 7 NFR) |
| With an automated test | 0 |
| Implemented / Partial / Not implemented / Unverified / Removed | 15 / 1 / 0 / 2 / 0 |

## Gaps

- **No automated test:** all 18 requirements. The repository has no test files, no test command and
  no workflow.
- **Partial:** NFR-05. Lazy loading is set on 28 image tags (18 in `index.html`, 10 in the
  generator). Not every image tag was checked for an `alt` attribute (inferred gap).
- **Unverified:** FR-09 (the demo and the linked repositories depend on external services that
  reading the code cannot test). NFR-03 (section height at each width needs a browser).
- **Declared but not implemented:** the moments catalogue (`assets/moments/index.json`) declares 18
  moments, three have folders, and five are marked retired. The catalogue is not a requirement in
  the RTM, but it is listed as [risk R-02](../02-arc42/11-risks-and-technical-debt.md).
- **Code with no page using it:** the contact form path in `assets/system.js` sends only when a page
  sets `data-endpoint`. No page does, so the path is untested and unused ([ADR-0006](../04-adr/0006-contact-by-mailto-link.md)).
- **Secrets search:** a pattern search of tracked files on 2026-12-06 found no secret-like values
  (supports NFR-06, not a substitute for a secret scanner).
