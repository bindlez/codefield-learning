# Lyra real-device test plan

Status: **unreleased**. This plan has no results. Do not call the canary shipped, released or the default until every required check passes and `docs/lyra-status.json` records the device.

Use a real browser and a real microphone. Do not use fake speech, a headless run or a recorded transcript as evidence.

## Setup

- Use HTTPS or `http://localhost`/`http://127.0.0.1`. `getUserMedia` does not work on a plain LAN HTTP page. On a phone, use a trusted HTTPS origin or localhost forwarding.
- Supported browsers: Chrome or Edge on Windows, Safari on macOS or iOS, Android Chrome. Do not count an unsupported browser as a Codefield failure.
- Open `/app/voice.html` on the device under test.
- Use a clean site profile for the permission and download checks.
- Keep the browser console and the Network panel open.
- Record the browser version, OS and microphone model for each run.

## 1. Permission

**Browser fallback**

1. Choose **Browser speech**. Reset the site microphone permission. Start the microphone.
2. Allow the prompt. Speak one command. Pass: text appears and one edit applies.
3. Reset the permission, start again and deny. Pass: a clear error appears, the microphone stops, the page stays usable and there is no restart loop.

**Lyra canary**

1. Open `/app/voice.html?lyra=1`. Confirm **Lyra 1.1.0** is active. Start the microphone.
2. Allow the prompt. Speak one command. Pass: final text appears once and one edit applies.
3. Deny the prompt on a fresh start. Pass: a microphone permission error appears, no audio is captured, and **Browser speech** still works.

## 2. Model download

1. Use a clean profile and a normal network. Start Lyra. Watch the Network panel.
2. Pass: the runtime and model requests finish, then speech starts. If a request fails, a clear error appears and the microphone stops.
3. Reload, start Lyra again. Pass: the model comes from the browser cache and the full download does not repeat.
4. Warm the cache, set the browser offline, reload and start. Pass: recognition starts, or a clear error appears and Browser speech works.
5. Try a first start with the network blocked. Pass: no hang and no silent failure; the fallback is available.
6. Check the Network panel. Pass: no audio is uploaded. Only the runtime and model files download.

Do not record a download time or size unless you measured it.

## 3. Stop and restart

1. Start Lyra, speak part of a command, then press **Stop microphone**.
2. Pass: the microphone indicator turns off and no final edit appears after the stop.
3. Start again and speak a full command. Pass: one final edit applies.
4. Repeat stop and start five times, including a stop before speech starts. Pass: no stale edit, no double edit and no microphone left on.
5. Repeat the same steps with Browser speech.

## 4. Blocked bundle

1. Open `/app/voice.html?lyra=1` with **Auto** selected. Choose **Lyra** and confirm it is active.
2. Go to `/app/voice.html` without `?lyra=1`. In DevTools, block `*lyra-codefield.js*` or return a 404 for it. Reload.
   Pass: the loader resets the saved choice to `auto`, reloads once, and Browser speech is available. Start the microphone to confirm it works.
3. Unblock the bundle, reload and choose Lyra. Pass: Lyra loads again.
4. Choose **Browser speech**. Block the bundle again and open `/app/voice.html?lyra=1`. Pass: the page loads, the console warns that Lyra did not load, no uncaught error appears, and Browser speech is available. Start the microphone to confirm it works.

## 5. Saved-choice reset

1. Open `/app/voice.html?lyra=1`, choose **Lyra**, then reload without `?lyra`. Pass: Lyra is active and the version is `1.1.0`.
2. Choose **Browser speech**, then reload. Pass: no request for `lyra-codefield.js` appears and Browser speech is active.
3. Choose **Auto**, then open `/app/voice.html?lyra=1`. Pass: Lyra is selected by priority. A clean `/app/voice.html` with Auto does not request the bundle and uses Browser speech.

## Results

Record only runs you observed. Leave the cells empty until the run is done.

| Date | Browser / OS | Microphone | Scenario | Result | Notes |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

`realDeviceMatrix` in `docs/lyra-status.json` gets one summary entry per device. Keep the five scenario results in the table above.

## Release rule

The canary stays `releaseState: "unreleased"`, `stage: "canary"` and `defaultProvider: "browser"` until all of these are true:

- Every scenario above passes on each platform Codefield supports: Chrome or Edge on Windows, Safari on macOS or iOS, and Android Chrome.
- `realDeviceMatrix` records one summary entry per device with `browser`, `os`, `microphone` and `result`.
- `realMicrophoneTested` is `true`.

Then set `releaseState` to `"released"`. Keep Browser speech as the default until a separate decision is recorded.
