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

## Coverage

| Language | Field-guide sections | Catalogued types | Indexed entries | Official shelf pages | Curated examples | Quick-reference entries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| JavaScript | 8 | 9 | 78 | 20 | 3 | 12 |
| Python | 8 | 4 | 81 | 20 | 3 | 10 |
| Ruby | 8 | 4 | 114 | 21 | 3 | 20 |
| Go | 8 | 9 | 158 | 16 | 2 | 9 |
| Rust | 8 | 15 | 435 | 20 | 2 | 10 |
| C++ | 8 | 2 | 35 | 17 | 2 | 9 |
| C# | 8 | 10 | 133 | 18 | 2 | 10 |
| Java | 8 | 9 | 115 | 17 | 2 | 8 |
| Crystal | 8 | 6 | 80 | 17 | 2 | 8 |
| Elixir | 8 | 9 | 186 | 17 | 2 | 10 |
| C | 8 | 9 | 78 | 16 | 2 | 8 |

The entry count is a count of catalogue rows, not a count of unique method names: some rows repeat across related types or aliases. The catalogue is a curated learning reference, not a complete inventory of every language or standard-library member.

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

The official shelves were link-checked during implementation: **199 pages returned HTTP 200**. A link can still move or disappear after that check.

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
