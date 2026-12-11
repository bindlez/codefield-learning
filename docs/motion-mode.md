# Motion mode

Motion mode is an opt-in hand-holding layer for the whole workspace. It keeps one concrete next move visible while leaving every page, lesson, problem, and editor freely reachable. It is not a course lock, a modal, or a streak.

Open it with the **Motion** button in the shared header, or press **Alt + M**. On a phone, where the header action rail is tight, it lives in **More → Motion mode** instead, so it cannot push navigation off-screen. The button uses `aria-pressed` to expose whether the guide is on; pressing it again (or **Leave Motion**) turns it off.

## The three directions

| Direction | Shape |
| --- | --- |
| First steps | Path map → values lesson → its checkpoint → Two Sum → close |
| Patterns | Hash-map path → hash-map lesson → its checkpoint → Two Sum → close |
| Rust | Rust first-steps lesson → its checkpoint → Two Sum in Rust → close |

Each direction ends at a deliberate **Close the loop** stop. At the end, Motion says **You reached the end of this trail** rather than claiming mastery: it tracks stops visited, not a score. The card offers three exits: practice another pattern, browse all paths, or explore the workspace. There is no next daily streak or endless mode.

A contextual start can skip the path-map orientation, so completion means reaching and finishing the final stop, not visiting every earlier stop. The progress meter still counts only the stops actually visited, which keeps the ending honest without creating a dead end.

## Following the route

The guide is non-modal and sits in a compact panel. It:

- matches the current URL to the nearest trail stop, including `lesson` and problem query parameters;
- adopts the current lesson's direction on first use (values → First steps, hash maps → Patterns, Rust → Rust) and otherwise starts safely at the path map, then holds that choice even if the next page would infer a different one;
- shows one primary action per stop. On the route it is **Show me**; after the target is shown, the same button becomes **Next stop →**. Off the route it becomes **Continue to …**;
- on a phone, switches to Learn's **Code** tab when the target is in the hidden workbench (and back to **Lesson** when a reading target is hidden), waits for the deferred editor mount, focuses it, and collapses the bottom sheet so the target is readable;
- keeps the step and visited stops in `localStorage` under `codefield.motion.v1`, so a reload or a different routed page reopens in the same place;
- lets a learner switch direction at any time without losing access to the page they are on;
- collapses to a small header, closes with **✕**, and can be reopened from the same header button.

## Never stuck

The panel always offers a complete way forward:

- **Off the trail**: if a learner browses to an unrelated page, the guide says where they are, keeps the held stop, and offers **Continue to "…"**, the direction picker, and the rescue list. It does not redirect on its own.
- **I'm stuck**: opens a rescue card with **Take me to the next stop**, **Open the learning map**, **Start this direction over**, **Open the workspace home**, and **Leave Motion**.
- **Missing target**: if the reading or checkpoint has not mounted, the guide retries the highlight briefly. If the stop is genuinely unavailable, it advances to the next useful stop rather than leaving an inert button.
- **Completion**: the final card always has real destinations and a way out of the guide.
- **Lazy import failure**: the Motion launcher falls back to Learn rather than doing nothing.

The guide does not submit editor code, answer a quiz, or change a lesson's progress. Those actions remain the learner's.

## Accessibility and layout

- The panel is a complementary landmark with a labelled heading; step changes use a polite live region.
- All controls are native buttons, links, and a labelled select. A stop has one primary action and one **I'm stuck** escape. Focus stays inside the guide after the primary action or a direction change, follows a newly mounted editor, and returns to the launcher when the guide closes.
- **Esc** inside the panel closes the rescue card first, then the guide. **Alt + M** toggles it from anywhere.
- The panel is a bottom sheet on narrow screens and docks to the right (or the opposite side of a highlighted target) on wide screens. It respects `prefers-reduced-motion`.
- The guide is deliberately non-modal, so it does not trap focus or block the header, nav, coach, or dialogs.

## Verification

```bash
node --test tests/motion-mode-model.test.js
node --test tests/rustlings-lab-browser.test.js
node tools/build-routes.js
```

The model tests cover route matching, language-specific practice matching, first-contact step adoption, no-backward-drag behavior, visited-state transitions, the one primary action's label transitions, completion after a contextual start that skips orientation, and state normalization. The ten browser scenarios cover: the contextual start and highlighted reading; advancing to the checkpoint with focus retained; the handoff to Two Sum; the rescue list; closing and reload persistence; a held step reopening on another route before it is visited; finishing the final stop without a prefilled orientation visit; off-trail recovery; and a narrow-screen reading handoff that keeps the collapsed guide's Open control focused. A failed target reveals the next useful stop instead of an inert button, and both mobile pane directions are covered by the visibility retry and tab activation.

If no local Chrome/Edge is installed, the browser test is skipped with a setup message. Run it with `LAB_BROWSER_PATH` set to a browser executable on a machine where the browser integration is part of verification.
