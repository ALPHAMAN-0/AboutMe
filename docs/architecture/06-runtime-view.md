# 6. Runtime view

Four scenarios cover the important runtime paths. The site has no server, so all of them run in the
visitor's browser, except the generator, which runs on the owner's machine.

## Scenario 1: a visitor opens a case-study page

The browser loads the kit, then the page loads its moments only if the page declares one.

```mermaid
sequenceDiagram
  participant Browser
  participant Pages as GitHub Pages
  participant Kit as assets kit
  Browser->>Pages: GET pos.html
  Pages-->>Browser: HTML with inline page CSS
  Browser->>Kit: GET system.css, cards.css, motion.css, layout.css
  Browser->>Kit: GET system.js as a module
  Browser->>Kit: GET motion.js and layout.js as modules
  Note over Browser,Kit: system.js starts moments only when the page has data-moment
  Browser->>Kit: GET moments.js, then the page's moment.js
  Browser->>Pages: GET lazy images as the page loads
```

## Scenario 2: a visitor scrolls the scroll-animation page

`wpdev.html` has its own inline script. It loads 52 frames from `Animation/` and draws the frame that
matches the scroll position to a canvas. It shows the text overlays at set points along the scroll.

```mermaid
sequenceDiagram
  participant Visitor
  participant Page as wpdev.html script
  participant Frames as Animation folder
  Page->>Frames: GET Animation 222_000.png to 222_051.png
  Frames-->>Page: frame images
  Visitor->>Page: scrolls the runway
  Page->>Page: pick frame from scroll position
  Page-->>Visitor: draw frame on canvas
  Page-->>Visitor: show overlay at each beat
```

## Scenario 3: the owner changes a case-study page

The owner edits the `PAGES` entry in the generator, runs it and reviews the regenerated HTML.

```mermaid
sequenceDiagram
  participant Owner
  participant Script as build_case_pages.py
  participant Files as case-study HTML files
  Owner->>Script: edit PAGES entry for one page
  Owner->>Script: run python3 scripts/build_case_pages.py
  Script->>Files: overwrite pos.html and the other case pages
  Owner->>Files: review the diff and commit
```

## Scenario 4: a visitor uses the contact action

The contact action is a plain `mailto:` link. The browser opens the visitor's mail app. The site does
not receive or store the message. `assets/system.js` also contains code that sends forms with `fetch`,
but no page in the repository sets the `data-endpoint` attribute it needs.
