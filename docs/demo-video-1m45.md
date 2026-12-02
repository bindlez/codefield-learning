# Phase One demo — 1:45 video script

A recordable walkthrough of Codefield's first phase: write a small program, run it, see the values move, and meet the edge case that makes the contract testable.

The demo is not a mockup. It mounts the real `createEditor`, the real JavaScript runner, the real trace adapter, and the real execution scene. The trace in scene 3 is recorded from the program shown in scene 2.

- **Runtime:** 1:45 (105 seconds)
- **Format:** 16:9, 1920×1080 export; record a 1600×900 or 1920×1080 browser viewport
- **Demo page:** `app/demo.html`
- **Rehearsal:** `http://127.0.0.1:8765/app/demo.html`
- **Capture:** `http://127.0.0.1:8765/app/demo.html?record=1&autoplay=1`
- **Presenter page:** `http://127.0.0.1:8765/app/demo.html?autoplay=1` (shows the cue panel and controls)

The demo program scans `[2, 6, 3, 9, 4, 8, 1]` for strict local peaks and prints the array `[6, 9, 8]`. The recorded run produces **39 trace frames**.

## Timeline

| Time | Scene | What is on screen | What happens |
| --- | --- | --- | --- |
| 0:00–0:10 | 01 Open | Title, seven-point signal chart, three marked peaks | The chart draws once. Hold on the final frame. |
| 0:10–0:32 | 02 Write | Real editor with the peak-scan program, output card, run facts | Beat on the code, then Run. Output and **39 frames** appear. |
| 0:32–1:04 | 03 See | Execution scene: code window, signal, condition, growing `peaks` list | The trace plays itself. Let it finish; do not narrate every frame. |
| 1:04–1:29 | 04 Learn | Contract board + plateau question `[2, 6, 6, 2]` | The correct answer `[]` is selected automatically. Hold on the explanation. |
| 1:29–1:45 | 05 Close | “Write. Run. See.” + three phase points | Slow down. Hold the final frame for at least two seconds. |

The scene durations are enforced by `app/demo-content.js`: `10 + 22 + 32 + 25 + 16 = 105`.

## Narration

Record this as one continuous read, or as five takes aligned to the scene changes. The pauses are intentional; the visuals carry the middle of each beat.

### 0:00 — Open (10s)

> Most editors show you code. Codefield shows you what the code is doing.

Hold the title and chart for the rest of the scene.

### 0:10 — Write (22s)

> Here is a small program: scan seven readings for local peaks. One loop, three readings at a time. It is the kind of loop you write in your first week, and the kind where one comparison decides whether the answer is right.

The run fires automatically about one second into the scene. Let the output land before moving on.

### 0:32 — See (32s)

> Run it, and the values do not disappear into a console. The execution scene replays the run: the signal, the current window, the condition, the growing result. You can play it, pause it, or scrub to any frame. This is the first phase: make the invisible visible.

The trace starts on its own. Point at the moving window and the growing `peaks` list if you are recording a talking-head overlay; otherwise let the scene play.

### 1:04 — Learn (25s)

> Then the lesson meets you at the edge. The ends cannot be peaks. A plateau is not a peak. The contract is not a footnote; it is the test.

The plateau answer `[]` is selected automatically at about 1:13. Hold on the feedback line: “Strict comparisons reject equal neighbours.”

### 1:29 — Close (16s)

> One editor. Code, values, trace, lesson. The first fifteen minutes of learning to program, with the lights on. Codefield. See your code think.

Hold the final frame for two seconds after the last word.

## Recording setup

1. Start the app server with `node server.js` and open the capture URL in a clean browser window.
2. Use a **1600×900** or **1920×1080** viewport at 100% zoom. The demo is laid out for 16:9; do not record a 4:3 or 16:10 window and crop the sides.
3. Hide bookmarks, extensions, download bars, and notifications. Close DevTools.
4. Use `?record=1&autoplay=1` so the presenter controls, cue panel, and scene buttons are hidden. The timeline starts after a short beat.
5. Record the browser viewport, not the whole desktop. Leave the page in the foreground; background tabs throttle the trace timer.
6. Capture at 60 fps if possible. The trace and chart are animated, and 60 fps keeps the moving window and line draw clean.
7. Record room tone or a clean narration track separately. There is no app sound to preserve.

### Presenter controls (rehearsal only)

| Key | Action |
| --- | --- |
| `→` / `PageDown` | Next scene |
| `←` / `PageUp` | Previous scene |
| `Space` | Play / pause the 1:45 timeline |
| `R` | Reset the editor, output, trace, and quiz |
| `C` | Show / hide director cues |
| `F` | Fullscreen |

The **Cues** panel contains the same beat notes as this document. In record mode it is hidden.

## Edit notes

- Keep the full 105-second structure. If a take runs long, trim the hold at the end of a scene, not the trace playback.
- Scene 3 is the proof: do not speed it up or cut frames from the middle. The value is watching the same window move and the result accumulate.
- Scene 4 should land on the **plateau** question, not on a generic definition of a peak. The edge case is the lesson.
- Add captions from the narration above. Do not caption the code as if it were spoken.
- A quiet music bed is optional. Keep it under the narration and duck it during the trace.

## QA before publishing

- [ ] The editor shows all 14 lines without an inner scrollbar.
- [ ] Run prints `[`, `6`, `9`, `8`, `]` (the runner pretty-prints the array).
- [ ] The output card reports **3** peaks and **39** frames.
- [ ] Scene 3 mounts the execution scene and plays; it is not an empty card.
- [ ] The trace shows the window moving and `peaks` growing from `[]` to `[6, 9, 8]`.
- [ ] The plateau quiz selects `[]` and explains strict comparisons.
- [ ] Scene 5's footer is visible above the bottom edge.
- [ ] No browser chrome, cursor jitter, notification, or console overlay is in frame.
- [ ] The final video is exactly 1:45 and 16:9.

If the trace does not appear, run the program again in scene 2. The demo deliberately keeps the trace tied to the source that produced it; editing the code invalidates the recorded run.

## Files

- `app/demo-content.js` — timings, program, narration, lesson, closing copy
- `app/demo.html` — five-scene stage and presenter chrome
- `app/demo.css` — visual system, responsive rules, record mode
- `app/demo.js` — real editor, run, trace, scene controller
- `tests/demo-content.test.js` — timing, copy, and program checks

The demo content is covered by `npm test`; content packs are checked separately with `npm run validate:content`.
