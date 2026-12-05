# C4 Deployment: where the site runs

This supplementary diagram shows where the files are published and how a visitor and the owner reach
them. The site runs only as static files, so the deployment nodes are the owner's machine, the
GitHub repository, GitHub Pages and the visitor's browser.

```mermaid
flowchart TB
    subgraph ownerNode ["Owner machine [Deployment node: developer computer]"]
        genI["<b>Case Page Generator</b><br/>[Container: Python 3 script]"]
    end
    subgraph ghNode ["GitHub [Deployment node: git hosting]"]
        repoI[("<b>Repository root</b><br/>[Container: static files on main]")]
    end
    subgraph pagesNode ["GitHub Pages [Deployment node: static hosting]"]
        siteI["<b>Site Pages and Design Kit</b><br/>[Container: static HTML, CSS and JavaScript]"]
    end
    subgraph browserNode ["Visitor browser [Deployment node: web browser]"]
        browserI["<b>Web Browser</b><br/>[Container: runs pages and modules]"]
    end

    genI -->|"Writes case-study HTML, then commits using<br/>[git push over HTTPS]"| repoI
    repoI -->|"Is published from main using<br/>[GitHub Pages]"| siteI
    siteI -->|"Delivered to the browser using<br/>[HTTPS]"| browserI

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    class genI,repoI,siteI,browserI c4container
    style ownerNode fill:none,stroke:#444444
    style ghNode fill:none,stroke:#444444
    style pagesNode fill:none,stroke:#444444
    style browserNode fill:none,stroke:#444444
```

Local run: the owner serves the repository root with `python3 -m http.server 8765` and opens the
page in the same browser. Production hosting details are inferred from the README and the Pages
setting, which is not in the repository.

**Evidence:** `README.md`, `CLAUDE.md`, `scripts/build_case_pages.py`, `git ls-files` (no workflow or hosting configuration)
