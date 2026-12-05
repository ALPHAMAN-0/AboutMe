# AboutMe: documentation

AboutMe is the source of a personal portfolio site: a static site in plain HTML, CSS and JavaScript
modules, with one Python script that generates five case-study pages. It has no server and no build
step, and GitHub Pages publishes the repository root.

## The five pillars

| # | Pillar | What it answers | Start here |
|---|--------|-----------------|------------|
| 1 | Docs as Code | How these docs are written, reviewed and kept current | [01-docs-as-code](01-docs-as-code/README.md) |
| 2 | arc42 | The whole architecture, in 12 standard sections | [02-arc42](02-arc42/README.md) |
| 3 | C4 model | Architecture diagrams: context → containers → components → code | [03-c4-model](03-c4-model/README.md) |
| 4 | ADR (MADR) | Why each significant technical decision was made | [04-adr](04-adr/README.md) |
| 5 | RTM | Requirement → design → code → test, and the gaps | [05-rtm](05-rtm/README.md) |

## Where to start

| You are… | Read |
|----------|------|
| New to the project | [arc42 §1 Introduction](02-arc42/01-introduction-and-goals.md), then [C4 Level 1](03-c4-model/01-system-context.md) and [Level 2](03-c4-model/02-container.md) |
| About to change the code | [Docs as Code guide](01-docs-as-code/README.md) and [ADR index](04-adr/README.md) |
| Reviewing or testing | [Traceability matrix](05-rtm/README.md) |
| Running or deploying it | [arc42 §7 Deployment view](02-arc42/07-deployment-view.md) |

## Other documentation

The project's own notes sit outside `docs/`, at the repository root. They were not changed by this
documentation work:

- [`README.md`](../README.md): the public overview of pages, structure and running the site.
- [`ARCHITECTURE.md`](../ARCHITECTURE.md): a short architecture note written before these docs.
- [`CLAUDE.md`](../CLAUDE.md): working rules for editing the site.

The case-study images (`images/`, `parmacyShop/`, `MegaBazar/`, `Animation/`) and the PDFs
(`Certificates/`, the CV) are media, not documentation.

## Status

| Generated | Commit | Scope |
|-----------|--------|-------|
| 2026-12-06 | `dd0073c` | whole repository: migrated from the 2026-12-05 layout to the five pillars; ADR-0002 to ADR-0005 converted to MADR, ADR-0006 added |
