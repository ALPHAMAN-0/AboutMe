# 1–12. arc42 architecture documentation: AboutMe site

AboutMe is a static personal portfolio site written in plain HTML, CSS and JavaScript modules, with
no framework, no server code and no build step. A Python 3 script generates the five case-study
pages from one template. GitHub Pages publishes the repository root. This section set describes
the whole architecture in the 12 standard arc42 sections.

| § | Section | Summary for this project |
|---|---------|--------------------------|
| 1 | [Introduction and goals](01-introduction-and-goals.md) | What the site presents to visitors, its key features, quality goals and stakeholder roles |
| 2 | [Architecture constraints](02-architecture-constraints.md) | No framework, no build, static hosting, Python 3 for the generator, and the conventions the code follows |
| 3 | [Context and scope](03-context-and-scope.md) | Visitors, the owner, GitHub Pages, Google Fonts, the mail app and linked external sites |
| 4 | [Solution strategy](04-solution-strategy.md) | The main technology and structure choices, each linked to its ADR |
| 5 | [Building block view](05-building-block-view.md) | The pages, the design kit, the generator and the media folders, with their source paths |
| 6 | [Runtime view](06-runtime-view.md) | Four runtime scenarios: a case-study page, the scroll experiment, a generator run and the contact action |
| 7 | [Deployment view](07-deployment-view.md) | Publishing from the repository root, running locally, and the configuration (none) |
| 8 | [Crosscutting concepts](08-crosscutting-concepts.md) | Templating, design tokens, reduced motion, accessibility, metadata, validation and error handling |
| 9 | [Architecture decisions](09-architecture-decisions.md) | The index of ADR-0001 to ADR-0006 |
| 10 | [Quality requirements](10-quality-requirements.md) | Quality tree and scenarios linked to the NFR IDs in the RTM |
| 11 | [Risks and technical debt](11-risks-and-technical-debt.md) | Dead references, unused code, duplicated navigation, public root files and external dependencies |
| 12 | [Glossary](12-glossary.md) | Terms used in the code and in these docs |

## Quick tour

For a ten-minute overview, read [§1](01-introduction-and-goals.md), [§3](03-context-and-scope.md),
[§4](04-solution-strategy.md) and [§5](05-building-block-view.md). For the visual version, start
with [C4 Level 1](../03-c4-model/01-system-context.md) and [Level 2](../03-c4-model/02-container.md).

**Evidence:** `README.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `index.html`, `scripts/build_case_pages.py`, `assets/`
