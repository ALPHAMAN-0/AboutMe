# AboutMe docs

These docs describe the AboutMe repository: a static portfolio site in plain HTML, CSS and
JavaScript, with one Python script that generates five case-study pages. Start with the
architecture overview, or read the decisions and requirements.

| Folder | What it holds |
|--------|---------------|
| [architecture/](architecture/README.md) | arc42 architecture documentation, twelve sections, one file each |
| [adr/](adr/README.md) | Architecture Decision Records: why the site is built the way it is |
| [requirements/](requirements/traceability-matrix.md) | Requirements traceability matrix: each requirement, its design, its code and its status |

Also in the repository, outside `docs/`:

- [`README.md`](../README.md): the public overview of pages, structure and running the site.
- [`ARCHITECTURE.md`](../ARCHITECTURE.md): a short architecture note written before these docs.
- [`CLAUDE.md`](../CLAUDE.md): working rules for editing the site.

## Docs as code

- The docs live in this repository, next to the code they describe.
- They are Markdown, with Mermaid diagrams that GitHub renders.
- A change to the code that changes its design, its structure or its requirements updates the
  matching doc in the same pull request.
- A new architectural decision gets a new ADR in [adr/](adr/README.md). An accepted ADR is never
  rewritten. A later decision supersedes it, and the old ADR gets a new status.
- Every new requirement gets a row in the [traceability matrix](requirements/traceability-matrix.md).
- Docs use plain English, present tense, relative links between files, and real repository paths.
- The repository root is published by GitHub Pages, so files under `docs/` are published too.
  Do not put personal contact details, secrets or private data in them.
