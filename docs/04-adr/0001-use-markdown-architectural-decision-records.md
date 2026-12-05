---
status: accepted
date: 2026-12-05
decision-makers: project maintainers
---

# Use Markdown Architectural Decision Records

## Context and Problem Statement

Architectural decisions in this project were not written down, so the reasons behind the
current design are hard to recover. The site has no build step, a generated set of case-study
pages and a repository root that GitHub Pages publishes. Their reasons live only in people's
heads and in the root notes. How should decisions be recorded so they stay next to the code and
are easy to review?

## Considered Options

* MADR (Markdown Architectural Decision Records) in `docs/04-adr/`
* Nygard-style ADRs
* A wiki page outside the repository
* No written records

## Decision Outcome

Chosen option: "MADR in `docs/04-adr/`", because it is plain Markdown that lives in the
repository, is reviewed with the code it describes, and has a well-known structure that records
options and trade-offs, not only the result.

### Consequences

* Good, because every significant decision has a dated, reviewable record.
* Good, because new contributors can read why the design is the way it is.
* Bad, because each significant change needs a short extra document.

### Confirmation

Changes to the architecture include a new ADR in the same commit (or pull request) as the code
change, and the [ADR index](README.md) lists every record.

## More Information

Replaces the 2026-12-05 Nygard-format record `0001-record-architecture-decisions.md`. Backfilled
on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `ARCHITECTURE.md`,
`CLAUDE.md`, `README.md`, and the first commit that added these records (dd0073c). The decision
date is the date that commit was made. The other decisions were backfilled from the code; see
the [ADR index](README.md). MADR: https://adr.github.io/madr/
