# C4 Level 1: System Context, the AboutMe Portfolio Site

This diagram shows the site as one box, the people who use it and the external systems it depends
on or links to. It is for everyone.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]<br/>Reads the work, downloads the CV, gets in touch"])
    owner(["<b>Site owner</b><br/>[Person]<br/>Edits the pages and publishes them"])
    site["<b>AboutMe Portfolio Site</b><br/>[Software System]<br/>Static pages presenting the owner's work"]
    pages["<b>GitHub Pages</b><br/>[External System]<br/>Serves the repository root over HTTPS"]
    github["<b>GitHub Source</b><br/>[External System]<br/>Stores the repository"]
    fonts["<b>Google Fonts</b><br/>[External System]<br/>Serves the two typefaces"]
    mail["<b>Email Client</b><br/>[External System]<br/>Sends the message the visitor writes"]
    demo["<b>AI Resume Builder Demo</b><br/>[External System]<br/>Live app linked from the AI tools page"]
    repos["<b>Project Repositories and Profiles</b><br/>[External System]<br/>Repository and profile pages"]

    visitor -->|"Views the pages using<br/>[HTTPS]"| pages
    pages -->|"Serves the repository root from<br/>[GitHub Pages]"| site
    site -->|"Loads typefaces using<br/>[HTTPS CSS and font files]"| fonts
    visitor -->|"Opens a new message to the owner using<br/>[mailto link]"| mail
    visitor -->|"Opens the live demo using<br/>[HTTPS link]"| demo
    visitor -->|"Opens project and profile pages using<br/>[HTTPS links]"| repos
    owner -->|"Pushes commits to main using<br/>[Git over HTTPS]"| github
    github -->|"Is published by<br/>[GitHub Pages]"| pages

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,owner c4person
    class site c4system
    class pages,github,fonts,mail,demo,repos c4external
```

The site is the only box the repository builds. The owner publishes it by pushing to `main`.
GitHub Pages serves the files, and the visitor's browser runs them. The owner sees the same
GitHub Pages address that visitors do.

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Visitor | Person | Web browser | Reads the work, downloads the CV and contacts the owner |
| Site owner | Person | Git, a text editor, Python 3 | Maintains the content and the generator |
| AboutMe Portfolio Site | Software system | HTML, CSS, ES modules | Presents the owner's work as static pages |
| GitHub Pages | External system | GitHub hosting | Publishes the repository root |
| GitHub Source | External system | Git hosting | Stores the repository |
| Google Fonts | External system | Web font service | Serves the typefaces |
| Email Client | External system | The visitor's mail app | Sends the message from a `mailto:` link |
| AI Resume Builder Demo | External system | Hosted outside the repository (inferred) | A live demo linked from `ai-dev.html` |
| Project Repositories and Profiles | External system | Web pages | Linked from the pages and footer |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor | GitHub Pages | Views the pages | HTTPS |
| GitHub Pages | AboutMe Portfolio Site | Serves the repository root | GitHub Pages |
| AboutMe Portfolio Site | Google Fonts | Loads the typefaces | HTTPS |
| Visitor | Email Client | Opens a new message to the owner | `mailto:` link |
| Visitor | AI Resume Builder Demo | Opens the demo | HTTPS link |
| Visitor | Project Repositories and Profiles | Opens project and profile pages | HTTPS links |
| Site owner | GitHub Source | Pushes commits to `main` | Git over HTTPS |
| GitHub Source | GitHub Pages | Is published by GitHub Pages | Git |

**Evidence:** `README.md`, `index.html`, `ai-dev.html`, `scripts/build_case_pages.py`, `CLAUDE.md`
