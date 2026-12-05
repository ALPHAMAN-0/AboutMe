# 1. Introduction and goals

## Purpose

AboutMe is the personal portfolio site of a full-stack and AI engineer. It presents the owner's
work to visitors who may hire or work with them. It shows client projects, personal products,
automation bots, AI tools and a scroll-animation experiment. It also offers a CV download and a
single contact action.

The site is static. It has no server code, no database and no login.

## Key features

- A hub page (`index.html`) with one section per topic: hero, client work, products, a statement,
  automation, stack, repositories, about and contact.
- Five case-study pages (`pos.html`, `automation.html`, `ecommerce.html`, `ai-dev.html`,
  `websites.html`), generated from one script.
- A scroll-animation experiment (`wpdev.html`) that draws 52 frames from `Animation/` to a canvas.
- A shared navigation menu and footer on every page, with an email action.
- A CV download (`Siam-Hossain-CV.pdf`) linked from the navigation, hero and footer.
- Creative page moments, such as a pinned chapter list and a developing photograph, loaded only
  where a page declares them.

## Quality goals

| Priority | Goal | Why it matters here |
|----------|------|---------------------|
| 1 | Clear presentation on phone, tablet and desktop | Visitors judge the owner's work by the page first |
| 2 | Fast, light delivery with no build or install | Static files, no framework, no runtime dependencies |
| 3 | Accessibility basics: reduced motion, keyboard use, alt text | The site must work for every visitor |
| 4 | Easy upkeep of repeated markup | One generator and one design kit keep pages consistent |

## Stakeholders

| Role | Interest | Source |
|------|----------|--------|
| Site owner and maintainer | Keeps the content true to the CV and the real projects | `CLAUDE.md` |
| Visitors (recruiters, clients, peers) | Read the work, download the CV, get in touch | `README.md` |
| Contributors and coding agents | Edit pages through the generator and the rules in `CLAUDE.md` | `CLAUDE.md`, `ARCHITECTURE.md` |
| Hosting provider (GitHub Pages) | Serves the repository root | `README.md` |
