# Dynamic per-algorithm workflow charts

## Objective
Add chart creation, editing, duplication and deletion to each algorithm on the Algorithms tab, using the existing chart dialog. Inspect each algorithm's own JSON definition rather than special-casing a service ID.

## User experience
- Expanded algorithm cards include Charts with Add, Edit, Duplicate and Delete actions.
- Chart behaviour distinguishes automatic Explorer charts (missing `charts`), custom charts (non-empty array), and disabled charts (`charts: []`). Offer an explicit way to return to automatic charts.
- The chart dialog opens directly on the existing editor, retaining Title, Data Sources, Expressions, Error bars, Styling, Options, Axes, Legend and Advanced as applicable.
- Data Sources resolves and inspects the selected algorithm's definition and shows the output format, estimated columns, loading state and failures.
- Preview samples generated from recognised definition patterns are clearly identified as synthetic, not execution results. Authors can load a real CSV by URL, upload or paste, or supply a different definition URL and parameter values for inspection. All inspection/sample inputs stay in memory.
- No EO4Ports static data or algorithm-specific default tables are used.

## Technical details
### Definition inspection
Create `src/utils/charts/algorithmDefinition.ts`. Resolve the application link from the matching cached catalogue record or fetch that algorithm's individual record; resolve relative links against its record URL. A conventional repository UDP path is a fallback, and custom URLs are supported. Use time-limited requests and in-memory caching without caching failures.

Inspect the result-connected openEO graph for CSV `save_result`, band `rename_labels`, parameter defaults, `array_apply` and `text_concat` patterns. Resolve explicit parameter overrides without executing arbitrary code. Deduplicate columns from temporal/full-extent branches. Recognised temporal graphs suggest `date`; this is an estimate, not a guaranteed CSV schema. Literal labels remain wide CSV columns, not invented category/value rows. Unsupported or ambiguous definitions must fall back to a real sample, not manufacture a schema. This is a conservative inspector, not a complete openEO interpreter.

Generate deterministic synthetic rows only from recognised columns. The two supplied algorithms are test fixtures, not runtime special cases. Future definitions with supported patterns use the same path; other definitions can use real CSV samples.

### Chart editing and persistence
Extend `ChartSourceForm` with optional workflow context and `useChartEditorState` with an optional in-memory parsed-data override. Keep the existing editor and preview mounted. Workflow saves compile the ordinary chart configuration with first source `{ type: 'externalURL', format: 'csv' }`, omitting URL and preserving additional configured sources and settings. Default missing x to `date`; leave sorting unset unless explicitly configured, letting Explorer's default apply.

Workflow charts already have schema support via `OptionalSourceShape`; explicitly type `WorkflowItem.charts` and test schema and validation round trips. `useValidatedConfig`, editable JSON, downloads, `/config.json`, Preview and draft persistence already pass top-level workflows through; verify these paths without rewriting unrelated export logic.

### Workflow actions and presentation
Add chart CRUD to `useWorkflowActions`, each using one UPDATE_WORKFLOWS dispatch. Reuse `duplicateChartConfig` for deep copies inserted immediately after the original. Thread the actions from the existing workflows owner to WorkflowsTab and the card. WorkflowsTab owns the chart dialog selection, resetting it on close. Reuse ChartsTab with a workflow-specific source label instead of “No URL configured”.

## Verification
- Pure tests for recognised graph patterns, result-connected scope, changed parameter defaults/overrides, categorical wide output, unsupported/non-CSV definitions, resolution and network failures.
- Workflow action tests for add/update/remove/duplicate, independent nested state, insertion position, and missing versus empty charts.
- Editor tests using real parsed CSV samples: column selection, preview, save/reopen, no persisted sample URL or data, and retained chart settings/additional sources.
- Schema and validated-config round trips and focused existing chart/workflow tests. Check preview build diagnostics; leave detailed browser testing to the user.

## Deferred questions and boundaries
Authenticated finished-job selection, dispatcher CORS and multiple-result asset targeting remain deferred pending GE developer confirmation. No workflow execution or backend is added. The inspector does not claim every algorithm JSON can determine its eventual CSV columns.
