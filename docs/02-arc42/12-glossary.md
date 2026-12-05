# 12. Glossary

| Term | Meaning in this repository |
|------|----------------------------|
| ADR | Architecture Decision Record. One short file per decision, in [docs/04-adr/](../04-adr/README.md). |
| arc42 | The architecture documentation template these docs follow. See [arc42.org](https://arc42.org). |
| C4 | The diagram model used in [docs/03-c4-model/](../03-c4-model/README.md): context, container, component, code and deployment. |
| Case study | One of the five project pages (`pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html`). Generated. |
| Design kit | The shared CSS, JavaScript and icons in `assets/`. See [section 5](05-building-block-view.md). |
| Fragment | A small piece of UI, such as the animated code excerpt, loaded with `data-ui` from its own folder under `assets/ui/`. |
| Generator | `scripts/build_case_pages.py`, the Python script that writes the five case-study pages. |
| GitHub Pages | The GitHub hosting service that publishes the repository root. |
| Hero | The first block of a page, with a headline, a short lead and the main actions. |
| Jekyll | The static site generator that GitHub Pages runs by default (inferred for this repository). |
| Kit | Short for design kit. |
| Liquid | A template language that Jekyll reads. Its tag sequences must not appear in published pages. |
| Mailto | A link that opens the visitor's mail app with a new message to the owner. |
| MADR | Markdown Architectural Decision Records, the ADR format used here (version 4). |
| Mermaid | A text format for diagrams. GitHub renders the Mermaid blocks in these docs. |
| Moment | A creative scroll or reveal effect in `assets/moments/`, declared on a page with `data-moment`. |
| Reduced motion | A system setting that asks for less animation. The site checks `prefers-reduced-motion`. |
| Repository root | The top folder of the repository. GitHub Pages serves it as the site. |
| RTM | Requirements traceability matrix, in [docs/05-rtm/](../05-rtm/README.md). |
| Section (page) | A block of the page with one heading, sized to one or two screens. |
| Static site | A site made of files the browser loads as they are. No server code runs for each visit. |
| Token | A named design value, such as a colour or a size, held in a CSS custom property. |
