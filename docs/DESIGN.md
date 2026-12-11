# Swarm Rebuild: design directions

**Status:** Direction A, "Paste-up", picked by the owner on 2026-12-11 (STOP 2) · **Date:** 2026-12-11
**Inputs:** the design brief, [PLAN.md](PLAN.md) §4 constraints, ADR-0009, ADR-0010, ADR-0012.

The job: in under a minute, show a visitor that the owner coordinates many moving parts into one
coherent system, then send them to the case studies and to email. The page is a live design session.
The cursors are the only bold element; the page itself stays quiet so they read clearly.

Both directions share the block inventory and the three variant structures below. They differ in
type, colour, surface, the cursors' visual language and each variant's token overrides.

## 1. Shared contract

### 1.1 Block inventory (home page)

Twelve blocks, siblings in one page grid. DOM order is fixed and is the reading order.

| # | `data-block` | Content (from the CV and the current site) | Focusable |
|---|--------------|--------------------------------------------|-----------|
| 1 | `masthead` | Name; links Work, About, CV, Email | yes |
| 2 | `hero` | Eyebrow "BSc CSE, AIUB 2026 · open to full-time roles"; headline (variant copy); lede; Email Siam, Download CV | yes |
| 3 | `proof` | Four facts: Pharmacy POS in production at Nasema Pharmacy; [[592]] scheduled runs, AIUB Notice Bot, $0 a month; Sleep Loop asks before it merges; [[2,000+]] problems solved | no |
| 4 | `case-pos` | Nasema Pharmacy POS: one line, stack, screenshot from `parmacyShop/`, link | yes |
| 5 | `case-bots` | AIUB Notice Bot and Email Trucker, link | yes |
| 6 | `case-harness` | Agent harness work: Sleep Loop, Gridwise, Claude Code workflow, link | yes |
| 7 | `case-products` | AI résumé builder and MegaBazar, links | yes |
| 8 | `case-tools` | Stock audit app and invoice generator, link | yes |
| 9 | `stack` | Full stack, AI engineering, AI harness | no |
| 10 | `repos` | ParcelFlow API, Bhorsha database, CV management, School ERP | yes |
| 11 | `about` | Short paragraph | no |
| 12 | `contact` | Email Siam (main action), CV, GitHub, LinkedIn | yes |

Outside the grid, so never moved: the skip links (first in the DOM: "Skip to content", "Skip to
layout controls") and the **dock** (last in the DOM). The dock is fixed to the bottom of the
viewport and holds: Rebuild, one chip per variant, Reset, the "R key" switch (PLAN Q5), and the
`aria-live` region. The body has bottom padding equal to the dock height, so the dock never covers
the last block.

Every block holds the same content in every variant. A variant changes only arrangement, size and
paint, plus the headline copy. Images are present in every variant; only their size changes.

### 1.2 Rules every variant follows

- Visual reading order equals DOM order: top to bottom, then left to right. No later block sits
  above or to the left of an earlier one in the same row (ADR-0010, WCAG 2.4.3 and 1.3.2).
- Size tokens (type scale, fonts, spacing, grid) switch at the click; only paint tokens (colours,
  borders, shadows) are held per block for the Designer's restyle (ADR-0010).
- Headline copy is at most 40 characters, so the Writer types it inside the budget.
- No animation exists outside the rebuild and the intro.

### 1.3 The three variant structures

Each variant is a coherent layout idea, not a reshuffle: it changes the page's columns, density and
emphasis together.

**Variant 1, "Index" (default).** An editorial list. One reading column with a numbered gutter,
very large headline, case studies as full-width numbered rows with small thumbnails. Calm and
typographic; the default because it reads fastest.

Desktop (1440):

```text
+----------------------------------------------------------------------+
| 1 masthead   Siam Hossain                       Work About CV Email  |
+----------------------------------------------------------------------+
| 2 hero       eyebrow                                                 |
|              FULL-STACK AND AI                                       |
|              ENGINEER IN DHAKA          (display, largest step)      |
|              lede, 60ch                     [Email Siam] [CV]        |
+----------------------------------------------------------------------+
| 3 proof      POS in production · 592 runs · Sleep Loop · 2,000+      |
+----------------------------------------------------------------------+
| 4 case-pos       01  [img] Pharmacy POS ..... Node, MongoDB      ->  |
| 5 case-bots      02  [img] Notice and mail bots ..... Python     ->  |
| 6 case-harness   03  [img] Agent harness ..... Claude Code       ->  |
| 7 case-products  04  [img] Résumé builder, MegaBazar             ->  |
| 8 case-tools     05  [img] Stock audit, invoices                 ->  |
+----------------------------------------------------------------------+
| 9 stack      Full stack      | AI engineering    | AI harness        |
+-----------------------------------------------+----------------------+
| 10 repos     4 rows, name + one line          | 11 about  paragraph  |
+-----------------------------------------------+----------------------+
| 12 contact   Email Siam            CV  GitHub  LinkedIn              |
+----------------------------------------------------------------------+
            [ Rebuild | Index  Board  Sheet | Reset | R key: on ]  dock
```

Mobile (375):

```text
+---------------------------+
| 1 Siam Hossain            |
|   Work About CV Email     |
+---------------------------+
| 2 eyebrow                 |
|   FULL-STACK              |
|   AND AI ENGINEER         |
|   IN DHAKA                |
|   lede                    |
|   [Email Siam] [CV]       |
+---------------------------+
| 3 POS · 592 · Loop · 2k+  |
+---------------------------+
| 4 01 Pharmacy POS      -> |
| 5 02 Notice bots       -> |
| 6 03 Agent harness     -> |
| 7 04 Résumé, MegaBazar -> |
| 8 05 Stock, invoices   -> |
+---------------------------+
| 9 stack (3 stacked)       |
| 10 repos (4 rows)         |
| 11 about                  |
| 12 contact                |
+---------------------------+
| [Rebuild][I B S][Reset][R]|
+---------------------------+
```

**Variant 2, "Board".** A design board of artboards. A 12-column bento: the hero shares its row
with the proof card, the POS case is the large artboard, the smaller cases sit three across.
Every block has a surface, a label above it ("04 / Pharmacy POS") and a shadow. Images are large.

Desktop (1440):

```text
+------------------------------------------------------------------------+
| 1 masthead   Siam Hossain                          Work About CV Email |
+--------------------------------------------------+---------------------+
| 2 hero  (8 cols)                                 | 3 proof (4 cols)    |
|   APPS, AI FEATURES,                             |   POS in production |
|   AGENT HARNESSES                                |   592 runs          |
|   lede                [Email Siam] [CV]          |   Sleep Loop        |
|                                                  |   2,000+ problems   |
+--------------------------------------------------+---------------------+
| 4 case-pos (8 cols, large screenshot)            | 5 case-bots (4)     |
+----------------+----------------+----------------+---------------------+
| 6 case-harness | 7 case-products| 8 case-tools  (4 cols each)          |
+----------------+----------------+--------------------------------------+
| 9 stack (12 cols, three panels side by side)                           |
+--------------------------------------------------+---------------------+
| 10 repos (8 cols, 2 x 2 cards)                   | 11 about (4)        |
+--------------------------------------------------+---------------------+
| 12 contact (12 cols)                                                   |
+------------------------------------------------------------------------+
```

Mobile (375):

```text
+---------------------------+
| 1 Siam Hossain   menu row |
+---------------------------+
| 2 APPS, AI FEATURES,      |
|   AGENT HARNESSES         |
|   lede [Email] [CV]       |
+-------------+-------------+
| 3 proof 2 x 2 tiles       |
+---------------------------+
| 4 POS card, image         |
+---------------------------+
| 5 bots card               |
+---------------------------+
| 6 harness card            |
+---------------------------+
| 7 products card           |
+---------------------------+
| 8 tools card              |
+---------------------------+
| 9 stack (3 cards)         |
| 10 repos (rows)           |
| 11 about card             |
| 12 contact card           |
+---------------------------+
| [Rebuild][I B S][Reset][R]|
+---------------------------+
```

**Variant 3, "Sheet".** A specification sheet. Two columns, hairline rules, label-font column
heads, dense rows. The headline is smaller and sits beside the proof table; the cases become a
table with columns (No · Case · Problem · Stack · Result · link) and small square images.

Desktop (1440):

```text
+------------------------------------------------------------------------+
| 1 masthead  SIAM HOSSAIN                           Work About CV Email |
+---------------------------------+--------------------------------------+
| 2 hero (5 cols)                 | 3 proof (7 cols, 2 x 2 table)        |
|   MY POS RUNS A                 |  In production   | 592 runs          |
|   PHARMACY COUNTER              |  Sleep Loop      | 2,000+ problems   |
|   lede  [Email Siam] [CV]       |                                      |
+---------------------------------+--------------------------------------+
| No | Case             | Problem            | Stack       | Result | -> |
| 4  | Pharmacy POS     | ...                | Node, Mongo | live   | -> |
| 5  | Notice bots      | ...                | Python      | 592    | -> |
| 6  | Agent harness    | ...                | Claude Code | ...    | -> |
| 7  | Résumé, MegaBazar| ...                | React, Next | demo   | -> |
| 8  | Stock, invoices  | ...                | Sheets      | live   | -> |
+-----------------------------------+------------------------------------+
| 9 stack (6 cols, 3 rows)          | 10 repos (6 cols, 4 rows)          |
+-----------------------------------+------------------------------------+
| 11 about (6 cols)                 | 12 contact (6 cols)                |
+-----------------------------------+------------------------------------+
```

Mobile (375):

```text
+---------------------------+
| 1 SIAM HOSSAIN  links     |
+---------------------------+
| 2 MY POS RUNS A           |
|   PHARMACY COUNTER        |
|   lede [Email] [CV]       |
+---------------------------+
| 3 proof: 4 rows, 2 cols   |
+---------------------------+
| 4 Pharmacy POS | live  -> |
| 5 Notice bots  | 592   -> |
| 6 Harness      | ...   -> |
| 7 Résumé, Mega | demo  -> |
| 8 Stock, inv.  | live  -> |
+---------------------------+
| 9 stack rows              |
| 10 repos rows             |
| 11 about                  |
| 12 contact                |
+---------------------------+
| [Rebuild][I B S][Reset][R]|
+---------------------------+
```

### 1.4 DOM-order check

Reading each wireframe top to bottom, then left to right within a row:

| Variant | Desktop visual order | Mobile visual order | Matches DOM 1–12 |
|---------|----------------------|---------------------|------------------|
| Index | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | 1–12 in one column | yes |
| Board | 1, (2, 3), (4, 5), (6, 7, 8), 9, (10, 11), 12 | 1–12 in one column of cards (proof facts 2 × 2 inside their card) | yes |
| Sheet | 1, (2, 3), 4–8, (9, 10), (11, 12) | 1–12 in one column | yes |

In every shared row, the left block comes earlier in the DOM. Where a focusable block shares a row
with a later one (hero with proof, case-pos with case-bots, repos with about), the later block is to
its right, so Tab never moves up or left. Slice 4a's e2e test checks this.

### 1.5 Variant copy (headlines the Writer types)

| Variant | Headline | Source | Length |
|---------|----------|--------|--------|
| Index | Full-stack and AI engineer in Dhaka | Current site hero | 35 |
| Board | Apps, AI features, agent harnesses | The owner's three areas (full stack, AI engineering, AI harness) | 34 |
| Sheet | My POS runs a pharmacy counter | Current site: "My point-of-sale system runs the counter at Nasema Pharmacy" | 30 |

The Board and Sheet headlines are drafts built from existing facts: [[variant headline copy: owner
approves]].

### 1.6 Intro (first visit, at most 2 s)

A pass over the finished Index layout, transforms only (ADR-0009, PLAN §4): the Planner flashes the
column guides, the Architect presses the hero and lets it settle by a few pixels, the Designer
touches the accent swatch on the Email button, the Writer parks its caret at the end of the
headline without retyping it, and the Reviewer sweeps once. Then all cursors park and fade.

### 1.7 Cast

| Role | Tasks | Default desktop | Mobile (3 cursors) |
|------|-------|-----------------|--------------------|
| Planner | `guide` (flashes the grid) | yes | no: `guide` falls to Architect |
| Architect | `move` structural blocks | yes | yes |
| Designer | `restyle` paint tokens | yes | yes, also takes `type` |
| Writer | `type` the headline | yes | no: `type` falls to Designer |
| Reviewer | `review` final sweep | yes | yes |

## 2. Direction A: "Paste-up"

**Concept.** The page is a magazine page on a light table, and the cursors are its production
crew: one rules the grid, one moves the blocks, one mixes the inks, one sets the type, one proofs.
The metaphor is print production, which keeps the page itself paper-quiet and lets the cursors be
the only saturated colour. It continues the current site's brand (Newsreader and Hanken Grotesk,
cool paper, cobalt links), so returning visitors recognise it: [[brand constraints]] answered as
"keep".

### 2.1 Tokens (`src/styles/tokens.css`)

Type:

| Token | Value |
|-------|-------|
| `--font-display` | Newsreader Variable (OFL, `@fontsource-variable/newsreader`), optical size on |
| `--font-text` | Hanken Grotesk Variable (OFL, `@fontsource-variable/hanken-grotesk`) |
| `--font-label` | Hanken Grotesk, 600, uppercase, letter-spacing 0.06em |
| `--step--1` … `--step-6` | Fluid scale, ratio 1.25 (`clamp()`), body `--step-0` = 1.0625rem |
| `--leading-tight` / `--leading-text` | 1.02 / 1.55 |

Paint (contrast measured):

| Token | Value | Contrast |
|-------|-------|----------|
| `--paper` | `#EEF0F3` | |
| `--sheet` | `#F7F5EF` (block surface in Board) | |
| `--ink` | `#15171B` | 15.7:1 on paper |
| `--ink-muted` | `#4F5661` | 6.5:1 on paper |
| `--accent` | `#1F4FD8` cobalt, links and the Email button | 5.8:1 on paper |
| `--guide` | `#7FB8E6` non-repro blue, guides only, never text | |
| `--rule` | `#15171B` at 14% | |

Space and shape: `--space-1` … `--space-9` on a 4 px base; `--radius-0` 0 (Index, Sheet) and
`--radius-1` 2 px (Board artboards); `--shadow-board` `0 1px 0 #15171B14, 0 12px 28px -16px #15171B40`.

Cast inks (`--cast-*`; tag text is white on the ink):

| Token | Value | White text on it | Ink on paper |
|-------|-------|------------------|--------------|
| `--cast-planner` | `#0A6E9E` process cyan | 5.6:1 | 4.9:1 |
| `--cast-architect` | `#C2361F` vermilion | 5.5:1 | 4.8:1 |
| `--cast-designer` | `#A8246F` magenta | 6.7:1 | 5.9:1 |
| `--cast-writer` | `#1C7343` green | 5.9:1 | 5.1:1 |
| `--cast-reviewer` | `#15171B` key black | 17.9:1 | 15.7:1 |

### 2.2 Cursor and name-tag spec

- **Pointer.** A narrow arrow, 18 × 24 px desktop, 14 × 19 px mobile, filled with the cast ink and
  outlined 1.5 px in `--paper` so it reads on any block. The hotspot is the tip. Its size and colours
  are tokens; its outline shape is an SVG path in `src/director/dom/actors.ts`, so a different
  aspect ratio means changing that path too.
- **Name tag.** A paper label in the cast ink with one clipped corner (top left, 6 px), set 14 px
  right and 18 px below the tip. Two parts in `--font-label` 11.5 px: the role ("ARCHITECT") and,
  after a thin rule, the current task in sentence case and regular weight ("moving 04"). The task
  text changes as the cursor works, so the tags narrate the coordination. A 1 px hairline tether
  joins tip and tag and stretches slightly behind fast moves.
- **Press.** The pointer squashes to scale 1.12 × 0.86 for 90 ms, then springs back.
- **Selection.** Four printer's crop marks in the cast ink at the block's corners, 12 px arms,
  1.5 px, 6 px outside the block. No box outline.
- **Drag.** The block lifts with `--shadow-board` while held and drops it on release.
- **Caret.** A 2 px bar in `--cast-writer`, the cap height of the headline, steady (no blink) while
  typing; the typed text reveals left to right over the final text.
- **Swatch popover.** An ink chip beside the Designer: a 40 × 28 px colour block above the token
  name in `--font-label` ("ACCENT"). It appears for the restyle, then folds away.
- **Grid guides.** The Planner's flash: 12 column guides in `--guide`, 1 px lines at 40% with an
  8% fill, plus baseline ticks in the left margin. They fade in 120 ms, hold 260 ms, fade out.
- **Review mark.** The Reviewer leaves a small proof tick (✓ in a circle, 14 px, key black) at each
  block's top right as it sweeps; the ticks fade with the cursors.
- **Parking.** At `rebuild:done`, cursors drift to the bottom right corner above the dock in a
  short stagger and fade out over 240 ms. Nothing moves afterwards.

### 2.3 Variant token overrides

| Variant | Size tokens | Paint tokens |
|---------|-------------|--------------|
| Index | Hero `--step-6`, measure 60ch, gutter column 6rem, blocks unboxed with rules between | Paper background, cobalt accent |
| Board | Hero `--step-5`, 12-column grid, gap `--space-5`, block padding `--space-6`, artboard labels | Light-table background `#E3E7EC`, block surface `--sheet`, `--shadow-board` |
| Sheet | Hero `--step-4`, labels and table heads in `--font-label`, row height compact, 1 px rules | Cream sheet `#F7F5EF` background, ink rules, accent shifts to `#1C3FB0` (8.1:1) |

### 2.4 Self-critique

- *Job in under a minute.* The tags' task text ("moving 04", "setting headline") states the
  coordination story in words, not just in motion. Good.
- *Cursors the only bold element.* The page has one accent (cobalt) and no saturated fill except
  the inks. Good. Risk: cobalt sits close to the Planner's cyan; the Planner appears only during
  the guide flash, but the 4h review should check it side by side.
- *Own visual language.* Crop marks, clipped labels, ink chips and proof ticks come from print, not
  from any design tool's cursors. The arrow pointer itself is generic by necessity; the tag and
  marks carry the identity.
- *Variants deliberate.* Index, Board and Sheet read as three publications: an index, a pinned
  board, a spec sheet. Index and Sheet share the paper palette, so the Board must carry the most
  visible change; its light-table background does that.
- *Generic defaults avoided.* No gradient, no glass, no dark-mode-by-default, no Inter. The serif
  headline is a real choice, but serif-plus-grotesk portfolios are common; the crop-mark language
  is what makes it distinct.
- *Quiet.* No entrance or hover animation beyond colour and underline. Good.

## 3. Direction B: "Night shift"

**Concept.** The page is a shared canvas at night, and the cursors are signals on it: a control
room where five operators work in their own colour. Dark graphite surfaces, a mono label face and
bright signal colours. It drops the current brand for a new one: [[brand constraints]] answered
as "new".

### 3.1 Tokens

Type:

| Token | Value |
|-------|-------|
| `--font-display` | Schibsted Grotesk Variable (OFL, `@fontsource-variable/schibsted-grotesk`), 700 |
| `--font-text` | Schibsted Grotesk Variable, 400 |
| `--font-label` | Martian Mono Variable (OFL, `@fontsource-variable/martian-mono`), 500, uppercase, 0.02em |
| `--step--1` … `--step-6` | Fluid scale, ratio 1.2, body 1rem |

Paint (contrast measured):

| Token | Value | Contrast |
|-------|-------|----------|
| `--paper` | `#111315` graphite | |
| `--sheet` | `#181B1F` block surface | |
| `--ink` | `#E8EAED` | 15.5:1 |
| `--ink-muted` | `#9DA6B0` | 7.6:1 on paper, 7.0:1 on surface |
| `--accent` | `#8FC8FF` links and the Email button | 10.5:1 |
| `--guide` | `#E8EAED` at 10%, dotted | |

Cast signals (`--cast-*`; tag text is `--paper` on the signal):

| Token | Value | Dark text on it |
|-------|-------|-----------------|
| `--cast-planner` | `#5CC8FF` sky | 9.9:1 |
| `--cast-architect` | `#FF8148` orange | 7.5:1 |
| `--cast-designer` | `#F466B9` pink | 6.6:1 |
| `--cast-writer` | `#78E092` mint | 11.4:1 |
| `--cast-reviewer` | `#F0E05A` yellow | 13.8:1 |

### 3.2 Cursor and name-tag spec

- **Pointer.** A solid triangle rotated 45° (tip up-left), 16 px, in the signal colour, with a soft
  12 px glow at 35% that brightens on press.
- **Name tag.** An annotation callout: an elbow leader line (8 px down, 16 px right) ending in a
  mono label with 2 px radius. Three-letter code and task, `ARC → 04`, `WRT → headline`, in
  `--font-label` 10.5 px.
- **Press.** The triangle shrinks to 0.84 and the glow doubles for 90 ms.
- **Selection.** Corner brackets `⌜ ⌝ ⌞ ⌟` in the signal colour and a 1 px outline at 30%.
- **Caret.** A block caret (full character cell) in `--cast-writer`, like a terminal.
- **Swatch popover.** A mono line `--accent: #8FC8FF` with a 10 px colour dot, in a `--sheet` chip.
- **Grid guides.** A dotted grid (1 px dots every 24 px) brightens to 40% for the flash.
- **Review mark.** `ok` in mono, Reviewer yellow, at each block's top right.
- **Parking.** As in Direction A.

### 3.3 Variant token overrides

| Variant | Size tokens | Paint tokens |
|---------|-------------|--------------|
| Index | As Direction A's Index, display 700 | Graphite |
| Board | As Direction A's Board, labels in mono | Darker canvas `#0B0C0E`, raised `--sheet` blocks with a 1 px `#FFFFFF14` border |
| Sheet | As Direction A's Sheet, mono dominant for tables | Near-black `#0B0C0E`, accent becomes amber `#FFC46B` (12.5:1) |

### 3.4 Self-critique

- *Job in under a minute.* The `ARC → 04` codes are shorter but less readable than full role
  names; a first-time visitor may not decode them. Weaker than A here.
- *Cursors the only bold element.* Bright signals on graphite are the most striking option, and
  the glow makes the swarm beat feel alive. Good.
- *Own visual language.* Rotated triangles, elbow callouts and bracket selections avoid the usual
  arrow-and-pill pattern. Good.
- *Variants deliberate.* On dark surfaces Index and Sheet differ less (both near-black); the amber
  accent in Sheet has to carry the change.
- *Generic defaults avoided.* Risky: a dark, mono-labelled developer portfolio is a familiar look,
  even with uncommon fonts. The glow must stay subtle or it reads as a gaming UI.
- *Audience.* The brief's audience (CTOs, founders, hiring panels) reads long case pages; dark
  pages with mono type tire faster in long reading.

## 4. Recommendation

**Direction A, "Paste-up".** Its tags tell the coordination story in plain words, it keeps the
brand returning visitors know, it reads better on long case pages, and its print metaphor (crop
marks, proof ticks, ink chips) is a cursor language no design tool uses. Direction B is the more
striking swarm, at the cost of legibility and a more familiar overall look.

Owner's pick: Direction A, "Paste-up" (2026-12-11).
