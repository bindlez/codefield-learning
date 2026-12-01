# Next work

Project: Codefield-Current. Preserve all uncommitted changes. The Edge extension is loaded from leetcode-extension and must be rebuilt with node build.mjs after shared editor changes.

Priorities: (1) overhaul the UI while keeping editor, output, live values and method explorer readable on desktop and mobile; (2) build a capable lightweight editor with reliable file management, method discovery and honest trace/debugging coverage; (3) build a useful voice coding workflow for phone and PC with deterministic local commands and no heavy dependencies.

Existing work includes shared insights and themes, local theme save/import/export, selected-chain method discovery, and voice navigation. Trace markers currently navigate recordings; they do not pause execution. Language coverage and microphone/mobile behavior need verification. Browser speech recognition may require network access.

Checks on 25 November 2026: 129 app tests and 5 extension tests passed. Startup test needs loopback access. Last browser fixture passed the extension theme, trace and editor workflows. Changes remain uncommitted and unpublished. Last published release is v0.6.1-alpha.
