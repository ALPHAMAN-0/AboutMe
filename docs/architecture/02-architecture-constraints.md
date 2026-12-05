# 2. Architecture constraints

## Technical constraints

| Constraint | Source |
|------------|--------|
| Plain HTML5, CSS3 and vanilla JavaScript modules. No framework. | `README.md`, `ARCHITECTURE.md` |
| No build step and no package manifest. Nothing is installed to run the site. | `README.md`, `CLAUDE.md` |
| Served as static files. The site has no server-side code. | `README.md` |
| The case-study generator needs Python 3 (the run command is `python3`). | `scripts/build_case_pages.py`, `README.md` |
| ES modules are loaded by the browser, so the site must be served over HTTP to run locally. | `README.md`, `assets/system.js` |
| Fonts come from Google Fonts. The pages need that network request to show the intended type. | `index.html`, `scripts/build_case_pages.py` |
| Each page declares `lang="en"`. | `index.html`, `scripts/build_case_pages.py` |

## Organisational constraints

| Constraint | Source |
|------------|--------|
| Facts on the site come from the CV and the real repositories. | `CLAUDE.md` |
| The main call to action is an email link (`mailto:`) on every page. | `CLAUDE.md`, `README.md` |
| The repository is public. Everything committed is visible. | `README.md` (inferred from the public Pages deploy) |

## Conventions

- The five case-study pages are generated. Edit `scripts/build_case_pages.py`, not the HTML
  (`CLAUDE.md`, `README.md`).
- Kit files in `assets/` are not edited for one page. Page-only CSS goes in the page's inline
  `<style>` block (`CLAUDE.md`).
- Every section is one or two screens tall (`CLAUDE.md`, `ARCHITECTURE.md`).
- Case pages are flat files at the repository root, named after the project (`ARCHITECTURE.md`).

See [ADR-0002](../adr/0002-plain-static-site-without-build-step.md) and
[ADR-0005](../adr/0005-shared-design-kit-in-assets.md) for the reasons behind the first two rules.
