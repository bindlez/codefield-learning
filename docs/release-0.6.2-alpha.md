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

## Hosting and performance

- The production site adds `/robots.txt`, `/sitemap.xml`, and preview `noindex`.
- Content-hashed route bundles receive one-year immutable caching.
- HTML revalidates, so a new deploy is visible.
- The UI history gallery lazy-loads six full-size captures (about 2.5 MB) with intrinsic dimensions.

## Checks

- Playground layout audit: **330/330**.
- Focused scene, completion, and run-output tests: **48/48**.
- UI history checks: **3/3**.
- Full unit run: one unrelated browser-lab motion test timed out; it is outside the cockpit change.

## Try it

<https://codefield-y3obq4.freebuff.site/app/> · [Launch story](../app/blog.html) · [Creation process](./creation-process.md)
