# C4 model: the AboutMe site

The [C4 model](https://c4model.com) shows a software architecture as a set of maps at different
zoom levels. Each level answers a different question for a different reader.

| Level | Page | Shows | Audience |
|-------|------|-------|----------|
| 1 | [System Context](01-system-context.md) | The site as one box, its visitors and owner, and the external systems it talks to | Everyone |
| 2 | [Container](02-container.md) | The deployable parts (site pages, design kit, media, generator) and how they talk | Technical people |
| 3 | [Component](03-component.md) | The main parts inside the Design Kit | Developers |
| 4 | [Code](04-code.md) | Not applicable here: the site has no domain model | Developers |
| + | [Deployment](05-deployment.md) | Where the files are published and where they run locally | Developers, operators |

## Legend

```mermaid
flowchart LR
    p(["<b>Person</b>"])
    s["<b>Software system</b><br/>this one"]
    c["<b>Container</b>"]
    k["<b>Component</b>"]
    x["<b>External system</b>"]
    d[("<b>Data store</b>")]
    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class p c4person
    class s c4system
    class c,d c4container
    class k c4component
    class x c4external
```

Legend: dark blue person = a role. Blue box = the software system. Light blue = a container, which
is a deployable or runnable part (not a Docker container). Pale blue = a component inside a
container. Grey = an external system. The cylinder is a file store.

## Notation rules

1. Every element shows its name, its type in brackets, its technology (for containers and
   components) and a one-line responsibility.
2. Every arrow points one way and has a label: what it does, plus the protocol or technology.
3. Every diagram has a heading that names its level and scope.
4. At most about 15 to 20 elements per diagram.
5. The same names are used in every level, in arc42, in the ADRs and in the RTM.
6. Only what exists. Every element and arrow is backed by code or configuration.

## Names used across the pages

| Name | Kind | Meaning |
|------|------|---------|
| Visitor | Person | A recruiter, client or peer who reads the site |
| Site owner | Person | The maintainer who edits the pages and publishes them |
| AboutMe Portfolio Site | Software system | The whole static site in this repository |
| Site Pages | Container | The hub, the five case-study pages and the scroll experiment (HTML) |
| Design Kit | Container | The shared CSS, ES modules, backgrounds and icons in `assets/` |
| Media and Documents | Container | Images, screenshots, the 52-frame sequence, certificates and the CV |
| Case Page Generator | Container | The Python script that writes the five case-study pages |
| GitHub Pages | External system | Hosts the repository root as the public site |
| Web Browser | External system | Runs the pages and modules on the visitor's device |
| Google Fonts | External system | Serves the two typefaces |
| Email Client | External system | The visitor's mail app, opened by a `mailto:` link |
| AI Resume Builder Demo | External system | A live app linked from the AI tools page |
| Project Repositories and Profiles | External system | Repository and profile pages linked from the site |
| GitHub Source | External system | Stores the repository; the owner pushes `main` to it |
| Hub Page | Component | `index.html`, the one-page hub |
| Scroll Experiment Page | Component | `wpdev.html` |
| System Kit, Layout Kit, UI Kit, Motion Kit, Backgrounds Kit, Icon Set | Components | Parts of the Design Kit (see [Level 3](03-component.md)) |
| Moments Loader, Moment Modules | Components | Loader and modules for the page moments |

## Pages

- [01-system-context.md](01-system-context.md): Level 1
- [02-container.md](02-container.md): Level 2
- [03-component.md](03-component.md): Level 3 for the Design Kit
- [04-code.md](04-code.md): Level 4, not applicable
- [05-deployment.md](05-deployment.md): deployment

**Evidence:** `index.html`, `wpdev.html`, `scripts/build_case_pages.py`, `assets/`, `Animation/`, `README.md`
