# 2. Architecture constraints

The constraints below come from the code and the README. Each one limits how the site can change.

## Technical constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| Plain HTML5, CSS3 and vanilla JavaScript modules. No framework. | `README.md`, `ARCHITECTURE.md`, [ADR-0002](../04-adr/0002-plain-static-site-without-build-step.md) |
| No build step and no package manifest. Nothing is installed to run the site. | `README.md`, `CLAUDE.md`, `git ls-files` (no `package.json`) |
| Served as static files. The site has no server-side code. | `README.md`, [ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md) |
| The case-study generator needs Python 3 (run with `python3`). | `scripts/build_case_pages.py` (header and usage lines) |
| ES modules are loaded by the browser, so the site must be served over HTTP to run locally. | `README.md`, `assets/system.js` (`import` and `import()` calls) |
| Fonts come from Google Fonts. The pages need that network request to show the intended type. | `index.html`, `scripts/build_case_pages.py` (`fonts.googleapis.com` links) |
| Each page declares `lang="en"`. | `index.html`, `scripts/build_case_pages.py` |

## Organisational constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| Facts on the site come from the CV and the real repositories. | `CLAUDE.md` |
| The main call to action is an email link (`mailto:`) on every page. | `CLAUDE.md`, [ADR-0006](../04-adr/0006-contact-by-mailto-link.md) |
| The repository is public. Everything committed is visible. | `README.md`, [ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md) |

## Conventions

- The five case-study pages are generated. Edit `scripts/build_case_pages.py`, not the HTML
  (`CLAUDE.md`, `README.md`).
- Kit files in `assets/` are not edited for one page. Page-only CSS goes in the page's inline
  `<style>` block (`CLAUDE.md`).
- Every section is one or two screens tall (`CLAUDE.md`, `ARCHITECTURE.md`).
- Case-study pages are flat files at the repository root, named after the project (`ARCHITECTURE.md`).
- Images that are not used by the site are not part of the design. The folder `images/pos/` holds
  a different demo POS and must not be used for the pharmacy case study (`CLAUDE.md`).

**Evidence:** `README.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `index.html`, `scripts/build_case_pages.py`, `assets/system.js`
