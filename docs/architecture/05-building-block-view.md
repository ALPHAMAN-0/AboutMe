# 5. Building block view

## Level 1: whole system

```mermaid
flowchart TD
  hub["Hub page index.html"]
  cases["Case-study pages x5"]
  wp["Scroll experiment wpdev.html"]
  gen["Generator scripts/build_case_pages.py"]
  kit["Design kit assets/"]
  media["Media images, screenshots, Animation frames"]
  docs["Documents CV and certificate PDFs"]

  gen -->|"writes"| cases
  hub -->|"loads"| kit
  cases -->|"loads"| kit
  wp -->|"loads"| kit
  hub -->|"shows"| media
  cases -->|"shows"| media
  wp -->|"draws frames from"| media
  hub -->|"links"| docs
  cases -->|"links"| docs
```

| Block | Responsibility | Source path |
|-------|----------------|-------------|
| Hub page | Hero, sections, repositories, about and contact, with its own inline page CSS | `index.html` |
| Case-study pages | Five project pages: POS, bots, storefront, AI tools, business tools | `pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`, `websites.html` |
| Scroll experiment | Draws 52 frames to a canvas as the page scrolls, with its own inline script | `wpdev.html` |
| Generator | Holds the shared head, navigation, footer and page bodies; writes the five case pages | `scripts/build_case_pages.py` |
| Design kit | Tokens, grid, navigation, cards, layout, motion, moments, backgrounds, icons | `assets/` |
| Media | Portraits, screenshots, the 52-frame sequence, certificates and CV | `images/`, `parmacyShop/`, `MegaBazar/`, `Animation/`, `Certificates/`, `Siam-Hossain-CV.pdf` |
| Repository notes | Markdown notes at the root about the site and its parts | `README.md`, `ARCHITECTURE.md`, `CLAUDE.md` and other root `.md` files |

## Level 2: design kit

```mermaid
flowchart LR
  system["System system.css and system.js"]
  layout["Layout layout.css and layout.js"]
  ui["UI cards.css base.css and ui.js"]
  motion["Motion motion.css and motion.js"]
  moments["Moments moments.js and lib.js"]
  backgrounds["Backgrounds backgrounds.css and backgrounds.js"]
  icons["Icons icon.css and SVG logos"]

  system -->|"loads on demand"| ui
  system -->|"loads when a page has data-moment"| moments
  layout -->|"hero layouts"| system
  motion -->|"hover press and entrance"| system
```

| Block | Responsibility | Source path |
|-------|----------------|-------------|
| System | Tokens, grid, one-screen sections, nav menu and phone sheet, buttons, rows, footer; page behaviour such as tabs, forms and the action bar | `assets/system.css`, `assets/system.js` |
| Layout | Split and statement hero layouts | `assets/layout/layout.css`, `assets/layout/layout.js` |
| UI | Cards, panels and live code excerpts; a loader for `data-ui` fragments | `assets/ui/cards.css`, `assets/ui/base.css`, `assets/ui/ui.js`, `assets/ui/code/` |
| Motion | Hover, press and focus, and the hero entrance | `assets/motion/motion.css`, `assets/motion/motion.js` |
| Moments | Loader for the page's one or two moments | `assets/moments/moments.js`, `assets/moments/lib.js` |
| Moment modules | Statement highlight, photo develop, pinned chapters | `assets/moments/word-highlight/`, `assets/moments/picture-develops/`, `assets/moments/pinned-chapters/` |
| Backgrounds | Ground colours and textures | `assets/backgrounds/backgrounds.css`, `assets/backgrounds/backgrounds.js` |
| Icons | Tool logos and the icon style sheet | `assets/icons/`, `assets/icons/icon.css` |

Notes:

- `assets/moments/index.json` is a catalogue that declares 18 moments. Only the three moment folders above
  exist in the repository. See [section 11](11-risks-and-technical-debt.md).
- `assets/system.js` can also import an effects module (fx.js) from a folder under `assets/`. That
  folder does not exist in the repository, and no page sets `data-fx`, so the import is not reached today.
