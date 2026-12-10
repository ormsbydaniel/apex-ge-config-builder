# Charts: revert to the full-page tab, then re-plan the pop-up

## Step 1 — Revert
Put every chart file back exactly as it was at commit 67643bec, before the pop-up work, so the Charts tab is the original full-page form again. Remove the files the pop-up added (the modal, data source cards, recipe list and their tests). Saved charts are unaffected, because their format never changed.

## Step 2 — Fix the existing crash
The "Element type is invalid … PlotlyChartViewer" error comes from the chart preview, which the pop-up work never changed, so reverting alone won't remove it. Make the chart preview import work whether the Plotly library arrives as a component or wrapped in `{ default }`. Then confirm an existing chart opens without crashing on the original tab.

## Step 3 — Write down what the original form does
Write a feature inventory of the original chart form: each data source (CSV, Pixel values, Time series, Field values), CSV columns and X/Y quick add, trace styling, titles/axes, validation, preview behaviour and saving. This checklist becomes what the new pop-up must match.

## Step 4 — New pop-up plan (written for your review, not built)
Using the inventory, write a phased plan in which each phase keeps every feature on the checklist:
- Page 1: data source cards (CSV → Direct URL / URL from service / CSV algorithm output; Pixel values; Time series; Field values).
- Page 2: the original form's sections moved over unchanged first; chart style (line/area/bar/pie) chosen there.
- Edit opens on page 2; "← Back to data sources".
- Tests: an existing chart opens with all its values, and saving without changes produces identical JSON.
- Later phases: new chart type, algorithm result charts.

## Technical details
- Revert with `git restore --source=67643bec` on the chart paths changed since then; delete files added since; update AGENTS.md to drop the two ChartEditorModal / ChartTypeGallery rules until the new plan lands.
- Import fix in `src/components/charts/PlotlyChartViewer.tsx` (and the deprecated ChartEditorDialog): `const Plot = (PlotImport as any).default ?? PlotImport;`
