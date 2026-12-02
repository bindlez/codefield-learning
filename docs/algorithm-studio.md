# Algorithm Studio

Open `app/algorithm.html` from the local server, for example
`http://127.0.0.1:8765/app/algorithm.html`.

The studio is a plan-first workspace. The canonical plan on the left is the
source of truth; the code panes on the right are generated views of that plan.
The translation bench below the panes does the reverse: it reads an
implementation back into the plan and generates another language from it.

Everything is deterministic browser code. No model is called for a translation,
and the studio reports an unsupported input rather than guessing.

## Workflow

1. Write a plan, load one of the five examples, or describe an idea and approve
   the suggested example.
2. Compare the default JavaScript and Python panes. Add a language to show a
   third or fourth pane, change a pane language, or remove a pane.
3. Select a plan expression or a code line to highlight its linked counterpart.
4. Run the generated JavaScript with editable JSON arguments in the run stage.
5. In the translation bench, choose a source language and implementation, read
   it back as a plan, then choose a target language. **Read code as plan**
   replaces the editor. **Use this plan** applies the previewed plan.
6. **Use as translation source** on any code pane sends that generated
   implementation to the bench, so a Ruby → plan → Python round trip can start
   without copying code.

Manual edits in a generated pane are kept. The pane changes to **EDITED**,
source synchronization pauses, and **Restore generated code** replaces only
that pane. Loading a new example asks before discarding manual edits.

The plan, pane languages, pane edits, example choice, and translation selection
are stored under `codefield.algorithm.v1` in this browser.

## Supported plan grammar

The current parser is intentionally narrow and readable:

- one `FUNCTION name(params)` block with integer-array parameters;
- `SET` scalar assignments and arithmetic;
- `CREATE empty map called name` and `CREATE empty array called name`;
- `FOR EACH item IN array` and `FOR EACH item AND index IN array`;
- `IF` / `ELSE IF` / `ELSE` / `END IF` with comparisons and boolean checks;
- map writes, map lookups, and the two-value map/index return used by two-sum;
- `RETURN` and `END FUNCTION`.

The parser rejects syntax outside this grammar with a line number. In
particular, `WHILE` loops, arbitrary indexing, nested functions, and general
source-language programs are not accepted yet.

## Translation coverage

The generated targets are JavaScript, Python, Ruby, Rust, C++, C#, Crystal, and
Java. The reverse translator accepts the studio's generated implementations plus
common formatting variations such as brace-on-the-next-line and language
prelude lines. It is not a general parser for those languages.

The test suite checks every curated example through JavaScript → each target →
JavaScript and compares the result with the example's published output. It also
checks that if/else and else-if branches survive the round trip. Adding a new
target language requires both a generator and a reverse grammar path.

## Related files

- `app/algorithm.html`, `app/algorithm-studio.css`, `app/algorithm.js` — UI.
- `app/algorithm-translate.js` — pure translation pipeline and stats.
- `app/algorithm-examples.js` — five executable examples and idea matcher.
- `app/pseudocode.js` — plan parser and generators.
- `app/code-to-base.js` — reverse translator.
- `app/algorithm-run.js` — generated JavaScript runner.
- `tests/algorithm-translate.test.js` — translation and round-trip checks.
