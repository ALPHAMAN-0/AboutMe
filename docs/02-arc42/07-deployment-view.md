# 7. Deployment view

The site is published as static files. Nothing runs on a server.

## Infrastructure

GitHub Pages serves the repository root. The repository has no workflow file, so no pipeline in
the repository builds or deploys the site. The Pages source setting is not in the repository, so
the exact setting is not visible here (inferred: `main` branch, root folder). The diagram is in
[C4 deployment](../03-c4-model/05-deployment.md).

## Environments

| Environment | How it is reached |
|-------------|-------------------|
| Local | Serve the repository root over HTTP, then open the address the server prints |
| Production | The GitHub Pages address for the repository (not written here) |

No preview or staging environment is visible in the repository.

## Build and run

Not applicable for the site: there is no build step ([ADR-0002](../04-adr/0002-plain-static-site-without-build-step.md)).
The generator is run by hand when a case-study page changes:

```bash
python3 scripts/build_case_pages.py            # all five case pages
python3 scripts/build_case_pages.py pos.html   # one page
```

The generator writes HTML files at the repository root, so the generated files are committed with
the script change.

To run the site locally, serve the repository root over HTTP so that the modules load:

```bash
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765` in a browser. These commands come from `README.md`.

## Publish

Pushing to `main` publishes the site through GitHub Pages. No workflow file is in the repository
(inferred from `git ls-files`).

## Configuration

| Environment variable | Purpose | Required |
|----------------------|---------|----------|
| None | The site reads no environment variables | Not applicable |

The only configuration is the metadata inside each HTML file and the `PAGES` dictionary in the
generator.

## Containers and infrastructure

Not applicable: there is no Dockerfile, no compose file, no Kubernetes manifest and no CI pipeline
in the repository.

## Hosts and third-party services

| Service | Used for | Where it is referenced |
|---------|----------|------------------------|
| GitHub Pages | Hosting | `README.md` |
| Google Fonts | Fonts | `index.html`, `scripts/build_case_pages.py` |
| AI Resume Builder Demo | Live demo link (outside the repository) | `ai-dev.html` |

**Evidence:** `README.md`, `scripts/build_case_pages.py`, `index.html`, `ai-dev.html`, `git ls-files`
