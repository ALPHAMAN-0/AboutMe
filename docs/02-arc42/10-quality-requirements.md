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
```

## Quality scenarios

No measurements exist in the repository: there is no test, no performance budget and no audit
report. The measure column says what would count as a pass. It is not a measured result.

| ID | Quality | Stimulus → response | Measure | Related requirement |
|----|---------|---------------------|---------|---------------------|
| QS-01 | Usability | A visitor opens a case-study page on a phone → each section fits its one or two screens, and the phone menu opens and closes | Checked by eye at 639px and below; not automated | [NFR-03](../05-rtm/README.md#non-functional-requirements) |
| QS-02 | Accessibility | A visitor has asked for reduced motion → loops and the scroll experiment show still states | Checked against the media query in the code; not run | [NFR-02](../05-rtm/README.md#non-functional-requirements) |
| QS-03 | Accessibility | A keyboard user opens a generated page → the first focus lands on "Skip to content" | Checked against the generator's markup; not run | [NFR-07](../05-rtm/README.md#non-functional-requirements) |
| QS-04 | Performance efficiency | A visitor opens the home page → images near the top load first, the rest load lazily | Checked against `loading="lazy"` in the markup; not measured | [NFR-05](../05-rtm/README.md#non-functional-requirements) |
| QS-05 | Maintainability | The owner changes the navigation → one edit in the generator and one run updates the five case pages | Checked by reading the generator; the hub still needs its own edit | [FR-03](../05-rtm/README.md#functional-requirements) |
| QS-06 | Content accuracy | The owner adds a project → its facts come from the CV or the repository | Review of the same commit (or pull request) as the change; a process rule in `CLAUDE.md`, not in the RTM | None (process rule) |

**Evidence:** `assets/system.css`, `assets/motion/motion.js`, `scripts/build_case_pages.py`, `index.html`, `CLAUDE.md`
