# Codefield 0.6.2-alpha — cockpit notes

This release is about the moment after the code runs. The workspace had the features; this pass made the run, the method explorer, and the surrounding controls agree.

## Playground

- The method explorer now stays on the receiver while completion is open. Typing `word.ch` keeps `String` methods visible and centers `chars` in the list.
- Accepting `chars` keeps the reader on `String#chars`, even though the result is an `Array`.
- Auto-run maps simple programs, not only loops and branches. `word.chars` gets a real Run Atlas.
- The Run Atlas and Live Result follow the same trace step instead of restarting at step zero.
- Short Atlas bands show a compact value line, or the value in the step header, instead of the false “No local values” note.
- The desktop code tools stay on one row. The full Download label remains on wide screens; narrower desktops use a compact icon.
- The desktop cockpit is taller. The editor and Code insights share the left column; Methods and Live Result run longer beside them. The full Run Atlas now snaps into the Live Result column, hidden behind an Auto-run / Run switch until the learner asks for it or starts a run. A successful run returns to Auto-run; a failed run keeps Run Output in front.
- The floating Brain pill no longer covers the Atlas on short desktop screens; Brain stays in the header.

## Learning and practice

- The live result, method path, and parent path keep the same step and owner through a run.
- The same fixes apply at 1440, 1366, 1024, and 390 widths. Medium and phone layouts keep their own structure.

## Method explorer proof

- The cockpit, six-row shortlist, method detail, browse-all modal, 900 px frame, 780 px frame, and 390 px phone sheet are captured in [the visual matrix](./method-visual-matrix.md).
- The five-width browser contract is in `tools/method-explorer-check.mjs`; it passes at 1440, 900, and 780, and the 390 px Browse-all dialog step remains open. The render budget is in `tools/method-render-budget.mjs`.
- The matrix is partial: a long-description state, the build hash, and reviewer sign-off remain open in `VISUAL-01`. Phone touch and screen-reader proof for the sheet is still open; the screenshots do not claim it.

## Hosting and performance

- The 15 pages that loaded the 37.8 KB workspace palette now load it only when Appearance or a saved light/custom theme needs it.
- The Playground loads its language runtime on the first editor keydown, editor focus, or Run, not on page paint.
- The Python reference worker releases its VM after a quiet minute, including after a failed lookup.
- The service worker registers after first paint and an idle window, and keeps the palette ready for offline Appearance.
- The production site adds `/robots.txt`, `/sitemap.xml`, and preview `noindex`.
- Content-hashed route bundles receive one-year immutable caching.
- HTML revalidates, so a new deploy is visible.
- The UI history gallery lazy-loads seven full-size captures with intrinsic dimensions.

Measurements and limits are in [the performance notes](./performance-notes.md).

## Checks

- Playground layout audit: **330/330**.
- Focused scene, completion, and run-output tests: **48/48**.
- UI history checks: **3/3**.
- Full unit run: **1,002 tests, 999 pass, 3 skipped, 0 fail**; the Book Code Lab browser test passes 1/1.
- Result tabs: **35/35** checks pass at 1440, 1024, 780, 390, and 320.
- Motion mode: **22/22** checks pass at 1440 and 390.
- Method explorer: the browser contract passes at 1440, 900, and 780; the 390 px Browse-all dialog step remains open. The 100-row render budget passes; the seven captured states are in [the visual matrix](./method-visual-matrix.md).

## Try it

<https://codefield-y3obq4.freebuff.site/app/> · [Launch story](../app/blog.html) · [Creation process](./creation-process.md)
