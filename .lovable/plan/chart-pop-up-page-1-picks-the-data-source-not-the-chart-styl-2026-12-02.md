# Chart pop-up: page 1 picks the data source, not the chart style

## Answer: no undo needed
The two-page pop-up (cards → editor, "← Back", Edit opens page 2) stays. Only what the cards represent changes, so we rework the cards rather than reverting. Reverting would also throw away the shared saving and close-confirmation logic, which stays as it is.

## What changes for the user

Page 1 shows four data source cards:
- **CSV**: a chart from a table of values
- **Pixel values**: band values for a clicked pixel (spectral signature)
- **Time series**: pixel values over time
- **Field values**: properties of a clicked vector feature

Picking **CSV** shows a second choice on page 1 (or a short sub-step before page 2) of where the CSV comes from:
1. Direct URL
2. URL from service
3. CSV algorithm output: shown greyed out as "Coming soon" until phase 3 (algorithm charts)

Page 2 is the editor for the chosen source. Line / Area / Bar / Pie become a style selector inside page 2 (back where the old type buttons were), limited to the styles that source supports. Pie is offered only for Field values, for example.

Edit opens page 2 directly, with the chart's source and style already chosen. "← Back to chart sources" lets you change the source and keeps whatever fields still apply.

## Technical details
- `src/utils/charts/chartTypeRecipes.ts`: replace `CHART_TYPE_RECIPES` (display types) with `CHART_SOURCE_RECIPES` keyed by source kind (`csv`, `pixelValues`, `pixelTimeSeries`, `fieldValues`), each listing allowed `ChartDisplayType`s and, for CSV, origins (`direct`, `service`, `algorithmOutput` with available=false). Keep `getDisplayType`/`convertChartType` for the style selector. Add `getSourceKind(config)` to derive the card for Edit.
- `ChartTypeGallery.tsx` → source cards plus a CSV origin sub-choice; rename the context to `chartSourceContext`.
- `ChartSourceForm.tsx`: take the source from context (hide/lock the in-form source selector) and restore a style selector filtered by the source's allowed styles.
- `ChartEditorModal.tsx`: back label and Edit initial state from `getSourceKind`.
- Update the unit tests for recipes (allowed styles per source, source derived from existing configs) and the AGENTS.md rule for the chart modal pages.
- No schema change: saved chart config is unchanged.
