# Core foundation and assistance · December 4, 2026

This release publishes the current purple workspace and consolidates its editor, learning, practice, and AI assistance flows.

## Foundation

- Syntax highlighting remains visible underneath the transparent native text input. Strings, keywords, numbers, identifiers, operators, punctuation, and receiver-specific Ruby methods have distinct colors.
- The playground uses document scrolling and readable execution cards. Output, methods, insights, and runner controls remain available. Expand actions temporarily move the live panel into a keyboard accessible dialog and restore its original position on close.
- Compact layouts stack readable panels instead of hiding them behind collapsed execution tabs. Editor tools wrap.
- Lessons keep optional concept maps, recall, and study rituals under Study tools. The lesson, checkpoint, and output remain reachable.
- Practice results have room to display the atlas and tests. Trace playback highlights source without stealing keyboard focus. Output navigation reveals its destination pane.
- Windows compiler processes prioritize the installed MinGW runtime to prevent conflicting DLLs from silently breaking C++ compilation or execution.

## Assistance

Playground, lessons, and practice offer explicit actions for explanations, debugging, edge cases, reasoned walkthroughs, improvements, and follow-up exercises. These use the existing configurable tutor rather than replacing editing or execution. Context includes selected code and structured results, with bounded sizes and respect for the code-sharing switch. Disconnected actions preserve the requested prompt while opening connection setup. Direct model requests have cancellation and a 60-second deadline.

No model was connected during release verification. Provider formatting and cancellation are tested with controlled responses; live AI quality and connectivity require the learner's selected provider. Core features remain usable without AI.

## Voice integration

`window.codefieldCore.execute(command, payload)` provides snapshot, insert, find, undo, redo, focus, and run commands for the active visible editor. Edits retain normal callbacks and undo. See `app/voice-guide.html`. This interface prepares the core for a voice client; it does not implement the user's forthcoming voice solution.

## Validation

- 510 Node tests passed, with local compiler checks enabled and zero skips.
- 78 local route and HTML asset targets returned successful responses.
- Content validation passed for six paths, 114 tutorials, and 113 problems.
- Live browser: Ruby `chars.tally` execution, first lesson checkpoint, Two Sum (five examples), live import of LeetCode #58 and its three examples, result navigation, panel expansion, syntax colors, and a 390-pixel playground layout.

Passing examples are not LeetCode's hidden judge verdict. This was a bounded release validation, not an hours-long endurance test or a guarantee that every language and optional surface is flawless.
