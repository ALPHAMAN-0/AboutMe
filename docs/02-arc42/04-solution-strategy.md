# 4. Solution strategy

The strategy is to build each page as static HTML and CSS from typed content, and to add motion only
where the Swarm Rebuild needs it. Each choice is recorded in an ADR. The ADRs for the rebuild are
proposed. They become accepted at the merge (PLAN §8).

| Goal or problem | Approach | Decision |
|-----------------|----------|----------|
| Build and framework | Astro 7.5.0, static output, no adapter, TypeScript strict, no UI framework | [ADR-0008](../04-adr/0008-build-with-astro-static-output.md) (proposed). Supersedes [ADR-0002](../04-adr/0002-plain-static-site-without-build-step.md) |
| Content | Five content collections (JSON and MDX), each checked by a Zod schema at build time. A bad entry fails the build | [ADR-0008](../04-adr/0008-build-with-astro-static-output.md) (proposed). Supersedes [ADR-0003](../04-adr/0003-generate-case-study-pages-from-one-script.md) |
| Look and tokens | Tokens and layout styles in `src/styles/`. Components use tokens only | [ADR-0012](../04-adr/0012-design-tokens-and-layout-styles-in-src-styles.md) (proposed). Supersedes [ADR-0005](../04-adr/0005-shared-design-kit-in-assets.md) |
| Layouts | Three variants as CSS blocks under `data-variant`. DOM order is the same in each | [ADR-0010](../04-adr/0010-layout-variants-as-css-data-variant.md) (proposed) |
| Motion (planned) | GSAP Flip, and a pure director (no DOM) that plans and schedules the rebuild, loaded lazily | [ADR-0009](../04-adr/0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md) (proposed). Supersedes [ADR-0007](../04-adr/0007-site-motion-layer-in-fx.md) |
| Hosting | Vercel, one preview per branch, static output. GitHub Pages serves the old site until the merge | [ADR-0011](../04-adr/0011-host-on-vercel-with-preview-deploys.md) (proposed). Supersedes [ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md) at the merge |
| Contact | A `mailto:` link on every page; no backend | [ADR-0006](../04-adr/0006-contact-by-mailto-link.md) (accepted, unchanged) |
| Live presence | Off. Not built (slice 4g skipped) | [ADR-0013](../04-adr/0013-live-presence-off.md) (proposed) |
| Data | No database. Content is files in the repository, checked at build | Not applicable: no store is needed (inferred from the static site) |
| Quality of motion | Transform-only animation after the input. Reduced motion gets a short fade (planned, slice 4e) | [SR-FR-17](../05-rtm/README.md#functional-requirements), [section 10](10-quality-requirements.md) |
| Content accuracy | Facts come from the CV and the owner's repositories. Unknown facts are placeholders | `CLAUDE.md`, [SR-NFR-17](../05-rtm/README.md#non-functional-requirements) |

## Why these choices (inferred from the plan)

- Static output keeps the site cheap to host and easy to check. Astro gives typed content and the
  build-time checks without a framework runtime.
- The rebuild needs DOM measurement and timelines. Keeping the director pure lets its logic be unit
  tested without a browser (SR-NFR-14, planned).
- The layouts are CSS data, not separate markup, so the reading order and the focus order stay the
  same across variants (SR-FR-04).

**Evidence:** `docs/PLAN.md` §1 and §4, `docs/04-adr/0008` to `0013`, `astro.config.mjs`, `src/content.config.ts`, `src/styles/layouts.css`
