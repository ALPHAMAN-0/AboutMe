# Docs as Code: how this documentation is maintained

This documentation is treated like code. It lives in this repository next to the code it describes,
is written in Markdown with Mermaid diagrams, is versioned by git, and changes in the same commit (or
pull request) as the code.

## Principles

1. **Same repository, same commit.** A code change that changes behaviour, structure or a decision
   updates the docs in the same commit (or pull request).
2. **Plain text only.** Markdown for text, Mermaid for diagrams. No Word files, no images of
   diagrams that cannot be edited.
3. **Single source of truth.** Each fact lives in one place and is linked from elsewhere. Diagrams
   live in `03-c4-model/`; arc42 links to them instead of copying them. Planning facts live in
   `docs/PLAN.md`.
4. **Decisions are history.** An accepted ADR is never rewritten. A new decision supersedes it.
5. **Traceable requirements.** Every requirement has an ID in the RTM, and that ID never changes or
   gets reused. Old IDs are kept with status `Removed`.
6. **Reviewed like code.** Docs changes get the same review as code changes.
7. **Truthful and current.** Docs describe the code as it is. Anything inferred is marked
   `(inferred)`. Planned work is marked `(planned, slice N)`. Outdated docs are a bug.
8. **No secrets.** Docs name environment variables, never their values. The site reads no secret.
   Its only environment variable is the optional `SITE_URL`, which sets the site address.

## Where things live

| Folder | Pillar | Contents |
|--------|--------|----------|
| [02-arc42](../02-arc42/README.md) | arc42 | The full architecture, 12 sections |
| [03-c4-model](../03-c4-model/README.md) | C4 model | System context, container, component, code and deployment diagrams |
| [04-adr](../04-adr/README.md) | ADR (MADR) | One file per architectural decision |
| [05-rtm](../05-rtm/README.md) | RTM | Requirements traceability matrix |

The plan, design and spike documents sit beside these folders: [PLAN.md](../PLAN.md),
[DESIGN.md](../DESIGN.md), [SPIKE.md](../SPIKE.md) and [API-NOTES.md](../API-NOTES.md).

## When code changes, update the docs

| Change in the code | Update |
|--------------------|--------|
| New feature or user-visible behaviour | RTM: new row. arc42 §6 if it adds an important flow. |
| Feature removed | RTM: status `Removed` (keep the row, name the replacement). Remove it from arc42 / C4. |
| New or changed test | RTM: Verification column. |
| New framework, library, database or service | New ADR. arc42 §4. C4 Level 2. |
| New external system or API | C4 Level 1. arc42 §3. |
| New module, layer or major component | C4 Level 3. arc42 §5. |
| New content collection or schema change | arc42 §8 (content validation). arc42 §5. |
| Deployment, hosting or environment variable change | arc42 §7. C4 deployment diagram. |
| Auth, logging, error-handling or validation change | arc42 §8. |
| New risk or shortcut taken | arc42 §11. |
| New domain term | arc42 §12 glossary. |

## Workflow

1. Change the code and the affected docs (table above) together, in the same commit (or pull request).
2. For an architectural decision, copy [`../04-adr/template.md`](../04-adr/template.md) to the next
   number, set `status: proposed`, and include it in the same commit (or pull request).
3. Set `status: accepted` once the change is in `main`.
4. Requirements and their status follow the plan. A slice updates the RTM rows that it delivers.

## Writing an ADR

- Write one when a decision is hard to reverse, affects structure or quality, or someone will later
  ask "why did we do it this way?".
- File name: `NNNN-short-title-in-kebab-case.md`, next free number, never reused.
- Use the MADR template. Keep it readable in about two minutes.
- Status flow: `proposed` → `accepted` (or `rejected`) → later `deprecated` or `superseded by ADR-NNNN`.
- Never edit the content of an accepted ADR. Write a new one and mark the old one superseded.
- Add the new ADR to the [ADR index](../04-adr/README.md) and to
  [arc42 §9](../02-arc42/09-architecture-decisions.md).

## Updating the RTM

- New requirement → new row with the next free ID in its series. The series are `SR-FR-` and
  `SR-NFR-` (Swarm Rebuild, from [PLAN.md §10](../PLAN.md)). The older `FR-` and `NFR-` series are
  closed: their rows are `Removed`.
- Fill Design (arc42 / ADR link), Implementation (source paths) and Verification (test paths, the
  npm script, or the plain words None (no automated test), without backticks).
- Status: `Implemented`, `Partial`, `Planned`, `Not implemented`, `Unverified` or `Removed`.
- Update the coverage summary and the gaps list.

## Diagrams

- Mermaid code blocks only, so diagrams render on GitHub and diff in reviews.
- Follow the C4 notation in [`../03-c4-model/README.md`](../03-c4-model/README.md): every box has a
  name, type, technology and one-line responsibility; every arrow has a label.
- Show planned parts with dashed arrows and a `(planned)` label.
- Use the same names for the same things in every diagram and page.

## Style guide

- Plain English, short sentences, present tense ("The build writes the pages").
- Relative links between docs files. Repository paths in backticks: `src/content/profile.json`.
- Mark anything not confirmed by code or a document as `(inferred)`.
- No secrets, personal names, private emails or phone numbers. Refer to the person as "the owner".
- If a section does not apply, write `Not applicable:` and the reason.

## Review checklist (for every change)

- [ ] Docs affected by this change are updated (see the table above).
- [ ] A new decision has a new ADR; no accepted ADR was rewritten.
- [ ] New or changed requirements are in the RTM with code and test paths.
- [ ] Diagrams still match the code; names are consistent.
- [ ] All links work and all paths in the RTM exist.
- [ ] No secrets or personal data.

## Automated checks

| Check | Where it is defined | Command |
|-------|---------------------|---------|
| Types | `tsconfig.json`, `@astrojs/check` | `npm run check` |
| Lint | `eslint.config.js` | `npm run lint` |
| Unit tests | `vitest.config.ts`, `tests/unit/` | `npm test` |
| End-to-end tests | `playwright.config.ts`, `tests/e2e/` | `npm run e2e` |
| Initial JS budget | `scripts/check-size.mjs` | `npm run size` |
| Placeholders | `scripts/list-placeholders.mjs` | `npm run placeholders` |
| Leaked secrets | gitleaks, run by hand | `gitleaks git --staged --redact` |

No workflow file runs these on push yet. A GitHub Actions check is approved (PLAN Q3) and not built.
Markdown lint and link checks are not set up.
