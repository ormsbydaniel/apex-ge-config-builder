# Chart editor: stabilise before continuing

## What the crash is
The preview error is "Element type is invalid ... Check the render method of `PlotlyChartViewer`". `src/components/charts/PlotlyChartViewer.tsx` was not changed by the pop-up work; it imports `react-plotly.js` as a default import, which arrives as a module object rather than a component (a CommonJS interop problem, most likely surfaced by the recent Plotly dependency update). Reverting to the full-page tab would keep the same chart preview and so would not fix this crash.

## Recommendation: keep the pop-up, fix and check it (no revert)
1. Fix the chart preview import so it works whether the library arrives as a component or as `{ default }`. Confirm loading an existing chart no longer crashes.
2. Parity audit: compare the pre-pop-up chart form (commit 67643bec) with the current editor, field by field — CSV URL and columns, X/Y quick add, trace styling, pixel values, time series, field values/pie, titles/axes, validation and saving. Write the result as a checklist in the plan.
3. Restore anything missing in the editor page, reusing the original form sections rather than rewritten ones.
4. Add focused tests: an existing chart opens on page 2 with all its values, and saving unchanged produces identical JSON.
5. Then you test in the browser before Phase 2 (new chart type) or Phase 3 (algorithm charts) start.

## Alternative: revert and re-plan
Restore the chart files to commit 67643bec (the full-page tab), keep the crash fix from step 1, and write a new, more detailed plan for the pop-up before building again. Costs the work done so far; the history view can also do this.

## Technical details
- Import fix: `import PlotImport from 'react-plotly.js'; const Plot = (PlotImport as any).default ?? PlotImport;`
- Also check `src/utils/deprecated/ChartEditorDialog.tsx` for the same import.
- Saved chart format unchanged in either path.
