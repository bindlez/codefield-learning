---
name: parallel-delivery
description: Use when a task has several independent parts and wall-clock time matters, or when asked to parallelize, fan out, or use subagents productively. Turns the work into file-disjoint cards, dispatches flat waves (subagents cannot nest), runs the integration pass between waves, and verifies agent claims instead of relaying them.
---

# Parallel delivery

Parallelism buys wall-clock time. It does not buy quality or correctness — both of those are still paid for by one integrator. This skill is the scheduling discipline that makes fan-out a net win instead of a pile of invented interfaces and silent overwrites.

## The cost model

Every card carries overhead: a brief, a context re-read, a report, and a slice of integration time. So:

> Dispatch a card only when the work inside it is worth more than the cost of briefing and integrating it.

Size floor: a card should be **≥10–15 minutes of real work**, or **≥2 files**, or **one whole surface** (a page, an endpoint family, a component set). A one-line change is faster done than delegated.

## Step 0 · Decide: parallel or serial

Ask three questions of every pair of candidate cards. The first "yes" decides.

1. **Do they write the same file?** → Not independent. Merge them into one card. Two agents on one file means last-write-wins, silently.
2. **Does B need A's interface to exist before B can compile or run?** → Contract-first: write the seam yourself, then parallelize (Step 1).
3. **Does B need to observe A *running*?** → Serialize. Behavior-dependent work cannot be fanned out.

**Keep these serial, single-owner (usually you):**

- dependency manifests and lockfiles (`package.json`, `bun.lock`, `Cargo.toml`, …)
- migrations and schema changes
- shared config — `tsconfig`, build config, CI definitions, formatter/linter config
- generated files and codegen output
- **build output and tool caches** — `dist/`, `.next/`, `build/`, `coverage/`. Six cards each running the full build are not file-disjoint: they write the same tree and can read each other's half-written output. Cards run narrow checks; only the integrator runs the full build.
- the integration pass itself

These are the hot files. One actor, always.

## Step 1 · Write the contracts first

This is the step that separates parallelism that works from parallelism that costs more than it saves. Before the first fan-out, one actor fixes every seam the cards will touch:

- type / interface / signature stubs for anything crossing a card boundary
- the data shape: schema, request and response bodies, error shape
- the route table, component tree, or module layout — as empty shells or TODOs
- shared fixtures, seeds, constants, env var names

> If two cards could independently invent the same name, the contract is not written yet.

Contracts are cheap. Seams discovered after a wave are not.

## Step 2 · Cut cards with disjoint file ownership

A card is the unit of dispatch: one deliverable, one file set, one acceptance check.

```
**<Card name>**                     ← 1–2 words; says who owns what
- Owns (may write): <paths or globs>
- Reads (never writes): <paths>
- Deliverable: <one observable sentence>
- Acceptance: <narrow command> → <expected result>
- Do not touch: <sibling-owned paths>
- Work alone: you cannot spawn subagents.
- If blocked: report the blocker; do not invent a decision.
- Report: files changed · commands run with exit codes · what you did not verify
```

Card rules:

- **Disjoint by path.** Build the card table, then check it: no path may appear in two `Owns` rows. Glob overlap counts as overlap.
- **Narrow acceptance.** The card's check is the smallest one that proves its own work — a typecheck, one test file, one endpoint hit. The full build and full suite belong to the integrator, because parallel full builds collide on output.
- **Self-sufficient.** A card that needs a decision from you will either stall or invent an answer. Decide now, or put the decision in the contract.
- **Falsifiable acceptance.** A command and an expected outcome — not "looks right".
- **Brief short, not long.** Subagents inherit the conversation and the system prompt. The brief needs only: what you own, what you don't, what done means. Re-explaining the task wastes tokens and invites scope creep.
- **Name each card** for the user's benefit: one or two words that say who owns what.

## Step 3 · Dispatch in flat waves

- Width per call: **6** (the fan-out tool's per-call ceiling). Session ceiling: **20 running**. If your harness differs, change these two numbers and nothing else.
- **Subagents cannot spawn subagents.** Nesting is unavailable in this harness; depth comes from sequencing waves, not recursion. Do not design a tree.
- **One working tree.** Cards write into the same folder you are in — there is no branch or sandbox per card, and no merge step. That is why `Owns` / `Do not touch` must be right *before* dispatch: an out-of-bounds write lands in your tree immediately and without ceremony.
- **Longest work in the earliest wave.** Everything in one dispatch call starts together and returns together, so array order *inside* a call changes nothing. Wave placement is what matters: a slow card in the last wave overruns into your final integration, while a slow card in W1 overlaps with foundation work you are doing anyway.
- Wave shape:
  - **W1** — contracts + foundation (often just you, or 1–2 cards)
  - **W2…Wn** — implementation cards, ≤6 each
  - after each wave — your integration pass
- Keep waves near 6. A 20-card blast produces an integration diff nobody can review, and review is the point.

## Step 4 · Integrate between waves — yourself

This is the one job that cannot be parallelized and must not be delegated. Do it *before* dispatching the next wave; errors compound across waves.

There is nothing to merge — the cards already wrote into one tree. Integration is a review, and it has to be done by reading.

**1. Snapshot first — always.** Cheap, and it is what makes the next step correct:

```bash
git status --porcelain=v1 | sort > /tmp/wave-before.txt
```

**2. Take the delta after the wave.** Only entries that are new since the snapshot belong to the wave; the dirty files you started with are not part of the wave:

```bash
git status --porcelain=v1 | sort > /tmp/wave-after.txt
comm -13 /tmp/wave-before.txt /tmp/wave-after.txt
```

`git status` is the file list because it includes new files, which `git diff --stat` omits; use `diff --stat` for line counts only. Check the delta against each card's report in both directions: a changed path no card claims, and a path a card reports outside its `Owns` set. Either one is an out-of-bounds write.

*No git?* Same check with a marker: `touch /tmp/wave-marker` before dispatch, then `find . -newer /tmp/wave-marker -type f -not -path './node_modules/*'` after, and compare that list to the cards' reports.

**3. Resolve seams.** Delete helpers two cards both invented; fix naming drift the contract did not pin down.

**4. Re-run acceptance on the combined tree.** A narrow check that was green per card can be red in combination. This is also where the full build and full suite run — once, not per card.

**5. Dispatch the next wave only on a verified tree.**

## Step 5 · Verify claims, don't relay them

An agent's report is a claim, not a result.

- Check the claim against the diff, the tests, and exit codes.
- Distinguish three levels, and never let one imply the next: **compiles** → **runs** → **observed working**.
- Reject "should work". Ask for the command and its exit status.
- For a review or audit agent, verify its findings against the code before repeating them. A confident audit is still a claim.

## Step 6 · Close out

- Run the one check that covers the change, on the final tree.
- Report what was checked and what wasn't; name any surface you did not observe.
- If a wave under-delivered, fix it in one small card or by hand — not with a second fan-out.

## Failure modes

| Symptom | Cause | Fix |
| --- | --- | --- |
| Silent lost work | two cards on one file | disjoint ownership; check the table before dispatch |
| Integration costs more than it saved | fanned out before contracts existed | contract-first (Step 1) |
| Cards come back with different naming and structure | briefs left the shape open | put shape in the contract, not the brief |
| The wave takes as long as serial work | cards too small | raise the size floor |
| Unreviewable megadiff | wave too wide | cap at 6, integrate between waves |
| "Green" cards that fail together | no combined-tree check | re-run acceptance after each wave |
| Agent wandered into a sibling's area | "do not touch" missing | name the sibling's paths explicitly |
| Report claims behaviour you can't find | relayed a claim | verify before reporting (Step 5) |
| Builds corrupt each other mid-wave | cards ran the full build | narrow checks per card; full build only in the integration pass |

## When not to use this

- The work is one coherent change across a couple of files.
- The parts are genuinely coupled — a single refactor threading one type through many files.
- You have not yet decided what "done" means. Deciding is the work, and it cannot be fanned out.
- Wall-clock time doesn't matter and the task is small: serial is cheaper in tokens and attention.

## Dispatch checklist

- [ ] Contracts written, seams named
- [ ] Card table complete: `Owns` / `Reads` / `Deliverable` / `Acceptance` / `Do not touch` / `Report`
- [ ] No path appears in two `Owns` rows
- [ ] No card owns build output; acceptance checks are narrow
- [ ] Every card clears the size floor
- [ ] ≤6 per wave; longest work in the earliest wave
- [ ] Pre-wave `git status` snapshot taken (or marker file on a non-git tree)
- [ ] Integration pass scheduled after each wave
- [ ] Final check runs on the combined tree
