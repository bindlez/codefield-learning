# Trace 2.0 language coverage

**Status:** Build started. This file records what the local trace pipeline can
actually demonstrate today, not what is planned. No environment has a picker
entry until it passes the six core goldens and the shared UI gate.

The canonical model is `src/trace-contract.js`. The one adapter boundary is
`src/trace-normalize.js`. The safe formatter, diff, and story modules are
`src/trace-format.js`, `src/trace-diff.js`, and `src/trace-story.js`. The editor
surface model is `app/editor-model.js`; every editor surface mounts the same
`app/workspace-editor.js` with a named layer preset.

## Status legend

| Status | Meaning |
|---|---|
| `building` | An adapter exists and emits canonical envelopes from current observations, but the six core goldens and/or structured frames are not complete. |
| `alias` | Resolves to another adapter. No second adapter, fixture set, or picker entry. |
| `planned` | A named next slice. No adapter is present. |
| `blocked` | Waiting on a contract or runtime that does not exist. |
| `research` | No chosen runtime or transport yet. A spike is required before scheduling. |
| `separate` | Needs a separate command/query model, not the source-line story model. |
| `out-of-scope` | Deliberately not supported by this pipeline. |
| `decision` | A product decision is required before any implementation. |

## Environments

| LeetCode environment | Adapter id | Status | Fixture mode | Evidence | Picker | Owner | Next decision |
|---|---|---|---|---|---|---|---|
| JavaScript | `javascript` | `building` | canonical envelope + unit tests; six goldens pending | `src/trace-normalize.js`, `src/trace-format.js`, `tests/trace2.test.js` | no | trace-core | Add structured call/return probes and the six golden fixtures. |
| Vanilla JS | `javascript` (alias) | `alias` | inherits JavaScript | `normalizeTraceLanguage('Vanilla JS')` in `src/trace-normalize.js` | no | trace-core | Keep the alias; no separate adapter. |
| Python 3 | `python` | `building` | canonical envelope from current `sys.settrace` records; six goldens pending | `app/python-record.py`, `src/trace-normalize.js`, `tests/trace2.test.js` | no | trace-core | Resolve condition results at the test line and add frames. |
| Ruby | `ruby` | `building` | canonical envelope from current `TracePoint` records; six goldens pending | `app/ruby-value-history.js`, `src/trace-normalize.js`, `tests/trace2.test.js` | no | trace-core | Pair block/method returns and add frames. |
| TypeScript | `typescript` (planned) | `planned` | n/a | plan only | no | front-end owner | TS → JS plus source maps; prove `loop-mutate-array` and `call-return` on original lines. |
| Pandas | `pandas` (planned) | `planned` | `dataframe-mutate` designated | plan only | no | Python owner | Bundle pandas/NumPy, then add DataFrame-aware snapshots. |
| React | `react` (blocked) | `blocked` | n/a | plan only | no | runtime owner | Define the async/UI event model before any fixture. |
| Bash | `bash` (separate) | `separate` | `shell-command-diff` designated | plan only | no | shell owner | Command/subshell events; no source-line stories. |
| MySQL | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Statement/result-set model; no source-line fields. |
| MS SQL Server | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| Oracle | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| PostgreSQL | `sql` (separate) | `separate` | `sql-result-diff` designated | plan only | no | data owner | Same separate model as MySQL. |
| C | `c` (research) | `research` | n/a | plan only | no | compiled owner | Pick a debugger transport and prove `call-return`; optimized-out values stay unknown. |
| C++ | `cpp` (research) | `research` | n/a | plan only | no | compiled owner | Same transport decision as C. |
| Java | `java` (research) | `research` | n/a | plan only | no | JVM owner | JDI transport spike. |
| C# | `csharp` (research) | `research` | n/a | plan only | no | .NET owner | .NET debugger transport spike. |
| Go | `go` (research) | `research` | n/a | plan only | no | Go owner | Delve transport spike. |
| Rust | `rust` (research) | `research` | n/a | plan only | no | Rust owner | DWARF/LLDB or equivalent transport spike. |
| Swift | `swift` (research) | `research` | n/a | plan only | no | compiled owner | Transport decision after C/C++. |
| Kotlin | `kotlin` (research) | `research` | n/a | plan only | no | JVM owner | Reuse the Java transport only if frames survive. |
| Scala | `scala` (research) | `research` | n/a | plan only | no | JVM owner | Reuse the Java transport only if frames survive. |
| PHP | `php` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Dart | `dart` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Racket | `racket` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Erlang | `erlang` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Elixir | `elixir` (research) | `research` | n/a | plan only | no | runtime owner | Choose one local runtime and prove `call-return`. |
| Python 2.7 | none | `out-of-scope` | n/a | plan only | no | trace-core | No bundled Python 2 runtime; do not add one. |
| Cangjie | none | `decision` | n/a | plan only | no | product | Only if LeetCode China is a target. |

## v1 release gate still open

JavaScript, Python 3, and Ruby do **not** become supported from this build
start. Each still needs:

1. The six core fixtures with full goldens: `loop-mutate-array`,
   `map-set-delete`, `call-return`, `recursion-factorial`, `exception`, and
   `output-interleave`.
2. Structured frames and return pairing from the adapter, not inferred from
   formatted strings.
3. The shared Trace panel with stale, truncated, error, and no-change states.
4. The app/extension parity run and the visual gate.

The current build proves the envelope, safe formatting, nested diffs, stories,
view model, and one editor surface model. It does not yet claim the six
goldens or released language support.
