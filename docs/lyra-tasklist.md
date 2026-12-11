# Lyra SDK tasklist

Companion to `docs/lyra-integration-handoff.md`. This list separates the work Lyra owns from the work Codefield owns. It is intentionally ordered by the release gate, not by team preference.

Status: `[ ]` open, `[~]` in progress, `[x]` complete, `[!]` blocked.

## Current gate

The `1.1.0` browser bundle is built at `app/lyra/1.1.0/lyra-codefield.js` and the canary loader is opt-in. Automated contract, registration, fallback, loader-failure, blocked-bundle and pinned-artifact checks pass. The ownership line and controls are in `docs/lyra-boundaries.md`; the public gate is `docs/lyra-status.json`. The canary is marked `unreleased` in `docs/lyra-status.json` until the [real-device test plan](lyra-real-device-test-plan.md) passes. A real microphone session, mobile, Safari and the full release gate are still open; the app does **not** claim Lyra is the default.

## Canary activation

- Open `/app/voice.html?lyra=1` to load the versioned bundle. Auto selects Lyra because it has a higher priority than Browser speech.
- Choosing **Lyra** in the Recognition menu saves the choice and loads the bundle on later visits.
- Choosing **Browser speech** saves a working fallback. The loader is not requested on the next visit.
- If the bundle is missing or blocked, Browser speech stays available. A saved Lyra choice resets to Auto and reloads once.
- The real Lyra microphone path, model download and recognition quality are not yet verified on a device. Run `docs/lyra-real-device-test-plan.md` and record the results before changing the status.

## Lyra-owned tasks

### Contract and packaging

- [x] **LYRA-01 — Freeze provider schema 1.** `schema: 1`, field names, callback names and error shape are implemented as written.
- [x] **LYRA-02 — Package a browser ESM bundle.** `dist/codefield/lyra-codefield.js` is a single-file 16.2 KiB ESM bundle with no private Lyra imports. It loads the Transformers.js runtime from jsDelivr. A SHA-256 file and manifest sit beside it. The Codefield copy lives at `app/lyra/1.1.0/lyra-codefield.js`.
- [x] **LYRA-03 — Register automatically.** Importing the bundle registers `id: 'lyra'` through the boot queue or the live bridge. The bundle test covers a direct bridge; Codefield's existing queue test covers registration before the module loads.
- [x] **LYRA-04 — Implement the recognizer factory.** `createRecognizer(options)` returns `{start, stop, abort}` and wires all six callbacks. Restart after `onend`, idle stop and idle abort are covered.
- [x] **LYRA-05 — Final/interim semantics.** Partials use `onpartial`, finals use `onfinal`, empty text is dropped, a repeated final in one utterance is suppressed, and a final that arrives after `stop()` or `abort()` is discarded.
- [~] **LYRA-06 — Error mapping.** Permission, microphone, language, unsupported, network, provider, no-speech, aborted and recognition errors are mapped to Codefield's codes and fatal flag. Unit tests cover the mapping; real network-loss and device-loss behavior is still open.
- [~] **LYRA-07 — Publish accurate source metadata.** `transport: 'local'` and the privacy sentence state that audio is transcribed on the device, nothing is uploaded, and the speech runtime and model download once from a public CDN. The offline/online behavior needs an observed-device check before release.
- [~] **LYRA-08 — Provide an adapter test harness.** The factory has mock-adapter tests for partial, final, empty, restart, stop, abort, permission, no-speech, asynchronous start, rejected start, callback throws and registration. Recorded-audio fixtures for device loss and network loss are still open.
- [ ] **LYRA-09 — Verify supported browsers and devices.** Test Chrome/Edge Windows, Safari macOS/iOS, Android Chrome and any additional advertised browser. Include microphone permission, restart, switching away, backgrounding and screen-reader labels. Acceptance: recorded matrix with versions and known limitations.
- [~] **LYRA-10 — Publish SDK documentation.** The package and Codefield handoff document registration, privacy, errors and versioning. The canary activation path is documented in Codefield's tasklist; a public install page is still open.

### Quality and rollout

- [ ] **LYRA-11 — Meet latency and thread budgets.** Measure partial latency, final latency, main-thread blocking and microphone release. Acceptance: handoff targets are met or a documented exception is accepted before canary.
- [~] **LYRA-12 — Security review.** The bundle has no secrets, no transcript evaluation and no Codefield imports. A written review of the CDN runtime, teardown and network behavior is still open.
- [~] **LYRA-13 — Canary with Codefield.** Automated browser checks pass for registration, Auto selection, explicit Browser selection, reload persistence and a blocked bundle. A real microphone and device matrix is still required.
- [ ] **LYRA-14 — Rollback path.** Publish the previous known-good version and a way to disable Lyra without changing Codefield's fallback. Acceptance: Codefield can switch back to Browser speech without a reload or data loss.

## Codefield-owned tasks

- [x] **CF-LYRA-01 — Provider seam.** Recognition is separated from command parsing in `src/voice-recognition.js`; browser speech is the fallback.
- [x] **CF-LYRA-02 — Provider menu and disclosure.** The voice page shows Auto/Browser/Lyra choices, the active provider's version, transport and privacy sentence, and persists an explicit choice.
- [x] **CF-LYRA-03 — Pre-load registration queue.** `voice.html` accepts registration before the module; the bridge drains the queue and exposes `window.CodefieldVoice`.
- [x] **CF-LYRA-04 — Contract tests.** `tests/voice-recognition.test.js` covers result normalization, error mapping, browser adapter, validation, priority selection, queue draining and invalid-provider isolation.
- [x] **CF-LYRA-05 — Add the SDK loader.** `app/lyra-canary.js` loads `app/lyra/1.1.0/lyra-codefield.js` only with `?lyra=1` or a saved Lyra choice. It stays outside the route bundle.
- [~] **CF-LYRA-06 — Canary end-to-end checks.** Automated browser checks pass for registration, Auto selection, provider switching and fallback. A real-microphone session and device record are still open; use `docs/lyra-real-device-test-plan.md`.
- [~] **CF-LYRA-07 — Release note and docs.** The handoff, tasklist and README now name the canary activation and keep Browser speech as fallback. A public release note waits for CF-LYRA-06.
- [x] **CF-LYRA-08 — Rollback check.** Browser speech works after blocking the Lyra bundle, and an explicit Browser selection survives reload without loading Lyra.
- [~] **CF-LYRA-09 — Full regression.** The focused voice tests, boundary/contract tests and a browser canary run pass. The voice route was rebuilt in an isolated copy; a clean `npm run build` and the full suite with the loader still need a run.
- [x] **CF-LYRA-10 — Boundary enforcement.** `tests/lyra-contract.test.js` checks every retained artifact, the no-private-import bundle, recognition-only API, command ownership, pinned version and public canary status. `npm run check:lyra:release` runs the local checks plus the upstream byte comparison and fails without `LYRA_SDK_ROOT`.

## Integration order

1. LYRA-01–LYRA-03: freeze contract, publish bundle, register.
2. LYRA-04–LYRA-08: lifecycle, semantics, errors and fixtures.
3. LYRA-09–LYRA-12: device, docs, budgets and security.
4. CF-LYRA-05: add the loader in a canary branch. **Done.**
5. LYRA-13 + CF-LYRA-06: canary together. **Automated part done; real microphone open.**
6. CF-LYRA-07–CF-LYRA-09: release note, rollback and full regression.
7. LYRA-14: keep the previous version available for rollback.

## Release gate

Do not change Codefield's default from Browser speech to Lyra until all are true:

- [ ] Provider registers through the public contract with no app-specific imports.
- [ ] Automated adapter fixtures pass.
- [ ] One real microphone session passes on every supported platform, including stop/restart and permission denial.
- [ ] The five real-device scenarios in `docs/lyra-real-device-test-plan.md` pass: permission, model download, stop/restart, blocked bundle and saved-choice reset.
- [ ] Network/on-device disclosure matches observed behavior.
- [ ] Browser speech still works when Lyra is absent, blocked or failing.
- [ ] `npm run build` and the full test suite pass with the loader.
- [ ] `LYRA_SDK_ROOT=<lyra-repo> npm run check:lyra:release` passes and the vendored bytes match the Lyra build.
- [ ] Canary latency and error results are reviewed.
- [ ] A rollback has been exercised, not just documented.

## Explicit non-goals

- Lyra does not interpret commands, edit code, run code, or decide when an edit needs confirmation. Codefield retains its deterministic parser and command safety.
- Lyra does not receive or proxy Codefield's practice data, saved files, AI keys or server credentials.
- Codefield vendors one checked, versioned bundle. It does not auto-update the SDK or present the canary as shipped.
