# Bar and horizontal bar charts for Field Values

## Goal
Let Field Values charts be drawn as a vertical bar or horizontal bar chart as well as a pie, using the same selected fields, colours and real-feature preview.

## What the user sees
- **Styling**: the Bar and Horizontal Bar buttons become clickable on Field Values charts (Line and Area stay greyed with the "future release" tooltip). Pie stays the default.
- **Bar colours**: one badge per field, like the pie slice badges — colours come from the layer categories unless changed; each badge has its own "Reset to category colour", plus **Reset all**.
- **Axes tab**: for bar charts the tab is called **Axes** and shows the normal X/Y title and format controls; for pie it stays **Options**.
- **Preview**: bars drawn from the sampled feature's real values, with Previous/Next as today.
- Switching back to pie keeps the pie settings; bar-only settings are not saved on a pie.

## Saved configuration (matches the GE bundle)
- Vertical bar: `type: "bar"`, `x: "field"`, trace `y: "value"` (as now).
- Horizontal bar: same data plus `orientation: "h"` on the trace; the GE category colour match expects field names on `x`, so the builder writes per-field colours into `marker.color` (array) so colours still appear in the GE.
- Per-field bar colour overrides are saved as `traces[0].marker.color` (array in field order); absent when nothing overridden, so category colours apply.

## Technical details
- `ChartTypeSelector.tsx`: replace `restrictToPie` with an `allowedTypes` list; Field Values passes `['pie','bar','bar-horizontal']`.
- `ChartSourceForm.tsx`: Field Values save branch keeps `y: 'value'`, sets `x: 'field'`, strips pie-only trace keys (`hole`, `textinfo`, `textposition`, `sort`) when not pie and strips `orientation` when pie; tab label uses the existing pie detection.
- `pieStyle.ts`: generalise the slice colour helpers to work on `marker.colors` (pie) or `marker.color` array (bar); reuse badges in `PieStyleEditor` with a `colorKey` prop.
- `PlotlyChartViewer.tsx`: inline-source bar branch building `x`/`y` (swapped for horizontal) with resolved colours.
- Tests: save keeps `y`/`x` for bar; horizontal saves `orientation: "h"`; switching type drops the other type's keys; colour override/reset for bar arrays.
- `AGENTS.md`: update the Field Values rule; update memory `supported-types-and-roadmap`.

## Open point
The memory says Histogram and Donut should be greyed with a "future release" tooltip; the selector has no Histogram button. Left unchanged unless you want a greyed Histogram button added.
