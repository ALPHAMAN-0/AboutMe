# C4 Level 1: System Context, the AboutMe Portfolio Site

This diagram shows the site as one box, the people who use it and the external systems it depends
on, is hosted by or links to. It is for everyone. It describes slice 4a. Dashed lines mark planned
parts.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]<br/>Reads the work, downloads the CV, gets in touch"])
    owner(["<b>Site owner</b><br/>[Person]<br/>Edits the content, reviews previews, merges"])
    site["<b>AboutMe Portfolio Site</b><br/>[Software System]<br/>Static site presenting the owner's work"]
    vercel["<b>Vercel</b><br/>[External System]<br/>Builds each branch and serves previews and production"]
    github["<b>GitHub Source</b><br/>[External System]<br/>Stores the repository and its branches"]
    pages["<b>GitHub Pages</b><br/>[External System]<br/>Serves the old site from main until the merge"]
    mail["<b>Email Client</b><br/>[External System]<br/>Sends the message the visitor writes"]
    demo["<b>AI Resume Builder Demo</b><br/>[External System]<br/>Live app linked from a case study"]
    repos["<b>Project Repositories and Profiles</b><br/>[External System]<br/>Repository and profile pages"]

    owner -->|"Pushes branches using<br/>[Git over HTTPS]"| github
    github -->|"Triggers a build of each branch using<br/>[Vercel Git integration]"| vercel
    visitor -->|"Views the site using<br/>[HTTPS]"| vercel
    vercel -->|"Serves the static output of<br/>[npm run build]"| site
    visitor -->|"Views the old site using<br/>[HTTPS]"| pages
    github -.->|"Publishes main until the merge using<br/>[GitHub Pages]"| pages
    visitor -->|"Opens a new message to the owner using<br/>[mailto link]"| mail
    visitor -->|"Opens the live demo using<br/>[HTTPS link]"| demo
    visitor -->|"Opens project and profile pages using<br/>[HTTPS links]"| repos

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,owner c4person
    class site c4system
    class vercel,github,pages,mail,demo,repos c4external
```

The site is the one box the repository builds. The owner pushes a branch to GitHub. Vercel builds it
and gives it a preview URL. On `main`, Vercel builds the production site (planned: production builds
are skipped until the merge, PLAN §2.5). Until the merge, GitHub Pages serves the old site from
`main`. The visitor's browser loads only static files. In slice 4a, no script runs.

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Visitor | Person | Web browser | Reads the work, downloads the CV and contacts the owner |
| Site owner | Person | Git, a text editor, Node.js 22 | Maintains the content and the code, reviews previews, merges |
| AboutMe Portfolio Site | Software system | Astro 7 static output, HTML, CSS, images, PDF | Presents the owner's work as static pages |
| Vercel | External system | Hosting and build (ADR-0011, proposed) | Builds each branch with `npm run build` and serves `dist/` |
| GitHub Source | External system | Git hosting | Stores the repository and its branches |
| GitHub Pages | External system | GitHub hosting | Serves the old site from `main` until the cut-over |
| Email Client | External system | The visitor's mail app | Sends the message from a `mailto:` link |
| AI Resume Builder Demo | External system | Hosted outside the repository | A live demo linked from its case study |
| Project Repositories and Profiles | External system | Web pages | Linked from the content |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Site owner | GitHub Source | Pushes branches | Git over HTTPS |
| GitHub Source | Vercel | Triggers a build of each branch | Vercel Git integration (ADR-0011, proposed) |
| Visitor | Vercel | Views the site | HTTPS |
| Vercel | AboutMe Portfolio Site | Serves the static output | `npm run build` |
| Visitor | GitHub Pages | Views the old site | HTTPS |
| GitHub Source | GitHub Pages | Publishes `main` until the merge | GitHub Pages |
| Visitor | Email Client | Opens a new message to the owner | `mailto:` link |
| Visitor | AI Resume Builder Demo | Opens the demo | HTTPS link |
| Visitor | Project Repositories and Profiles | Opens project and profile pages | HTTPS links |

The site reads one environment variable at build time, `SITE_URL`, which sets its address. It calls
no API at run time. Google Fonts is no longer used: the fonts are bundled into the build.

**Planned, not in the diagram above:** the Swarm Rebuild runs in the visitor's browser as a lazy
script (slice 4c). It loads from the same site as the pages.

**Evidence:** `astro.config.mjs`, `src/content/projects/*.mdx`, `src/components/Contact.astro`, `src/layouts/Base.astro`, `docs/PLAN.md` §2.5, §8, `docs/04-adr/0011-host-on-vercel-with-preview-deploys.md`
