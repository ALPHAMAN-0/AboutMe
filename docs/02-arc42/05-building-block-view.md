# 5. Building block view

The site has four building blocks: the Site Pages, the Design Kit, the Media and Documents folders,
and the Case Page Generator. The C4 diagrams in [section 03-c4-model](../03-c4-model/README.md)
show the same blocks by zoom level.

## Level 1: whole system

Detail: [C4 Level 2: Container](../03-c4-model/02-container.md).

| Building block | Responsibility | Source path |
|----------------|----------------|-------------|
| Site Pages | Hub, five case-study pages and the scroll experiment, each with its own inline page CSS | `index.html`, `pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html`, `wpdev.html` |
| Design Kit | Tokens, grid, navigation, cards, layout, motion, moments, backgrounds and icons, loaded by every page | `assets/` |
| Motion Layer | The site's own motion over the kit: page transitions, scroll progress, reveals, spotlight, hero pointer effects, magnetic buttons, footer name (ADR-0007) | `fx/fx.css`, `fx/fx.js` |
| Media and Documents | Portraits, screenshots, the 52-frame sequence, certificates and the CV | `images/`, `parmacyShop/`, `MegaBazar/`, `Animation/`, `Certificates/`, `*-CV.pdf` |
| Case Page Generator | Holds the shared head, navigation, footer and page bodies, and writes the five case-study pages | `scripts/build_case_pages.py` |
| Repository notes | Markdown notes at the root about the site and its parts | `README.md`, `ARCHITECTURE.md`, `CLAUDE.md` and other root `.md` files |

## Level 2: inside the Design Kit

Detail: [C4 Level 3: Component](../03-c4-model/03-component.md).

| Building block | Responsibility | Source path |
|----------------|----------------|-------------|
| System kit | Tokens, grid, one-screen sections, nav menu and phone sheet, buttons, rows, footer; page behaviour such as tabs, forms and the action bar | `assets/system.css`, `assets/system.js` |
| Layout kit | Split and statement hero layouts | `assets/layout/layout.css`, `assets/layout/layout.js` |
| UI kit | Cards, panels and live code excerpts; a loader for `data-ui` fragments | `assets/ui/cards.css`, `assets/ui/base.css`, `assets/ui/ui.js`, `assets/ui/code/` |
| Motion kit | Hover, press and focus, and the hero entrance | `assets/motion/motion.css`, `assets/motion/motion.js` |
| Moments loader | Finds the page's `data-moment` elements and loads their modules | `assets/moments/moments.js`, `assets/moments/lib.js`, `assets/moments/index.json` |
| Moment modules | Statement highlight, photo develop, pinned chapters | `assets/moments/word-highlight/`, `assets/moments/picture-develops/`, `assets/moments/pinned-chapters/` |
| Backgrounds kit | Ground colours and textures | `assets/backgrounds/backgrounds.css`, `assets/backgrounds/backgrounds.js` |
| Icon set | Tool logos and the icon style sheet | `assets/icons/`, `assets/icons/icon.css` |

Notes:

- `assets/moments/index.json` declares 18 moments. Three moment folders exist in the repository,
  and five entries are marked as retired. See [section 11](11-risks-and-technical-debt.md) (R-02).
- `assets/system.js` can also import an effects module (`effects/fx.js`) relative to `assets/`.
  That folder does not exist in the repository, and no page sets `data-fx`, so the import is not
  reached today (see R-01). The site's own motion layer lives in `fx/` instead and uses
  `data-fx-mode` and `data-fx-*` names, never `data-fx`, so it does not trigger that import.

## Important interfaces

- Pages load `assets/system.js` as a module on every page, and `assets/backgrounds/backgrounds.js`
  as a classic script. `assets/system.js` loads `assets/ui/ui.js` when a page has UI fragments, and
  `assets/moments/moments.js` when a page has a `[data-moment]` element.
- `assets/layout/layout.js` imports `assets/ui/ui.js`.
- `assets/moments/moments.js` imports `lib.js`, then each declared moment's `moment.js` and `moment.css`.
- The generator writes the case-study HTML files at the repository root. No other module shares
  its output.

**Evidence:** `index.html`, `scripts/build_case_pages.py`, `assets/system.js`, `assets/layout/layout.js`, `assets/moments/moments.js`, `assets/moments/index.json`
