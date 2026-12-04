# Codefield

### See your code think.

An interactive coding workspace for learning, experimenting, and practicing problems—with a companion editor that lives beside LeetCode.

![Codefield for LeetCode: editor, live values, trace, and method explorer](docs/images/leetcode-workspace.png)

**[Open Codefield](https://bindlez.github.io/codefield-learning/app/)** · **[Install the LeetCode extension](leetcode-extension/README.md)** · **[What’s new](docs/release-0.6.1-alpha.md)** · **[Language reference guide](docs/language-reference.md)** · **[Next steps](docs/next-pass.md)**

**[Product specification and delivery plan](docs/product-spec-and-plan.md)**

### Phase One demo

`app/demo.html` is a recordable, 1:45 walkthrough of the editor's first phase. It mounts the real editor, runner, trace adapter, and execution scene; the lesson beat uses the same contract lesson as the app. Open `http://127.0.0.1:8765/app/demo.html?autoplay=1` to run it end to end, or add `&record=1` to hide the presenter controls for capture. The shot-by-shot script, narration, and recording checklist live in [docs/demo-video-1m45.md](docs/demo-video-1m45.md).

### Algorithm Studio

`app/algorithm.html` is the plan-first coding lab. Write a canonical pseudocode plan, compare linked JavaScript and Python panes, add up to four languages, then translate real code back into the same plan and out to another language. The translator is deterministic browser code—there is no model call and no invented output. Five worked examples cover filtering, indexed lookup, counting, threshold predicates, and if/else branches; every generated line points back to its plan row. See the [Algorithm Studio guide](docs/algorithm-studio.md) for the supported grammar and translation flow.

### Start here

1. Download the extension archive from the latest GitHub release and extract it.
2. Open Edge or Chrome extensions, enable developer mode, and choose **Load unpacked**. Select the extracted folder.
3. Open a LeetCode problem and select **Codefield**. Your draft saves automatically in this browser; **Save** files the solution under its problem and language, and **Files** opens the shared folder and version history.

The extension runs published examples automatically where supported. A green example result helps you check your work; submit on LeetCode for its official verdict and hidden tests.

## Codefield 0.6.1-alpha

To use the Codefield editor directly beside a problem on the LeetCode website, install the separate [Codefield for LeetCode extension](leetcode-extension/README.md). Its bundled local runners provide step replay for JavaScript, Ruby and Python without starting the app server.

This release adds the LeetCode browser extension, a shared file drawer, method previews, additional language checkpoints and voice editing commands. The playground, practice and learning workspaces share the editor. See the [release notes](docs/release-0.6.0-alpha.md) for verified coverage and the [next-pass backlog](docs/next-pass.md) for remaining work.

On Windows, double-click `Start Codefield.cmd` for this computer only, or `Start Codefield LAN.cmd` to pair a phone or another device on the same trusted network. To enable the website's **Start local server** link, run `Enable site launcher.ps1` once. The launcher uses the project directory containing that script. Rust, C, C++ and Go use an installed local toolchain when available and otherwise fall back to remote services. Java, Crystal and C# use remote services. Speech recognition depends on browser support and may require a network connection. A third-party recognizer such as Lyra can register through the voice provider contract; see [the Lyra SDK handoff](docs/lyra-integration-handoff.md) and [tasklist](docs/lyra-tasklist.md).

Run `node server.js` with Node.js 22 or newer, then open http://127.0.0.1:8765/. The per-page bundles under `app/` are kept with the app, so no build is required to run it; run `npm install` once on a fresh checkout because the LAN pairing QR uses the `qrcode` package. To use a phone or another computer as the companion, start with `npm run start:lan` from a regular terminal on a trusted network, then open the LAN address it prints. A normal `node server.js` keeps the server on this computer only. After changing a page's modules, run `npm install` once and `npm run build` to refresh its minified bundle and scoped CSS; route module and stylesheet lists live in `tools/build-routes.js`. After changing lessons, problems or the bundled catalog, also run `node tools/build-content-index.js` to refresh Learn's lightweight metadata and recall index plus Learning Paths' compact catalog summary. Run the checks with `node --test tests/*.test.js`. The bundles are content-hashed, so `npm run build` only writes files whose bytes changed; commit the refreshed bundles together with the source edit. For a browser-level check of the coach and Brain (it starts a headless Chrome or Edge), run `node tools/browser-smoke.js` against a running server.

- **Playground** includes the existing editor, saved work, language comparisons, generated practice sets and five interactive code challenges. Open **AI studio** to start a challenge, answer it, request a hint or reveal a walkthrough. **Second display** opens a companion window on a second monitor that shares edits with the workspace and runs code after you pause. Configure its placement, contents, size and window treatment from **More → Second display** or with **Alt + Shift + M**. On Windows, the local server places the window precisely across monitors and can make it borderless or always on top. Drag the grip to move it, or focus the grip and use the arrow keys; press Escape to close it. Browser and window-system support can vary.

  The same **Second display** panel can pair a phone or another computer on the local network. Choose **Pair a device** to get a QR code, link and six-character code; the other device opens the companion and joins. The link is a direct same-origin page, not a cloud relay: both devices must be on the same trusted network, the QR/link needs LAN mode, and Windows Firewall may ask once. Pairing lasts six hours while the hosting workspace page stays open; reloading that same page keeps the pairing. Navigating away disconnects the host, so the companion waits two minutes for it to return before ending, and abandoned sessions are released after 30 minutes. The companion hides the desktop-only grip and focus controls, keeps its phone-sized layout, and edits/display preferences sync both ways. To reverse the setup, enter the hosting screen's code under **Joining another workspace?** in the same panel; it opens the companion on this device. Nothing is sent to an external service, but anyone who can reach the LAN server can open the workspace, so do not use LAN mode on a network you do not trust.
- **Learn** is the single learning surface: 17 universal lessons across four tracks plus 114 source-grounded path tutorials — **Ruby** (19), **Ruby Mastery** (30), **Rails** (11), **Rust** (12), **Rust Mastery** (30), and **Go** (12). The Ruby checkpoints run in the Ruby worker; Rails examples are honestly marked read-only, and each Rails lesson still has a small runnable Ruby checkpoint. Every path links into matching practice problems. The retired Beginner, Learn 2.0, and First problem routes redirect here.
- **Recall Deck** turns the quiz in every lesson and tutorial into a locally scheduled memory card. Answer a card, rate how the recall felt, and it comes back with a spacing interval; a seven-day pulse and due count follow you from Learn into Learning Paths. Everything stays in this browser. See the [market scan and next-version ideas](docs/market-research-next-version.md).
- **Bug Hunt** adds five broken-code packs in JavaScript, Python and Ruby. Each pack has a plausible starter bug, real failing cases that run in the same local workers as practice, hints, a reference fix and a diagnosis field. The diagnosis is matched against a short list of reference ideas so the UI can say which ideas you named; it is not an AI grade. Solved hunts and failed runs become recall cards.
- **One memory ledger** feeds checkpoint results, bug-hunt outcomes and failed practice cases into the same `codefield.recall.v2` state as quiz cards. Open cards ask for the cause or the failing case, not just the answer. Existing v1 recall data is read on first load and migrated in place.
- **Next Best Action and Mastery Map** sit in Learn and Learning Paths. The next action names the due review, weak quiz, unfinished tutorial or next problem and explains why. The mastery map shows stage readiness from quizzes, reviews, checkpoints and problem attempts, with the evidence behind each signal. A stage with no evidence reads **Not started**, not 0%.
- **Trace Walkthrough** pauses three existing instrumented lessons (arrays and loops, hash maps, binary search) at real trace steps. Predict the next value, step through the recorded variables, or edit the code at a beat and trace your own version. Beats are selected from the existing trace pipeline; they are not a separate animation model.
- **Solution Compare** opens after a practice run or reveal. The ten built-in problems have two curated approaches with time, space and the invariant each protects; imported problems fall back to saved approaches, the current draft and the reference solution. It is a comparison, not a leaderboard.
- **Language Reference** is a separate official-docs workspace for JavaScript, Python, Ruby, Go, Rust, C++, C#, Java, Crystal, Elixir and C. Each language has an original eight-section Codefield field guide, a searchable method index generated from the same catalogues as editor completion, curated runnable examples, and an official-documentation shelf. Pick a page from the tree, read it in the sandboxed same-origin reader when the local server is available, click any code block to load it into the editor, then edit and run it. JavaScript, Python and Ruby run in local workers; Rust, C, C++ and Go prefer an installed local toolchain and otherwise use the playground's execution services; the remaining compiled languages use those services when Run is pressed. Elixir is edited without execution. The local server fetches only allowlisted official hosts, strips active content and rewrites links back through the reader; static hosting falls back to opening the original page in a new tab. Official documentation remains the property of its authors. See the [language reference guide](docs/language-reference.md) for the coverage table and limits.
- **Practice** is the canonical problem workspace at `problems-v2.html`; `practice.html` redirects there with its query string intact. It searches the live LeetCode problem catalog by title, difficulty and topic. Open a problem by number, slug or URL. The local server imports public statements and starters on demand and caches successful requests. Supported scalar and array function examples can also run in Ruby, Python, JavaScript, Rust, C++, C#, Java and Crystal. Unsupported signatures require custom test calls. Use **Open on LeetCode** for official submissions, hidden tests and account-gated material.
- **AI coach** shares one model connection across all three modes. With Ollama running, a loaded chat model is selected automatically. **Detect local model** checks Ollama, Strata, LM Studio and llama.cpp. For a second PC or custom server, select the provider and enter its address under **Connection**. Hosted OpenAI-compatible servers and Gemini can also be selected. Model preferences persist in this browser; provider keys entered in the UI are scoped to the tab session.
- **Static hosting** includes the bundled catalog index, ten built-in practice problems, lessons and playground. Other indexed problems open on LeetCode. Local-server mode adds live imports and proxied local AI. Static AI requests require the provider to allow the browser origin. The existing Pages bridge is available in `app/local-bridge.mjs`.
- Refresh the bundled public catalog metadata with `node server/refresh-catalog.js`. This updates titles, difficulty, tags and links. Ruby fetches its WebAssembly runtime on first use.

The workspace includes a dependency-free embeddable editor, experimental highlighting, interactive Ruby and JavaScript, Rust and C++ program execution, result inspection, method references, exercises, notes and local browser saves. Ruby values persist until the session is reset, times out, or the page reloads. History and notes survive in local storage, but live runtime objects are not restored. JavaScript runs in a persistent worker; use `var` or `globalThis` for bindings reused across submissions. Each visit starts with starter code. Prior drafts are kept as local versions when possible; users can also save named versions and restore or delete them. Up to 50 versions are stored on this browser, subject to local storage limits and clearing.

Only run code you trust. Browser workers are not security sandboxes; code can use browser APIs available to workers. The 10-second timeout stops runaway execution, but is not a security boundary. Rust, C, C++ and Go use a local compiler when one is installed; that code runs with your OS permissions and is not sandboxed. Successful local builds are cached under `.cache/execution` by language, compiler version, flags and source, so running the same program again skips compilation; `CODEFIELD_WARM_EXECUTION=0` skips the startup warm-up. Without a local toolchain, Rust uses the public Rust Playground and the others use Compiler Explorer: code is sent when Run is pressed or remote auto-run is explicitly enabled, and each run starts a fresh program. Python and C# are also available in the playground. Ruby highlighting is incomplete (including interpolation and heredocs). Auto-indent undo behavior, mobile input and screen-reader support require further testing.

Select a method to open its official documentation and browse adjacent methods. Ruby and Rust reference pages can be opened inside the workspace; other links open the provider's site. Links are best-effort, especially for inherited or dynamically defined methods. The official sources supply the documentation and may change or be unavailable.

The practice lab saves locally created problems in browser storage and compares the last run's printed output with an expected output. It is a basic output check, not an isolated test suite or full online judge. Tutor and translation requests use the shared model connection. Review generated code before running it.

Learning content is deliberately narrow and referenced. Ruby follows the official Ruby documentation and methods reference, Rails follows the Rails Guides, Rust follows *The Rust Programming Language*, and Go follows *A Tour of Go* and *Effective Go*. Rust Mastery follows the Book's chapter arc from the toolchain to unsafe code and async, then adds two original capstones. Tutorials use a predict → run → explain → apply loop, worked examples that fade into independent checkpoints, and retrieval questions; they do not copy the source tutorials. The [Content SDK guide](docs/content-sdk.md) documents the authoring format.

The learning studio includes named local files and snippets, independent comparison editors, an embedded reference browser, simple task progress, and a lexical code breakdown. Local browser data is best-effort and may be cleared. The breakdown is approximate, not a semantic parser. Some documentation sites block embedding and must be opened separately. Rust and C++ comparison runs send code to external execution services after the user clicks Run.

The method explorer follows the highlighted autocomplete suggestion and shows a separate explanation, examples, and inferred parent path. Every reference language has a searchable method index and local descriptions for its catalogued types; items outside the curated catalogue link to the official references. Instance suggestions omit static helpers, while properties that are read without parentheses stay bare. Rust snippets can be automatically wrapped in a visibly displayed `fn main()`; complete programs are sent unchanged. The opt-in live preview runs the entire Ruby or JavaScript editor in a fresh worker after typing pauses, separate from the main session. It may execute side effects and is not a security sandbox; it does not automatically send Rust or C++ code to remote services.

The playground Code Map presents statically inferred variables and expression steps as clickable chips. In the LeetCode extension, the map can also show values observed during the selected trace. Ruby completion recognizes simple multiline `map do ... end` chains, including `each_cons`; nested blocks and arbitrary Ruby syntax are not fully analyzed. Ruby method colors indicate inferred receiver types and are best-effort.

## Embed the editor

```html
<link rel="stylesheet" href="./src/editor.css">
<div id="editor"></div>
<script type="module">
  import { createEditor } from './src/editor.js';
  import { tokenizeRuby } from './src/languages/ruby.js';
  const editor = createEditor('#editor', {
    value: 'word = "hello"', tokenize: tokenizeRuby,
    onChange: value => console.log(value)
  });
</script>
```

See [the product specification](docs/product-spec.md) and [technology evaluation](docs/technology-evaluation.md). Ruby runtime: [ruby.wasm](https://github.com/ruby/ruby.wasm), loaded separately from the editor.

Method completion is available across the 11 reference languages from local type-based catalogues, with runtime methods added for Ruby and Python where their workers support them. Use arrow keys, Enter or Tab to accept, and Escape to dismiss. JavaScript supports string/array literals and globals such as `var` bindings. Completion does not execute typed expressions. Common Ruby chains such as `word.chars.tally` and `word.split(" ").last` are inferred. Simple unexecuted local assignments are supported; arbitrary chains, control flow, scopes, user-defined types and richer semantic analysis are not fully supported. The catalogues are curated learning references, not complete standard-library inventories; uncatalogued members still work in the language and can be found in the official documentation.

The editor includes line numbers, highlighting for the supported reference languages, bracket pairing, indentation preservation, find (Ctrl/Cmd+F while editing), copy, download, resizing, and method suggestions. Browser editing and accessibility support varies; automated cross-browser and assistive-technology verification is still needed.


Select a variable or supported expression to see its methods in the learning panel. Select a method name to explore the methods of its receiver and view the method guide when available.


Rust support includes syntax coloring, selected standard-library method suggestions, guides and real compile-and-run through the public Rust Playground. The Rust method list is curated, not exhaustive. Type inference never executes code, is heuristic, and marks guesses after unknown chain steps as tentative. Auto-detected Ruby String, Array and Hash methods come from the Ruby runtime. The editor should not be used to execute untrusted code.


Ruby's lightweight inference also follows string arrays produced by `split`, numeric indexing, and `for item in array` loops when element types are known. Indexed results are tentative because an index can return `nil`. Mixed arrays, mutations, dynamic values and other Ruby syntax can make inference uncertain or unavailable.

## Ruby Trail

Open **Ruby Trail** from the playground to explore Ruby lessons, a prediction review, and a guided tour of the official documentation. Progress and notebook entries stay in this browser. See the [Ruby Trail guide](docs/ruby-trail-guide.md) and [development journal](docs/ruby-trail-journal.md) for usage and current limits. The longer SDK-authored Ruby, Ruby Mastery, Rails, Rust, Rust Mastery, and Go paths live in **Learn**.

## Content SDK

Add a problem, a tutorial, or a whole learning path with one declarative pack. Validation catches missing ids, broken path references, bad quiz answers, and malformed checkpoints before anything reaches the UI. Problems use the existing judge; tutorials render in Learn; paths become tracks with practice links.

- Read the [Content SDK guide](docs/content-sdk.md) for the schema, a complete example, and an AI authoring prompt.
- Run `npm run validate:content` to check every shipped pack.
- Run `node tools/validate-content.js path/to/pack.js` to check one new pack before adding it to `app/content/index.js`.

**Editor insights:** The shared editor's panel includes code overview, inferred bindings, chains, recorded trace navigation, a self-reported skills checklist, find/replace, line navigation, and appearance settings. In the LeetCode extension, select a live variable to browse available methods. Trace markers navigate recorded steps; they do not pause execution. Coverage varies by language and inference never evaluates source merely to show a suggestion.
In **Explore your code → Appearance**, choose a preset or adjust the syntax, text, background, gutter, caret, and selection colors. Edits apply immediately and the active palette is remembered locally. Enter a name and choose **Save** to keep a snapshot. Select a saved theme and choose **Load** to restore it. **Export current** downloads a JSON theme file. **Import** previews that file in another browser or in the extension, where you can save it under a new name. Browser data clearing removes local themes, so export any favorites you want to keep.

### Explore values and customize the workspace

Under the shared editor, open **Explore your code → Trace** after a run that records steps. The line-frequency bars jump to the next recorded visit to a line. The value comparison shows which bindings appeared, changed or left the snapshot. When a variable has at least two numeric readings, select its name to see its history. Use the slider to inspect a step. A gap means that step had no numeric reading for the selected variable.

In the type and method explorer, preview a string, a flat collection or a string-frequency tally to see its distribution alongside the actual before-and-after values. Bars show up to eight of the most frequent values. The full preview stays available above the chart.

Open **Explore your code → Appearance** to choose a preset or combine a light workspace with a dark editor. Under **Workspace colors**, search by component or hex value, or choose **Pick from page** and click the surface you want to change. Adjust RGB and opacity, or reset a swatch. Elements using the same swatch update together. Editor syntax, selection, caret and gutter have their own controls. Save named themes in this browser or export JSON to move one between the app and extension.
