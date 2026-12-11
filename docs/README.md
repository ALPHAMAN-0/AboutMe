# AboutMe: documentation

AboutMe is the source of a personal portfolio: an Astro 7 static site in TypeScript, with MDX case
studies and content collections validated by Zod. It has no server and no database. Vercel builds it
and serves each branch as a preview. The Swarm Rebuild, an interactive home page, is built up to slice 4c:
the director core (4b), and the director with the Rebuild button (4c). Triggers and persistence come in 4d,
reduced motion and mobile in 4e, and the dev tools in 4f.

## Plan and design

| Document | What it holds |
|----------|---------------|
| [PLAN.md](PLAN.md) | The approved plan: gates, prerequisites, slices 4a to 6, requirements SR-FR and SR-NFR (§10), placeholders (§11), risks (§9) |
| [DESIGN.md](DESIGN.md) | Two design directions and the one picked, "Paste-up" (Direction A): tokens, cursors, the three variants |
| [SPIKE.md](SPIKE.md) | The spike report (throwaway branch): measurements S1 to S10 and their decisions |
| [API-NOTES.md](API-NOTES.md) | Versions and API facts for Astro, GSAP, Vitest and Playwright, with their sources |

## The five pillars

| # | Pillar | What it answers | Start here |
|---|--------|-----------------|------------|
| 1 | Docs as Code | How these docs are written, reviewed and kept current | [01-docs-as-code](01-docs-as-code/README.md) |
| 2 | arc42 | The whole architecture, in 12 standard sections | [02-arc42](02-arc42/README.md) |
| 3 | C4 model | Architecture diagrams: context, containers, components, code | [03-c4-model](03-c4-model/README.md) |
| 4 | ADR (MADR) | Why each significant technical decision was made | [04-adr](04-adr/README.md) |
| 5 | RTM | Requirement to design, code and test, and the gaps | [05-rtm](05-rtm/README.md) |

## Where to start

| You are | Read |
|---------|------|
| New to the project | [ARCHITECTURE.md](../ARCHITECTURE.md), then [arc42 §1 Introduction](02-arc42/01-introduction-and-goals.md) and [C4 Level 1](03-c4-model/01-system-context.md) |
| About to change the code | [CLAUDE.md](../CLAUDE.md), [Docs as Code guide](01-docs-as-code/README.md) and [ADR index](04-adr/README.md) |
| Checking what is built and what is planned | [Traceability matrix](05-rtm/README.md), then [PLAN.md §6](PLAN.md) |
| Running or deploying it | [README.md](../README.md) and [arc42 §7 Deployment view](02-arc42/07-deployment-view.md) |

## Other documentation

- [`README.md`](../README.md): what the site is, the stack, the commands and the folder map.
- [`ARCHITECTURE.md`](../ARCHITECTURE.md): the structure in one page.
- [`CLAUDE.md`](../CLAUDE.md): working rules for the coding agent.

Media (`src/assets/`, `public/`) and the CV and certificate PDFs are files, not documentation.

## Status of these docs

Updated for slice 4a (2026-12-11):
- root `README.md`, `ARCHITECTURE.md`, `CLAUDE.md`;
- arc42 §1, §2, §3, §4, §5, §7, §8 and §12;
- C4 Level 1, Level 2 and the deployment diagram;
- the RTM and the docs-as-code guide.

Updated for slice 4b (2026-12-11):
- arc42 §5 (the director core as a building block), §8 (determinism, budget and compression, critical
  order, the no-DOM rule) and §12 (the new terms);
- C4 Level 3 (component) and Level 4 (code);
- the RTM rows SR-FR-05 to SR-FR-07, SR-FR-20 and SR-NFR-14.

Updated for slice 4c (2026-12-11):
- arc42 §5 (the DOM layer and `enhance.ts`), §6 (runtime view, rewritten for the new site), §8 (CLS
  discipline, interruption, no idle motion, lazy loading), §10 (measured values) and §11 (the Swarm Rebuild
  risks, SR-R-01 to SR-R-19 status, and new risks N-1 to N-8);
- C4 Level 2 (container) and Level 3 (component);
- the RTM rows SR-FR-08 to SR-FR-12, SR-FR-19, SR-NFR-04, SR-NFR-05, SR-NFR-07 (verification), SR-NFR-08,
  SR-NFR-09 and SR-NFR-12;
- the status and folder map of the root `README.md` and `ARCHITECTURE.md`.

Not yet updated, so they still describe an earlier state. Each is slated for a later pass:
- arc42 §9 (decisions list), §12 (glossary) and the arc42 index;
- C4 Level 4 (code), which does not list the 4c modules;
- the C4 index (`03-c4-model/README.md`), which still describes the Design Kit.

The ADR index lists ADR-0008 to ADR-0013 as `proposed`. They are accepted at the merge (PLAN §8).

## Status

| Generated | Commit | Scope |
|-----------|--------|-------|
| 2026-12-06 | `dd0073c` | Whole repository: migrated from the 2026-12-05 layout to the five pillars; ADR-0002 to ADR-0005 converted to MADR, ADR-0006 added |
| 2026-12-11 | not committed yet | Slice 4a of the Swarm Rebuild: the Astro site, content model and static pages, with the docs listed above |
| 2026-12-11 | not committed yet | Slice 4b of the Swarm Rebuild: the director core (plan, schedule, motion, RNG), its tests, the layout fixtures and the docs listed above |
| 2026-12-11 | not committed yet | Slice 4c of the Swarm Rebuild: the director DOM layer, `createDirector()`, the initial script, the Rebuild button, and the rebuild tests, with the docs listed above |
