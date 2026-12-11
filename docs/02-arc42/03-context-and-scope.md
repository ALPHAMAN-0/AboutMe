# 3. Context and scope

The site sits between its visitors and the external services it links to or is hosted by. The owner
changes it through the repository. Vercel builds each branch and serves the preview and production
sites. Until the merge, GitHub Pages serves the old site from `main`.

## Business context

| Partner or user | What they exchange with the system |
|-----------------|------------------------------------|
| Visitor (recruiter, client, peer) | Reads the pages, downloads the CV, opens a project or profile link, starts an email |
| Site owner | Edits the content and the code on the branch, reviews the preview, merges (inferred from `docs/PLAN.md` §8) |
| Client of a case study | Not a user of this repository. Their tools are described, not hosted here. |

## Technical context

| Neighbour | Interface | Protocol / format | Purpose |
|-----------|-----------|-------------------|---------|
| Web browser | Requests pages and assets | HTTPS, HTML, CSS, images, fonts | Renders the pages. From slice 4c, also runs the lazy director chunk (planned) |
| Vercel | Builds each branch with `npm run build` and serves `dist/` | HTTPS, Git integration (ADR-0011, proposed) | Hosts the preview per branch and, after the merge, production |
| GitHub (source) | Receives pushes from the owner and notifies Vercel | Git over HTTPS | Stores the repository and its branches |
| GitHub Pages | Serves the old site from the repository root of `main` | HTTPS | Serves the old site until the cut-over (PLAN §8) |
| Mail app | Opened by the contact link | `mailto:` link | The contact action (ADR-0006) |
| AI résumé builder demo | Opened by a link in its case study | HTTPS link | A live app, hosted outside this repository |
| Project repositories and profile sites | Opened by links in the content | HTTPS links | Repository pages for the projects shown, and profiles. Links only, not integrations. |

The site reads one environment variable at build time: `SITE_URL`, which sets the site address in
`astro.config.mjs`. The default is the `*.vercel.app` address. The site holds no other endpoint
address, and it calls no API at run time.

Diagrams: [C4 Level 1: System Context](../03-c4-model/01-system-context.md).

## Scope

In scope for slice 4a: the Astro project (pages, components, layouts, styles, content, the public
files and the scripts), the tests, the configuration and the docs listed in the RTM.

Planned, not yet in scope: the director (slices 4b to 4c), the intro and triggers (4d), reduced
motion and mobile (4e), developer tools (4f), live presence (4g, off by ADR-0013) and the cut-over (6).

Out of scope: the projects themselves (for example the pharmacy POS and the bots). Their code lives in
other repositories or private systems. This repository only describes them. The AI résumé builder demo
and the profile sites are outside the system too.

**Evidence:** `astro.config.mjs`, `src/content/profile.json`, `src/content/projects/*.mdx`, `src/components/Contact.astro`, `docs/PLAN.md`, `docs/API-NOTES.md`
