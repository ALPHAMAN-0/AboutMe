# C4 Level 3: Component, the Site and the Director Core

This diagram zooms into two containers: the Astro site and the director core. It describes slice 4b.
Dashed boxes and arrows are planned (slices 4c to 4f). The site's pages and components are described
in [arc42 §5](../02-arc42/05-building-block-view.md). The core's key types are in
[Level 4](04-code.md).

## Site and director core

```mermaid
flowchart TB
    subgraph siteBoundary ["AboutMe site [Container: Astro 7, static output]"]
        content[("<b>Content Collections</b><br/>[Component: JSON and MDX]<br/>profile, experience, cursors, layouts, projects")]
        schemas["<b>Schemas</b><br/>[Component: Zod]<br/>One schema per collection, testable without Astro"]
        pages["<b>Pages</b><br/>[Component: Astro]<br/>Home page, case study, 404"]
        base["<b>Base Layout</b><br/>[Component: Astro]<br/>HTML shell, metadata, skip link, data-variant"]
        sections["<b>Section Components</b><br/>[Component: Astro]<br/>Masthead, Hero, Proof, CaseBlock, Stack, Repos, About, Contact"]
        styles["<b>Styles</b><br/>[Component: CSS]<br/>Tokens, one block per variant, element styles"]
        assets["<b>Assets</b><br/>[Component: images and PDF]<br/>Screenshots, CV, favicon"]
    end

    subgraph coreBoundary ["Director core [Container: TypeScript, no DOM]"]
        types["<b>Types</b><br/>[Component: TypeScript]<br/>Roles, tasks, layout state, steps, schedule"]
        rng["<b>Seeded RNG</b><br/>[Component: TypeScript]<br/>mulberry32, one seed per rebuild"]
        motion["<b>Motion</b><br/>[Component: TypeScript]<br/>Fitts durations, Bézier paths, typing cadence"]
        plan["<b>Plan</b><br/>[Component: TypeScript]<br/>Diffs two layout states into tasks"]
        schedule["<b>Schedule</b><br/>[Component: TypeScript]<br/>Critical order, cursor assignment, budget fit"]
        presets["<b>Presets</b><br/>[Component: TypeScript]<br/>Motion values in src/config/choreo.ts"]
    end

    dom["<b>Director DOM Layer</b><br/>[Component: TypeScript, GSAP]<br/>Measuring, actors, timeline, createDirector() (planned, 4c)"]
    enhance["<b>Enhance Script</b><br/>[Component: TypeScript]<br/>Triggers, persistence, lazy import (planned, 4c–4d)"]

    content -->|"Is validated by<br/>[Zod, at astro build]"| schemas
    content -->|"Is read by<br/>[getCollection]"| pages
    pages -->|"Use the shell<br/>[Astro component]"| base
    pages -->|"Render the sections<br/>[Astro component]"| sections
    base -->|"Loads tokens and variant blocks<br/>[CSS]"| styles
    assets -->|"Shown by the case and hero blocks<br/>[image import]"| sections

    plan -->|"Uses<br/>[import]"| types
    schedule -->|"Uses<br/>[import]"| types
    schedule -->|"Times steps with paths and cadence<br/>[import]"| motion
    schedule -->|"Seeds the random numbers with<br/>[import]"| rng
    motion -->|"Draws from<br/>[import]"| rng
    presets -->|"Passed in as options<br/>[type import only]"| plan
    presets -->|"Passed in as the preset<br/>[type import only]"| schedule

    enhance -.->|"Imports after first paint<br/>[dynamic import]"| dom
    dom -.->|"Measures and passes LayoutState to<br/>[function call]"| plan
    dom -.->|"Passes tasks and cast to<br/>[function call]"| schedule

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4planned fill:#85bbf0,stroke:#5d82a8,color:#000000,stroke-dasharray:5 5
    class content,pages,sections,styles,assets,schemas,base c4component
    class types,rng,motion,plan,schedule,presets c4component
    class dom,enhance c4planned
    style siteBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
    style coreBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

## Site elements

| Element | Type | Technology | Source path | Responsibility | Status |
|---------|------|------------|-------------|----------------|--------|
| Content Collections | Component (data) | JSON, MDX | `src/content/`, `src/content.config.ts` | The owner's facts and copy. A bad entry fails the build | Built (4a) |
| Schemas | Component | Zod (`astro/zod`) | `src/content/schemas.ts` | Validates each collection. Testable without Astro | Built (4a) |
| Pages | Component | Astro | `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/pages/404.astro` | Builds the home page, one page per case study, and the 404 page | Built (4a) |
| Base Layout | Component | Astro | `src/layouts/Base.astro` | The HTML shell: language, metadata, skip link, `data-variant` | Built (4a) |
| Section Components | Component | Astro | `src/components/` | The sections and blocks of the home page | Built (4a) |
| Styles | Component | CSS | `src/styles/tokens.css`, `src/styles/layouts.css`, `src/styles/base.css` | Tokens, one block per layout variant, element styles | Built (4a) |
| Assets | Component | Images, PDF | `src/assets/projects/`, `public/` | Case-study screenshots, the CV, favicon, `robots.txt` | Built (4a) |

## Director core elements

| Element | Type | Technology | Source path | Responsibility | Status |
|---------|------|------------|-------------|----------------|--------|
| Types | Component | TypeScript | `src/director/core/types.ts` | Task kinds, `LayoutState`, `Task`, `CastMember`, `Path`, `Step`, `Schedule`. Re-exports the roles | Built (4b) |
| Roles | Component | TypeScript | `src/config/roles.ts` | The five cast roles. The cursors content schema uses the same list | Built (4b) |
| Seeded RNG | Component | TypeScript | `src/director/core/rng.ts` | mulberry32 generator. The same seed gives the same numbers | Built (4b) |
| Motion | Component | TypeScript | `src/director/core/motion.ts` | Fitts's-law durations, curved Bézier paths with overshoot and a seeded wobble, typing cadence | Built (4b) |
| Plan | Component | TypeScript | `src/director/core/plan.ts` | `plan(before, after, options)`: the tasks that turn one layout into the other | Built (4b) |
| Schedule | Component | TypeScript | `src/director/core/schedule.ts` | Critical order, cursor assignment by role and finish time, dependencies, budget fit, park and swarm points | Built (4b) |
| Presets | Component | TypeScript | `src/config/choreo.ts` | The `Preset` type and the `default` preset. `brisk` and `showcase` come in 4f | Built (4b); 4f adds two presets |
| Core tests | Component | Vitest | `tests/unit/director/*.test.ts`, `tests/fixtures/layouts/` | Unit tests on the real layouts, a 500-layout property test, and the coverage gate | Built (4b) |
| Director DOM Layer | Component | TypeScript, GSAP | `src/director/dom/`, `src/director/index.ts` | Measures the page, draws the actors, builds the GSAP timeline, and exposes `createDirector()` | Planned (4c) |
| Enhance Script | Component | TypeScript | `src/scripts/enhance.ts` | Triggers, persistence, `aria-live`, reduced-motion switch, and the lazy import of the DOM layer | Planned (4c–4d) |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Content Collections | Schemas | Each entry is checked against its schema | Zod, at `astro build` |
| Content Collections | Pages | Pages read the collections | `getCollection` |
| Pages | Base Layout | Every page uses the shell | Astro component |
| Pages | Section Components | The home page renders its sections | Astro component |
| Base Layout | Styles | Loads the tokens and the variant blocks | CSS |
| Assets | Section Components | Case and hero blocks show the images | Image import |
| Plan | Types | Uses the layout, task and block types | Import |
| Schedule | Types | Uses the cast, task and step types | Import |
| Schedule | Motion | Uses durations, paths and typing offsets | Import |
| Schedule | Seeded RNG | Seeds every random choice for one rebuild | Import |
| Motion | Seeded RNG | Draws its jitter and cadence from the same generator | Import |
| Presets | Plan, Schedule | The caller passes a preset in. The core imports only its types | Type import |
| Enhance Script | Director DOM Layer | Imports the DOM layer after first paint (planned) | Dynamic import |
| Director DOM Layer | Plan, Schedule | Passes measured layouts and gets tasks and steps back (planned) | Function call |

**Notes.** The core does not read `activePreset` itself. The caller reads it and passes it in. The
core has no DOM, GSAP or clock calls. ESLint blocks the browser globals in `src/director/core/`, and
its own `tsconfig.json` leaves out the DOM library (see [arc42 §8](../02-arc42/08-crosscutting-concepts.md)).

**Evidence:** `src/pages/index.astro`, `src/layouts/Base.astro`, `src/components/`, `src/content/schemas.ts`, `src/styles/`, `src/director/core/*.ts`, `src/config/choreo.ts`, `src/director/core/tsconfig.json`, `eslint.config.js`, `tests/unit/director/*.test.ts`, `docs/PLAN.md` §4b and §4c
