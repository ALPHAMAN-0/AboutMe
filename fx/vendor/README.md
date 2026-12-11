# Vendored libraries

| File | Library | Version | Source | Licence |
|------|---------|---------|--------|---------|
| `gsap.min.js` | GSAP core (UMD build, sets `window.gsap`) | 3.15.1 | npm package `gsap`, `dist/gsap.min.js`, copied unchanged | GSAP Standard License, https://gsap.com/standard-license (free for this use; header kept in the file) |

Loaded only by `fx/swarm.js`, and only when the swarm intro plays or the Replay button is pressed.
To update: copy `dist/gsap.min.js` from the new `gsap` npm release, update this table and test the
intro (README, "Swarm intro").
