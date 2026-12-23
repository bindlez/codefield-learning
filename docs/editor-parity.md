# Editor parity audit (CF-01)

Baseline: Codefield 0.4.0-alpha, branch `main`, commit `1a636b8` (22 November 2026).

Scope: the six code-editing surfaces named in the backlog: Playground, Practice, Learn checkpoint, Notebook, Comparison editor and Floating editor. The Voice workspace, Algorithm Studio and Projects also mount the editor, but they are outside this audit.

Method: read each surface entry point and HTML, then run the parity cases below in a local browser. The values below describe the committed baseline. Uncommitted local changes in the working tree are not part of this audit.

## Capability matrix

| Surface | Implementation | Editor mount | Toolbar and controls | Languages | Completion | Selection and inspection | Persistence | Run | Accessibility |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Playground** | `app/index.html` + `app/app.js` (with `studio.js`, `ai.js`) | `src/editor.js` `createEditor('#editor', …)`; auto-indent, line numbers, highlighting | Find bar (previous, next, close), Indent, Ask AI, Copy, Download, Reset session, Run code, version history (save, restore, delete, up to 50), notes, AI studio, reference search, pop-out | Ruby, JavaScript, Rust, C++, Python, C# | Custom `complete` method suggestions plus explorer highlight | Full Method Explorer: receiver type, methods, parent path, guides; Code Map static chips | `localStorage` `codefield.workspace.v2` (notes, history up to 50, versions, custom problems); each visit starts from starter and keeps the previous draft as a version; syncs to Floating window | Run code or Ctrl/Cmd+Enter; Ruby, JavaScript and Python run in browser workers (session persists until reset, reload or language switch); Rust, C++ and C# are sent as fresh programs to Rust Playground or Compiler Explorer; opt-in Auto-run live preview (900 ms workers, 1200 ms remote, 45 s remote timeout) covers Ruby, JavaScript, Rust and C++ only | Labelled editor; completion listbox with `aria-activedescendant`; output `role="log"` and `aria-live`; keyboard find and run; text-button toolbar; not screen-reader tested |
| **Practice** | `app/practice.html` + `app/practice.js` (judge, briefings, variants, trace) | `src/editor.js` `createEditor('#practice-editor', …)`; auto-indent, line numbers, highlighting | Language select, Reset code, Approach name, Save solution, Saved solutions, Open, Run examples, Hint, Show a reference, Live trace toggle, Try a harder version / Return to original, problem filters, Next/Random path, timed practice | JavaScript, Ruby, Python, Rust, C++, C# | `sharedCompletion` for the selected language | JavaScript only method card; other languages return early | `localStorage` `codefield.practice.v1` (drafts keyed by problem slug, language and variant, attempts, saved solutions); last problem `codefield.practice.last.v1`; sprint `codefield.practice.sprint.v1`; trace toggle | Run examples or Ctrl/Cmd+Enter; JavaScript, Python and Ruby check supported function examples through the example wrapper; Rust, C++ and C# run as complete programs with your own test calls; Live trace covers simple JavaScript assignments and compatible Python/Ruby examples (first example only) and shows a fallback otherwise | Labelled editor; results and trace regions use `role="log"` / `aria-live`; status regions; no find, copy, download or indent toolbar buttons; not screen-reader tested |
| **Learn** | `app/learn.html` + `app/learn.js` (curriculum, notebook) | `src/editor.js` `createEditor(editorHost, …)` in the checkpoint card; auto-indent, line numbers, highlighting | Checkpoint language select, Run & check, Hint, Reset, Show solution, Use as my draft, Mark this lesson done; lesson example Run, Copy, Ask coach, Open in editor; notebook panel | Ruby, JavaScript, Rust, C++, Python, C# | `sharedCompletion` for the selected checkpoint language | JavaScript only method card; other languages return early | `localStorage` `codefield.learn.v1` (drafts keyed by lesson id, or id plus language for non-JavaScript; lesson progress) | Run & check runs the checkpoint through `runProgram` in a fresh worker for interpreted languages and remote services for Rust, C++, C#; compares output with the checkpoint expectation where present and offers self-review otherwise | Checkpoint actions use `role="status"`; language select has `aria-label`; lesson area is `aria-live`; editor is labelled; no find, copy or download controls in the checkpoint editor; not screen-reader tested |
| **Notebook** | Slide-over panel created by `app/notebook.js`, opened from Learn | `src/editor.js` `createEditor('#notebook-editor', …)`; auto-indent, line numbers, highlighting | Language select, Run, Ask coach, Reset example, close button; backdrop and Escape close the panel | Ruby, JavaScript, Rust, C++, Python, C# | JavaScript only (`javascriptCompletion`); other languages have no suggestions | JavaScript only method card; other languages return early | `localStorage` `codefield.notebook.v1`; drafts keyed by title for JavaScript or title plus language for other languages, saved after a 250 ms debounce; Reset clears the current draft | Run executes through `runProgram` in a fresh worker for interpreted languages and sends Rust, C++ and C# to remote services; output is a `role="log"` preformatted block | Labelled editor and language select; output `role="log"`; close button has `aria-label`; focus moves to the editor on open; Escape closes; not screen-reader tested |
| **Comparison** | "Compare languages" tab in `app/studio.js`; up to 4 cards | `src/editor.js` `createEditor(mount, …)` per card; auto-indent, line numbers, highlighting | Per card: language select, Run, Remove, Draft translation from main editor, Use this draft; Add workspace; changing language resets that card to the starter | Ruby, JavaScript, Rust, C++, Python, C# | None | None: no method card, method explorer or code map | `localStorage` `codefield.studio.v1` under `comparisons` (card id, language, code); separate from the main editor draft | Run in card: Ruby, JavaScript and Python run in a fresh browser worker; Rust, C++ and C# are sent to Rust Playground or Compiler Explorer with a note above the card; re-run, remove and language change stop the previous run; 45 s remote timeout | Language select has `aria-label`; output has `role="status"`; editor is labelled; text buttons; no run keyboard shortcut; not screen-reader tested |
| **Floating** | `app/floating.html` + `app/floating.js`; opened by Playground pop-out or standalone | `src/editor.js` `createEditor('#editor', …)`; auto-indent, line numbers, highlighting | No toolbar; drag LIVE RESULT to move the window; Escape closes; language and code follow Playground messages | Ruby, JavaScript, Rust, C++, Python, C# (inherited from Playground) | None | Static Code Map chips from `inferVariables`; clicking a chip selects the assignment name; no method docs | `localStorage` `codefield.floating.draft` saved on each change; standalone restores it; when opened by Playground, edits also sync to the opener and Playground saves them | Auto-run 1.5 s after typing pauses through `runProgram`; Ruby, JavaScript and Python run in fresh workers; Rust, C++ and C# are sent to remote services; a version counter and abort discard stale results | Result uses `role="status"`; editor is labelled; Escape closes; drag handle is pointer-only and has no keyboard move; not screen-reader tested |

## Capability differences

### Controls

Playground has the richest toolbar: find, indent, copy, download, reset, versions, notes and AI. Practice keeps problem-specific controls (reset, approach save/open, run, hints, reveal, trace, harder version). Learn keeps lesson controls (run and check, hint, reset, solution) and copy on examples. Notebook has run, ask coach, reset and close. Comparison has per-card run, remove and translation. Floating has no toolbar at all. Every surface builds its own controls instead of sharing one toolbar.

### Languages

All six surfaces support the same six languages: Ruby, JavaScript, Rust, C++, Python and C#. Language lists come from the shared options helper or tokenizer map, except that Playground and Practice also have static option lists in HTML. Known highlighting limits: C# reuses the C++ tokenizer, and Ruby highlighting is incomplete for interpolation and heredocs.

### Completion

Playground uses its own worker-backed completion and explorer. Practice and Learn use `sharedCompletion` for all languages. Notebook offers suggestions only in JavaScript. Comparison and Floating have no completion. This is the largest editing parity gap.

### Selection and inspection

Playground has the full Method Explorer, guides, parent path and reference search. Practice, Learn and Notebook show the method card only for JavaScript selections. Floating shows a static code map of inferred variables. Comparison has no selection inspection. Non-JavaScript inspection is missing on every surface except Playground.

### Persistence

Each surface owns a separate storage key and draft shape: `codefield.workspace.v2`, `codefield.practice.v1`, `codefield.learn.v1`, `codefield.notebook.v1`, `codefield.studio.v1` and `codefield.floating.draft`. Drafts are kept per language in Playground, Practice, Learn and Notebook, and per card in Comparison. Playground starts each visit from the starter and keeps old drafts as versions; the other surfaces restore the last draft. Restoring drafts is best-effort and depends on browser storage.

### Run

Interpreted languages run in browser workers on all surfaces. Rust, C++ and C# use Rust Playground or Compiler Explorer. Playground and Comparison disclose the remote destination; Learn and Notebook call the same runner but show "fresh worker" status for every language, so the remote destination is not visible there. Playground and Practice support Ctrl/Cmd+Enter; other surfaces do not. Only Practice offers live trace, and only for some languages and problem shapes. Floating auto-runs after a pause, and Playground offers opt-in auto-run.

### Accessibility

All surfaces inherit the shared editor's labelled textarea, line-number gutter and optional completion listbox. Status and output regions mostly use live-region roles. The gaps are the pointer-only Floating drag handle, no run shortcut outside Playground and Practice, inconsistent labels on icon-only buttons, and no automated or recorded screen-reader, mobile-input or cross-browser verification.

## Reproducible parity cases

Run these cases in a local browser against `node server.js` (http://127.0.0.1:8765/). Record pass or gap for each surface. A change to a surface should update this matrix and the matching test in `tests/editor-parity.test.js`.

### PC-01 — Editor boot, typing and indentation (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** Open the surface. Click the editor and type `function solve(x) {`, press Enter, type `let total = x + 1;`, then type `}`. Type `(x` to check bracket pairing. Press Ctrl/Cmd+] on a new line.
- **Expected:** Line numbers update in every surface. Enter keeps indentation inside braces. Typing `(` inserts `()` and places the caret inside; typing `)` over an existing `)` skips it. Ctrl/Cmd+] inserts two spaces. Highlighting follows the tokenizer for the selected language; record any language with weaker highlighting (C# uses the C++ tokenizer; Ruby interpolation and heredocs are incomplete).

### PC-02 — Toolbar controls (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** Inspect each surface for Find, Indent, Copy, Download and Reset controls. Open each surface's menus and cards.
- **Expected:** Playground has Find, Indent, Copy, Download, Reset session, version history and notes. Practice has Reset code and the problem-specific controls but no Find, Copy, Download or Indent buttons. Learn has Copy on lesson examples and Reset on the checkpoint. Notebook has Reset example only. Comparison has per-card Remove and resets code when the language changes. Floating has none of these controls. Any new control must be added to the matrix.

### PC-03 — Completion (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** In each surface with a completion list, select Ruby or JavaScript. Type `word = "hello"`, press Enter, type `word.` and wait 250 ms. Repeat with a Rust `String::from("hi")` receiver in a surface that supports Rust.
- **Expected:** Playground, Practice and Learn show method suggestions for supported receivers in all languages. Notebook shows suggestions in JavaScript only. Comparison and Floating show none. Arrow keys move the highlight, Enter or Tab accepts, and Escape closes the list in every surface that shows it.

### PC-04 — Selection and inspection (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** Type `word = "hello"` and then `word.chars.tally`. Select `tally` or click it and wait 200 ms. Repeat in a Ruby surface.
- **Expected:** Playground opens the Method Explorer with the receiver type, method list, guide and parent path. Practice, Learn and Notebook show the method card for JavaScript only; Ruby shows no card. Floating updates the Code Map chips and clicking a chip selects the assignment name. Comparison shows nothing. Record any method card that appears for a non-JavaScript language.

### PC-05 — Draft persistence and language switch (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** In each surface, type a unique marker in the default language. Switch to a second language and type a second marker. Switch back. Reload the page and reopen the same problem, lesson, notebook, comparison card or floating window.
- **Expected:** Playground starts from the starter after reload and keeps the previous drafts as "Previous draft" versions that can be restored. Practice restores the draft for each problem, language and variant. Learn restores the checkpoint draft for each lesson and language and keeps lesson progress. Notebook restores drafts keyed by title and language after the 250 ms save delay. Comparison restores each card's language and code. Floating restores its last standalone draft, or follows Playground when opened from Playground. Record any lost draft or shared key.

### PC-06 — Run and execution disclosure (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** Run a hello-world program in JavaScript, Python, Ruby, Rust, C++ and C# from each surface: click Run, Run and check, or Run examples. In Floating, wait 1.5 s after typing. In Playground, try Auto-run both off and on.
- **Expected:** JavaScript, Python and Ruby produce output from browser workers. Rust, C++ and C# produce output or errors from Rust Playground or Compiler Explorer. Playground and Comparison show the remote destination; Learn and Notebook do not show the destination even though compiled languages are sent remotely (documented gap). Practice checks function examples for supported shapes and runs whole programs otherwise; Live trace explains its fallback for unsupported shapes. Floating auto-runs after a pause and discards stale results. Playground Auto-run sends nothing before it is enabled.

### PC-07 — Accessibility and keyboard (Playground, Practice, Learn, Notebook, Comparison, Floating)

- **Steps:** Using the keyboard only, tab to each editor, open and close completion, run code, close Notebook and Floating, and change the language select. Repeat with a screen reader (NVDA or VoiceOver) if available.
- **Expected:** The editor textarea has an accessible name. The completion list exposes listbox and option roles with `aria-activedescendant`. Output and status regions announce results. Notebook close and find icon buttons have labels. Escape closes Notebook and Floating. Ctrl/Cmd+Enter runs in Playground and Practice only. The Floating drag handle cannot be operated by keyboard (documented gap). Record screen-reader results; automated assistive-technology verification is still pending.
