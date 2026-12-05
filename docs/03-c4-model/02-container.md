# C4 Level 2: Container, the AboutMe Portfolio Site

This diagram zooms into the site. It shows the four containers that make up the repository, and how
they relate to the visitor, the owner and the external systems. It is for technical readers.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]"])
    owner(["<b>Site owner</b><br/>[Person]"])
    subgraph boundary ["AboutMe Portfolio Site [Software System]"]
        pagesC["<b>Site Pages</b><br/>[Container: HTML5]<br/>Hub, five case studies and the scroll experiment"]
        kit["<b>Design Kit</b><br/>[Container: CSS and ES modules]<br/>Tokens, layout, motion, moments, icons"]
        media[("<b>Media and Documents</b><br/>[Container: static files]<br/>Images, frames, CV and certificates")]
        gen["<b>Case Page Generator</b><br/>[Container: Python 3 script]<br/>Writes the five case-study pages from PAGES"]
    end
    pages["<b>GitHub Pages</b><br/>[External System]<br/>Serves the repository root"]
    fonts["<b>Google Fonts</b><br/>[External System]<br/>Serves the typefaces"]
    mail["<b>Email Client</b><br/>[External System]"]
    demo["<b>AI Resume Builder Demo</b><br/>[External System]"]
    repos["<b>Project Repositories and Profiles</b><br/>[External System]"]

    visitor -->|"Views pages using<br/>[HTTPS]"| pagesC
    pages -->|"Serves files from the repository root using<br/>[HTTPS]"| pagesC
    pagesC -->|"Loads the kit using<br/>[HTTPS, ES modules]"| kit
    pagesC -->|"Shows images, frames and PDFs from<br/>[HTTPS]"| media
    gen -->|"Writes the five case-study HTML files using<br/>[file write]"| pagesC
    owner -->|"Runs with python3 to rebuild pages using<br/>[CLI]"| gen
    pagesC -->|"Loads typefaces using<br/>[HTTPS]"| fonts
    visitor -->|"Opens a message using<br/>[mailto]"| mail
    visitor -->|"Opens the live demo using<br/>[HTTPS link]"| demo
    visitor -->|"Opens repository and profile links using<br/>[HTTPS links]"| repos

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,owner c4person
    class pagesC,kit,gen c4container
    class media c4container
    class pages,fonts,mail,demo,repos c4external
    style boundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Site Pages | Container | HTML5, inline CSS and JavaScript | The hub `index.html`, the five case-study pages and `wpdev.html` |
| Design Kit | Container | CSS3 and ES modules | Shared tokens, layout, motion, moments, backgrounds and icons in `assets/` |
| Media and Documents | Container (data store) | Static image, PNG and PDF files | Screenshots, the 52-frame sequence, certificates and the CV |
| Case Page Generator | Container | Python 3 (`scripts/build_case_pages.py`) | Builds the five case-study pages from one template |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor | Site Pages | Views the pages | HTTPS |
| GitHub Pages | Site Pages | Serves files from the repository root | HTTPS |
| Site Pages | Design Kit | Loads CSS and ES modules | HTTPS |
| Site Pages | Media and Documents | Shows images and frames, and links PDFs | HTTPS |
| Case Page Generator | Site Pages | Writes the five case-study HTML files | File write |
| Site owner | Case Page Generator | Rebuilds all or one case-study page | Command line (`python3`) |
| Site Pages | Google Fonts | Loads the typefaces | HTTPS |
| Visitor | Email Client | Opens a new message to the owner | `mailto:` link |
| Visitor | AI Resume Builder Demo | Opens the live demo | HTTPS link |
| Visitor | Project Repositories and Profiles | Opens project and profile pages | HTTPS links |

The component view of the Design Kit is in [03-component.md](03-component.md). The Case Page
Generator has one script and no internal parts, so it has no component diagram.

**Evidence:** `index.html`, `wpdev.html`, `pos.html`, `scripts/build_case_pages.py`, `assets/system.js`, `Animation/`, `CLAUDE.md`
