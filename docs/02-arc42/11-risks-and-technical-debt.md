# 11. Risks and technical debt

This section has two parts. The first covers the Swarm Rebuild risks from [PLAN §9](../PLAN.md),
with their status after slice 4c. The second covers the debt found on the old static site on `main`
(R-01 to R-13), which stays until the merge.

## Swarm Rebuild risks (SR-R)

The register is [PLAN §9](../PLAN.md). This table gives each risk's status after slice 4c, from the tests
and the code. "Measured" numbers come from the 4c run (headless Chromium, 4x CPU). They are not
re-run for this pass. Each row names what is still open.

| ID | Risk (PLAN §9) | Status after 4c | Evidence | Open point |
|----|----------------|-----------------|----------|------------|
| SR-R-01 | A Flip nested in a timeline behaves differently than assumed | Mitigated, tested | `tests/e2e/rebuild.spec.ts` "blocks hold their place...": after the rebuild, every block is within 0.5 px of its reference position, with no inline size, position or transform and no `data-hold` left. Chromium and WebKit. The Flip fallback from the spike is not needed | Headless and two engines only |
| SR-R-02 | Text distorts under scale, or content clips when a block's aspect ratio changes | Partly mitigated | `rebuild.spec.ts` "text is never distorted while blocks are dragged": the counter-scale error stays at or below 0.01 on every frame, Chromium and WebKit. Waiting blocks clip their content until their drag ends (`overflow: clip`, by design) | The aspect-ratio design rule is not checked. No screenshot check |
| SR-R-03 | Layout shift from late copy or type, fonts, images, or scroll anchoring | Mitigated for the tested case | The switch is in the click task. `rebuild.spec.ts` "no layout shift after the input window": CLS is 0 after the first 500 ms (Chromium only). Images have sizes, fonts are self-hosted, the restyle changes paint only | The CLS test runs from the top of the page. A rebuild on a scrolled page has no CLS test. Lighthouse CI is planned (4h, 5) |
| SR-R-06 | WebKit differs (rect rounding, rAF timing, no Layout Instability API) | Partly mitigated | The rebuild e2e tests run on WebKit. The 4c run reported 46 passing and 2 skipped, the skips being the Chromium-only CLS and perf tests. Position tolerance 0.5 px | No WebKit timing numbers. No real device |
| SR-R-14 | Frame budget missed under 4x CPU | Measured, passing (headless Chromium) | `tests/perf/rebuild.spec.ts`: about 60 fps at 4x in the 4c run (test asserts at least 50), and no more than 5% of frames over 33 ms | A guide, not a device result. WebKit not measured |
| SR-R-15 | The view jumps when the variant switches on a scrolled page | Relies on the browser, weakly tested | `src/director/index.ts` (`rebuild`) does not scroll in the click task, because Flip holds waiting blocks relative to their parent and a scroll there would make them jump. The browser's scroll anchoring keeps the visible block in place. `rebuild.spec.ts` "a rebuild started on a scrolled page keeps the block being read in view" asserts only that the block still touches the viewport | The test should assert that the block's top moves by at most 1 px, on both engines |
| SR-R-19 | The click task (getState, style recalculation, timeline set-up) pushes INP over 150 ms | Measured, passing (headless Chromium). Mitigation differs from the plan | The 4c run measured the longest input event at about 88 ms at 4x (test asserts 150 ms). The click task holds two measurements, the Flip state, the plan and schedule, and the timeline build. PLAN §9 says the timeline is built in the next frame. The code builds it in the click task | If a real device is slow, move the timeline build to the next frame, as PLAN §9 says |

Risks found while writing this section. They are not yet in PLAN §9. The owner decides whether to add them
there (new IDs, SR-R-21 and up).

| ID | Risk | Evidence | Impact | Suggested next step |
|----|------|----------|--------|---------------------|
| N-1 | The performance numbers come from headless Chromium with CPU throttling, on the default desktop viewport. No real device, no WebKit numbers and no field INP | `tests/perf/rebuild.spec.ts` (Chromium only, no viewport set) | SR-NFR-05 and SR-NFR-09 rest on one headless run | Run the perf spec on a real phone, and add Lighthouse CI (4h, 5). Keep the headless numbers marked as a guide |
| N-2 | The phone cast (three cursors at 390 px) is not exercised by the rebuild tests, which use the default desktop viewport | `tests/e2e/rebuild.spec.ts`, `castFor()` in `src/director/index.ts` | A fault that only appears on a phone would not be caught | Add phone-width rebuild tests in 4e (SR-FR-18) |
| N-3 | The reduced-motion path and the first click before the director loads have no test | `src/scripts/enhance.ts` (the branches on `reduced.matches` and `director`) | A regression could load GSAP under reduced motion, or skip the switch, unseen | The 4e network-log assertion and reduced-motion e2e on both engines (SR-R-07) |
| N-4 | `rebuild:done` reports `interrupted: true` for a resize, a scroll, a hidden tab and `dispose()`, as well as for a new click | `src/director/index.ts` (`skip` calls `end(true)`) | The 4d live region must not announce these as cancelled | Decide the wording before 4d. A separate reason field would make it clear |
| N-5 | If building a timeline throws, the layout stays switched, with no cursors, and the error is only logged | The `catch` in `rebuild()`. No test forces a throw | A silent partial state for the visitor | A test that forces a throw, so the fallback is checked |
| N-6 | Node version: `npm run build` fails on Node 22.23.2, which Astro does not support (it needs 22.23.4 or later). `.nvmrc` pins 22.24.0. This is SR-R-11 on this machine. The build still wrote `dist/` and exited with status 1 | `npm run build` in the 4c pass; `.nvmrc`; `package.json` `engines` | A build or e2e run on the wrong Node can give a partial `dist/` and wrong sizes | Run `nvm use` (reads `.nvmrc`) before each build. Check `node -v` first when a build or size check looks wrong |
| N-7 | The typing overlay measures character positions in the click task. If the webfont has not loaded by then, the positions come from the fallback font | `src/director/dom/typing.ts`, `measure.ts`. Not tested | The typed text could be a few pixels off | Check that the fonts are ready before the first click, or measure after `document.fonts.ready`. Verify before changing |
| N-8 | The view after a switch on a scrolled page depends on the browser's scroll anchoring. Engines differ in how and when they anchor. The director ends a rebuild on any later scroll of more than 1 px, but it does not correct the position itself | `src/director/index.ts` (`rebuild`, `onScroll`), `rebuild.spec.ts` (scrolled page), and the comment in `rebuild` | A block the visitor reads could move on one engine, and the current test would still pass | Assert the block's top within 1 px on both engines. If one engine fails, decide whether the director should correct the position. Flip's parent-relative holds make that a design change (SR-R-15) |

## Old static site (R-01 to R-13)

Each item was seen in the code or the git history on 2026-12-06. Highest priority first. Each has
a suggested mitigation. These items describe the old static site on `main`, not the Astro site on
this branch. They stay here until the merge.

| ID | Risk or debt | Evidence | Impact | Suggested mitigation |
|----|--------------|----------|--------|----------------------|
| R-01 | Dead module import | `assets/system.js` imports `effects/fx.js` relative to `assets/`, and its comments name an objects folder (`assets/objects`). Neither folder exists. No page sets `data-fx`, so the path is not reached today. | A future page that sets `data-fx` would fail to load its effects | Remove the import and comments, or add the missing folder before any page uses the attribute |
| R-02 | Catalogue lists moments that do not exist | `assets/moments/index.json` declares 18 moments. Five are marked retired. Three moment folders exist: `word-highlight`, `picture-develops`, `pinned-chapters`. | Confusion for maintainers about what is available | Trim the catalogue to the folders that exist, or mark the other entries clearly |
| R-03 | Broken references in comments | Kit comments cite a folder of reference notes (for example `references/system.md` and `references/motion.md`). That folder is not in the repository. | Readers cannot follow the rules the comments cite | Copy the needed rules into `docs/` or remove the citations |
| R-04 | No automated checks | No test files, no workflow folder and no lint config (`git ls-files`) | Broken links, missing images and layout regressions reach the live site | Add a link and image check that runs on each push, or a small browser smoke test |
| R-05 | Navigation written twice | The navigation is in `scripts/build_case_pages.py` and in `index.html` | The two copies can drift | Generate the hub's navigation too, or check both in review |
| R-06 | Generated files overwritten | The five case-study HTML files are overwritten on each run | Hand edits are lost | Keep the rule in `CLAUDE.md` visible; review the diff after each run |
| R-07 | Template-like text in a published page | `automation.html` (line 227) has a code excerpt with a GitHub Actions expression in double braces. Jekyll (the default Pages processor) may read double braces as Liquid (inferred). | Low: the excerpt could render wrongly if the file were processed | Escape the excerpt, or keep the rule that the file is not processed |
| R-08 | Near-duplicate root notes | Pairs of notes with near-identical names sit at the root, for example `IndexPage.md` and `index-page.md`, `CV.md` and `cv-document.md`, `Stylesheet.md` and `shared-stylesheet.md`, `DevServer.md` and `dev-server.md` | Readers cannot tell which note is current | Keep one note per topic, or move the notes under `docs/` |
| R-09 | Contact address in plain text | The address appears in `mailto:` links in `index.html` and `scripts/build_case_pages.py` | Spam harvesting | Keep the `mailto:` link, or use the form path that `assets/system.js` already supports once an endpoint is set ([ADR-0006](../04-adr/0006-contact-by-mailto-link.md)) |
| R-10 | Dependence on external services | Google Fonts, the AI Resume Builder Demo and the profile links | A failed external service changes how a page looks or loses a link | Self-host the fonts, and check the demo link on each release |
| R-11 | Agent instruction file in the repository | `Instruction.md` is written as instructions to an automated tool, not to readers | A reader or tool may follow it by mistake | Move it out of the repository, or label it as an archived note. These docs do not follow it. |
| R-12 | Public publishing of every root file | GitHub Pages publishes the repository root ([ADR-0004](../04-adr/0004-publish-repo-root-with-github-pages.md)) | Notes, drafts and internal rules are public | Keep internal notes out of the root, or in a folder that is excluded from the site |
| R-13 | Injected files in past history | Commit `17e73f1` (2026-11-01), titled "fix: remove injected malware", deleted `.vscode/tasks.json`, `.vscode/settings.json`, a `.gitignore` line and a set of font files under `images/pos/`. The current tree has no `.vscode/` folder. | A repeat injection could go unnoticed if commits are not reviewed | Review every commit that adds editor task, hook or build files; check the history after each change from an unknown author |

**Evidence:** `assets/system.js`, `assets/moments/index.json`, `automation.html`, `git log` (commit `17e73f1`), `git ls-files`, `Instruction.md`, `README.md`
