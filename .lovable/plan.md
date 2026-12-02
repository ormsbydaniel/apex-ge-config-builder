# Chart editor as a modal, ready for new types and algorithms

## Goal
Move adding and editing charts from a full-page view into a modal. Then use the same modal to add charts to algorithms, with the data coming from the algorithm's result outputs. A new chart type comes later; the modal is built so it can be added without rework.

## Phase 1 — Charts in a modal (layers)
- Clicking "Add chart" or "Edit" on a layer's Charts tab opens a large landscape modal over the layer list, instead of replacing the page.
- The modal keeps everything the current chart page does: data source choice (service, CSV URL, pixel values, pixel time series, field values), chart type, traces and quick add, pie and histogram options, titles, axes and legend settings, and live preview.
- Layout: editor sections on the left, live preview on the right (as in the existing unused chart dialog), with Save and Cancel in the footer.
- Closing the modal discards unsaved changes; the Unsaved Changes Guard asks before closing it if anything changed.
- The layer list stays where it was after saving or cancelling.

## Phase 2 — Room for a new chart type
- Chart types come from a single registry: each type has its label, icon, which data sources it supports, and its options panel.
- The existing types (line, area, bar, histogram, pie) move into this registry with no change in behaviour.
- Adding the next type means adding a registry entry and its options panel, plus schema and type updates. Which type to add is still open.

## Phase 3 — Charts on algorithms
- Each algorithm card gets a Charts section that lists its charts, with Add, Edit and Remove.
- Add and Edit open the same chart modal in "algorithm" mode, where the only data source is "Algorithm result output".
- The user picks one of the algorithm's declared outputs and the field or band to plot. The preview uses a sample result where one is available; otherwise it shows a placeholder labelled "Preview available after the algorithm runs".
- Charts are saved in the algorithm's existing `charts` field, so the JSON editor and import/export already handle them.

## Open points to settle in Phase 3
- How the result outputs are described today. The config doesn't model them yet, so the first step is confirming what the algorithm services return (format and field names) and how the viewer would pass results to a chart.
- Whether the viewer bundle can render charts from algorithm results. That needs checking against the viewer; until then the builder only saves the configuration.

## Technical details
- Wrap `ChartSourceForm` in a new `ChartEditorModal` (Dialog, around max-w-6xl and 90vh). The modal's state is reset in a `useEffect` that watches `open`, following the dialog rule. Drop the Card wrapper.
- Remove the `showChartForm` page-level branch in `LayersTabCore` / `LayerFormHandler`. The `useLayerStateManagement` chart flags drive the modal's `open` instead. Add, update and remove handlers stay as they are, with one `onSave` dispatch.
- Give the form a `sourceContext` prop: `{ kind: 'layer', cogSources, timeSeriesCogSources, vectorSources, services }` or `{ kind: 'algorithm', workflow }`. This decides which data source options are shown.
- Deprecate the unused `src/components/charts/ChartEditorDialog.tsx` to `src/utils/deprecated/`, or fold it into the new modal.
- Registry: `src/utils/charts/chartTypeRegistry.ts`, used by `ChartTypeSelector`.
- Algorithm source: add `ChartSource.type = 'algorithmOutput'` with `output?: string` and `field?: string`. Update `src/types/chart.ts`, the chart schema in `configSchema.ts` and the `useValidatedConfig` persistence check together.
- Algorithm UI: a Charts section in `WorkflowCard` using `ChartsTab`-style rows, wired through `useWorkflowActions` to update `workflow.charts`.
- Tests: chart save/update round-trip through the modal handler, and `algorithmOutput` charts surviving schema validation.
- Docs: update the charts guide pages and screenshots, and add an algorithm charts section.
