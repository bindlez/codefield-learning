# Language reference verification

This record covers the completed language-reference documentation pass. It is a verification note, not a claim that every language feature was exhaustively tested.

## Automated checks

Run from `Codefield-Current`:

```bash
npm run build
node --test tests/*.test.js
```

Results from the completed pass:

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

## What remains unverified

- Every method row was not clicked one by one. The completion and index checks are catalogue-driven, with representative popup checks by language.
- C, Go, and Java quick-reference inserts are tested for complete-program shape, but every example was not separately compiled in this pass.
- Compiled-language execution against real remote providers was not re-tested end to end here; local toolchain availability varies by machine.
- Browser checks used Chromium on the development machine. Other browsers, physical mobile devices, screen readers, and assistive technology were not exhaustively tested.
- The catalogues are curated learning references, not complete standard-library inventories. Methods outside them remain valid in the language and are covered by the official reference.
- Official documentation content and availability are controlled by the documentation providers, not Codefield.
