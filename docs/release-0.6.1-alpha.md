# Codefield 0.6.1-alpha — release notes

## LeetCode workspace

- Code Map shows values observed at the selected trace step, with a selector for published examples.
- Highlight supported methods to preview their effect on a safely represented observed value. Incomplete Ruby calls retain trace values gathered before the error.
- Published examples with known outputs are checked automatically. Submit on LeetCode for its official result and hidden tests.
- Save creates a local snapshot; Files opens the local file and snippet drawer. Drafts remain separate by problem and language.
- Compact value cards show short arrays in order; repeated returned items include a small frequency chart.

## Learning workspace

- A bounded shared-editor expression preview shows supported simple transformations as you type, including Ruby `word.chars`.
- Ruby Trail adds introductory lessons and a guided reference tour; the value explorer demonstrates selected operations.
- Voice commands include loop and Ruby debugging templates.

## Language reference

- Every reference language now has an original eight-section field guide and a searchable method index built from the same catalogues as editor completion.
- The index covers 11 languages and 1,493 catalogue entries across 86 catalogued type groups. Entries are rows, not a claim of unique or exhaustive standard-library coverage.
- Method rows include call shape, plain-language descriptions, and direct official-reference links. C#, Java, Rust, and C++ suggestions insert call parentheses where appropriate; properties stay bare.
- Static helpers are kept out of instance suggestions and documented on the official shelf; the index is a catalogue, not an exhaustive library inventory.
- C, Go, and Java quick-reference examples load complete runnable programs; the field guides add loadable examples for every language.
- The official shelf has 16–21 checked pages per language, with local-reader support when the server is running and a new-tab fallback in static hosting.

See the [language reference guide](language-reference.md) for usage and [verification notes](language-reference-verification.md) for checked behavior and remaining limits.

## Limits

Previews support a bounded set of operations and simple values. They do not execute arbitrary expressions. The language method catalogues are curated learning references, not complete standard-library indexes. Trace coverage and execution support vary by language and problem signature; online compilers require opt-in. Browser local storage can be cleared. Examples may be unavailable or have no known output.

See [the extension guide](../leetcode-extension/README.md) and [next-pass backlog](next-pass.md).
