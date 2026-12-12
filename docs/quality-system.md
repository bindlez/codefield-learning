# Codefield quality system

The quality system turns named observations into one weighted score. It is not
a list of opinions. A check passes only when a surface reports it, and missing
evidence counts as a failure.

## Four dimensions

The default layout config is `tools/quality/config/layout.json`.

| Dimension | Weight | What it proves |
| --- | ---: | --- |
| Complete | 30 | Required regions and controls exist and work. |
| Efficient | 20 | Space goes to content, not gaps, duplicate panes, or nested scroll. |
| Effective | 30 | A learner can finish the task without obstruction. |
| Visible | 20 | The action and reading surface are actually seen and readable. |

The Layout Quality Index is:

```text
LQI = 0.30 × Complete + 0.20 × Efficient + 0.30 × Effective + 0.20 × Visible
```

Each dimension is `100 × earned weight / possible weight`. A binary check earns
its full weight or zero. The six critical checks are:

- `required-regions`
- `primary-actions`
- `method-select-preview`
- `no-overlap`
- `primary-action-visible`
- `no-page-horizontal-scroll`

A failed critical check caps the score at **89.9**, even when the raw score is
higher. A dimension below the floor (**80**) blocks readiness. The target is
**90**. A run is ready only when the score meets the target, every dimension
meets the floor, no critical check fails, and no evidence is missing.

## Probe contract

A layout probe is JSON:

```json
{
  "domain": "layout",
  "surfaces": [
    {
      "id": "playground-1440",
      "route": "playground",
      "viewport": "1440x900",
      "observations": {
        "required-regions": true,
        "no-overlap": true
      }
    }
  ]
}
```

Each value may be `true`, `false`, `{ "pass": true }`, `{ "pass": false }`, or
`{ "notApplicable": true }`. A missing key is `missing`, not a pass. The adapter
rejects unknown check IDs and a domain mismatch.

`tools/quality/layout-adapter.js` exports:

- `loadLayoutConfig(path)` reads the versioned config.
- `adaptLayoutProbe(probe, config)` validates surfaces and returns them.
- `describeVector(config)` returns the routes, viewports, and surface count.

A future lesson or document adapter uses the same `surfaces` and `observations`
shape. The score model has no route names, selectors, or browser code.

## Real browser probe

`tools/quality/browser-probe.mjs` turns the four configured routes and five
viewports into the probe contract. It uses a real headless Chrome or Edge, not
a fixture.

- Static checks run on all **20 surfaces**: required regions, primary action,
  hidden panels, work-surface share, empty gaps, nested scroll, duplicate
  panes, overlap, reading text, touch targets, and page overflow.
- Interaction checks run on representative surfaces: method select on the
  1440 px playground, run-and-read on the 1440 px playground and practice page,
  statement collapse on the 1440 px practice page, mobile lesson tabs at
  390 px, and state restore after a practice reload.
- A check that does not apply to a surface is `notApplicable`. It is not a
  silent pass. A check with no evidence at all stays `missing`.
- The probe stops every Chrome or Edge process that uses its temporary profile.
  Cleanup runs on normal exit, failure, SIGINT, and SIGTERM. It never targets a
  browser outside that profile.

### Nested-scroll exclusions

The probe allows only these four split-pane edges to own a scrollbar:

1. `.statement` or `.workbench` inside `.problem-grid`.
2. `.problem-list` inside `.practice-page`.
3. `.insights-panel` inside `.lesson-main`. This is the Learn checkpoint
   insights pane. `app/learn-redesign.css` gives it one scrollbar so the last
   part of a narrow desktop run stays reachable.
4. `.battle-body` inside `.practice-page`. The mobile multiplayer room strip
   is a bounded form with a 46dvh maximum height and its own scrollbar.

No other names are excused. A `<details>` disclosure, an `.insights-panel` in
any other parent, or any other scroller fails when it has a scrolling ancestor.
A top-level `<details>` has no scrolling ancestor, so it does not need an
exception. The older probe excused every `<details>` and every `.insights-panel`
in the editor host, workbench, or lesson. That was wider than the design and
could hide a real second scrollbar.

An allowed edge does not stop the parent walk. If the named parent sits inside
another scroller, `one-scroll-owner` fails. The probe records allowed pairs in
`metrics.paneScrolls` and real failures in `metrics.nestedScrolls`, so the
exception is visible in the evidence.

### Run retries

`run-and-read` must pass on the first attempt. If it times out, the probe clicks
Run once more only to collect a stable output or error. A second attempt that
succeeds stays a failure: it records `firstAttemptPass: false`,
`attempts: 2`, `retried: true`, and `retryPassed: true`. This keeps an
intermittent product failure from becoming a clean score.

In the latest 20-surface run, these allowed pairs appeared:

- `statement > problem-grid` on practice at 1440×900.
- `problem-list > practice-page` on leetcode at 1440×900.
- `insights-panel > lesson-main` on learn at 900×800.

The `battle-body > practice-page` allowance appears only when the mobile
multiplayer disclosure has a visible scroll box; a closed panel has none. All
allowed pairs are written to `metrics.paneScrolls`. No nested-scroll failures
remain. Before the Learn exception was narrowed to `.lesson-main`, that same
surface failed `one-scroll-owner` as `insights-panel > lesson-main`. The
detector still finds the real pair; only the named pane edge is allowed.

```bash
# Generate real evidence, then score it. The second command writes
# .cache/quality/latest.json, latest.md, and the deduped history.
node tools/quality/browser-probe.mjs --base http://127.0.0.1:8765 \
  --out .cache/quality/probe.json
node tools/quality/cli.js --input .cache/quality/probe.json

# Regenerate the browser evidence before every watch run. This is the real
# continuous loop; a score-only watch would reread one stale probe.
node tools/quality/cli.js --watch --probe \
  --input .cache/quality/probe.json --until=90 --min-runs=3
```

### Measured baseline

Run on 12 December 2026 at 1440×900 and the four phone/tablet widths in the
config. Headless Edge 158.0.4370.61, local server `127.0.0.1:8765`. The probe
used the current worktree. This is a measurement, not a target.

| Dimension | Weight | Score | Earned |
| --- | ---: | ---: | ---: |
| Complete | 30 | 100.0 | 30/30 |
| Efficient | 20 | 100.0 | 20/20 |
| Effective | 30 | 100.0 | 30/30 |
| Visible | 20 | 100.0 | 20/20 |

**Layout Quality Index: 100.0 / 100. Ready: yes.**

The watch loop ran three times with the same fingerprint `6e22d497`:
`100.0 · ready yes` on each run, then `Stop rule met: 3 consecutive runs at or
above 90.0.` The earlier 73.0 baseline is still in `.cache/quality/history.json`;
it is not edited out.

The fixes that moved the score were:

- The Learn `Run & check` action is sticky at the workbench scrollport, so it
  stays in the viewport at 320, 900, and 1440 px.
- Checkboxes on the playground and practice surfaces are 24×24 px instead of
  13×13 px.
- The Learn result, method preview, and value panes no longer scroll inside the
  lesson or workbench scroller. The remaining separate panes keep their own
  scrollbar: the statement, the workbench, the problem list, the Learn
  checkpoint insights panel, and the mobile multiplayer room strip. A
  `<details>` at the top level has no second scroll owner and needs no
  exception.
- `primary-action-visible` now requires the action rectangle to intersect the
  viewport, not only to have a non-zero rectangle.
- The empty-state check accepts the playground's real empty surface,
  `.live-visualizer-empty`, as well as `.output-placeholder`.

The score is not rounded to 90. The measured failure set from the earlier run
is in `.cache/quality/history.json`; the current report is
`.cache/quality/latest.json` and `.cache/quality/latest.md`. The passing
interaction checks are method-select-preview, run-and-read on the playground
and practice page, statement collapse, mobile lesson tabs, and practice state
restore.

## Commands

```bash
# Score one probe, write .cache/quality/latest.json, latest.md, history.json
node tools/quality/cli.js --input=tools/quality/fixtures/layout-sample.json

# Machine or Markdown output
node tools/quality/cli.js --input=probe.json --json
node tools/quality/cli.js --input=probe.json --markdown

# No files
node tools/quality/cli.js --input=probe.json --no-write

# Print the watch vector without launching a browser
node tools/quality/cli.js --watch --dry-run

# Repeat, stop after three consecutive ready runs at or above 90
node tools/quality/cli.js --watch --input=probe.json --until=90 --min-runs=3

# Regenerate browser evidence on every watch iteration
node tools/quality/cli.js --watch --probe --input=.cache/quality/probe.json \
  --until=90 --min-runs=3
```

Each watch run writes `latest.json`, `latest.md`, and a deduped history entry in
`.cache/quality/`. The stop rule resets when the fingerprint changes. The
fingerprint includes the config, checks, observations, and surfaces.

## Non-layout example

The same model scores a lesson without code changes:

```js
const lessonConfig = {
  domain: 'lesson',
  version: 1,
  target: 80,
  floor: 50,
  dimensions: [
    { id: 'clarity', weight: 60, checks: [
      { id: 'one-goal', weight: 1, critical: true },
      { id: 'plain-language', weight: 1 }
    ] },
    { id: 'pace', weight: 40, checks: [
      { id: 'short-sections', weight: 1 }
    ] }
  ]
};
```

Only the config and adapter change. The score math, cap, floor, missing-evidence
rule, and Markdown report stay the same.

## Tests

```bash
node --test tests/quality-system.test.js
```

The tests cover weights, missing evidence, critical caps, dimension floors, the
adapter contract, a non-layout config, Markdown, JSON, history dedupe, dry-run,
and one watch iteration.
