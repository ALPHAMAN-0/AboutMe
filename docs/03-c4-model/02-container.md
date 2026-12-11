# C4 Level 2: Container, the AboutMe Portfolio Site

This diagram zooms into the site. It shows the containers in the repository and how they relate to the
visitor, the owner and the external systems. It is for technical readers. It describes slice 4c.
The director and the presets are built. The lazy director chunk loads after first paint. Nothing in
this diagram is planned, so no box is dashed. Slice 4d adds behaviour to the initial script. Slice 4f
adds the developer tools, a separate lazy chunk that this diagram does not yet show.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]"])
    owner(["<b>Site owner</b><br/>[Person]"])
    subgraph boundary ["AboutMe Portfolio Site [Software System]"]
        src["<b>Astro Project</b><br/>[Container: Astro 7, TypeScript strict]<br/>Pages, layout, components, styles, initial script"]
        content[("<b>Content Collections</b><br/>[Container: JSON and MDX]<br/>profile, experience, cursors, layouts, projects")]
        out[("<b>Static Output</b><br/>[Container: dist/]<br/>HTML, CSS, images, CV PDF, lazy director chunk")]
        director["<b>Director</b><br/>[Container: lazy TypeScript and GSAP chunk]<br/>Plans, schedules and animates the rebuild"]
        presets["<b>Presets</b><br/>[Container: typed config]<br/>src/config/choreo.ts"]
    end
    vercel["<b>Vercel</b><br/>[External System]<br/>Builds each branch and serves it"]
    github["<b>GitHub</b><br/>[External System]<br/>Source repository"]
    pages["<b>GitHub Pages</b><br/>[External System]<br/>Old site, until the merge"]
    mail["<b>Email Client</b><br/>[External System]"]
    demo["<b>AI Resume Builder Demo</b><br/>[External System]"]
    repos["<b>Project Repositories and Profiles</b><br/>[External System]"]

    owner -->|"Edits content and code, then pushes using<br/>[Git]"| github
    github -->|"Triggers a build using<br/>[Vercel Git integration]"| vercel
    content -->|"Is validated by Zod schemas at<br/>[astro build]"| src
    src -->|"Renders to<br/>[astro build]"| out
    vercel -->|"Runs the build and serves<br/>[npm run build]"| out
    visitor -->|"Views pages using<br/>[HTTPS]"| vercel
    pages -->|"Serves the old site using<br/>[HTTPS]"| visitor
    presets -->|"Passed in by the initial script using<br/>[dynamic import]"| director
    out -->|"Loads the director after first paint using<br/>[dynamic import]"| director
    visitor -->|"Opens a message using<br/>[mailto]"| mail
    visitor -->|"Opens the live demo using<br/>[HTTPS link]"| demo
    visitor -->|"Opens repository and profile links using<br/>[HTTPS links]"| repos

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,owner c4person
    class src,content,out,director,presets c4container
    class vercel,github,pages,mail,demo,repos c4external
    style boundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

## Elements

| Element | Type | Technology | Responsibility | Status |
|---------|------|------------|----------------|--------|
| Astro Project | Container | Astro 7.5.0, TypeScript strict, MDX | Pages (`src/pages/`), the layout shell (`src/layouts/`), components (`src/components/`), styles (`src/styles/`), and the initial script (`src/scripts/enhance.ts`, about 1.5 KB gzip). Builds the site | Built (4a, 4c) |
| Content Collections | Container (data) | JSON and MDX, Zod schemas | The owner's facts and copy under `src/content/`. A bad entry fails the build | Built (4a) |
| Static Output | Container (static files) | HTML, CSS, optimised images, PDF, JavaScript chunks | What `astro build` writes to `dist/`. Served by Vercel | Built (4a, 4c) |
| Presets | Container (config) | TypeScript | Motion values: `default` now; `brisk` and `showcase` in 4f (`src/config/choreo.ts`). A lazy chunk of about 590 bytes gzip | Built (4b) |
| Director | Container (lazy chunk) | TypeScript, GSAP and Flip (GSDevTools in 4f) | The rebuild: measure, plan, schedule, the overlay, the cursors and the timeline. About 41 KiB gzip. Loads after first paint and never on the initial page load | Built (4c) |
| Vercel | External system | Hosting | Builds each branch and serves the preview and production sites | Decided (ADR-0011) |
| GitHub | External system | Git hosting | Stores the repository | In use |
| GitHub Pages | External system | GitHub hosting | Serves the old site until the merge | In use |

## Relationships

| From | To | Description | Protocol / technology | Status |
|------|----|-------------|-----------------------|--------|
| Site owner | GitHub | Pushes branches | Git over HTTPS | In use |
| GitHub | Vercel | Triggers a build of each branch | Vercel Git integration | Decided (ADR-0011) |
| Content Collections | Astro Project | Feeds the pages, checked by Zod schemas | Astro content loaders | Built (4a) |
| Astro Project | Static Output | Renders the static site | `astro build` | Built (4a) |
| Vercel | Static Output | Serves the output | HTTPS | Decided (ADR-0011) |
| Visitor | Vercel | Views the pages | HTTPS | Decided (ADR-0011) |
| Presets | Director | Gives the motion values, passed in by the initial script | Dynamic `import()` | Built (4c) |
| Static Output | Director | Loads the director chunk after first paint | Dynamic `import()` | Built (4c) |
| Visitor | Email Client | Opens a new message to the owner | `mailto:` link | Built (4a) |
| Visitor | AI Resume Builder Demo | Opens the demo | HTTPS link | Built (4a) |
| Visitor | Project Repositories and Profiles | Opens project and profile pages | HTTPS links | Built (4a) |

The Astro Project has no internal component diagram here. The components are described in
[C4 Level 3](03-component.md) and in [arc42 §5](../02-arc42/05-building-block-view.md).

**Evidence:** `src/pages/`, `src/layouts/Base.astro`, `src/components/`, `src/content.config.ts`, `src/content/`, `astro.config.mjs`, `package.json`, `docs/PLAN.md` §3 and §6
