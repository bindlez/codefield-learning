# Language reference

Codefield's language reference puts official documentation, an original field guide, a searchable method catalogue, and a runnable editor in one workspace.

Open `app/language-reference.html` after starting the local server:

```bash
node server.js
```

Then visit <http://127.0.0.1:8765/app/language-reference.html>. The page also works from static hosting, but the in-page official-docs reader needs the local server; in static mode the **Open original** links still work.

## What is in each language

Every reference language has:

- an **original eight-section field guide** covering its execution model, values, syntax, collections, methods, errors, and performance notes;
- a **method catalogue** generated from the same local data used by editor completion, with a filter, call shape, plain-language description, and official link for each entry;
- **curated runnable examples**, plus the editor's quick-reference examples;
- an **official-documentation shelf** with links grouped by core type or topic.

The official pages sit beside a real Codefield editor. Code blocks in a page can be loaded into the editor, edited, and run with **Run code** (or `Ctrl/Cmd+Enter`). Drafts and the last page for each language are kept in this browser.

Rust adds **The Rust Atlas** to its Codefield manual: seven curated routes through the language, the machine, APIs, async services, unsafe code, production tooling, and non-desktop targets. Each route names a small ordered set of books, documentation pages, courses, and community sources, says what to read and what to type, and ends with an outcome. The atlas also includes a four-week field plan, six build drills with completion proofs, and buttons that load matching examples into the editor. Every external stop is attributed and opens its original source; official `doc.rust-lang.org` pages can also be opened in the in-page reader.

## Coverage

| Language | Field-guide sections | Catalogued types | Indexed entries | Official shelf pages | Curated examples | Quick-reference entries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JavaScript | 8 | 9 | 78 | 20 | 3 | 12 |
| Python | 8 | 4 | 81 | 20 | 3 | 10 |
| Ruby | 8 | 4 | 114 | 21 | 3 | 20 |
| Go | 8 | 9 | 158 | 16 | 2 | 9 |
| Rust | 8 | 15 | 435 | 48 | 9 | 10 |
| C++ | 8 | 2 | 35 | 17 | 2 | 9 |
| C# | 8 | 10 | 133 | 18 | 2 | 10 |
| Java | 8 | 9 | 115 | 17 | 2 | 8 |
| Crystal | 8 | 6 | 80 | 17 | 2 | 8 |
| Elixir | 8 | 9 | 186 | 17 | 2 | 10 |
| C | 8 | 9 | 78 | 16 | 2 | 8 |

The entry count is a count of catalogue rows, not a count of unique method names: some rows repeat across related types or aliases. The catalogue is a curated learning reference, not a complete inventory of every language or standard-library member.

## The Rust Atlas

Rust's manual tree has a third local page, **The Rust Atlas**, beside the core field guide and the method index. It is a curated map, not a second reference manual:

- seven routes, each with four to six ordered stops and a concrete exercise;
- a stop can be a book, a standard-library page, a course, a tutorial, a tool, or a community source;
- every stop is labelled by kind (book, standard library, deep dive, practice, tool, community) and links to its original source; official `doc.rust-lang.org` pages can also be opened in the in-page reader;
- six of the seven routes link to a matching runnable example, which can be loaded into the editor;
- a four-week plan turns the routes into a build schedule with a proof for each week;
- six build drills cover a raw `MiniVec`, a hand-written `block_on`, a derive macro, a bounded channel, a C FFI boundary, and packaging a crate;
- a **How to use this atlas** strip sets the rhythm (pick, do, log), while route jump chips and expand/collapse controls make the long page navigable;
- each stop has a **Mark done** toggle, and a local progress line, per-route counts, and a **Next up** card keep the reader oriented. Progress is stored in `localStorage` for that browser only; there is no account or server record, and **Reset progress** clears it.

The atlas is deliberately opinionated. It favours a small number of durable sources over a long list, and it names each stop’s kind and origin so a reader can tell an official page from a community book. Only pages on `doc.rust-lang.org` are read inside Codefield; every other source opens on its own site. The official pages in the tree remain the authority for exact APIs and edge cases.

When the atlas is open, Language Reference gives the reading column more width than the editor. From 1361 px the wide desktop split is used. From 1081 through 1360 px the atlas is one full-width reading column, so a small laptop does not squeeze the reading column against the editor. From 600 through 1080 px the manual and workbench sit side by side: the manual takes the fluid column and the workbench is a sticky panel of roughly 280–331 px below the header and mobile bar. Below 600 px the layout collapses to one stacked column with the manual first and the workbench after it. The compact workbench puts the code editor first; the type actions, mobile pad, insights and explorer dock remain in the pane below it and are reachable by scrolling the editor rather than being removed. The explorer dock keeps both entries visible in two 180 px rows that scroll internally. In short viewports (720 px tall or less) the run note and toolbar copy are hidden and the workbench fills the available height with a flexible code row (roughly 100–470 px), a visible Run row and a 46 px output strip. At 760–1080 px wide and 520–720 px tall the workbench head, shared tools and file button stay visible (206 px of code at 844 × 600, 306 px at 1024 × 700); on narrower or shorter windows they are hidden so the code row stays usable. After Run, the page scrolls the output into view when it would otherwise start below the fold, so the result does not depend on finding a page scroll. The compact editor keeps the 220 px row at 600–849 px and 240 px at 850–1080 px when the viewport is tall enough for the normal compact layout. At 600–849 px the guidance cards and drills are one column, the key numbers are two across, and the four-week plan becomes labelled cards. At 850–1080 px the plan returns to two columns, the key numbers use four across, and the guidance cards use three. Below 600 px the same compact plan/card treatment is used, the route chips become a native route selector at 1080 px and below, touch targets grow to 42–44 px, and long-form prose is capped at a readable 74 characters. A **Back to top** link closes the long page.

On stacked layouts below 600 px the editor is mounted only when the workbench approaches the viewport, or immediately when a manual example, starter, or **Run** action needs it. This keeps the initial page from building the editor's roughly 390 DOM nodes; the same code editor appears when needed, with the compact chrome used at 1080 px and below. The Atlas plan and drill sections also use `content-visibility` in the side-by-side layouts (600–1080 px and above 1360 px), deferring over 1,000 px of off-screen layout at a 640 px viewport. Content visibility is deliberately disabled in the single-column flows, where expanding those sections during a **Load example** scroll could move the editor after the jump. Window-resize work is coalesced into one animation frame. These changes do not alter Atlas progress, drafts, examples, or execution.

At 1080 px and below the navigation rail becomes a full-height drawer opened by **Browse pages**, and that button stays pinned below the measured header height while the page scrolls. The 44 px close button, the backdrop, Escape, opening a page, changing language, or choosing an example closes it; page changes also reset the window scroll position whenever the atlas is in page flow (through 1360 px). The drawer locks document scroll with a fixed-body fallback and restores the exact position, makes the header and page content inert, keeps Tab inside the rail, and returns focus to **Browse pages** without jumping the page. The drawer and its page links are real buttons and controls, so the mobile layout does not depend on hover. Without JavaScript the rail falls back to its normal in-flow position.

## Using the method index

1. Choose a language.
2. Open **Codefield manual → Full method index**.
3. Filter by a method name, type, or description.
4. Follow **Official ↗** beside a row for the authoritative signature and edge cases.

The index shows members that can be used on an instance, including bare properties for C# and Java, plus functions and package/module callables for C, Go, and Elixir. C# and Java methods insert their parentheses; properties stay bare. Static helpers are intentionally left to the official reference rather than presented as instance methods. Related type aliases can appear as separate groups, so the count is a count of rows.

## Completion behavior

Completion is local and type-based. It does not execute user code.

- JavaScript, Python, Ruby, Go, Rust, C++, C#, Java, Crystal, C, and Elixir have local catalogues for common types.
- Ruby and Python can add methods reported by their browser runtimes.
- C# and Java member suggestions insert calls such as `ToUpper()` and `toUpperCase()`; properties such as `Length` remain bare.
- C# array/scalar statics and Java scalar statics are not offered as instance members. Rust catalogue data does not offer unsigned `abs` or `is_negative`.
- C functions and Go/Elixir package functions are offered as complete calls, not bare names.
- Inference is heuristic. It handles common declarations and chains, but user-defined types, arbitrary control flow, and unfamiliar syntax can leave a receiver unknown. Unknown receivers may show clearly labelled reference suggestions instead of pretending to know the type.
- Runtime-only Ruby/Python methods may appear after the worker starts; they are not all present in the static index.

## Quick-reference examples

The editor's **Editor tools → Quick reference** list includes short examples and, where required, complete programs. C, Go, and Java entries are covered by a test that requires a complete program shape (`#include`/`main`, `package main`/`func main`, or a `Main` class), so they can be loaded and run without adding scaffolding. Other entries may be focused snippets intended to be placed inside an existing program.

The reference page's **Runnable examples** shelf loads a complete starter for the selected language. JavaScript, Python, and Ruby execute in browser workers. Rust, C, C++, and Go prefer an installed local toolchain and fall back to the same execution services as the playground. C#, Java, and Crystal use those services when Run is pressed. Elixir is editable but has no execution provider here; the page says so rather than silently running JavaScript.

## Official reader and links

With the local server, official pages are fetched through `/api/docs`, restricted to allowlisted documentation hosts. The reader strips active content and rewrites links so they stay usable inside the reader. Without the server, the page opens the original official URL in a new tab. The official pages are the authority for complete signatures and behavior; Codefield's summaries are teaching material.

The original official shelves were link-checked during implementation: **199 pages returned HTTP 200**. The Rust shelf and atlas additions were checked again in December 2026: the 48 Rust shelf pages and 32 atlas stops returned HTTP 200. A link can still move or disappear after that check.

## Verification

The current verification record is in [language-reference-verification.md](language-reference-verification.md). The short version:

- the route build passes;
- the full Node test suite has no failures, with compiler-dependent tests skipped in the default run;
- manual browser checks covered the field guides, method filter, completion descriptions, C#/Java suggestion acceptance, and the mobile layout;
- no page console errors were observed in the checked sessions.

## Limits

- Catalogues are curated for learning and problem solving; they are not exhaustive standard-library indexes.
- The method count includes catalogue rows that repeat across aliases. “Entries” is deliberate.
- Static helpers are documented in the official reference rather than in the instance index. Properties are listed with their bare call shape. Related type aliases can produce repeated rows.
- Type inference is static and conservative. It is not a language server.
- Official pages are external and may change or be unavailable. The local reader is a convenience, not a mirror.
- Compiled execution is remote or local depending on toolchain availability and is not a security sandbox.
- Elixir execution is intentionally unavailable.
- Automated cross-browser, screen-reader, and mobile-device verification is still limited; browser support varies.
