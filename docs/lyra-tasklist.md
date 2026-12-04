# Lyra SDK tasklist

Companion to `docs/lyra-integration-handoff.md`. This list separates the work Lyra owns from the work Codefield owns. It is intentionally ordered by the release gate, not by team preference.

Status: `[ ]` open, `[~]` in progress, `[x]` complete, `[!]` blocked.

## Current gate

Codefield has the provider seam and browser fallback ready. Lyra's SDK is not loaded, so the app is **not** claiming Lyra support yet. The next event is Lyra publishing a browser bundle that registers through the contract below, followed by Codefield's canary checks.

## Lyra-owned tasks

### Contract and packaging

- [ ] **LYRA-01 — Freeze provider schema 1.** Review `docs/lyra-integration-handoff.md` and confirm `schema: 1`, field names, callback names and error shape. Acceptance: a written yes/no for each field; any request to change the contract is raised before packaging.
- [ ] **LYRA-02 — Publish a browser ESM bundle.** Produce a versioned build suitable for a `<script type="module">` loader. Acceptance: stable URL, semver, checksum/integrity value, bundle size, license, CSP requirements, and no Node-only dependencies.
- [ ] **LYRA-03 — Register automatically.** Importing the bundle calls `window.CodefieldVoice.registerProvider({...})` with `id: 'lyra'` and real `version`, `transport`, `priority`, `privacy`. Acceptance: registration succeeds both before and after Codefield's voice module loads; no duplicate provider or console error.
- [ ] **LYRA-04 — Implement the recognizer factory.** `createRecognizer(options)` returns `{start, stop, abort?}` and wires all six callbacks. `start()` must work after `onend`, and `stop()`/`abort()` must be safe when idle. Acceptance: lifecycle tests in LYRA-08 pass in Codefield.
- [ ] **LYRA-05 — Final/interim semantics.** Emit partial text only through `onpartial` and final text only through `onfinal`, with no duplicate finals and no empty finals. Preserve recognized punctuation/casing where the engine provides it. Acceptance: Codefield's **Heard** preview never edits code, and each final utterance applies once.
- [ ] **LYRA-06 — Error mapping.** Emit `{code, message, fatal}` using the documented codes for permission, service policy, no device, network, no speech and abort. Acceptance: permission denial and network loss stop cleanly; `no-speech` can reconnect once; no restart loop.
- [ ] **LYRA-07 — Publish accurate source metadata.** `transport` and `privacy` must match observed audio routing. No "on-device" claim unless the audio path is on-device. Acceptance: Codefield's **Recognition** line is truthful during an offline/online test.
- [ ] **LYRA-08 — Provide an adapter test harness.** Mock or recorded audio that exercises partial, final, duplicate-final, stop, abort, permission denied, device missing, network loss, no-speech and unsupported language. Acceptance: Codefield can run the same fixtures or Lyra publishes the results with exact commands.
- [ ] **LYRA-09 — Verify supported browsers and devices.** Test Chrome/Edge Windows, Safari macOS/iOS, Android Chrome and any additional advertised browser. Include microphone permission, restart, switching away, backgrounding and screen-reader labels. Acceptance: recorded matrix with versions and known limitations.
- [ ] **LYRA-10 — Publish SDK documentation.** Include install, registration, permissions, privacy, supported languages, errors, versioning and a minimal example. Acceptance: Codefield can integrate using the document without reading Lyra source.

### Quality and rollout

- [ ] **LYRA-11 — Meet latency and thread budgets.** Measure partial latency, final latency, main-thread blocking and microphone release. Acceptance: handoff targets are met or a documented exception is accepted before canary.
- [ ] **LYRA-12 — Security review.** No secrets in client code, no transcript evaluation, no unreviewed remote code, no hidden audio upload, safe teardown. Acceptance: written review attached to the release.
- [ ] **LYRA-13 — Canary with Codefield.** Run the handoff's adapter and manual tests against a real build with Codefield's voice page. Acceptance: results recorded per browser/device; blockers fixed before Auto is enabled.
- [ ] **LYRA-14 — Rollback path.** Publish the previous known-good version and a way to disable Lyra without changing Codefield's fallback. Acceptance: Codefield can switch back to Browser speech without a reload or data loss.

## Codefield-owned tasks

- [x] **CF-LYRA-01 — Provider seam.** Recognition is separated from command parsing in `src/voice-recognition.js`; browser speech is the fallback.
- [x] **CF-LYRA-02 — Provider menu and disclosure.** The voice page shows Auto/Browser/Lyra choices, the active provider's version, transport and privacy sentence, and persists an explicit choice.
- [x] **CF-LYRA-03 — Pre-load registration queue.** `voice.html` accepts registration before the module; the bridge drains the queue and exposes `window.CodefieldVoice`.
- [x] **CF-LYRA-04 — Contract tests.** `tests/voice-recognition.test.js` covers result normalization, error mapping, browser adapter, validation, priority selection, queue draining and invalid-provider isolation.
- [ ] **CF-LYRA-05 — Add the published SDK loader.** Blocked on LYRA-02/LYRA-03. Add one versioned `<script type="module">` after the boot queue; do not hard-code credentials.
- [ ] **CF-LYRA-06 — Canary end-to-end checks.** Blocked on LYRA-13. Run both automated fake-provider and real-microphone sessions; record browser, OS and results.
- [ ] **CF-LYRA-07 — Release note and docs.** State exactly what shipped, what is opt-in, and that Browser speech remains available. Do not claim Lyra support before CF-LYRA-06 passes.
- [ ] **CF-LYRA-08 — Rollback check.** Verify Browser speech after removing or blocking the Lyra loader; verify an explicit Browser selection survives reload.
- [ ] **CF-LYRA-09 — Full regression.** Run `npm run build` and `node --test tests/*.test.js` with the loader added; include voice page smoke checks at phone and desktop widths.

## Integration order

1. LYRA-01–LYRA-03: freeze contract, publish bundle, register.
2. LYRA-04–LYRA-08: lifecycle, semantics, errors and fixtures.
3. LYRA-09–LYRA-12: device, docs, budgets and security.
4. CF-LYRA-05: add the loader in a canary branch.
5. LYRA-13 + CF-LYRA-06: canary together.
6. CF-LYRA-07–CF-LYRA-09: release note, rollback and full regression.
7. LYRA-14: keep the previous version available for rollback.

## Release gate

Do not change Codefield's default from Browser speech to Lyra until all are true:

- [ ] Provider registers through the public contract with no app-specific imports.
- [ ] Automated adapter fixtures pass.
- [ ] One real microphone session passes on every supported platform, including stop/restart and permission denial.
- [ ] Network/on-device disclosure matches observed behavior.
- [ ] Browser speech still works when Lyra is absent, blocked or failing.
- [ ] `npm run build` and the full test suite pass with the loader.
- [ ] Canary latency and error results are reviewed.
- [ ] A rollback has been exercised, not just documented.

## Explicit non-goals

- Lyra does not interpret commands, edit code, run code, or decide when an edit needs confirmation. Codefield retains its deterministic parser and command safety.
- Lyra does not receive or proxy Codefield's practice data, saved files, AI keys or server credentials.
- Codefield does not silently bundle an unreleased SDK or present planned integration as shipped.
