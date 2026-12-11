# Lyra voice SDK handoff

Status: Codefield has a `1.1.0` Lyra canary bundle and a versioned loader. It is opt-in: load `voice.html?lyra=1`, or choose Lyra once and the saved choice loads it again. The browser's own speech recognizer remains the fallback. Automated contract and fallback checks pass; real microphone and device checks are still open. The canary is unreleased until the real-device plan passes.

## What Codefield now provides

Codefield's voice workspace no longer constructs `SpeechRecognition` directly. Recognition is behind a small provider contract in `src/voice-recognition.js`:

- `window.CodefieldVoice.registerProvider(provider)` accepts a Lyra adapter at any time.
- A boot queue in `app/voice.html` accepts registration before the voice module loads.
- The **Recognition** menu lists every registered provider. **Auto** picks the highest-priority provider; the browser provider has priority `-100`, so a normal Lyra provider wins automatically.
- The learner can lock **Browser speech** in that menu. The choice is saved as `codefield.voice.provider`.
- Partial text is shown in **Heard**; only final text reaches the deterministic command parser.
- Fatal recognition errors stop the microphone. Non-fatal errors leave the normal `onend` recovery path intact.
- Every provider is labelled with its transport and privacy note in the UI.

The command grammar, editor operations, undo, confirmations, problem context and run flow are unchanged. Lyra supplies transcript text only.

## Registration

```js
// The SDK can call this during import, or later from its own bootstrap.
window.CodefieldVoice.registerProvider({
  schema: 1,
  id: 'lyra',
  label: 'Lyra',
  version: '1.0.0',
  transport: 'local',            // 'local' | 'network' | 'browser' | 'unknown'
  priority: 10,                  // higher wins Auto; browser is -100
  privacy: 'Audio is processed on this device and is never uploaded.',
  createRecognizer(options) {
    // Return {start, stop, abort?}. Wire options callbacks to the SDK.
    return createLyraRecognizer(options);
  }
});
```

Registration is safe before Codefield's module loads because `voice.html` installs:

```html
<script>
  window.CodefieldVoice = window.CodefieldVoice || {
    _pending: [],
    registerProvider(provider) { this._pending.push(provider); }
  };
</script>
```

The live registry validates the object when the voice module drains the boot queue. A direct `registerProvider` call rejects an invalid provider with a `TypeError`/`Error`; a queued invalid provider is ignored with a console warning and does not break the page.

### Provider fields

| Field | Required | Meaning |
|---|---|---|
| `schema` | No | Contract version. Must be `1`; defaults to `1`. |
| `id` | Yes | Lowercase `[a-z0-9._-]`, 1–64 characters. Use `lyra`. |
| `label` | Yes | Human name shown in the Recognition menu. |
| `version` | Recommended | SDK version shown beside the label. Semver is preferred. |
| `transport` | Recommended | `local`, `network`, `browser`, or `unknown`. Drives the source disclosure. |
| `priority` | No | Number; higher wins Auto. Default `0`. Browser is `-100`. |
| `privacy` | Recommended | One short, accurate sentence about audio handling. |
| `createRecognizer` | Yes | Factory described below. |

### Recognizer contract

```js
createRecognizer({
  continuous,        // true: keep listening until stop()
  interimResults,    // true: partial text is required
  language,          // 'en-US' from Codefield today (English command grammar)
  onstart,           // called when capture actually starts
  onpartial,         // (text) => void, provisional transcript
  onfinal,           // (text) => void, one complete utterance/command
  onerror,           // ({code, message, fatal}) => void
  onend              // called when the session ends or is aborted
}) => {
  start(): void | Promise<void>,
  stop(): void,
  abort?(): void
}
```

Requirements:

1. `start()` may be called again after `onend` while Codefield is reconnecting. A second `start()` after `stop()` must work.
2. `stop()` must flush or discard pending audio and eventually call `onend`. It must be safe to call when not listening.
3. `abort()` should stop immediately without delivering a stale final result. If omitted, Codefield calls `stop()`.
4. The same `onfinal` text must not be emitted twice. Codefield does not deduplicate final utterances.
5. Partial results must never be treated as final by the provider. Codefield only previews them.
6. Callbacks must not throw into the SDK's audio loop. Codefield's callbacks are defensive, but a provider should guard its own teardown.
7. Do not call callbacks after `abort()` has completed; Codefield guards stale sessions by revision, but the SDK should still be clean.
8. `onend` must fire exactly once per started session, including permission failure and network loss.
9. Do not request microphone permission at module load. Permission belongs to `start()`.
10. Do not edit the page, focus an input, or execute transcript text. Codefield owns intent parsing and editor actions.

### Final text semantics

- Send the text a speech engine would produce, without adding command words.
- Preserve spoken punctuation only when the engine produces it; Codefield's parser handles words such as `comma`, `open parenthesis` and `new line`.
- Do not uppercase/lowercase entire utterances; identifiers and literal text are case-sensitive after parsing.
- Codefield strips one trailing sentence mark from most commands. Providers should not add punctuation that was not recognized.
- `interimResults` is required because the **Heard** preview and command preview depend on it.
- Empty final strings must not be emitted.

### Error contract

Call `onerror` with an object shaped like:

```js
{ code: 'not-allowed', message: 'Microphone permission was denied.', fatal: true }
```

| Code | Fatal | Expected behavior |
|---|---|---|
| `not-allowed` | yes | User denied permission; Codefield stops and offers the fallback. |
| `service-not-allowed` | yes | Browser/policy blocks recognition. |
| `audio-capture` | yes | No usable microphone. |
| `network` | yes | Connection lost; Codefield stops rather than looping. |
| `no-speech` | no | Codefield may reconnect after `onend`. |
| `aborted` | no | Normal user stop. |
| other | no | Show the message and follow `onend`. |

`fatal` is optional; Codefield maps the four fatal codes above when it is absent. A provider may mark an additional code fatal with an explicit boolean.

## Integration path

1. Lyra publishes a browser ESM bundle at a stable, versioned URL, with its own integrity/security review.
2. Codefield adds the loader once, after the boot queue and before or after the voice bundle:

   ```html
   <script type="module" src="https://lyra.example/sdk/v1/lyra-voice.js"></script>
   ```

3. The SDK registers a provider with `id: 'lyra'` on import. It may also expose a manual `CodefieldVoice.registerProvider(...)` call for hosts that load it later.
4. Codefield runs the acceptance checks below in a canary branch. Auto then prefers Lyra; Browser speech remains one menu choice away.
5. If Lyra fails to load, the browser provider is unaffected. If Lyra registers but fails at runtime, the learner can switch back without reloading.

There is deliberately no hard-coded Lyra dependency in the app bundle. The canary loader (`app/lyra-canary.js`) imports the versioned file `app/lyra/1.1.0/lyra-codefield.js`; the provider registers through the public contract. Browser speech is still registered first, so a missing or blocked Lyra file leaves a working fallback.

## Privacy and security

- Codefield never opens the microphone when Lyra is the active provider. The SDK owns `getUserMedia` and must show/retain a clear listening indicator through the host page's **Stop microphone** control.
- Codefield receives text callbacks only. It does not receive, store or upload audio.
- Transcript text is written with `textContent`, never HTML. It is not persisted by the voice page; code edits are saved separately in local storage.
- The voice command parser is deterministic and local. Lyra must not send transcripts to Codefield's server and must not evaluate transcripts as code.
- Do not require API keys or secrets in browser code. If Lyra needs a hosted service, use a public, origin-restricted token flow and disclose it through `transport: 'network'` and `privacy`.
- `transport` and `privacy` must be accurate. Do not claim on-device processing unless the audio path is actually on-device.
- The SDK must not capture audio before `start()` and must release the microphone after `stop()`/`abort()`.
- Codefield's existing command confirmations still apply to destructive edits. Lyra never bypasses them.

## Acceptance tests for Lyra

Run the short real-device plan in `docs/lyra-real-device-test-plan.md` first. It covers permission, model download, stop/restart, a blocked bundle and saved-choice reset. Then run these against the real SDK in Codefield's voice page. Record browser, OS, microphone and result.

### Automated / adapter level

- [ ] Provider validates and registers both before and after the voice module loads.
- [ ] Auto selects Lyra over Browser speech; selecting Browser persists and survives reload.
- [ ] Partial text appears in **Heard** but does not edit the editor.
- [ ] A final `variable count equals 3` inserts one declaration in each supported language.
- [ ] A repeated final result does not apply twice.
- [ ] `stop()` during an utterance produces `onend` and no later final edit.
- [ ] `abort()` during an utterance does not deliver a stale final edit after switching providers.
- [ ] Permission denial emits `not-allowed`, stops the mic and leaves the editor usable.
- [ ] Network loss emits `network` once and does not create a restart loop.
- [ ] `no-speech` followed by `onend` reconnects when the learner still wants to listen.
- [ ] Switching from Lyra to Browser speech while listening stops Lyra and uses Browser speech on the next start.
- [ ] Provider registration failure leaves Browser speech working.

### Manual device level

- [ ] Chrome/Edge on Windows: permission prompt, partial/final text, stop, restart, provider switch.
- [ ] Safari on macOS or iOS: permission prompt and restart behavior.
- [ ] Android Chrome: phone layout, soft keyboard hidden while dictating, safe-area controls.
- [ ] Noisy room and non-native accent: recognition text is usable and corrections remain possible with **Heard** + undo.
- [ ] Screen reader: **Recognition** label, provider status, mic pressed state and **Heard** updates are announced.
- [ ] Offline/on-device claim is tested if Lyra advertises it; otherwise the network disclosure is visible.

### Quality budgets

- [ ] Partial results arrive within 300 ms of speech in normal conditions.
- [ ] Final result arrives within 1.5 s of the end of an utterance.
- [ ] No main-thread task over 50 ms during active listening.
- [ ] No microphone stream remains open after **Stop microphone** (verify the browser tab indicator).

These are targets to measure, not claims about the current build.

## Files on the Codefield side

| File | Role |
|---|---|
| `src/voice-recognition.js` | Provider contract, browser adapter, registry, bridge, result/error normalizers. |
| `app/voice.js` | Uses the registry for the mic, provider menu, source disclosure, restart and stop. |
| `app/voice.html` | Boot queue and the classic canary loader tag. |
| `app/lyra-canary.js` | Opt-in loader for the versioned browser bundle; keeps Browser speech on failure. |
| `app/lyra/1.1.0/` | Versioned provider bundle, SHA-256 file and manifest. |
| `app/voice.css` | Recognition source bar styling. |
| `tests/voice-recognition.test.js` | Contract, browser adapter, selection, queue and error tests. |
| `tests/lyra-canary.test.js` | Loader flags, page-start loading, failure recovery and route-build guard. |
| `tests/lyra-contract.test.js` | Artifact tree, checksum, registration, self-containment, recognition-only API, command ownership, version pin and public status. |
| `tests/lyra-upstream.test.js` | Compares the vendored bundle and manifest with the Lyra build when `LYRA_SDK_ROOT` is set. |
| `tools/check-lyra-upstream.mjs` | Required release wrapper; fails when `LYRA_SDK_ROOT` is missing. |
| `docs/lyra-boundaries.md` | Ownership table, failure modes, update procedure and rollback. |
| `docs/lyra-status.json` | Machine-readable canary/default/microphone gate. |
| `docs/lyra-tasklist.md` | Lyra and Codefield work items with acceptance criteria. |
| `docs/lyra-real-device-test-plan.md` | Short real-device checks for permission, model download, stop/restart, a blocked bundle and saved-choice reset. No results recorded. |

## Decisions recorded for the 1.1.0 canary

1. The browser bundle is `/app/lyra/1.1.0/lyra-codefield.js`, loaded by `app/lyra-canary.js`. The path is versioned; a SHA-256 file and manifest sit beside it.
2. Registration happens automatically on import. The bundle also exports `registerCodefieldProvider()` for a host that installs the bridge later.
3. Support matrix is not yet verified. The implementation needs Web Audio and `getUserMedia`; Codefield still defaults to Browser speech without the canary.
4. Audio is transcribed on the device by Whisper and is never uploaded. The speech runtime and model download once from a public CDN; the displayed sentence says all three things.
5. The canary is English-only (`whisper-base.en`). Codefield's `en-US` is normalized to `english`; a non-English request gets `language-not-supported`.
6. Partials go to **Heard** only. Finals keep recognized casing and punctuation and reach the parser once. A repeated final in the same utterance is suppressed.
7. Error codes and fatal flags are mapped as described above. A fatal error aborts the adapter and emits `onend` once.
8. There is no telemetry and no API key in the browser bundle.
9. MIT license. The built bundle is 16.2 KiB before compression. The CDN dynamic import needs `script-src`/`connect-src` permission. The first run also downloads the model from `https://huggingface.co` and its file CDN, so a strict CSP needs `connect-src` for those hosts.
10. Rollback is Browser speech. An explicit Browser choice skips the loader; a blocked bundle leaves Browser speech available, and a saved Lyra choice resets to Auto.

## Definition of ready

Lyra is ready for default Auto selection when all of the following are true:

- The provider registers through the public contract with no Codefield-specific imports.
- The automated adapter checks pass in CI or a recorded local run.
- At least one real microphone session passes on each supported platform, including stop/restart and a fatal error.
- The real-device plan in `docs/lyra-real-device-test-plan.md` has a recorded pass for each supported platform.
- Privacy and transport labels match observed network behavior.
- Browser speech still works with Lyra absent, blocked, or failing.
- Codefield's full test suite and `npm run build` pass with the loader added.
- A canary session records latency, error rate and any transcript differences before default rollout.

Until then, the app remains on browser speech and this document must not be presented as evidence that Lyra is integrated.
