# Siam Hossain — Portfolio

The personal site of **Siam Hossain**, a full-stack and AI engineer in Dhaka who also builds
harnesses for AI agents. It is a **static site in plain HTML, CSS and JavaScript**: no framework,
no build step, nothing to install.

🌐 **Live:** <https://alphaman-0.github.io/AboutMe/>

---

## Pages

| Page | What it shows |
|------|---------------|
| `index.html` | The hub, one section per screen: hero · client work (Nasema Pharmacy POS, stock audit, invoices) · two personal products · a statement · automation bots · full stack, AI engineering and AI harness · public repositories · about · contact |
| `pos.html` | Pharmacy POS case study: how a sale moves through the system, medicine records and receipts, what runs underneath |
| `automation.html` | AIUB Notice Bot and Email Trucker: the four steps of a run, the cron schedule, questions about failure and cost |
| `ecommerce.html` | MegaBazar storefront: four pages of the store and what it taught me (plus ShoeVista) |
| `ai-dev.html` | AI résumé builder and its ATS score, then AI harness and LLM projects (Sleep Loop, a Claude Code workflow, Gridwise) |
| `websites.html` | The two private business tools (stock audit app, invoice generator), explained without public links |
| `wpdev.html` | Scroll animation experiment: 52 frames painted to a canvas as you scroll (its own script) |

Every page shares the same fixed nav (Work menu with every case study), the same dark closing footer
and the same main action: **Email Siam**.

---

## Structure

```
AboutMe/
├── index.html                 # the hub (written by hand)
├── pos.html, automation.html, ecommerce.html, ai-dev.html, websites.html
│                              # case studies (generated, see below)
├── wpdev.html                 # scroll-animation experiment (written by hand, own canvas script)
├── scripts/build_case_pages.py# builds the five case pages from one template
├── assets/                    # the design system the pages load (see below)
├── fx/                        # the site's own motion layer over the kit (fx.css, fx.js), the swarm intro (swarm.css, swarm.js) and vendor/gsap.min.js
├── images/                    # portraits, screenshots, GitHub captures, share-ready sizes
├── parmacyShop/               # Nasema Pharmacy POS screenshots (sized/ holds smaller copies)
├── MegaBazar/                 # MegaBazar screenshots
├── Animation/                 # 52-frame PNG sequence for wpdev.html
├── Certificates/UNESCO.pdf    # linked from About
├── Siam-Hossain-CV.pdf        # linked from the nav, hero and footer
├── favicon.svg, share.jpg     # tab icon and social preview
└── README.md
```

### Editing the case pages

The five case pages are generated. Change the copy or a section in `scripts/build_case_pages.py`,
then run:

```bash
python3 scripts/build_case_pages.py            # all five
python3 scripts/build_case_pages.py pos.html   # one page
```

Editing those `.html` files directly works too, but the next run of the script overwrites them.

---

## Design system

The pages load a small kit from `assets/`:

| File | Job |
|------|-----|
| `assets/system.css`, `assets/system.js` | tokens, grid, sections one screen tall, nav (menu panel, phone sheet), buttons, rows, footer |
| `assets/layout/layout.css`, `layout.js` | the hero layouts (split, statement) |
| `assets/ui/cards.css`, `base.css`, `ui.js`, `code/` | cards, panels and the live code excerpts |
| `assets/motion/` | hover, press and focus, and the hero's entrance on load |
| `assets/moments/` | the scroll and reveal moments: statement highlight, photo develop, pinned chapters |
| `assets/icons/` | real tool logos (Node.js, PostgreSQL, Python, Claude …) and `icon.css` |
| `assets/backgrounds/` | ground tokens |

Page-only styling sits in an inline `<style>` block in each page.

### Swarm (`fx/swarm.js`)

On every load of the home page and the five case pages (a reload too, which starts at the top), four
labelled cursors (Planner, Architect, Writer, and Roshni, who designs and reviews) build the first
screen: every piece starts empty, the Planner flashes the column grid, the builders drag out a
named frame for each piece (a wireframe), then sweep each piece into its frame, the Writer types the
headline, and Roshni inks the main button and then ticks each piece (about ten seconds). Further
down, each section is built the same way as it scrolls into view, the Writer typing its heading
(once per page load). Pieces are hidden by `clip-path` only, so the layout never moves and the text
stays in the page. Nothing moves afterwards. There is no button: while a build plays, Escape ends it
and stops the swarm for the visit. Nothing plays under reduced motion, and `?skip=1` turns it off for
a visit (`?seed=<n>` repeats the same paths).
`wpdev.html` has no swarm. The case pages get it from `scripts/build_case_pages.py` (`SWARM_HEAD`,
the swarm stylesheet and script). See ADR-0008 to 0013 in `docs/04-adr/`.

### Motion layer (`fx/`)

`fx/fx.css` and `fx/fx.js` add the site's own motion on top of the kit, on every page (the kit in
`assets/` stays untouched; see `docs/04-adr/0007-site-motion-layer-in-fx.md`):

- **Page to page:** cross-document view transitions; the screenshot of a case study on the home page
  grows into that page's hero picture.
- **Scroll:** a progress line under the header (CSS scroll timeline), headings that rise word by word
  out of a blur, rows and cards that rise in order, screenshots that open from a curtain, and the
  hero picture easing back as you scroll on.
- **Pointer:** a dot grid lit around the pointer in the hero, headline letters that gain weight near
  the pointer (Newsreader's weight axis), the hero picture tilting, a cobalt spotlight on cards and
  screenshots, magnetic buttons, and the footer's huge name lit where the pointer is.
- **Home page only:** the hero kicker decodes, a facts card rotates (with a pause button), and the
  notice bot's run plays step by step with the real time of its next scheduled run.
- **Agents at work:** on the Sleep Loop README (home and AI tools pages, `data-fx-agents`), agent
  cursors act out the loop's real run like collaborators on a design canvas: the maker patches
  `slugify()`, the checker's gate fails it, each failure becomes a rule in `RULES.md`, attempt 4
  passes and Siam approves the merge. It has a pause button and rests after two rounds.

Under `prefers-reduced-motion` and without script nothing waits to appear: every hidden starting
state needs `html.fx-on`, which `fx.js` sets only when motion is allowed. `wpdev.html` sets
`<body data-fx-mode="lite">` so only the page-wide parts run beside its own canvas scene.

- **Palette:** cool grey ground `#eef0f3`, surface `#e2e5ea`, ink `#0b0c0e`, cobalt accent `#1f2de6`; one
  dark section, the footer.
- **Type:** Newsreader for headings, Hanken Grotesk for text (Google Fonts).
- **Layout:** every section is exactly one or two screens tall, on one 12-column grid with equal
  left and right edges, at desktop, tablet and phone widths.
- **Motion:** the hero enters once on load; links, cards and screenshots answer the pointer; each
  page has one or two scroll moments in their own section, plus the motion layer in `fx/` (below).
  Everything rests under reduced motion.

---

## Run locally

No build step. Serve the folder over HTTP so the modules load:

```bash
python3 -m http.server 8765
# → http://127.0.0.1:8765
```

## Deploy

Static hosting of the repo root. It is live on GitHub Pages; any static host works.

---

## Links

- GitHub — [@ALPHAMAN-0](https://github.com/ALPHAMAN-0)
- LinkedIn — [in/siamhossain4](https://www.linkedin.com/in/siamhossain4/)
- LeetCode — [RedApple47](https://leetcode.com/u/RedApple47/) · Codeforces —
  [SIAM001](https://codeforces.com/profile/SIAM001) · HackerRank —
  [BaBaYaGa_A1](https://www.hackerrank.com/profile/BaBaYaGa_A1) · Codolio —
  [babaYagaa](https://codolio.com/profile/babaYagaa)
- Email — <siam.cse.aiub@gmail.com>
