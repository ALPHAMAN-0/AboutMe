# Requirements traceability matrix

Last reviewed: 2026-12-05.

## Where the requirements come from

- `README.md` lists the pages, the structure, the design system and the run and deploy steps. Rows
  with the source `README.md` come from it.
- `ARCHITECTURE.md` and `CLAUDE.md` state the rules and conventions. Rows that cite them use those names.
- Rows marked `Inferred from code` describe behaviour seen in the source files, with no written
  requirement behind it.

There is no issue tracker export, no test suite and no requirements document in the repository.

## Status legend

| Status | Meaning |
|--------|---------|
| `Implemented` | The code shows the behaviour. Not run in a browser for this review. |
| `Partial` | Some of the requirement is in the code, and some is missing or not shown. |
| `Not implemented` | Described in the docs, but missing from the code. |
| `Unverified` | Cannot be decided from static reading, for example live services or layout at each width. |

## Main table

| ID | Requirement | Source | Design (arc42 / ADR) | Implementation | Verification | Status |
|----|-------------|--------|----------------------|----------------|--------------|--------|
| FR-01 | The home page shows one section per topic: hero, client work, products, statement, automation, stack, repositories, about and contact | `README.md` | [§5](../architecture/05-building-block-view.md) | `index.html` | None (no automated test) | Implemented |
| FR-02 | Five case-study pages present the owner's projects: pharmacy POS, bots, storefronts, AI tools and business tools | `README.md` | [§5](../architecture/05-building-block-view.md), [ADR-0003](../adr/0003-generate-case-study-pages-from-one-script.md) | `pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html` | None (no automated test) | Implemented |
| FR-03 | The case-study pages are rebuilt from one script, for all five or for one page | `README.md` | [ADR-0003](../adr/0003-generate-case-study-pages-from-one-script.md) | `scripts/build_case_pages.py` | None (no automated test) | Implemented |
| FR-04 | Every page shares the same navigation menu, the same footer and the same email action | `README.md` | [§8](../architecture/08-crosscutting-concepts.md) | `scripts/build_case_pages.py`, `index.html` | None (no automated test) | Implemented |
| FR-05 | The CV can be downloaded from the navigation, the hero and the footer | `README.md` | [§5](../architecture/05-building-block-view.md) | `Siam-Hossain-CV.pdf`, `scripts/build_case_pages.py`, `index.html` | None (no automated test) | Implemented |
| FR-06 | A scroll-driven experiment shows 52 frames on a canvas | `README.md` | [§6](../architecture/06-runtime-view.md) | `wpdev.html`, `Animation/` | None (no automated test) | Implemented |
| FR-07 | Creative moments load only on the pages that declare them | `README.md` | [ADR-0005](../adr/0005-shared-design-kit-in-assets.md) | `assets/system.js`, `assets/moments/moments.js`, `assets/moments/picture-develops/moment.js`, `assets/moments/pinned-chapters/moment.js`, `assets/moments/word-highlight/moment.js` | None (no automated test) | Implemented |
| FR-08 | Code excerpts on the automation page are animated UI fragments | Inferred from code | [§5](../architecture/05-building-block-view.md) | `assets/ui/ui.js`, `assets/ui/code/fragment.html`, `automation.html` | None (no automated test) | Implemented |
| FR-09 | The AI tools page links to a live résumé builder demo and to project repositories | Inferred from code | [§7](../architecture/07-deployment-view.md) | `ai-dev.html`, `index.html` | None (no automated test) | Unverified |
| FR-10 | On phones, the navigation opens as a sheet, and a tap on a link closes it | Inferred from code | [§5](../architecture/05-building-block-view.md) | `assets/system.js` | None (no automated test) | Implemented |
| NFR-01 | The site runs with no build step and nothing to install | `README.md` | [ADR-0002](../adr/0002-plain-static-site-without-build-step.md) | `README.md`, `index.html`, `wpdev.html` (no package manifest in the repository) | None (no automated test) | Implemented |
| NFR-02 | Motion stops for visitors who ask for reduced motion | `README.md` | [§8](../architecture/08-crosscutting-concepts.md), [§10](../architecture/10-quality-requirements.md) | `assets/system.css`, `assets/ui/base.css`, `assets/ui/ui.js`, `wpdev.html` | None (no automated test) | Implemented |
| NFR-03 | Each section fits one or two screens on phone, tablet and desktop widths | `README.md` | [§10](../architecture/10-quality-requirements.md) | `assets/system.css`, `assets/layout/layout.css`, `index.html` | None (no automated test) | Unverified |
| NFR-04 | Each page has title, description, canonical and social-preview metadata | Inferred from code | [§8](../architecture/08-crosscutting-concepts.md) | `index.html`, `scripts/build_case_pages.py` | None (no automated test) | Implemented |
| NFR-05 | Images carry alt text and intrinsic size, and most load lazily | Inferred from code | [§8](../architecture/08-crosscutting-concepts.md) | `scripts/build_case_pages.py`, `index.html` | None (no automated test) | Partial |
| NFR-06 | The repository holds no secrets and no server-side code | Inferred from code | [§8](../architecture/08-crosscutting-concepts.md), [ADR-0004](../adr/0004-publish-repo-root-with-github-pages.md) | `README.md` (no server code in the repository) | None (no automated test). A manual search on 2026-12-05 found no secret-like values. | Implemented |

## Coverage summary

- Requirements: 16 in total, 10 functional (FR) and 6 non-functional (NFR).
- Automated tests: 0 of 16 have an automated test. The repository has none.
- Implemented: 13. Partial: 1 (NFR-05). Unverified: 2 (FR-09, NFR-03). Not implemented: 0.

## Gaps

Requirements without tests:

- All 16 rows. The repository has no test files, no test command and no CI workflow.

Documented features missing from the code, or only partly present:

- `assets/moments/index.json` declares 18 moments. Three moment folders exist.
- `assets/system.js` can import an effects module (fx.js) from a folder under `assets/`, and its
  comments name an objects folder under `assets/`. Neither exists in the repository.
- `assets/system.js` has a form path that sends with `fetch` when a page sets `data-endpoint`. No page
  sets it, so the form path is not used.
- Comments in the design kit cite reference notes that are not in the repository.
