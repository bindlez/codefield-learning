# Voice coding research and next steps

Reviewed 25 November 2026. This is a comparison of published capabilities, not a claim that Codefield has feature parity or that these products were tested on the user's devices.

- [Cursorless documentation](https://www.cursorless.org/docs/user/installation/) describes integrating a speech engine with a structurally aware editor. Its [project repository](https://github.com/cursorless-dev/cursorless) describes composable targets and syntax-aware editing. A useful next step is visible target labels combined with safe, parser-derived scopes and a confirmation step for destructive edits. Language parsers and mobile interaction need separate validation.
- [Serenade's command documentation](https://serenade.ai/docs/) describes action-and-selector commands, visible recognition alternatives, local or cloud speech options, and interactive tutorials. Codefield can adopt discoverable action-plus-target vocabulary, previews before changes, and a correction workflow without copying a product's proprietary interface or assuming recognition accuracy.
- [Web Speech API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) notes that browsers decide where recognition runs, and on-device recognition depends on platform support. Codefield's current browser speech recognition must not be described as guaranteed offline or private. An on-device option should be explicitly detected and tested before offering it.

## Roadmap

1. Record a repeatable desktop and mobile voice test set covering recognition errors, punctuation, homophones, permissions, and noisy environments.
2. Add visible selectable targets and composable movement/edit commands, with unambiguous scope and undo; preserve existing confirmation on destructive edits.
3. Add parser-backed structure by language with honest fallbacks when parsing fails. Do not guess a target or edit hidden text.
4. Evaluate opt-in on-device recognition against accessibility, browser support, model size, startup time, and battery use; keep recognition separate from deterministic editing commands.
5. Validate with real microphone and touch sessions; document what was tested and where network access is required.
