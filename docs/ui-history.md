# The living UI map

[`app/ui-history.html`](../app/ui-history.html) is Codefield's visual record of its own interface. It shows the routes that currently ship, the surfaces they belong to, curated milestones, and structural snapshots captured by the build.

## What is tracked

- **Routes and surfaces** come from `tools/build-ui-history.js`. Every route is checked against `app/`; a missing route fails the build rather than leaving a stale map.
- **Structural snapshots** are appended to [`docs/ui-history.json`](./ui-history.json) when the UI source fingerprint changes. The fingerprint covers the hand-written UI JavaScript and CSS in `app/` plus the editor styles and module, and deliberately excludes generated route bundles and content.
- **Visual frames** are captured by `npm run ui:capture` with a fresh headless browser profile. They show the shipped Playground, Practice, Learn, Language Reference, and UI History pages, plus any other routed surface in the capture set, without personal browser state. The captured frames attach to the latest snapshot so a later snapshot can be compared or revisited.
- **Milestones** are curated entries in the same ledger. They explain intent: what changed, which surfaces it touched, and what a learner will notice.

## Workflow

1. Change the UI.
2. Add or update a milestone in `docs/ui-history.json` when the change has a user-facing story.
3. Run `npm run build`. The history tool records one new snapshot if the UI source changed, then refreshes the route bundles.
4. With the local server running, run `npm run ui:capture` to attach fresh visual frames to that snapshot, then run `npm run build` once more so the gallery is bundled.
5. Commit the ledger, screenshots, generated `app/ui-history-data.js`, and route bundles together.

`npm run build` runs `tools/build-ui-history.js` before `tools/build-routes.js`, so the page always bundles the snapshot it just recorded. The build is deterministic: the same UI source produces the same ledger and no generated-file diff.

## What this is not

It is not analytics or session recording. The captures use a fresh browser profile and contain only the shipped starter pages. It is a local, committed map that can answer: **what routes exist, what changed, what did it look like, and when did the shape of the workspace move?**
