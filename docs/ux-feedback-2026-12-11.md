# UX feedback — 11 December 2026

## Corrected brief

My urgent usability issues:

1. The UI is a good foundation, but it is a little hard to follow and overengineered. Simplify it just a bit. There is so much going on that it is hard to follow. Think about usability at all sizes without letting it stifle creativity.
2. LeetCode section: it is hard to tell where I am, how I am doing, or if my code passes. Collapsing items does not work or looks bad. You did a great job with the collapsing terminal and where you place it. What if all collapsible items sit next to the terminal, so I can easily find anything I collapse?
3. Visibility is hard to get here. The coding part is too small in certain parts.
4. A lot of work went into the board, and it is awesome. Can we extract something more relevant from it into a separate section that starts as a copy? Maybe very similar to Unity, but actually structured around a project.
5. The Web part is amazing. Polish it and add more visualization. Make Rails the default.
6. The error messages are amazing, but there is too much boilerplate. I can hardly find whether my code is right or wrong through it all. Can we make Rust compiler messages opt-in for all languages with a creative, intelligent system? I know this is a big ask; do it.
7. The user can customize which code types represent which color, and the app should represent it throughout the entirety of the app like a map of the different things for your mind. Go deep on it.
8. The editor wastes too much padding on the left near the line numbers.

## Delivery cards

The work follows the parallel-delivery skill: six file-disjoint cards in one wave, then one integrator pass. Each card owns its surface, runs a narrow check, and never runs the full build.

| Card | Owns | Deliverable | Acceptance |
| --- | --- | --- | --- |
| Practice | `app/problems-v2.html`, `app/practice.js`, `app/practice-workspace.css` | Clear problem status and pass/fail, verdict-first results, opt-in strict review, a full-width Focus code mode, and one result dock in the results rail for collapsed tools; a separate dock file beside the terminal was not introduced | `node --check app/practice.js`; the UI renders and the core path is unchanged |
| Diagnostics | `app/strict-language.js`, `src/smart-errors.js`, `app/strict-error-layer.js`, new `tests/strict-language.test.js` | Opt-in Rust-style diagnostics for every registered language, with stable spans, severity, help, and low-noise output | `node --test tests/strict-language.test.js` |
| Editor/tokens | `src/editor.css`, `app/style.css`, `app/theme-editor.js`, `app/workspace-palette.js` | Less gutter padding; a semantic code-colour map that applies to the editor and shared code surfaces | `node --check app/theme-editor.js`; token selectors resolve |
| Web Lab | `app/web-lab.html`, `app/web-lab.css`, `app/web-lab.js`, `app/framework-preview.js` | Rails is the default; add a visual request-flow map and keep the preview log readable | `node --check app/web-lab.js app/framework-preview.js` |
| Project map | new `app/project-map.*`, `app/delivery-board.html` link | A separate project view, copied from the board language but structured as a project tree and canvas | `node --check app/project-map.js`; no board-data writes |
| Shell | `app/appearance.js`, `app/ui-system.css`, `app/unified-nav.js`, `app/unified-nav.css` | An opt-in Focus view that hides secondary chrome, reduces density a little, and leaves every surface exit visible | `node --check app/appearance.js app/unified-nav.js` |

## Integration contract

- Strict analysis: `analyzeStrictLanguage({code, language})` returns `{language, findings, summary}`. A finding is `{code, severity, line, column, title, message, help}`.
- Focus: the shell sets `data-focus="on"` on `<html>` and persists `codefield.focus`.
- Token colours: editor tokens keep using `--editor-*` variables; new semantic tokens use the same variables so inline code, diffs and previews stay consistent.
- The new project page is linked from the delivery board and is not part of the generated route matrix until the integrator adds it.
- Only the integrator runs `npm run build`, the layout matrix, the release probe, and the full test suite.
