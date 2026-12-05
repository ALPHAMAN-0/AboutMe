# 3. Context and scope

The site sits between its visitors and the external services it links or loads. The owner changes
it through the repository, and GitHub Pages publishes it.

## Business context

| Partner or user | What they exchange with the system |
|-----------------|------------------------------------|
| Visitor (recruiter, client, peer) | Reads the pages, downloads the CV, opens a project or profile link, starts an email |
| Site owner | Edits the pages and the generator, then publishes by pushing to `main` (inferred) |
| Client of a case study | Not a user of this repository. Their tools are described, not hosted here. |

## Technical context

| Neighbour | Interface | Protocol / format | Purpose |
|-----------|-----------|-------------------|---------|
| Web browser | Requests pages and assets | HTTPS, HTML, CSS, ES modules | Renders the HTML and runs the modules |
| GitHub Pages | Serves the repository root | HTTPS | Publishes the site |
| Google Fonts | Serves stylesheet and font files | HTTPS | Display and text typefaces |
| Mail app | Opened by the contact link | `mailto:` link | The contact action |
| AI Resume Builder Demo | Opened by a link on the AI tools page | HTTPS link | A live app, hosted outside this repository |
| Project repositories and profile sites | Opened by links on the pages and in the footer | HTTPS links | Repository pages for the projects shown; profiles, not integrations |
| GitHub (source) | Receives pushes from the owner | Git over HTTPS | Stores the repository that GitHub Pages publishes |

The site reads no environment variables and holds no endpoint addresses. The only endpoint
mechanism in the code is the `data-endpoint` attribute of the form code in `assets/system.js`,
and no page sets it.

Diagram: [C4 Level 1: System Context](../03-c4-model/01-system-context.md).

## Scope

In scope: the pages, the design kit, the case-study generator, the media files, and the CV and
certificate PDFs.

Out of scope: the case-study projects themselves (for example the pharmacy POS and the bots).
Their code lives in other repositories or private systems. The repository only describes them.
The AI Resume Builder Demo and the profile sites are outside the system too.

**Evidence:** `index.html`, `ai-dev.html`, `scripts/build_case_pages.py`, `assets/system.js`, `README.md`
