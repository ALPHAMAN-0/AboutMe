# 10. Quality requirements

The quality goals are in [section 1](01-introduction-and-goals.md). This section shows how they
break down into scenarios, and links each scenario to its non-functional requirement in the
[RTM](../05-rtm/README.md#non-functional-requirements).

## Quality tree

```mermaid
flowchart TD
  quality["Quality of the site"]
  usability["Usability"]
  access["Accessibility"]
  perf["Performance efficiency"]
  maint["Maintainability"]
  accuracy["Content accuracy"]

  quality --> usability
  quality --> access
  quality --> perf
  quality --> maint
  quality --> accuracy
  usability --> qs1["QS-01 Sections fit one or two screens"]
  access --> qs2["QS-02 Motion stops under reduced motion"]
  access --> qs3["QS-03 Skip link on generated pages"]
  perf --> qs4["QS-04 Images load lazily"]
  maint --> qs5["QS-05 One script changes five pages"]
  accuracy --> qs6["QS-06 Facts match the CV and the repositories"]
  perf --> qs7["QS-07 Frame rate holds under 4x CPU"]
  perf --> qs8["QS-08 Cursors move and input answers quickly"]
  perf --> qs9["QS-09 No layout shift or long task during a rebuild"]
  perf --> qs10["QS-10 Initial JS stays within budget"]
```

## Quality scenarios

QS-07 to QS-10 are the Swarm Rebuild's scenarios (slice 4c). QS-01 to QS-06 describe the old static
site on `main`. They stay until the merge, and their measure column says what would count as a pass.

| ID | Quality | Stimulus → response | Measure | Related requirement |
|----|---------|---------------------|---------|---------------------|
| QS-01 | Usability | A visitor opens a case-study page on a phone → each section fits its one or two screens, and the phone menu opens and closes | Checked by eye at 639px and below; not automated. Old site | [NFR-03](../05-rtm/README.md#non-functional-requirements) |
| QS-02 | Accessibility | A visitor has asked for reduced motion → loops and the scroll experiment show still states | Checked against the media query in the code; not run. Old site. Reduced motion on the new site is planned (4e) | [NFR-02](../05-rtm/README.md#non-functional-requirements) |
| QS-03 | Accessibility | A keyboard user opens a generated page → the first focus lands on "Skip to content" | Checked against the generator's markup; not run. Old site | [NFR-07](../05-rtm/README.md#non-functional-requirements) |
| QS-04 | Performance efficiency | A visitor opens the home page → images near the top load first, the rest load lazily | Checked against `loading="lazy"` in the markup; not measured. Old site | [NFR-05](../05-rtm/README.md#non-functional-requirements) |
| QS-05 | Maintainability | The owner changes the navigation → one edit in the generator and one run updates the five case pages | Checked by reading the generator; the hub still needs its own edit. Old site | [FR-03](../05-rtm/README.md#functional-requirements) |
| QS-06 | Content accuracy | The owner adds a project → its facts come from the CV or the repository | Review of the same commit (or pull request) as the change; a process rule in `CLAUDE.md`, not in the RTM | None (process rule) |
| QS-07 | Performance efficiency | A visitor clicks Rebuild with the CPU throttled 4x → frames stay at or above 50 fps, and at most 5% of frames take longer than 33 ms | Test: `tests/perf/rebuild.spec.ts` (Chromium) | [SR-NFR-09](../05-rtm/README.md#non-functional-requirements) |
| QS-08 | Performance efficiency | The same click → the cursors start to move within 100 ms, and the longest input event is at most 150 ms | Test: `tests/perf/rebuild.spec.ts` (Chromium) | [SR-NFR-05](../05-rtm/README.md#non-functional-requirements) |
| QS-09 | Performance efficiency | A rebuild runs → no layout shift after the input window, and no long task after the click | Tests: `tests/e2e/rebuild.spec.ts` "no layout shift after the input window, and no long task" (Chromium) | [SR-NFR-04, SR-NFR-08](../05-rtm/README.md#non-functional-requirements) |
| QS-10 | Performance efficiency | A visitor opens the home page → initial JS is at most 50 KB gzip, and the director loads after first paint | `npm run size` after `npm run build`, and the lazy import in `enhance.ts` | [SR-NFR-07, SR-NFR-11](../05-rtm/README.md#non-functional-requirements) |

## Measured values (slice 4c)

| Measure | Target | Measured | How it was measured |
|---------|--------|----------|---------------------|
| Frame rate, 4x CPU | at least 50 fps (desktop: 60 fps, not asserted) | about 60 fps | Headless Chromium, `perf/rebuild.spec.ts`, 4c run. A guide, not a device result |
| Cursors start to move, 4x CPU | within 100 ms of the click | about 80 ms | Same run; time from the click to the first change in the cursor's transform |
| Longest input event, 4x CPU | INP within 150 ms | about 88 ms | Same run; longest `pointerdown`, `pointerup` or `click` event duration. One interaction, so it is not a field INP |
| CLS after the input window | 0 (SR-NFR-04 also allows 0.02 including rebuilds) | 0 | `rebuild.spec.ts`, Chromium, shifts without recent input after 500 ms, up to the end of the rebuild |
| Long tasks after the click | none | none (the test asserts it, and it passes) | `rebuild.spec.ts`, Chromium, Long Task entries from the click on |
| One rebuild, total time | at most 3 s (+100 ms slack in the test) | within the budget in the e2e test | `rebuild.spec.ts`, from `rebuild:start` to `rebuild:done`. The per-run figure is not recorded |
| Initial JS, home page | at most 50 KB gzip | 1.5 KB gzip (`index.html`, with the head script and `enhance.ts`) | `npm run size`, on the build in `dist/` made in this pass |
| Director chunk (lazy) | not budgeted (SR-NFR-07 excludes it) | 41,999 bytes gzip, about 41 KiB | Measured from `dist/_astro/director.*.js` in this pass. The preset chunk is 587 bytes gzip |

The frame-rate figure is a guide. The 4c numbers came from one headless run and are not re-run here.
Real devices, WebKit timing and a field INP are not measured (see [arc42 §11](11-risks-and-technical-debt.md), N-1).

**Evidence:** `assets/system.css`, `assets/motion/motion.js`, `scripts/build_case_pages.py`, `index.html`, `CLAUDE.md`,
`tests/perf/rebuild.spec.ts`, `tests/e2e/rebuild.spec.ts`, `scripts/check-size.mjs`, `src/scripts/enhance.ts`
