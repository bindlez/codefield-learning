# Layout master plan

The app has five explicit layout tiers. Each tier is a separate composition, not
one fluid grid squeezed smaller. Every tier keeps at least two useful things in
view: the current item and the method explorer / runner (or the closest
equivalent for that surface).

| Tier | Width | Shape | What stays visible |
| --- | --- | --- | --- |
| Cinema | ≥1440px | 3 columns | current item · editor · method explorer / runner |
| Desktop | 1200–1439px | 3 columns, compact | current item · editor · method explorer / runner |
| Medium | 900–1199px | 3 columns, secondary browser becomes a drawer | current item · editor · method explorer / runner |
| Small | 600–899px | 2 columns | current item · editor + runner (runner stacked under the editor) |
| Phone | <600px | 1 column, stacked | editor · active insight or runner; methods below; current item is a drawer/tab |

## Surface mapping

### Playground
- Cinema / Desktop: editor + insights | methods | live result / Atlas.
- Medium: editor | methods | live result / Atlas. Code map is a 42px strip.
- Small: editor | methods over live result. Code map and insights are hidden
  so the working surfaces keep their height.
- Phone: editor on top; Code Insights (X-Ray, Terminal, and the other views)
  underneath; methods and live result below that. Code map is hidden. The
  editor and the active insight view stay together on the first screen.
  Phone acceptance and native-feel work are governed by
  [phone-polish-spec.md](./phone-polish-spec.md).

### Practice / LeetCode
- Cinema / Desktop: problem browser | statement | editor + result rail.
- Medium: statement | editor | result rail. The problem browser is a drawer.
- Small: statement | editor + result rail (stacked). The problem browser is a
  drawer.
- Phone: editor on top; result rail underneath. The statement is a Study tab.

### Learning Paths
- Cinema / Desktop: path browser | path content | next-step / progress rail.
- Medium: path content | lesson list | next-step rail. The path browser is a
  drawer.
- Small: path content | next-step rail. The lesson list is a drawer.
- Phone: path content on top; next-step rail underneath. The lesson list is a
  drawer.

### Books
- Cinema / Desktop: chapter rail | chapter | Code Lab / runner.
- Medium: chapter | editor + run | explore. The chapter rail is a drawer.
- Small: chapter | editor + run (stacked). The chapter rail is a drawer.
- Phone: editor + run on top; explore underneath. The chapter context is a
  drawer. Opening a book hides the marketing masthead so the current chapter
  and the fixed runner rail start in view.

## Rules
- A tier must not rely on `display:none` for the editor, the method explorer, or
  the runner. Those are the two guaranteed surfaces.
- Secondary chrome (browsers, code maps, insights, chapter rails) collapses into
  a drawer or a short strip first.
- Method names wrap in the expanded method dialog. They never ellipsize there.
- A manual Run must not flash the Run tab. The Run tab is opened by the learner
  or by a failure path that needs the run history; a successful fast run stays
  on Auto-run.
- Hovering a completion suggestion previews that method immediately.
