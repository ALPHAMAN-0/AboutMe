---
status: accepted
date: 2026-12-12
decision-makers: project maintainers
---

# Let Roshni design and review: four cursors instead of five

## Context and Problem Statement

Since [ADR-0011](0011-swarm-builds-pieces-in-place.md) the swarm had five cursors: Planner,
Architect, Designer, Writer, and Roshni, who came in only at the end to review. The owner asked for
the designer to be Roshni, and chose for her to do both jobs. What happens to the cast?

## Decision Drivers

* The owner's choice: one cursor named Roshni does the designer's work and the review
* No two cursors with the same name
* The intro's and the sections' time budgets stay as they are

## Considered Options

* Merge the Designer and the reviewer into Roshni (four cursors)
* Rename the Designer to Roshni and the reviewer back to "Reviewer" (five cursors)
* Keep the names as they are

## Decision Outcome

Chosen option: "Merge the Designer and the reviewer into Roshni (four cursors)", because the owner
chose it.

* The cast is Planner, Architect, Writer and Roshni (`roshni` in code, amber ink `#9a5b00`, her
  colour since ADR-0011). The `designer` and `reviewer` cursors are gone.
* Roshni works from the start: she frames and builds pieces with the Planner and the Architect,
  inks the main button once it is built, and then, once everyone is done, ticks every piece from
  top to bottom as before. She no longer arrives late.
* Desktop and phones now have the same four cursors. Phones had four before too (no Designer); the
  difference there is that Roshni now also builds, so a phone has three builders instead of two.
* The builder count on desktop is unchanged (three), and the budgets (9.5 s for the intro, 7.5 s for
  a section) still cap the pace.
* This replaces ADR-0011's "Roshni comes in only once everything is built" and "The Designer inks
  the main button". Everything else in ADR-0011 stands.

### Consequences

* Good, because one named character carries the design and the review, which reads more clearly.
* Good, because one cursor fewer on desktop is less busy.
* Neutral: the review starts once Roshni has finished her own building and inking too, so it can
  begin slightly later than when she waited aside.

### Confirmation

The Playwright check of [ADR-0012](0012-no-swarm-button.md) (Chromium, Pixel 7 and WebKit, 47 of
47 passed twice) also read the cursors' name tags and tasks during the home page's intro: the names
were exactly Planner, Architect, Writer and Roshni (no Designer, no Reviewer), Roshni's tasks
included framing, building, "inking accent" and "reviewing", and her ticks appeared.
