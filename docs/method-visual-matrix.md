# Method explorer visual matrix

Captured 2026-12-11 from the built app at `http://127.0.0.1:8765`. This matrix covers the cockpit, shortlist, detail, modal, 900 px, 780 px, and 390 px phone frames. `VISUAL-01` still needs a long-description state, the build hash, and reviewer sign-off.

Desktop frames use a 1440 CSS width; the browser viewport capture is 1280×720. The 900 px frame is 900×900 and the 780 px frame is 780×800. The phone frame is 390×720, cropped from a 390×844 run.

The 1440 frames show an earlier `Hash#chain` state with 172 methods in the cockpit and 135 in the shortlist. The 900 and 780 frames show the current `Enumerable#tally` state with 107 Array methods.

| Surface | What it shows | Frame |
| --- | --- | --- |
| Playground cockpit | Method explorer beside the editor and live result; expression path and inferred receiver. | [method-playground.png](../app/ui-history/2026-12-11/method-playground.png) |
| Six-row shortlist | Six visible methods with short descriptions and the Browse all control. | [method-shortlist.png](../app/ui-history/2026-12-11/method-shortlist.png) |
| Method detail | `Hash#chain` signature, return type, reader link, and the no-preview notice. | [method-detail.png](../app/ui-history/2026-12-11/method-detail.png) |
| Browse-all modal | Filtered method list and the same detail pane at desktop size. | [method-modal.png](../app/ui-history/2026-12-11/method-modal.png) |
| 900 px layout | Method explorer beside the editor and result at 900×900. Six-row shortlist with `Enumerable#tally` selected, transform preview, and no horizontal overflow. | [method-explorer-900.png](../app/ui-history/2026-12-11/method-explorer-900.png) |
| 780×800 layout | Stacked tablet layout at 780×800. Method explorer beside the editor, six-row shortlist, `Enumerable#tally` detail, and no horizontal overflow. | [method-explorer-780.png](../app/ui-history/2026-12-11/method-explorer-780.png) |
| Phone sheet | Method list and detail stack at 390 px with no page overflow. | [method-phone-390.png](../app/ui-history/2026-12-11/method-phone-390.png) |

The screenshots show visual state only. The five-width browser contract is in `tools/method-explorer-check.mjs`; it passes at 1440, 900, and 780, and the 390 px Browse-all dialog step is still open. Reviewer sign-off for these frames is still open. Touch and screen-reader proof for the phone sheet is still open in `PHONE-09` and `A11Y-01`.
