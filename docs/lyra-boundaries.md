# Lyra and Codefield boundaries

This file names the ownership line between the two projects. The line is enforced by tests, not only by convention. Status is a canary with Browser speech as the default; see `docs/lyra-status.json`.

## Ownership

| Concern | Owner | Rule |
| --- | --- | --- |
| Speech to text | Lyra | Lyra opens the microphone only when Codefield calls `start()`. It sends partial and final text. |
| Command grammar | Codefield | `src/voice-commands.js`, `src/voice-compose.js` and `src/voice-core.js` are the only intent parser. Lyra receives no command list and returns no intent. |
| Editor and files | Codefield | `app/workspace-editor.js` applies every edit. Lyra has no editor access. |
| Confirmation | Codefield | Codefield decides when an action needs confirmation. Lyra never approves an edit. |
| Provider contract | Codefield | `src/voice-recognition.js` validates schema `1` and the recognizer shape. |
| Browser artifact | Lyra | Lyra builds, minifies, hashes and manifests the bundle. Codefield vendors the built file only. |
| Release status | Codefield | `docs/lyra-status.json` is the public gate. It stays `canary`, `unreleased` and `browser` until a real-device test exists. |

## Failure modes and controls

| Failure mode | Control | Test |
| --- | --- | --- |
| Lyra starts to understand Codefield commands. | The provider imports only `../input/whisper`, `../types` and `../version`. It has no command router, parser, editor, storage or network API. Its public surface is the recognition provider only. | `packages/voice-sdk/test/codefield-boundary.test.ts` |
| Codefield copies Lyra source instead of the built package. | `app/lyra/<version>/` allows exactly the bundle, its SHA-256 file and `manifest.json`. No `.ts`, `src`, `package.json` or nested folder is allowed. | `tests/lyra-contract.test.js` |
| Both projects own the command router. | Codefield command and editor files must not import or load Lyra. Lyra's Codefield provider must not import `commands/`, `core/session` or `coder/`. Command-shaped text is passed through byte-for-byte. | `tests/lyra-contract.test.js`, `packages/voice-sdk/test/codefield-boundary.test.ts` |
| The adapter depends on private Lyra files. | The published `@lyra/voice/codefield` entry points at `dist/codefield/lyra-codefield.js`. The browser file has no private imports, no `require`, no source map and no `node_modules` reference. Its one public CDN runtime is declared in the manifest. The Codefield copy is the same file. | `tests/lyra-contract.test.js`, `tests/lyra-upstream.test.js` |
| Versions drift with no compatibility test. | The manifest carries `contract: 1`, the package version, entry name, format, no-private-import flag, public runtime URL, export list, SHA-256 and byte count. The loader path, folder, manifest, banner and registered provider must agree. The release gate compares the vendored manifest and bytes to the Lyra build and fails if the upstream path is missing. | `tests/lyra-contract.test.js`, `tests/lyra-upstream.test.js`, `check:lyra:release`, `check:release` |
| The integration is presented as shipped before a real microphone test. | `docs/lyra-status.json` must stay `stage: "canary"`, `releaseState: "unreleased"` and `defaultProvider: "browser"` while `realMicrophoneTested` is false. The docs must name the canary, the fallback and the open real-microphone gate. The plan is `docs/lyra-real-device-test-plan.md`. | `tests/lyra-contract.test.js` |

## Update procedure

1. Build the SDK in Lyra: `bun run --cwd packages/voice-sdk build`.
2. Run `npm run check:release` and `npm run check:pack` in Lyra.
3. Copy only `lyra-codefield.js`, `lyra-codefield.js.sha256` and `manifest.json` to `app/lyra/<version>/`.
4. Update `VERSION` in `app/lyra-canary.js`.
5. Run Codefield's contract tests:
   `npm run test:lyra`
6. Run the required upstream comparison against the Lyra build:
   `LYRA_SDK_ROOT=<lyra-repo> npm run check:lyra:release`
   This fails if `LYRA_SDK_ROOT` is missing, so a release cannot silently use a stale copy.
7. Run the real-device plan in `docs/lyra-real-device-test-plan.md`. Do not change `docs/lyra-status.json` to `releaseState: "released"`, `default` or `realMicrophoneTested: true` without a recorded physical-device test in `realDeviceMatrix`. Each entry must record `browser`, `os`, `microphone` and `result`.

## Rollback

Keep the previous version folder intact. Change only the loader's `VERSION` to the previous semver, then run `npm run test:lyra`. Browser speech remains available without a loader change.

## Non-goals

- Lyra does not read Codefield files, problem data, saved drafts, API keys or server credentials.
- Codefield does not vendor Lyra's TypeScript source or deep-import a private package path.
- Neither project reads the other's command router.
- The wording "canary" is not a release claim. The default is Browser speech.
