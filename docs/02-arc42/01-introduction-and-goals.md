# 1. Introduction and goals

The site presents the owner's engineering work to visitors who may hire or work with them. It
shows the profile, six case studies, the experience and one contact action (email). It also offers
a CV download.

The site is an Astro static site. It has no server code, no database and no login. Slice 4a of the
Swarm Rebuild is built on branch `feat/swarm-rebuild`. The home page has no JavaScript yet.

**Planned (slices 4b to 4f):** the Swarm Rebuild. A cast of labelled cursors (by default Planner,
Architect, Designer, Writer and Reviewer) rebuilds the home page into one of three layouts. The
rebuild starts from a background click, the Rebuild button or the `R` key, and chips pick a layout.
Nothing else on the site moves. Presence (live cursors from other visitors) is off (ADR-0013).

## Requirements overview

The full list, with IDs and status, is in the [RTM](../05-rtm/README.md).

Built in slice 4a:
- A home page with the profile, proof facts, six case-study blocks, a stack, repositories, the
  experience and the contact block. [SR-FR-02](../05-rtm/README.md#functional-requirements)
- One page per case study under `/work/<slug>/`, with the problem, the result with its source,
  the stack and the MDX body. [SR-FR-02](../05-rtm/README.md#functional-requirements)
- Email as the main action, and a CV download, on the home page and the case pages.
  [SR-FR-03](../05-rtm/README.md#functional-requirements)
- Three CSS layout variants (`index`, `board`, `sheet`) under `data-variant`, with the same DOM
  order in each. [SR-FR-04](../05-rtm/README.md#functional-requirements)
- Content in five collections, each validated by a schema. [SR-FR-01](../05-rtm/README.md#functional-requirements)

Planned:
- A director that plans, schedules and animates a rebuild (slices 4b to 4c). [SR-FR-05 to SR-FR-11](../05-rtm/README.md#functional-requirements)
- Triggers, persistence of the chosen layout, the intro and the live region (slice 4d). [SR-FR-12 to SR-FR-16](../05-rtm/README.md#functional-requirements)
- Reduced motion and mobile behaviour (slice 4e), developer tools (slice 4f), and the cut-over (slice 6).

## Quality goals

| Priority | Goal (ISO 25010) | Motivation | Requirement |
|----------|------------------|------------|-------------|
| 1 | Performance and responsiveness: a light page, and a rebuild that never shifts layout unexpectedly | The page must load fast, and the rebuild is the one interaction (PLAN §1.1, DESIGN §1) | [SR-NFR-03](../05-rtm/README.md#non-functional-requirements), [SR-NFR-04](../05-rtm/README.md#non-functional-requirements), [SR-NFR-05](../05-rtm/README.md#non-functional-requirements) |
| 2 | Accessibility: the site works without JavaScript, with a keyboard and with a screen reader | Visitors use many kinds of device and assistive technology | [SR-NFR-11](../05-rtm/README.md#non-functional-requirements), [SR-NFR-13](../05-rtm/README.md#non-functional-requirements) |
| 3 | Maintainability: content changes need no code, and typed code is checked | The owner changes content and layouts without touching director code (PLAN §1.1) | [SR-FR-01](../05-rtm/README.md#functional-requirements), [SR-NFR-02](../05-rtm/README.md#non-functional-requirements), [SR-NFR-15](../05-rtm/README.md#non-functional-requirements) |
| 4 | Light delivery: initial JavaScript at most 50 KB gzip | Keeps the content pages fast on phones (ADR-0008, proposed) | [SR-NFR-07](../05-rtm/README.md#non-functional-requirements) |

## Stakeholders

| Role | Expectation | Source |
|------|-------------|--------|
| Site owner and maintainer | Keeps the content true to the CV and the real projects; picks the design; merges the branch | `CLAUDE.md`, `docs/PLAN.md` |
| Visitor (recruiter, client, peer) | Reads the work, downloads the CV and gets in touch | `README.md` |
| Coding agent or contributor | Changes content, variants and motion within the rules in `CLAUDE.md` | `CLAUDE.md`, `ARCHITECTURE.md` |
| Hosting provider (Vercel) | Builds each branch and serves the preview and production sites | ADR-0011 (proposed) |
| Hosting provider (GitHub Pages) | Serves the old site on `main` until the merge | `docs/PLAN.md` §8 |

**Evidence:** `README.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `docs/PLAN.md`, `docs/DESIGN.md`, `src/pages/index.astro`, `src/content/profile.json`
