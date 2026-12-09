# Align chart editor with the revised CHARTS.md

Goal: charts saved by the Config Builder match the revised Explorer contract, with no startup warnings, and expose the options the Explorer supports.

## What changed in the revised contract

- Every name in an expression must be in square brackets: `[B08_mean]`, `[2025]`. Bare names are now an error and the trace is dropped.
- Time-series band choice moved from the source to each trace: `y` is a band reference (`4`, `"band_4"`, `"B04"`). A source-level `band` has no effect; `bandIndex` is deprecated.
- Band names are exact and case-sensitive (`B4` is not `B04`).
- Spectral (pixel values) expressions read only `[value]` and `[band]`; pixel-values traces take no `y`.
- Several traces on a time-series chart are allowed, each with its own band or expression.

## Phase 1 — Fix what would break in the Explorer

1. Brackets everywhere in expressions
   - Column and band chips always insert `[name]`.
   - Validation reports a bare name with the same hint the Explorer gives ("write it as [B08_mean]").
2. Spectral (pixel values) variables
   - Chips become `[value]` and `[band]`; presets become `[value] / 10000`, `[value] * 100`, `[value] * 1000`.
   - Never save `y` on pixel-values traces.
3. Time-series band per trace
   - Each trace chooses "Band" (saves `y`) or "Expression" (saves `expression`, no `y`).
   - Stop saving `bandIndex`, source `band` and our own source `bands` field.
   - On load, convert `bandIndex: N` (and any source `band`) into `y: N+1` on traces that set neither `y` nor `expression`.
4. Band references
   - Save numbers or `band_N`, or a band name exactly as the data names it. Stop rewriting names to `band_N` and stop offering case/zero-padding aliases such as `B4` for `B04`.

## Phase 2 — Multi-trace time series

5. "Add band" and "Add expression" traces on time-series charts, each styled through the shared trace selector, preview showing every trace.

## Phase 3 — Missing CSV options

6. [done] "Sort rows by X" toggle for Direct URL, From Service and Lookup URL (`sortRows: "x"`).
7. [done] Error bars as a Plotly-style `error_y` object per trace, with an Error bars tab and styling badges.

## Phase 3b — Fix dataset and COG source pickers (Project monitoring finding)

7b. [done] The vector dataset picker (Lookup URL charts) and the sample COG source picker (pixel charts) show no selection, and choosing an option breaks field detection, the sample feature and band sampling. An earlier band-picker change gave their options band values instead of position numbers. Restore the position-number values on those two pickers only, leave the band pickers alone, and add a small test that choosing the second dataset or COG selects it.

## Phase 4 — Time-series sampling options

8. [done] Collapsed "Advanced sampling" section: No-data value, Fallback CRS (Coordinate Reference System), Max samples, Max unindexed reads, Max bytes per sample (4 MB shown as placeholder). Empty fields aren't saved.

## Phase 5 — Band names on COG data entries

9. [done] Edit `bandNames` per COG data item, prefilled from detected metadata, and offered as band chips and in index presets.

## Phase 6 — Workflow result charts (separate plan later)

10. A Charts section on workflow items reusing the chart modal with a fixed "Job result CSV" source.

## Technical details

- New or changed fields (`y` on pixel traces, `sortRows`, `errorY`, sampling fields, `bandNames`) go through `src/schemas/configSchema.ts`, `src/types/chart.ts` / `src/types/dataSource.ts` and `src/hooks/useValidatedConfig.ts` together; remove `bands` from ChartSource the same way, keeping it readable on load.
- `src/utils/charts/expression.ts`: tokenizer rejects bare identifiers in saved output; `formatExpression` always brackets; no expression migration is needed because no saved configs use expressions yet; add one pure helper (`bandIndex`/source `band` → trace `y`) applied on load, draft restore and donor import, with unit tests.
- `canonicalizeBandExpression` changes from rewriting to validating references against detected band names and band count.
- `PlotlyChartViewer.tsx`: apply `sortRows` and `errorY` in the CSV and Lookup URL builders; time-series preview builds one series per trace.
- Update AGENTS.md rules on bracket formatting and pixel band references, replacing the earlier ones.

## Order

Phase 1 → your check → Phases 2–3 [done] → Phase 3b → Phases 4–5 → plan Phase 6.
