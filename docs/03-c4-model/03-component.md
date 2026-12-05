# C4 Level 3: Component, the Design Kit

This diagram zooms into the Design Kit container. The Site Pages container is small (hand-written
and generated HTML, no internal modules of its own), so it has no component diagram. The Case Page
Generator is one script, so it has no component diagram either.

## Design Kit

```mermaid
flowchart TB
    pagesC["<b>Site Pages</b><br/>[Container: HTML5]"]
    subgraph kitBoundary ["Design Kit [Container: CSS and ES modules]"]
        systemKit["<b>System Kit</b><br/>[Component: CSS and JavaScript]<br/>Tokens, grid, nav menu, phone sheet, forms"]
        layoutKit["<b>Layout Kit</b><br/>[Component: CSS and JavaScript]<br/>Split and statement hero layouts"]
        uiKit["<b>UI Kit</b><br/>[Component: CSS and JavaScript]<br/>Cards, panels, live code excerpts"]
        motionKit["<b>Motion Kit</b><br/>[Component: CSS and JavaScript]<br/>Hover, press, focus and the hero entrance"]
        momentsLoader["<b>Moments Loader</b><br/>[Component: JavaScript]<br/>Loads the page's declared moments"]
        momentModules["<b>Moment Modules</b><br/>[Component: JavaScript and CSS]<br/>Statement highlight, photo develop, pinned chapters"]
        backgroundsKit["<b>Backgrounds Kit</b><br/>[Component: CSS and JavaScript]<br/>Ground colours and textures"]
        iconSet["<b>Icon Set</b><br/>[Component: SVG and CSS]<br/>Tool logos and the icon style sheet"]
    end

    pagesC -->|"Loads on every page<br/>[ES module]"| systemKit
    pagesC -->|"Loads on hub and case-study pages<br/>[script]"| backgroundsKit
    pagesC -->|"Loads on hub and case-study pages<br/>[ES module]"| layoutKit
    pagesC -->|"Loads on every page<br/>[ES module]"| motionKit
    systemKit -->|"Loads when a page has UI fragments<br/>[dynamic import]"| uiKit
    systemKit -->|"Loads when a page has a data-moment<br/>[dynamic import]"| momentsLoader
    layoutKit -->|"Uses fragment loader<br/>[ES module import]"| uiKit
    momentsLoader -->|"Imports each declared moment<br/>[dynamic import]"| momentModules
    uiKit -->|"Draws icons from<br/>[file reference]"| iconSet

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    class pagesC c4container
    class systemKit,layoutKit,uiKit,motionKit,momentsLoader,momentModules,backgroundsKit,iconSet c4component
    style kitBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

## Elements

| Element | Type | Technology | Source path | Responsibility |
|---------|------|------------|-------------|----------------|
| System Kit | Component | CSS, JavaScript | `assets/system.css`, `assets/system.js` | Tokens, grid, one-screen sections, nav menu and phone sheet, buttons, rows, footer, forms |
| Layout Kit | Component | CSS, JavaScript | `assets/layout/layout.css`, `assets/layout/layout.js` | Split and statement hero layouts |
| UI Kit | Component | CSS, JavaScript | `assets/ui/cards.css`, `assets/ui/base.css`, `assets/ui/ui.js`, `assets/ui/code/` | Cards, panels, live code excerpts, `data-ui` fragment loader |
| Motion Kit | Component | CSS, JavaScript | `assets/motion/motion.css`, `assets/motion/motion.js` | Hover, press and focus states, hero entrance |
| Moments Loader | Component | JavaScript | `assets/moments/moments.js`, `assets/moments/lib.js`, `assets/moments/index.json` | Loads the one or two moments a page declares |
| Moment Modules | Component | JavaScript, CSS | `assets/moments/word-highlight/`, `assets/moments/picture-develops/`, `assets/moments/pinned-chapters/` | The three moments that exist in the repository |
| Backgrounds Kit | Component | CSS, JavaScript | `assets/backgrounds/backgrounds.css`, `assets/backgrounds/backgrounds.js` | Ground colours and textures |
| Icon Set | Component | SVG, CSS | `assets/icons/`, `assets/icons/icon.css` | Tool logos and icon styles |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Site Pages | System Kit | Loads on every page | ES module |
| Site Pages | Backgrounds Kit | Loads on the hub and case-study pages (not `wpdev.html`) | Classic script |
| Site Pages | Layout Kit | Loads on the hub and case-study pages (not `wpdev.html`) | ES module |
| Site Pages | Motion Kit | Loads on every page | ES module |
| System Kit | UI Kit | Loads when a page has UI fragments | Dynamic import |
| System Kit | Moments Loader | Loads when a page has a `data-moment` element | Dynamic import |
| Layout Kit | UI Kit | Uses the fragment loader | ES module import |
| Moments Loader | Moment Modules | Imports each declared moment's module and style sheet | Dynamic import |
| UI Kit | Icon Set | Uses the tool logos | File reference |

Notes: `assets/system.js` also contains an import of an effects module under `assets/effects/`,
which is not in the repository. It is not reached today (see [risk R-01](../02-arc42/11-risks-and-technical-debt.md)).
The Moment Modules are loaded only for the moments that a page declares. Pages that declare a
moment today: `index.html`, `ai-dev.html`, `automation.html`, `ecommerce.html`, `pos.html`, `websites.html`.

**Evidence:** `assets/system.js`, `assets/layout/layout.js`, `assets/moments/moments.js`, `assets/ui/ui.js`, `assets/motion/motion.js`
