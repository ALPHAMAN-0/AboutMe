# C4 Deployment: where the site runs

This supplementary diagram shows where the site is built and published, and how a visitor and the
owner reach it. It describes slice 4a and the plan (ADR-0011, proposed). The site is only static files,
so the nodes are the owner's machine, GitHub, Vercel, GitHub Pages (the old site) and the visitor's
browser.

```mermaid
flowchart TB
    subgraph ownerNode ["Owner machine [Deployment node: developer computer, Node 22.24.0]"]
        devI["<b>Astro Project</b><br/>[Container: npm run dev, build, check, test]"]
    end
    subgraph ghNode ["GitHub [Deployment node: git hosting]"]
        repoI[("<b>Repository</b><br/>[Container: branches, including feat/swarm-rebuild and main]")]
    end
    subgraph vercelNode ["Vercel [Deployment node: build and static hosting]"]
        buildI["<b>Build</b><br/>[Container: npm run build, output dist/]"]
        previewI["<b>Preview deploys</b><br/>[Container: one URL per branch]"]
        prodI["<b>Production</b><br/>[Container: main, skipped until the merge]"]
    end
    subgraph pagesNode ["GitHub Pages [Deployment node: static hosting]"]
        oldI["<b>Old site</b><br/>[Container: static files from main, until the merge]"]
    end
    subgraph browserNode ["Visitor browser [Deployment node: web browser]"]
        browserI["<b>Web Browser</b><br/>[Container: renders pages; runs the director later (planned)]"]
    end

    devI -->|"Pushes branches using<br/>[git push over HTTPS]"| repoI
    repoI -->|"Triggers a build of each branch using<br/>[Vercel Git integration]"| buildI
    buildI -->|"Publishes each branch to<br/>[Vercel]"| previewI
    buildI -.->|"Publishes main after the merge to<br/>[Vercel]"| prodI
    repoI -->|"Is published from main until the cut-over using<br/>[GitHub Pages]"| oldI
    previewI -->|"Delivered to the browser using<br/>[HTTPS]"| browserI
    prodI -.->|"Delivered to the browser using<br/>[HTTPS]"| browserI
    oldI -->|"Delivered to the browser using<br/>[HTTPS]"| browserI

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4planned fill:#438dd5,stroke:#2e6295,color:#ffffff,stroke-dasharray:5 5
    class devI,repoI,buildI,previewI,oldI,browserI c4container
    class prodI c4planned
    style ownerNode fill:none,stroke:#444444
    style ghNode fill:none,stroke:#444444
    style vercelNode fill:none,stroke:#444444
    style pagesNode fill:none,stroke:#444444
    style browserNode fill:none,stroke:#444444
```

## Notes

- **Local run:** `npm run dev`, or `npm run build` then `node scripts/serve-dist.mjs`. The e2e run
  (`npm run e2e`) does the same build and serve for Playwright.
- **Preview:** every pushed branch gets a Vercel URL. The first preview log confirms the Node version
  (SR-R-11). Preview access (public or login only) is open (PLAN Q7).
- **Production:** the address is `https://aboutme-alphaman-0.vercel.app` until the owner chooses a domain
  (PLAN Q6). Production builds are skipped until the merge (PLAN §2.5). The merge also needs
  redirect stubs or Pages turned off, so the old CV link keeps working (PLAN §8, SR-R-10).
- **Not in the repository:** the Vercel project settings (build command, output, Node version,
  ignored-build-step rule) and the GitHub Pages source setting. They are not checked here.
- **Not yet built:** a GitHub Actions check workflow (PLAN Q3).

**Evidence:** `package.json`, `.nvmrc`, `astro.config.mjs`, `scripts/serve-dist.mjs`, `playwright.config.ts`, `docs/PLAN.md` §2, §8, Q6, Q7, `docs/04-adr/0011-host-on-vercel-with-preview-deploys.md`, `git ls-files` (no workflow or Vercel configuration)
