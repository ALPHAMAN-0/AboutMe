# 3. Context and scope

## Business context

| Partner or user | What they exchange with the system |
|-----------------|------------------------------------|
| Visitor (recruiter, client, peer) | Reads the pages, downloads the CV, opens a project or profile link |
| Site owner | Edits the pages and the generator, then publishes by pushing to `main` (inferred) |
| Client of a case study | Not a user of this repository. Their tools are described, not hosted here. |

## Technical context

| Neighbour | Direction | Purpose |
|-----------|-----------|---------|
| Browser | Requests pages and assets | Renders the HTML, runs the modules |
| GitHub Pages | Serves the repository root | Publishes the site |
| Google Fonts | Serves font files | Display and text typefaces |
| Email client | Opened by the `mailto:` link | Contact action |
| Live AI résumé builder demo | Linked from `ai-dev.html` | An external app, hosted outside this repository |
| Code hosting (GitHub) | Linked from the pages | Repository pages for the projects shown |
| Social and coding profile sites | Linked from the footer | Profiles, not integrations |

```mermaid
flowchart LR
  visitor["Visitor in a browser"]
  pages["GitHub Pages serving the repository root"]
  site["AboutMe static site"]
  fonts["Google Fonts"]
  mail["Email client via mailto"]
  demo["External AI resume builder demo"]
  repos["Project repositories on GitHub"]

  visitor -->|"HTTPS requests"| pages
  pages --> site
  visitor -->|"loads font files"| fonts
  visitor -->|"Email Siam action"| mail
  visitor -->|"opens demo link"| demo
  visitor -->|"opens repository links"| repos
```

## Scope

In scope: the pages, the design kit, the case-study generator, the media files and the CV.

Out of scope: the case-study projects themselves (for example the pharmacy POS and the bots). Their
code lives in other repositories or private systems. The repository only describes them.
