# 4. Solution strategy

The strategy is to keep the site something anyone can open and change with a text editor. Each
choice removes a tool that would otherwise have to be installed, kept up to date or deployed.

| Goal or problem | Approach | Decision |
|-----------------|----------|----------|
| Technology | Plain HTML, CSS and vanilla JavaScript modules, no framework, no build | [ADR-0002](../04-adr/0002-plain-static-site-without-build-step.md) |
| Repeated page markup | One Python script writes the five case-study pages from a `PAGES` dictionary | [ADR-0003](../04-adr/0003-generate-case-study-pages-from-one-script.md) |
| Hosting | Publish the repository root from `main` with GitHub Pages | [ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md) |
| Look and behaviour | One design kit in `assets/` loaded by every page; page-only CSS inline | [ADR-0005](../04-adr/0005-shared-design-kit-in-assets.md) |
| Motion | Scroll and reveal effects as small modules, loaded only on pages that declare them | [ADR-0005](../04-adr/0005-shared-design-kit-in-assets.md) |
| Contact | A `mailto:` link on every page; no backend | [ADR-0006](../04-adr/0006-contact-by-mailto-link.md) |
| Data | No data store. Content is written in HTML and in the generator | Not applicable: no store is needed, and the repository shows none |
| Quality of motion | Motion stops for visitors who ask for reduced motion | [NFR-02](../05-rtm/README.md#non-functional-requirements), [section 10](10-quality-requirements.md) |
| Content accuracy | Facts come from the CV and the real repositories | `CLAUDE.md` |

## Why these choices (inferred)

Each choice removes a tool that would have to be installed, kept up to date or deployed separately.
The cost is some repetition in the markup, which the generator and the shared kit reduce.

**Evidence:** `README.md`, `CLAUDE.md`, `scripts/build_case_pages.py`, `assets/system.css`, `assets/system.js`
