# First demo readiness

Status: **active release gate**  
Applies to: the first testable Codefield demo  
Owner: whoever cuts the demo build  
Related: [release scorecard](./release-scorecard.html) · [phone polish spec](./phone-polish-spec.md) · [next pass](./next-pass.md)

## 1. What this measures

The gate answers one question: **can we put this build in front of the first testers?**

It does not ask whether Codefield is finished. It asks whether the demo promise is true:

1. Open the Playground.
2. Edit code and use the method explorer.
3. See the method name, signature and transform preview.
4. Run code and see real output.
5. Use Learn and Practice.
6. Do all of this without clipped layouts, console errors, stuck cards, or runaway memory.

The score is evidence-based. Every point comes from a test, an audit, or a real browser measurement. A missing result scores zero. A hard failure blocks the demo even when the rest of the score is high.

**100/100 means the first-demo contract is green.** It does not mean the full product, phone-native shell, or security model is done.

## 2. Run the gate

```bash
npm run release:check
```

The full run builds the app, runs the full test suite, checks 64 responsive cases, runs the repeatable phone performance benchmark, drives the real demo path at 1440×900, checks heap growth and accessibility basics, and verifies the static site tree.

Use the smaller matrix while working:

```bash
npm run release:quick
```

The quick run uses four viewports and is not a release result.

Individual tools:

```bash
npm run release:probe     # method path, interaction, memory, run
npm run release:perf      # phone load and heap benchmark
node tools/layout-audit.js http://127.0.0.1:8765 --widths=780x700 --routes=playground
```

The command writes:

- `docs/release-readiness.json` — machine report
- `docs/release-readiness.md` — generated summary
- `docs/release-scorecard.html` — visual proof and history
- `.cache/release/<run>/` — raw logs and evidence

A run is tied to a source fingerprint. Run it again after any app, CSS, test or build change. Old screenshots and old measurements do not belong to a new build.

## 3. The 100 points

| Area | Points | What must be true |
| --- | ---: | --- |
| Correctness | 25 | Full tests: 12 · production build: 5 · Playground, Learn and Practice load: 4 · JavaScript run returns `hello` and `42`: 4 |
| Core experience | 20 | Completion hover opens the card from closed with the hovered method and its transform: 2 · typing and arrow keys preview the highlighted method: 2 · transform preview: 4 · transform below signature: 3 · leaving closes transient card: 3 · click pins: 3 · no-preview note: 3 |
| Layout and UI | 20 | Responsive matrix: 16 · every visible control and image has a name: 2 · no duplicate visible IDs: 2 |
| Performance | 15 | Four local 390 px routes load in 3.0 s or less: 4 · desktop workspace ready in 2.5 s or less: 4 · no cold-load long task over 750 ms: 2 · hover p95 at 150 ms or less: 3 · CLS under 0.1: 2 |
| Memory | 10 | Page heap under 96 MB: 4 · post-GC growth under 10% after repeated hover use: 4 · DOM nodes and listeners bounded: 2 |
| Release integrity | 10 | No console errors: 3 · no failed same-origin requests: 2 · static stage and Worker check: 3 · current visual history: 2 |

A check marked **hard** blocks the demo. The layout matrix is hard; a partial matrix earns partial points and still blocks. All checks must pass for 100.

### Thresholds are demo thresholds

These numbers match the first testable demo, not the polished launch:

- **Long task:** 750 ms is the demo ceiling. The phone polish target is 200 ms.
- **Load:** 3.0 s on the phone profile; desktop ready under 2.5 s.
- **Interaction:** hover p95 150 ms. The measured target for a polished build is 50 ms or less.
- **Memory:** 96 MB page heap and 10% post-GC growth. Workers are measured separately in a later pass.
- **CLS:** under 0.1 for a full 100. CLS is a **soft** check: it does not block the first testers, but it keeps the verdict at `partial` and below 100 until it passes. It was 1.4–1.8 on the first measured runs, so the gate did not certify 100 at that point.
- **Phone load:** the 390 px benchmark runs locally in headless Chrome with no CPU or network throttle. It is a regression gate, not a real-phone claim. Throttled 3G, a low-end phone and Safari remain outside this gate.

## 4. First-demo definition of done

The score is necessary, not sufficient. All of these must be true:

- [ ] `npm run release:check` reports `100/100` and `ready`.
- [ ] The three skipped tests are still only environment skips, not skipped demo checks.
- [ ] The score belongs to the build you will share.
- [ ] The manual demo script below passes on that build.
- [ ] No known data-loss bug. Drafts and saved versions survive reload.
- [ ] The release notes describe only shipped behavior.
- [ ] The build can be opened without a developer tool window.
- [ ] A tester can reset and start again without instructions from the team.
- [ ] The phone/PWA items are clearly marked as not shipped.

## 5. Manual demo script

Run this once on a clean browser profile. Ten minutes.

1. Open the Playground at 1440×900.
2. Type `word = "hello"`, press Enter, then type `word.ca`. Do not move the mouse. The card shows `String#capitalize` and `"hello" → "Hello"`.
   - Press ArrowDown. The selected row and the card change together.
   - Type `.ch` instead. `chars` is selected and the card shows `"hello" → ["h","e","l","l","o"]`.
   - Press ArrowDown, then Enter. `chomp` is inserted once and its card stays open.
   - Type `word.ch` again, then press Escape. The list and the card close.
   - Narrow the window to 1024 px and hover a method. The list stays visible above the card. There is no expand button.
3. Type `word.ca` again, then hover `capitalize` in the completion list. The card shows the same preview.
4. Move the pointer away. The card closes. No stale title remains.
5. Hover a method in the list. The card opens. Click it. Move away; it stays open.
6. Hover a method without a value preview. The card says why and does not show a blank box.
7. Finish the line and press Run. The output appears. Run is not blocked by a hidden overlay.
8. Resize to 900×700. The editor is usable, the method explorer still lists methods, and nothing is clipped. Do not use 780 px as a pass: the live Method explorer is empty there (known gap, outside this demo gate).
9. Open Learn and Practice. Both reach their working surface without console errors.
10. Reload. Your draft and selected language are still there.
11. Open the browser console. There are no uncaught errors.
12. Open the second display or a second tab and confirm it does not change the draft unexpectedly.

Record the date, browser version, build fingerprint and result. If a step fails, the gate is not green, even if the automated score is high.

## 6. How to read progress

The score is a fraction of proven points, not a count of unfinished tickets.

- **Blocked** means at least one hard gate failed. Start with the blockers list; it names the lost points.
- **Partial** means no hard gate failed but at least one soft check is still open. The first demo can be tested, but it is not 100 and not certified done.
- **Ready** means every measured check passed. The manual script still has to pass.

`npm run release:quick` and any `--skip-*` run are **preview only**. They write under `.cache/release/` and cannot overwrite the release report or scorecard. A release verdict requires the full run, no skipped phases. Three test skips are environment skips; they do not earn a pass.

A drop from 100 after a change is useful. It says the new build broke a promise. Do not lower a threshold to make the score green. Change a threshold only in a reviewed edit to this file and `tools/release-score.js`, with the reason in the change.

## 7. What is outside this gate

These are real product work, but they are not part of the first testable desktop demo:

- PWA install, offline shell, native phone chrome, safe areas and the soft keyboard
- Real iPhone and Android testing, touch behavior, rotation
- VoiceOver and TalkBack sign-off
- Long soak tests and worker-specific memory limits
- Security isolation for untrusted code
- Hosted-network, analytics and production deploy checks
- The full 200 ms long-task target and throttled real-phone performance
- The 780×700 live Method explorer: it is empty at that width and the visible reference drawer shows static docs cards. The gate starts at 900 px. Fix this before claiming tablet support.

See the [phone polish spec](./phone-polish-spec.md) for the larger contract. A green demo gate must not be described as a production or phone release.
