# Chart editor pop-up — re-plan (for review, not built)

The full-page Charts tab is restored and its chart preview crash is fixed. This plan moves the original form into a pop-up without losing anything it does.

## What the original form does (must all survive)
- Data source choice: CSV Direct URL, CSV from a service (service picker), Pixel values, Time series, Field values.
- CSV: URL field, column detection, X/Y variable quick add.
- Time series: band picker, sample dates along the X axis; message when a layer has too few dated COGs.
- Pixel values: sample source picker, band labels for the X axis, band label editor dialog.
- Field values: selected fields list with add/remove, pie output.
- Main title and sub-title.
- Trace styling (per trace; separate panels for XY and pie).
- Collapsible live preview, with a placeholder warning when sample pixels can't be fetched.
- Validation, Cancel and Save (Add/Update), editing an existing chart with its values loaded.

## Phase A — Same form, in a pop-up
- Add chart / Edit open a large pop-up over the layer list containing the original form unchanged (no reordering, no removed controls).
- Close asks to confirm only when something changed.
- Tests: an existing chart of each source opens with all values; saving without changes gives identical JSON.
- You test in the browser before Phase B.

## Phase B — Two pages
- Page 1: data source cards — CSV (then Direct URL / URL from service / CSV algorithm output "coming soon"), Pixel values, Time series, Field values.
- Page 2: the Phase A form minus its data source buttons; chart style (line/area/bar, or pie for field values) chosen here.
- Edit opens on page 2; "← Back to data sources".
- Same parity tests rerun.

## Later phases
- New chart type (still to be decided).
- Algorithm result charts using the same pop-up.

## Technical details
- Phase A wraps the existing `ChartSourceForm` in a Dialog from `LayersTabCore`; no logic moved.
- Phase B adds an optional `initialSourceType` / `hideSourcePicker` prop to `ChartSourceForm` rather than rewriting it.
