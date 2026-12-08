# Language reference verification

This record covers the completed language-reference documentation pass. It is a verification note, not a claim that every language feature was exhaustively tested.

## Automated checks

Run from `Codefield-Current`:

```bash
npm run build
node --test tests/*.test.js
```

Results from the initial completed pass (kept as history; the current count is in the Rust Atlas section below):

- `npm run build` completed successfully and produced the route bundles for the app.
- The full Node test suite completed with **501 passing tests and zero failures**. Three compiler-dependent tests were skipped in the default run; they are opt-in with `CODEFIELD_TEST_COMPILERS=1`.
- The language-reference tests cover all 11 field guides, catalogue-to-suggestion parity, enabled official hosts, descriptions and signatures, static filtering, and the complete-program shape of the C, Go, and Java quick-reference examples.
- The completion tests cover C#/Java call insertion, bare properties, C# method/property distinction, and the native C/Go/Elixir call shapes.

Use `node --test tests/*.test.js` again for the exact current count after later changes.

## Browser checks

Checked in the local Chromium preview at `127.0.0.1:8765`:

- every language could be selected and rendered a field guide;
- the field-guide sections, facts, load-into-editor action, and full method index rendered;
- the method filter updated the visible rows and count;
- the method filter cleared back to the full index and kept focus in the filter;
- the tree responded to ArrowDown navigation with one tab stop and the next page focused;
- browser back/forward restored both the selected language and its last page;
- an official page loaded inside the local reader, with its content visible in the frame;
- C# and Java completion suggestions inserted calls such as `ToUpper()` and `toUpperCase()`;
- C# properties stayed bare, and C# array/scalar static helpers were absent from instance suggestions;
- Rust unsigned catalogues did not offer `abs` or `is_negative`;
- C function suggestions showed a description rather than only a signature;
- C# `String.Join` was absent from the instance index and `Chars` was not offered as a callable;
- the method-index intro described C, Go, and Elixir as functions/package callables rather than instance methods;
- the reference page had no horizontal overflow at a 390 px viewport;
- the checked browser sessions produced no console errors.

## Official links

The 199 official shelf URLs used by the 11 languages were checked during this pass and returned HTTP 200. Links remain external and can move later; the official site is always the authority.

## Rust Atlas pass (December 2026)

This pass added the Rust Atlas and expanded the Rust shelf from 20 to 48 official pages and from 2 to 9 curated examples.

- `node tools/build-routes.js` regenerated the route HTML and bundles successfully.
- `node tools/validate-content.js` passed for all 7 content packs.
- The full Node test suite completed with **621 tests, 618 passing, 3 skipped, 0 failures**. The skipped tests are the existing opt-in compiler/cache checks.
- `tests/rust-atlas.test.js` checks the seven-route structure, all 32 stops, six routes with examples, the four-week plan, the six drills, every shelf URL, and every Rust example. It also tests the centralized page/course links, rejects a surviving Deep Path path parameter, and covers the header visibility helper. All 9 examples compiled and ran under `rustc --edition=2021`.
- The 48 Rust shelf pages and 32 atlas stops returned HTTP 200 in a link check. Atlas sources include official Rust docs, the Rustonomicon, the Async Book, the Embedded and WebAssembly books, Tokio, Axum, Effective Rust, Rust Atomics and Locks, Miri, and the Rust users forum.
- In the local Chromium preview, the atlas rendered all 7 routes, 32 stops, the plan table, and 6 drill cards with no console errors. **Read here** opened the Book inside the docs reader; **Load “Ownership ledger”** put the example into the editor and reported success.
- Every Rust lesson in Learn now shows the atlas link in its header, derived from the active track's language, and the Learn track picker has a “Rust resources → The Rust Atlas” entry. The atlas CTA opens Seminar 01 without the unsupported Deep Path query parameter.
- The atlas reading mode widened the manual to 761 px at 1440 px and left the editor 349 px. The four-week table measured 675 px inside that column and did not scroll sideways.
- At 320 px the atlas remained stacked: the article was 298 px and the plan card 270 px. At 390 px the article was 368 px, the plan card 340 px, and the manual began about 182 px below the viewport top. Neither width had horizontal overflow.
- The dual layout starts at 600 px. At 600 × 900 the grid measured 292 px for the manual and 280 px for the workbench; the reader was 292 px, the manual 290 px, the plan 262 px, the six drills 262 px, and the key numbers four 127 px cards in two rows. The compact code editor was 254 × 220 px, the workbench was sticky at 181 px with a 602 px height, **Run** was at y = 589 and the output at y = 706. The editor host was a 220 px flex pane with a 1,190 px scroll height, so its below-code tools were reachable by scrolling; there was no horizontal overflow. At 640 × 900 the grid measured 332 px for the manual and 280 px for the workbench; the article and plan were 330 px and 302 px, the key numbers were two 147 px cards, the guidance and drills were one column, and the compact code editor was 254 × 220 px. The workbench was sticky at 119 px below the simulated header and fit its 610 px content without internal workbench scrolling. The editor host was a 220 px flex pane with a 1,222 px scroll height; type-actions (135 px) and insights (427 px) remained below the code with `display: block` and `flex: 0 0 auto`, and the explorer dock became a two-row grid, so all stayed available by scrolling the editor. **Run** was at y = 597 and the output at y = 714 inside the 900 px viewport.
- At 700 × 900 the dual grid was 392 + 280 px, with a 390 px article, 362 px plan, two 177 px stats, and the same 254 × 220 px code editor. At 844 × 900 it was 536 + 280 px, with a 534 px article, 506 px plan, two 249 px stats, and a 254 × 220 px editor.
- At 850 × 900 the plan returned to two columns and the stats to four: the grid was 542 + 280 px, the article 540 px, the plan 512 px, the stats 122 px each, the guidance 166 px each, the drills 251.5 px each, and the editor 254 × 240 px. At 932 × 900 the readings were 619 + 285 px, 617 px article, 589 px plan, four 141 px stats, three 192 px guidance cards, two 290 px drills, and a 259 × 240 px editor. At 1080 × 900 the grid was 721 + 331 px, the article 719 px, the plan 691 px, four 167 px stats, three 226 px guidance cards, two 341 px drills, and a 305 × 240 px editor.
- Short-height mode now applies through 720 px. At 844 × 390 the workbench measured 280 × 255 px with a 253 px client height and 253 px scroll height, so it did not nest a scroller. Its rows were 139 px for the code editor, 44 px for the actions and 46 px for the output; **Run** was at y = 333 inside the 390 px viewport. At 640 × 360 the workbench was 280 × 225 px with a 109 px code row and **Run** at y = 303. At 600 × 400 it was 280 × 265 px with a 149 px code row, **Run** at y = 343 and output at y = 391. At 844 × 461 the code row was 210 px with **Run** at 404 and output at 452; at 844 × 500 it was 249 px with **Run** at 443.
- Wide short windows keep their chrome: at 844 × 600 the head, shared tools and file trigger remained visible above a 206 px code row, with **Run** at y = 543 and output at y = 591; at 844 × 720 the code row was 326 px and **Run** at 663; at 1024 × 700 the code row was 306 px, **Run** at 643 and output at 691; at 760 × 700 the code row was 290 px. At 760 × 520 the chrome stayed visible above a 110 px code row and the workbench was 383/383. At 760 × 519 the chrome was hidden and the code row grew to 268 px. Every one of these workbenches had client height equal to scroll height, and the page had no horizontal overflow.
- After Run the new result is scrolled into view when needed. With real CDP mouse events and the JavaScript starter, output was fully visible at the bottom edge after Run: 844 × 390 scrolled 37 px to put output at 344–390; 600 × 400 scrolled 37 px to 354–400; 1024 × 700 scrolled 37 px to 654–700. The status changed to **Finished** and the output determinant was produced in each case. This removes the previous dependency on discovering a page scroll. At 844 × 721, where the normal compact layout resumes, the same Run moved the page 96 px and placed the output at 607–721, so the 720/721 transition no longer leaves the result partly below the fold.
- On non-Atlas pages in short viewports the toolbar copy is hidden too, so the workbench starts at y = 181 instead of being pushed below a taller toolbar. **Run** was also clicked successfully at 600 × 900, 640 × 900 and 844 × 390 on a JavaScript page.
- At 568 × 320 the page stayed on a 548 px single column, kept the editor lazy (0 children), and had no horizontal overflow. At 599 × 900 it was still a 579 px single column; at 600 × 900 it switched to the 292 + 280 px dual grid. The 600 px floor is therefore the first width with two usable panes: below it the page stacks rather than forcing a sub-290 px manual.
- The 599/600 boundary behaved as intended: 599 px stayed a 579 px single column, while 600 px switched to the 292 + 280 px dual grid. The document scroll width stayed below the viewport at 320, 390, 568, 599, 600, 640, 700, 844, 850, 932, 1080, 1081, 1281, 1361 and 1440 px.
- Mobile Atlas controls measured 44 px for **Read here**, **Mark done**, the route selector, **Jump to stop**, and **Back to top**; the route selector replaced the chips at 1080 px and below; Expand all/Collapse all were 42 px. A coarse-pointer rule raises page rows, selects, toolbar buttons and Atlas actions to 42 px on touch screens above the phone layout; it was inspected in CSS, not exercised with a physical touch pointer. At 850 px and wider the key numbers used four columns and the guidance cards three; at 600–849 they used two and one. The editor's current-value strip was constrained at 320 px so it no longer created sideways page scroll.
- The mobile navigation rail became a full-height 340 px drawer at 1080 px and below, opened by **Browse pages**. The button used the measured header height directly. The header resolved to 56–64 px across checks, and the bar stayed flush with it at 320, 390 and 844 px (56 px in the final 320 × 568, 390 × 844 and 844 × 390 checks). The 44 px close button stayed visible while the drawer scrolled; close, backdrop, Escape, a page choice, a language change and an example choice each closed it. It locked document scroll with a fixed-body fallback: opening at 2000 set the body to `position: fixed` and `top: -2000px`, closed the page gap, and closing restored scroll 2000. It made the site header inert as well as the page body, wrapped Tab from the last rail control to the first, kept focus on the close button when opened, and returned focus to **Browse pages** without changing scroll. A page choice at 844 px restored the locked position and then reset to 0.
- At 1081 and 1281 px the atlas was one full-width column: the article was 781 px at 1081 with a 708 px plan table, and 981 px at 1281 with a 897 px plan. At 1361 px the desktop split returned with a 711 px article and a 627 px table, and at 1440 px the manual was 778 px beside a 352 px grid column for the editor, with a 694 px plan table. The full editor chrome returned at 1081 px and above.
- In the mobile reading layout, **Jump to stop** at 390 px opened the ownership route at 210 px below the viewport top, clear of the sticky bar and header, and the drawer's close button remained hit-testable. The progress path was exercised from 0 to 32 and back to 0 in the preview: marking a stop updated the progress line, bar, route count, button state, and **Next up** card; the state survived a reload; **Reset progress** cleared both the UI and the `localStorage` entry. Desktop route chips and the mobile route selector both opened the right route, and Expand all/Collapse all toggled every route.
- The reading mode was removed when navigating from the atlas to the method index, and restored on returning to the atlas.

## Dual-layout and runtime performance pass (December 2026)

This pass supersedes the earlier single-column Atlas figures for 700, 844, 932 and 1080 px; those widths now use the side-by-side manual and sticky workbench.

- `node tools/build-routes.js` completed: 21 route entries, 88 JS files and 21 CSS files.
- The full Node test suite completed with **621 tests, 618 passing, 3 skipped, 0 failures**.
- `node tools/validate-content.js` passed for all 7 content packs; merged content is 7 paths, 144 tutorials and 161 problems.
- At 390 px the lazy editor was absent on first load (`#lr-editor` had 0 children and the page had 969 DOM nodes). Scrolling into the workbench mounted it: 6 children and 1,359 nodes; the compact code editor filled a 344 × 300 px row. The editor host was a 344 × 300 px flex pane with `overflow: auto`; type-actions (135 px), the mobile pad (50 px) and insights (332 px) computed `display: block` with `flex: 0 0 auto`; the explorer dock became a 368 px grid with two 180 px rows, both entries rendered at 180 px and scrolled internally, and the host's 1,207 px scroll height made everything reachable in the stacked phone layout. The previous eager mount measured 1,362 nodes.
- Loading an Atlas example from the manual at 390 px also mounted the editor, set the code, and brought the workbench to 108 px below the viewport top; the code input measured 300 px high. Content visibility is explicitly disabled at this width so the jump could not be displaced by a late-expanding plan or drill section.
- A resize sequence with the editor already mounted, 390 → 600 → 850 → 390 px, produced 300 → 220 → 240 → 300 px code heights, stacked → dual → dual → stacked grids, and workbench rows of 300 → 220 → 240 → 300 px. There were no console exceptions. This also exercises the explicit workbench grid rows that keep the actions and output below the editor whether or not the editor has injected its shared tools yet.
- At 640 px, forcing the plan and drill sections visible increased document height from 4,565 to 5,643 px: the `content-visibility` pass deferred 1,078 px, about 19% of the fully laid-out page. At 600 px the same check increased document height from 4,800 to 5,107 px, deferring 307 px. At 390 and 1081 px those sections report `content-visibility: visible`; at 1361 px they are auto, but all content was already within the rendered region, so no height difference was measured there.
- The page had no horizontal overflow at 320, 390, 568, 599, 600, 640, 700, 844, 850, 932, 1080, 1081, 1281, 1361 or 1440 px. The checked headless sessions produced no page exceptions.
- The local preview was also checked at 640 px after a fresh load: the grid measured 322 + 280 px, the code editor 254 × 220 px, and the workbench was sticky. The actual preview panel was not used for pointer-level editor typing; the code area was checked through DOM geometry and by loading a starter.

## What remains unverified

- Every method row was not clicked one by one. The completion and index checks are catalogue-driven, with representative popup checks by language.
- C, Go, and Java quick-reference inserts are tested for complete-program shape, but every example was not separately compiled in this pass.
- Compiled-language execution against real remote providers was not re-tested end to end here; local toolchain availability varies by machine.
- Browser checks used Chromium on the development machine. Mobile results came from viewport emulation and DOM activation, not a physical phone: real touch gestures, iOS Safari's dynamic viewport and safe areas, Android keyboards, and screen readers still need a device check. Progress controls were exercised through DOM activation rather than physical pointer input; the reset confirmation was stubbed for the test.
- Atlas progress is local to one browser origin. It is not synced between browsers or devices and is not a record of completed study.
- The catalogues are curated learning references, not complete standard-library inventories. Methods outside them remain valid in the language and are covered by the official reference.
- Official documentation content and availability are controlled by the documentation providers, not Codefield.
