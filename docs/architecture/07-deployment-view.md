# 7. Deployment view

## Build

Not applicable: there is no build step for the site (see [ADR-0002](../adr/0002-plain-static-site-without-build-step.md)).
The one generator is run by hand when a case-study page changes:

```bash
python3 scripts/build_case_pages.py            # all five case pages
python3 scripts/build_case_pages.py pos.html   # one page
```

The generator writes HTML files at the repository root, so the generated files must be committed
with the script change.

## Run locally

From the repository root, serve the folder over HTTP so that the modules load:

```bash
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765` in a browser. This command is from `README.md`.

## Publish

GitHub Pages serves the repository root. The repository has no GitHub workflow file, so the
publish step is not in the repository. (inferred) Pages is set to publish `main` from the root. The
README says the site is live on GitHub Pages.

```mermaid
flowchart LR
  editor["Owner edits files locally"]
  commit["Commit to main"]
  pages["GitHub Pages build from the repository root"]
  live["Live static site"]

  editor -->|"git commit and push"| commit
  commit -->|"Pages publishes"| pages
  pages --> live
```

## Environment variables and configuration

Not applicable: the site reads no environment variables and has no configuration files. The only
configuration is the metadata inside each HTML file and the `PAGES` dictionary in the generator.

## Containers and infrastructure

Not applicable: there is no Dockerfile, no compose file, no Kubernetes manifest and no CI pipeline
in the repository.

## Hosts and third-party services

| Service | Used for | Where it is referenced |
|---------|----------|------------------------|
| GitHub Pages | Hosting | `README.md` |
| Google Fonts | Fonts | `index.html`, `scripts/build_case_pages.py` |
| External AI résumé builder demo | Live demo link | `ai-dev.html` |
