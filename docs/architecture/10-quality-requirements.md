# 10. Quality requirements

## Quality tree

```mermaid
flowchart TD
  quality["Quality of the site"]
  usability["Usability"]
  access["Accessibility"]
  perf["Performance"]
  maint["Maintainability"]
  accuracy["Content accuracy"]

  quality --> usability
  quality --> access
  quality --> perf
  quality --> maint
  quality --> accuracy
  usability --> u1["Sections fit one or two screens on phone, tablet and desktop"]
  access --> a1["Motion stops under prefers-reduced-motion"]
  access --> a2["Skip link, labels and alt text on the generated pages"]
  perf --> p1["Images lazy-loaded; moments loaded only where declared"]
  maint --> m1["Case pages change in one script; kit files are shared"]
  accuracy --> c1["Facts match the CV and the real repositories"]
```

## Quality scenarios

No measurements exist in the repository: there is no test, no performance budget and no audit
report. The measure column says what would count as a pass. It is not a measured result.

| ID | Quality | Stimulus | Response | Measure |
|----|---------|----------|----------|---------|
| QS-01 | Usability | A visitor opens a case-study page on a phone | Each section fits its one or two screens, and the phone menu opens and closes | Checked by eye at 639px and below; not automated |
| QS-02 | Accessibility | A visitor has asked the system for reduced motion | Loops and the scroll experiment show still states | Checked against the media query in the code; not run |
| QS-03 | Accessibility | A keyboard user opens a generated page | The first focus lands on "Skip to content" | Checked against the generator's markup; not run |
| QS-04 | Performance | A visitor opens the home page | Only the images near the top load first, the rest load lazily | Checked against `loading="lazy"` in the markup; not measured |
| QS-05 | Maintainability | The owner changes the navigation | One edit in the generator, then one run, updates the five case pages | Checked by reading the generator; the hub still needs its own edit |
| QS-06 | Content accuracy | The owner adds a project | The new facts come from the CV or the repository, and the page follows the rules in `CLAUDE.md` | Review of the pull request |
