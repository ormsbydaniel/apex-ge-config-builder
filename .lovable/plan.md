# Real feature values in the Field Values chart preview

Today the preview gives every selected field an equal slice (placeholder value 1), so it never shows what the GE would draw.

## What changes
1. When a Field Values chart is open, the builder reads features from the chosen vector dataset (the one picked in **Vector dataset**, or the only one).
2. The preview draws the pie from the first feature's real values for the selected fields, with the same colours and Chart options as now.
3. Under the preview, a small bar lets you step through features:

```text
[‹ Previous]   Feature 3 of 50 · Milano   [Next ›]
```

   - The name shown is the feature's `id`, or a name-like property (name, title, label) when one exists.
   - Only the first 50 features are read, so large files stay quick; the bar says "first 50" when the file has more.
4. Slices with no value or a non-numeric value on that feature count as 0, and the bar notes "2 fields missing on this feature".
5. While loading, the preview keeps the placeholder slices with a "Loading features…" note; if the file can't be read, it falls back to the placeholder with a short message.
6. Sampled features stay in memory only and are never saved in the chart.

## Technical details
- New `src/utils/charts/fieldValuesSample.ts`: `loadSampleFeatures(url, format, limit=50, signal)` (GeoJSON fetch; FlatGeobuf streamed with early abort, as in field detection) and `featureValues(feature, fields)` → numbers, plus `featureLabel(feature, index)`. Unit tests for value extraction, missing fields and labels.
- `ChartSourceForm.tsx`: load keyed on `[url, format]` (no array identity in deps), hold `features` and `featureIndex` in state, render the Previous/Next bar under the preview for Field Values mode.
- `PlotlyChartViewer.tsx`: new optional `inlineValues?: number[]` prop used instead of the placeholder values for inline charts (pie and non-pie).
- Add an AGENTS.md rule: Field Values preview samples stay in memory and never reach the saved chart.
