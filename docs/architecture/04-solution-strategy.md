# 4. Solution strategy

| Concern | Strategy | Decision record |
|---------|----------|-----------------|
| Technology | Plain HTML, CSS and vanilla JavaScript modules, no framework, no build | [ADR-0002](../adr/0002-plain-static-site-without-build-step.md) |
| Repeated page markup | One Python script writes the five case-study pages from a `PAGES` dictionary | [ADR-0003](../adr/0003-generate-case-study-pages-from-one-script.md) |
| Hosting | Publish the repository root with GitHub Pages from `main` | [ADR-0004](../adr/0004-publish-repo-root-with-github-pages.md) |
| Look and behaviour | One design kit in `assets/` loaded by every page; page-only CSS inline | [ADR-0005](../adr/0005-shared-design-kit-in-assets.md) |
| Motion | Scroll and reveal effects as small modules, loaded only on pages that declare them | [ADR-0005](../adr/0005-shared-design-kit-in-assets.md) |
| Data | No data store. Content is written in HTML and in the generator | (no decision record needed: the absence of a store is visible in the repository) |
| Quality of motion | Motion stops for visitors who ask for reduced motion | [section 10](10-quality-requirements.md) |
| Content accuracy | Facts come from the CV and real repositories | `CLAUDE.md` |

## Why these choices (inferred)

The repository aims for a site that anyone can open and change with a text editor. Each
choice removes a tool that would have to be installed, kept up to date or deployed separately.
The cost is some repetition in the markup, which the generator and the shared kit reduce.
