# Rustlings, rebuilt and preserved

Codefield ships two Rust exercise paths built from the same tradition:

| Path | What it is | Where to open it |
| --- | --- | --- |
| **Rustlings Rebuilt** | A 16-mission modern course: 32 editor labs, 16 compiler-error studies, 16 retrieval cards, 16 checkpoints, and 16 graded problems. About 15 hours. | `learn.html?lesson=rlm-01-first-contact&language=rust` |
| **Rustlings 6.5.0** | The complete official course: 25 topics, all 94 upstream exercises, original hints and solutions. 91 are runnable labs in the editor; three Clippy files are shown as source. About 8 hours. | `learn.html?lesson=rlo-00-intro&language=rust` |

The public comparison is `app/rustlings.html`. It maps every official topic to the modern mission that covers it and names the depth the mission adds. The page reads only `app/content/rustlings/comparison.js`, so it does not download either course to render.

## Why the modern path is deeper

Rustlings is an exercise loop: a broken file, a compiler diagnostic, and a test that must pass. That loop is excellent and is preserved exactly in the port.

Rustlings Rebuilt keeps the loop and adds seven layers around every mission:

1. **Mental model** — four prose sections explaining the rule and its edge cases.
2. **Worked code** — two complete, runnable examples with captions.
3. **Diagnostic study** — a deliberately broken program, its real error code, and the repair.
4. **Two labs** — small editor challenges with exact output, hints, and a reference solution.
5. **Retrieval** — an open-response question answered from memory before the model answer is revealed.
6. **Checkpoint** — a second runnable task with a different starting state.
7. **Transfer** — a graded problem that applies the idea to new data.

The authored time is 905 minutes across 16 missions, versus 501 minutes across the 94 upstream exercises. The modern path has fewer files but more explanation, multiple layers of integrated practice per mission, and a deliberate retention loop. The comparison page makes the difference inspectable rather than asserting it.

## Repair Momentum: the interaction layer

Both Rustlings paths share a small engagement loop around every editor lab that has a repair to make. It is deliberately built from evidence about motivation, not from compulsion mechanics:

- **Spot the repair.** Before editing, the learner chooses which starter line needs the first change. The options are real nearby lines and the answer is the first differing code line, so the choice rewards reading the diff. A correct prediction earns one small, once-only bonus and feeds the Repair detective badge.
- **Calibrate.** Before Check, the learner marks the attempt as *Guessing*, *Likely*, or *Certain*. A clean first-try pass marked *Certain* is recorded as calibration, not as a separate grind.
- **Recognize recovery.** The first failed Check increments the attempt count and breaks the current streak without removing earned reps, badges, or daily progress. Clearing after that failure counts as a recovery and unlocks the Phoenix badge.
- **Keep a finite daily loop.** The daily goal (three by default) completes the day. The panel shows the remaining count and then says to stop; there is no endless mode, random loot box, or day-streak debt. The daily completion bonus is paid once per local day.
- **Read the first error before retrying.** A failed Check opens a small triage card with the actual first compiler error, then asks the learner to classify the cause (missing name/import, type/trait, borrow/move, syntax, or wrong output). Only after that does it ask for the smallest change. The first correct triage earns a small, once-only bonus; wrong categories are diagnostic prompts, not penalties.
- **Earn the optional boss rematch.** A cleared lab can be replayed with hints, prediction, and confidence hidden. A successful no-hint run unlocks the No-hint boss badge; it is never required for progress.
- **Keep the next action small.** *Next rep* moves to the next uncleared lab in the lesson, or to the next lesson when the current one is finished.
- **Show the ending, not only the climb.** The daily meter has one pip per rep, the next badge shows its actual progress, and the completed panel replaces the action button with a clear *Done for today* state. The next-badge chip is a concrete step, not a locked mystery.
- **Give calibration feedback in both directions.** A clean *Certain* pass is reinforced; a clean *Guessing* pass points out that the learner read better than they thought; a *Certain* pass after a retry names the useful signal. The boss rematch ends in an explicit *Leave boss rematch* action instead of stranding the learner in the replay.

The rewards are competence signals (clean solve, recovery, calibration, streak, boss clear) and the daily goal has a visible end. The design intentionally avoids randomized rewards, guilt copy, loss of earned progress, pay-to-win, and infinite play. The mechanic names and thresholds are in `app/rustlings-momentum.js`; the failure, boss, triage and scout transitions are in `app/rustlings-lab-state.js`; the DOM bindings are in `app/learn.js`; the styling is in `app/book-lab.css`; pure tests are in `tests/rustlings-momentum.test.js` and `tests/rustlings-lab-state.test.js`.

The welcome exercise `intro1` is intentionally not a repair: it has no scout, confidence, attempt counter, or boss rematch, and its completed starter is simply run once. `errors5` does not offer Spot the repair because its starter and solution do not produce two meaningful candidate lines; the rest of its repair loop still works.

### Evidence behind the loop

The interaction design borrows from learning and motivation research rather than from compulsion mechanics:

- **Prediction before feedback** uses the testing effect and retrieval practice. See Roediger & Karpicke, [Test-enhanced learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x) (2006), and Dunlosky et al., [Improving Students' Learning With Effective Learning Techniques](https://doi.org/10.1177/1529100612453266) (2013). The learner commits to a line before editing instead of recognizing a finished answer.
- **Immediate, specific feedback** gives the next action, not just a score. See Hattie & Timperley, [The Power of Feedback](https://doi.org/10.3102/003465430298487) (2007).
- **Competence and autonomy** are the point of the confidence call, the recovery badge, and the optional boss rematch. See Deci & Ryan, [The “what” and “why” of goal pursuits](https://doi.org/10.1207/S15327965PLI1104_01) (2000). A failed check removes the current streak but never earned reps, badges, or the daily count.
- **A finite, visible goal** uses a goal-gradient effect without an endless meter. See Kivetz, Urminsky & Zheng, [The Goal-Gradient Hypothesis Resurrected](https://doi.org/10.1509/jmkr.43.1.39) (2006). The panel says when to stop.
- **Why no random loot.** Variable-ratio rewards can produce persistent checking without durable learning. This loop uses deterministic evidence rewards instead: clean solve, recovery, calibration, streak, daily loop, and boss clear. There is no randomized drop, no purchasable advantage, and no streak debt.

This is product design informed by research, not a clinical claim about addiction. The tests in `tests/rustlings-momentum.test.js` pin the finite goal, one-time daily claim, recovery accounting, and badge thresholds so the loop cannot silently become an infinite grind.

### The 16 missions

| Stage | Missions |
| --- | --- |
| Fluency with the compiler | First contact; functions and flow; types and vectors; ownership |
| Shape the data | Structs; enums and Option; strings and modules; hash maps |
| Failure and abstraction | Results and conversions; generics and traits; lifetimes |
| Proof, systems, and shipping | Tests and Clippy habits; iterators; smart pointers; threads and macros; capstone |

Every mission links its own graded problem; the 16 problems live in `app/content/rustlings/modern-problems.js` and are shared by both paths.

## How the official port works

The source is the official [rust-lang/rustlings](https://github.com/rust-lang/rustlings) **6.5.0** release, MIT licensed. The extraction lives under `.cache/rustlings/rustlings-6.5.0` and is not committed. `tools/port-rustlings.js` regenerates `app/content/rustlings/original-data.js` from it.

For every exercise the generator keeps the upstream starter and solution and adds one of two small harnesses:

- **Test-based exercise.** The `#[cfg(test)]` test module is exposed, its `#[test]` attributes are removed, and a generated `tests::__cf_run_all()` calls each test. A test marked `#[should_panic]` is wrapped in `catch_unwind`; a test returning `Result` has its value ignored. The process prints `__CODEFIELD_RUSTLINGS_PASS__` only after every test returns.
- **Program-based exercise.** The original `fn main` is renamed to `__cf_original_main`, a new `main` calls it, and the success marker prints only after it returns.

The port uses `match: 'contains'` on those labs, so the Check button requires the success marker rather than trying to predict arbitrary program output. This is why the port can run exercises that print warnings, elapsed durations, or thread interleavings. Because the editor runs entirely on the learner's machine, this marker is practice evidence, not an anti-cheat boundary: a determined learner can print it without solving the exercise.

A third case is source-only. The three Clippy exercises depend on `cargo clippy`, which this editor does not invoke. Their exact starters and solutions are shown as read-only code, and the lesson states the limitation. The checkpoint for that topic is a separate runnable task.

### Coverage

- 25 topics: the 24 numbered Rustlings folders plus the three quizzes.
- 94 exercise files: 2 intro, 6 variables, 5 functions, 3 if, 6 primitive types, 2 vectors, 5 moves, 3 structs, 3 enums, 4 strings, 3 modules, 3 hash maps, 3 options, 6 errors, 2 generics, 5 traits, 3 lifetimes, 3 tests, 5 iterators, 4 smart pointers, 3 threads, 4 macros, 3 Clippy, 5 conversions, 3 quizzes.
- 91 runnable labs, 25 topic checkpoints, and one topic briefing per section.
- Upstream hints are parsed from `info.toml` and kept in each lab's nudge panel.
- `intro1` is intentionally already complete: upstream asks for `n` in the terminal, and the editor port observes the same successful path without an edit.

## Attribution and license

The exercise text, hints, and solutions are from Rustlings 6.5.0, copyright 2016 Carol (Nichols || Goulding) and the Rustlings contributors, under the MIT License. The full upstream notice is kept in [`app/content/rustlings/RUSTLINGS-LICENSE.txt`](../app/content/rustlings/RUSTLINGS-LICENSE.txt) and must remain with redistributed exercise source. Codefield's harness, prose, modern missions, comparison data, and page design are original work.

The upstream project targets edition 2024. Codefield compiles with Rust 2021. The ported exercises do not rely on a 2024-only feature; the harness and solutions are validated under 2021.

## Verification

- `node tools/build-content-index.js` regenerates Learn's curriculum, recall, and path indexes.
- `node tools/build-routes.js` builds the `rustlings` route bundle and scoped CSS.
- `node --test tests/rustlings.test.js` checks the 94-exercise accounting, imported hints, 91 ported labs, 32 modern labs, all comparison links, the license file, and the summary counts.
- `node --test tests/rustlings-momentum.test.js` checks daily rollover, streak/recovery accounting, badge unlocks, finite-goal copy, next-badge progress, next-rep copy, panel signatures, calibration copy, suppressed replay logging, and the spot-the-repair candidate selection without a browser (19 focused tests).
- `node --test tests/rustlings-lab-state.test.js` pins the UI-facing transitions: failed-check logging and panel-refresh decisions, boss entry/exit restoration of code/attempts/hints/confidence, interrupted-boss recovery, once-only triage persistence, and scout aria-pressed state (8 focused tests).
- `node --test tests/rustlings-lab-browser.test.js` drives the real Learn page in headless Chrome/Edge: separate scenarios assert that a changed failed check replaces the momentum panel while a repeated failure keeps the same node, that boss enter/exit restores the editor code, attempts label and persisted record, that rendered scout buttons carry the correct aria-pressed state, that triage survives reload and stays once-only, and that Start next rep focuses the next mounted editor. It skips clearly when no local browser is available.
- The full suite is `node --test tests/*.test.js` (729 tests: 726 pass, 3 skipped at this checkout).
- The browser suite is also available as `npm run test:browser` (or the direct `node --test tests/rustlings-lab-browser.test.js`); run it explicitly for release verification. A host without Chrome/Edge reports the five tests as skipped with a setup message rather than pretending the UI coverage ran.
- `node tools/validate-rustlings.js` compiles and runs every ported and modern solution, every checkpoint, and all 16 graded problems with the local `rustc`; it exits non-zero on the first mismatch. The script skips with a clear message when `rustc` is unavailable.
- The local compile sweep compiled and ran all 91 ported lab solutions, all 25 port checkpoints, all 32 modern labs and their runnable examples, all 16 modern checkpoints, and all 16 graded problems under `rustc 1.97.1 --edition=2021`. Every solution passed; the only starter that passes without an edit is the intentionally complete `intro1`. The structural test does not compile every lab, so run the sweep again after editing exercise source.
