---
status: accepted
date: 2025-12-05
decision-makers: project maintainers
---

# Publish the repository root with GitHub Pages

## Context and Problem Statement

The site must be reachable at a public address with no server to run. The README says the site
is live on GitHub Pages and that any static host works. Which folder should be published, and
where?

## Decision Drivers

* No server or deploy pipeline to maintain
* Paths in the HTML stay simple
* No extra account

## Considered Options

* Publish the repository root from the `main` branch with GitHub Pages
* Publish from a `docs/` folder or a separate `gh-pages` branch
* Another static host (for example Netlify or Vercel)

## Decision Outcome

Chosen option: "Publish the repository root from the `main` branch with GitHub Pages", because a
push to `main` is the whole deploy, no other account is needed, and every link in the site is
already relative to the root.

### Consequences

* Good, because a push to `main` is the deploy. There is no pipeline to maintain.
* Good, because `index.html` at the root is the home page, and each case-study file is served at
  its own path.
* Bad, because every committed file in the root is public, including the root notes and the
  `docs/` folder.
* Bad, because the site has no tests before deploy, so a broken link reaches the live site.

### Confirmation

The repository has no workflow file and no `_config.yml`, and `index.html` sits at the root
(`git ls-files`). The Pages source setting is not in the repository, so the exact setting cannot
be confirmed from the code (inferred).

## Pros and Cons of the Options

### Publish from a `docs/` folder or a `gh-pages` branch

* Good, because the site files stay apart from the rest of the repository (inferred).
* Bad, because every path would change, and each relative link and image path would need updating
  (inferred).

### Another static host

* Good, because it has more deploy options and preview builds (inferred).
* Bad, because it needs another account and another setting to keep (inferred).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `README.md`,
`index.html` (first committed on 2025-12-05), `git ls-files` (no workflow or Jekyll
configuration file). The original reasoning was not recorded; points marked (inferred) are
reconstructed. Published Markdown notes at the root are listed as a risk in
[arc42 section 11](../02-arc42/11-risks-and-technical-debt.md).
