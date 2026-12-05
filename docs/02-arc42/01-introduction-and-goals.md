# 1. Introduction and goals

The purpose of the site is to present the owner's engineering work to visitors who may hire or
work with them: client projects, personal products, automation bots, AI tools and a
scroll-animation experiment. It also offers a CV download and one contact action.

The site is static. It has no server code, no database and no login.

## Requirements overview

Key features (full list with IDs in the [RTM](../05-rtm/README.md#functional-requirements)):

- A hub page (`index.html`) with one section per topic: hero, clients, projects, statement,
  automation, stack, repositories, about and contact. [FR-01](../05-rtm/README.md#functional-requirements)
- Five case-study pages (`pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`,
  `websites.html`), generated from one script. [FR-02](../05-rtm/README.md#functional-requirements),
  [FR-03](../05-rtm/README.md#functional-requirements)
- A scroll-animation experiment (`wpdev.html`) that draws 52 frames from `Animation/` to a canvas.
  [FR-06](../05-rtm/README.md#functional-requirements)
- A shared navigation menu, footer and email action on every page. [FR-04](../05-rtm/README.md#functional-requirements)
- A CV download linked from the navigation, the hero and the footer. [FR-05](../05-rtm/README.md#functional-requirements)
- Creative page moments, such as a pinned chapter list and a developing photograph, loaded only
  where a page declares them. [FR-07](../05-rtm/README.md#functional-requirements)

## Quality goals

| Priority | Goal (ISO 25010) | Motivation | Requirement |
|----------|------------------|------------|-------------|
| 1 | Usability: clear presentation on phone, tablet and desktop | Visitors judge the work by the page first (inferred) | [NFR-03](../05-rtm/README.md#non-functional-requirements) |
| 2 | Performance efficiency and maintainability: light delivery with no build or install | Static files, no framework, no runtime dependencies (README) | [NFR-01](../05-rtm/README.md#non-functional-requirements) |
| 3 | Accessibility: reduced motion, keyboard use, alt text | The site must work for every visitor (inferred) | [NFR-02](../05-rtm/README.md#non-functional-requirements), [NFR-07](../05-rtm/README.md#non-functional-requirements) |
| 4 | Maintainability: one generator and one design kit keep pages consistent | Repeated markup is generated, not copied (`CLAUDE.md`) | [FR-03](../05-rtm/README.md#functional-requirements) |

## Stakeholders

| Role | Expectation | Source |
|------|-------------|--------|
| Site owner and maintainer | Keeps the content true to the CV and the real projects | `CLAUDE.md` |
| Visitor (recruiter, client, peer) | Reads the work, downloads the CV and gets in touch | `README.md` |
| Contributor or coding agent | Edits pages through the generator and the rules in `CLAUDE.md` | `CLAUDE.md`, `ARCHITECTURE.md` |
| Hosting provider (GitHub Pages) | Serves the repository root | `README.md` |

**Evidence:** `README.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `index.html`, `wpdev.html`, `scripts/build_case_pages.py`
