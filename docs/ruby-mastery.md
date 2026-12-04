# Ruby Mastery: the 40-hour book-to-editor path

Ruby Mastery is a 30-mission course inside Learn. It follows the full chapter arc of Michael Hartl's *Learn Enough Ruby to Be Dangerous* while using original explanations, original exercises, and independent implementations.

## The promise

- **30 missions, 80 minutes each = 2,400 minutes (40 hours).**
- Every mission has at least **two quizzes**, one **free-recall card**, one **editable Book Lab**, one **output-checked checkpoint**, and one **graded problem**.
- Four **boss fights** close stages 1–3 and the full path.
- The **Book Lab** runs in the same editor as the rest of Codefield. The learner edits, runs, checks, and keeps the code.
- **Sparks:** +25 for a Book Lab, +50 for a checkpoint, and a growing combo bonus for correct quizzes. No timers, loss-framed streaks, or random loot boxes.
- **Ranks:** sparks move the learner from Curious to Apprentice, Operator, Builder, Shipper, and Dangerous. The rank is a label for progress, not a gate.
- **Loot:** every lab unlocks one real Ruby idea worth carrying forward.

## Full book coverage

| Book | Sections | Missions | What the learner builds |
| --- | --- | --- | --- |
| 1. Hello, World! | 1.1–1.5 | 01–03 | REPL expressions, a Ruby file with ARGV, a Rack-style web response, the first Sinatra route |
| 2. Strings | 2.1–2.6 | 04–06 | interpolation, printing, truthiness, predicates, character iteration, palindrome normalization |
| 3. Arrays | 3.1–3.5 | 07–09 | split/access/slice, sort/push/pop/join, each/map/select/reduce |
| 4. Other Native Objects | 4.1–4.5 | 10–12 | Math and Time, regex capture and scan, hashes, tally, unique-word reports |
| 5. Functions and Blocks | 5.1–5.4 | 13–15 | defaults and keyword arguments, chaining, yield, a block-based method |
| 6. Functional Programming | 6.1–6.3 | 16–18 | map, select, reduce, functional pipelines, a stage-two boss fight |
| 7. Objects and Classes | 7.1–7.5 | 19–21 | Phrase and Word objects, inheritance, module mixins, a palindrome module |
| 8. Testing and TDD | 8.1–8.5 | 23–24 | gem namespace/version, assertions, red/green/refactor, a publishable gem shape |
| 9. Shell Scripts | 9.1–9.3 | 22, 25–27 | files and fixtures, stdin/stdout summaries, URI parsing, CLI flags, HTML link extraction |
| 10. A Live Web Application | 10.1–10.6 | 28–30 | Sinatra routes, a palindrome route, a page audit, the final capstone |

Mission 22 sits in stage 3 so file fixtures are available before the testing missions; its book section is 9.1. The stage order is a teaching order, not a claim that the book prints its chapters in a different sequence.

The book's exact prose is not reproduced. The public code-listing repository is MIT licensed by Michael Hartl; its examples were used as a coverage and behaviour reference. Every explanation and exercise here is independent.

## The project thread

Missions 13–30 build toward a **Palindrome** library and web app:

1. A `palindrome?` predicate and normalization rules.
2. A `Phrase` object and a `Word < String` object.
3. A `Palindrome` module mixed into `String`.
4. A versioned `Palindrome::VERSION` namespace.
5. Assertions that make the rule executable.
6. A file/URL/CLI layer that feeds text into the rule.
7. A Sinatra route that returns the answer to a browser.
8. A final report that maps a list of words to `word: true/false`.

That thread is the same shape as the book's later chapters: native objects → own objects → tests → gem → shell tool → web app.

## Running it

1. Start Codefield (`Start Codefield.cmd` or `node server.js`).
2. Open **Learn**.
3. Choose the **Ruby Mastery** track.
4. Start with **Start here: Ruby in the REPL**.
5. Use the Book Lab editor for the hands-on assignment, then the checkpoint and the linked problem.

## Validation

- `node tools/check-ruby-lessons.mjs app/content/ruby-mastery-path.js` runs every runnable example, every Book Lab reference solution, and every checkpoint.
- `node tools/check-ruby-problems.mjs app/content/ruby-mastery/problems-1.js` (and `-2`, `-3`, `-4`) runs every problem case.
- `npm test` runs the content suite through Ruby WASM.
- `npm run validate:content` validates pack structure and references.
