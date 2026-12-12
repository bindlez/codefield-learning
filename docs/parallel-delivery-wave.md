# Parallel delivery wave 1

Status: **active**  
Date: 11 December 2026  
Source: the user's 12-request batch, the current worktree, `docs/codefield-1.0-delivery-spec.md`, and the `parallel-delivery` skill.

This file is the card contract for the first parallel wave. It is not a
replacement for the Delivery Pulse board. The Delivery Pulse board remains the
public, weighted source of truth for the 44 release cards. This wave adds the
new work that the 12 requests introduce.

Rules:

1. One card owns one file set. A path may appear in one `Owns` row only.
2. Cards run narrow checks. The integrator runs the full build, the full suite,
   and the combined-tree proof.
3. A card is done only when its named acceptance command exits 0.
4. No card edits generated `app/route-*` files by hand.
5. No card runs `git commit`, `git push`, or a deploy.
6. If a card is blocked, it reports the blocker. It does not invent a decision.

## Wave 1 cards

| Card | Value | Effort | Owner | Depends |
| --- | ---: | --- | --- | --- |
| W1-COMPILER | 5 | L | Compiler agent | — |
| W1-REPLACE | 4 | M | Replace agent | — |
| W1-LAYOUT | 5 | L | Layout agent | — |
| W1-QUALITY | 4 | M | Quality agent | — |
| W1-BOARD | 3 | M | Board agent | — |

All five cards start together. They have no shared source file.

### W1-COMPILER — Human compiler messages

- **Owns:** `app/app.js`, `app/compiler-toast.js`, `app/compiler-toast-model.js`,
  `app/compiler-baseline-view.js`, `src/compiler-baseline.js`,
  `src/official-error.js`, `tests/compiler-message.test.js` (new).
- **Reads:** `app/run-pipeline.js`, `app/ruby-error-card.js`, `docs/compiler-messages.md`
  if it exists, `tools/release-probe.js`.
- **Deliverable:** A failed Run opens the Run tab and shows one short message:
  what failed, where, why, and the next fix. Boilerplate is removed. The same
  card shape is used by every language with a compiler-style diagnostic. A
  persisted opt-in “Plain compiler messages for all languages” setting is
  available. A successful Run returns to auto-run.
- **Acceptance:** `node --test tests/compiler-message.test.js` exits 0. The agent
  reports one browser smoke result on `app/index.html` at 1440 px: force a
  compile error, see the Run tab, read the short card, then run valid code and
  see auto-run return. If the browser cannot run, the agent reports that.
- **Do not touch:** any CSS file, `src/editor.js`, `tools/quality/**`,
  `app/delivery-board.*`, `README.md`, `app/practice.js`.

### W1-REPLACE — Full find and replace, simple Ctrl+D

- **Owns:** `src/editor.js`, `src/editor.css`, `app/playground-density.css`
  (replace-bar block only), `tests/editor-replace.test.js` (new).
- **Reads:** `src/brackets.js`, `app/workspace-editor.js`.
- **Deliverable:** Keep `Ctrl+F` as find. Add a full Find and Replace panel on
  `Ctrl+H` with find, replace, Replace, Replace All, match case, and a live
  match count. Move the existing similar-word Replace All surface into that
  panel. `Ctrl+D` selects the next occurrence of the current word or selection,
  like VS Code and LeetCode. It does not open the broad replace panel.
  The panel stays small and keyboard-first.
- **Acceptance:** `node --test tests/editor-replace.test.js` exits 0. The agent
  reports a browser smoke at `app/index.html`: type a repeated word, press
  Ctrl+D twice, see two selections; press Ctrl+H, replace one and replace all.
- **Do not touch:** `app/app.js`, compiler files, layout CSS, board files.

### W1-LAYOUT — Three rows longer, two rows compact

- **Owns:** `app/playground-workspace.css`, `app/playground-cockpit.css`,
  `app/core-foundation.css`, `app/practice-workspace.css`, `app/signature.css`
  (layout blocks only).
- **Reads:** `app/app.js` (no writes), `tools/layout-audit.js`, `docs/collapsible-ui.md`.
- **Deliverable:** Keep the wide three-column cockpit down to 1100 px. Let the
  three columns resize before the layout drops. Below 1100 px use a two-column
  compact layout that keeps every primary function. Remove non-content padding
  and empty gaps in the editor, result, and method rails. Add a documented
  visibility priority order: primary action, editor, result, method preview,
  insights, secondary tools. The phase-2 statement and method-card contracts
  stay intact. Do not hide a primary action to win space.
- **Acceptance:** `node tools/layout-audit.js http://127.0.0.1:8765` exits 0.
  A focused check at 1280, 1100, 1024, and 780 px shows no page horizontal
  scroll, a visible primary action, and no hidden required region. Report the
  before and after column counts.
- **Do not touch:** `app/app.js`, `app/practice.js`, `src/editor.*`,
  compiler files, `tools/**`, board files.

### W1-QUALITY — Real layout probe and performance ranking

- **Owns:** `tools/quality/**`, `tools/layout-audit.js`, `docs/quality-system.md`,
  `docs/performance-notes.md`, `docs/performance-ranking.md` (new),
  `tests/quality-system.test.js`.
- **Reads:** `docs/codefield-1.0-delivery-spec.md`, `.cache/perf/cold-load.json`,
  `app/delivery-board-data.js`, `tools/cold-load-benchmark.mjs`.
- **Deliverable:** Add a real browser-to-quality adapter. The adapter reads the
  same four dimensions and writes a valid layout probe. The quality CLI scores
  that probe and writes JSON and Markdown. The watch loop stops at 90 after
  three stable runs. Add a ranked performance table with expected gain, effort,
  and risk. Do not implement a performance change.
- **Acceptance:** `node --test tests/quality-system.test.js` exits 0. A real
  probe command produces a score. The score is reported as measured, not
  rounded up to 90. `docs/performance-ranking.md` names the top five ideas and
  the reason for each.
- **Do not touch:** any `app/` file, `README.md`, product CSS.

### W1-BOARD — Kanban wave and public Delivery Pulse links

- **Owns:** `app/delivery-board.html`, `app/delivery-board.css`,
  `app/delivery-board.js`, `app/projects.html`, `README.md`,
  `docs/delivery-wave-board.md` (new).
- **Reads:** `app/delivery-board-data.js`, `app/delivery-board-model.js`,
  `docs/parallel-delivery-wave.md`, `docs/codefield-1.0-delivery-spec.md`.
- **Deliverable:** Add a public Kanban section to the Delivery Pulse page. It
  has Ready, Running, Verify, and Done columns. It shows the five W1 cards and
  the three serial phone cards. It shows the ranked top 22 open cards by value
  and effort. Link the board from `README.md` and the project map. Fix copy
  spelling in the new text. Do not change the 44-card data model or its tests.
- **Acceptance:** `node --test tests/delivery-board.test.js` still exits 0.
  The rendered HTML contains the wave card IDs and the board link. The agent
  reports the public URL and the README link.
- **Do not touch:** `app/delivery-board-data.js`, `app/delivery-board-model.js`,
  `tests/delivery-board.test.js`, product code, tool code.

## Serial chain after wave 1

These cards share files with wave 1 and ran in this order, with the board
updated after each. The first three are done.

| Card | Value | Effort | Why serial |
| --- | ---: | --- | --- |
| W2-PHONE-02 | 5 | L | Done: 29/29 at 320, 360, and 844×390 |
| W2-PHONE-02C | 5 | M | Done: 28/28 at 320–430 |
| W2-EDITOR-02 | 5 | L | Done: 41/41 at 760–1440; release gate wired |
| W2-CLS-01 | 5 | L | Needs W2-EDITOR-02 |
| W2-SIMPLIFY | 3 | M | Needs the compiler and editor cards merged |
| W2-PUBLISH | 2 | S | Needs the final build and evidence |

## Ranked work: value and effort

Value uses the existing card impact and category weight. Effort is S, M, or L.
The rank is value divided by effort, then by readiness. A blocked card stays
below a ready card with the same value.

| Rank | Card | Value | Effort | State | Note |
| ---: | --- | ---: | --- | --- | --- |
| 1 | PHONE-02 | 5 | L | done | Smallest layouts; release chain start |
| 2 | PHONE-02C | 5 | M | done | Phone method split; list and preview stay split |
| 3 | EDITOR-02 | 5 | L | done | 780 px method split; release gate wired |
| 4 | CLS-01 | 5 | L | verify | Stable first paint; unblocked by EDITOR-02 |
| 5 | EDITOR-01 | 5 | L | queued | One preview owner; unblocks the chain |
| 6 | PERF-01 | 4 | L | queued | 3× speed and 2.5× memory target |
| 7 | PHONE-01 | 4 | M | queued | Tabs and compact collapsibles |
| 8 | QUALITY-01 | 3 | M | queued | Real probe and score to 90 |
| 9 | PHONE-03 | 3 | M | queued | Safe areas and soft keyboard |
| 10 | PHONE-04 | 3 | M | queued | Touch target sweep |
| 11 | PHONE-06 | 3 | L | queued | Surface polish |
| 12 | METHOD-01 | 4 | S | verify | Keyboard-only proof |
| 13 | METHOD-02 | 4 | S | verify | Keyboard transform proof |
| 14 | METHOD-04 | 4 | M | verify | Long-description audit |
| 15 | A11Y-01 | 3 | S | verify | Screen-reader smoke test |
| 16 | PHONE-09 | 3 | S | verify | Touch proof |
| 17 | VISUAL-01 | 2 | S | verify | Long-description frame |
| 18 | ERROR-01 | 2 | S | verify | Real loader error event |
| 19 | MEAS-01 | 2 | M | queued | Phone audit profiles |
| 20 | PHONE-07 | 2 | L | verify | Real-device install proof |
| 21 | PHONE-08 | 2 | L | queued | Device matrix |
| 22 | GATE-01 | 2 | S | queued | Final gate after CLS-01 |

The top **independent** batch is W1-COMPILER, W1-REPLACE, W1-LAYOUT,
W1-QUALITY, and W1-BOARD. The phone chain is serial. It starts after W1-LAYOUT
lands.

## Integration checklist

- [ ] Snapshot `git status` before the wave.
- [ ] Check each card report against the changed paths.
- [ ] Remove duplicate helpers and naming drift.
- [ ] Run `npm run build`.
- [ ] Run `npm run check:rail -- http://127.0.0.1:8765`.
- [ ] Run `node tools/collapse-tabs-check.mjs http://127.0.0.1:8765`.
- [ ] Run `node tools/layout-audit.js http://127.0.0.1:8765`.
- [ ] Run `node --test tests/delivery-board.test.js tests/quality-system.test.js`.
- [ ] Update the board after each card.
- [ ] Run the final audit and report what was not observed.
