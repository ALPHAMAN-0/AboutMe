# ADR-0001: Record architecture decisions

**Date**: 2026-12-05
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is
unknown; the date above is the day these records were written.

## Context

The repository has a README, a short `ARCHITECTURE.md` and a `CLAUDE.md` with working rules.
Several choices shape the site, such as no build step, a generated case-study set and publishing
the repository root. Their reasons are not written down in one place. Without a record, a future
change could break a choice nobody remembers making.

## Decision

We record each architecture decision that shapes the system as an ADR in `docs/adr/`. Each ADR uses
the format in [template.md](template.md), is numbered in order, and is never rewritten once
accepted. A later decision supersedes it.

## Alternatives Considered

### Alternative 1: Keep the rules in `ARCHITECTURE.md` and `CLAUDE.md` only
- **Pros**: one file to read, already exists at the repository root.
- **Cons**: one list of observed rules, with no record of alternatives or consequences. It does not
  say when a rule can change.
- **Why not**: the root files describe the current state. They do not explain why it is that way.

### Alternative 2: Use a wiki outside the repository
- **Pros**: easy to edit without a pull request.
- **Cons**: drifts from the code, and is not reviewed with the change it describes.
- **Why not**: (inferred) the owner keeps docs in the repository, as the brief for these docs requires.

## Consequences

### Positive
- Decisions travel with the code and show up in review.
- New contributors see the reasons behind the structure.

### Negative
- Each significant change needs a short ADR, which takes time.

### Risks
- The records can fall behind the code if no one writes the ADR for a new decision.
  Mitigation: the rule in [docs/README.md](../README.md) asks for an ADR in the same pull request.
