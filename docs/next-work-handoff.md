# Next work

Project: Codefield-Current. Preserve all uncommitted changes. The Edge extension is loaded from leetcode-extension and must be rebuilt with node build.mjs after shared editor changes.

Priorities: (1) overhaul the UI while keeping editor, output, live values and method explorer readable on desktop and mobile; (2) build a capable lightweight editor with reliable file management, method discovery and honest trace/debugging coverage; (3) build a useful voice coding workflow for phone and PC with deterministic local commands and no heavy dependencies.

Existing work includes shared insights and themes, local theme save/import/export, selected-chain method discovery, voice navigation, and local Rust/C/C++/Go execution. Trace markers currently navigate recordings; they do not pause execution. Language coverage and microphone/mobile behavior need verification. Browser speech recognition may require network access.

Compiled execution runs an installed local toolchain first and falls back to the Rust Playground or Compiler Explorer. Local builds sit behind a content-addressed cache keyed by language, compiler version, flags and source, bounded by entry count and bytes, with a startup prewarm in `server.js`. A repeated Rust run measured 312 ms cold against 13 ms cached. The cache is a speed feature, not a sandbox: code runs with the user's OS permissions. Compiler text is parsed into structured diagnostics on the server, and the run output shows them as compact `file:line:column` lines with the raw text one click away.

Checks: `npm test` covers the server execution contract, cache, parsers, fallback and diagnostics normalization; `npm run build` refreshes the route bundles; real compiler runs need `CODEFIELD_TEST_COMPILERS=1` with `tests/execution-local.test.js` and `tests/execution-cache.test.js`. Browser checks still need a loopback server. Changes remain uncommitted and unpublished; the last published release is v0.6.1-alpha.

Next three actions: (1) verify the missing-toolchain fallback end-to-end against the real remote services, including a compile error and a timeout; (2) check the diagnostics block and add a visible cache-hit indicator plus inline editor markers; (3) measure the remote round-trip against the cached local path and decide whether C# or Java get a local provider.
