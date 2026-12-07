# Align chart editor with the client's CHARTS.md

Goal: configs written by the Config Builder match what the Explorer client reads, with no startup warnings, and expose the client's missing chart options.

## Phase 1 — Fix discrepancies (highest priority)

1. Spectral (pixelValues) expression variables
   - Switch from `band` to the client's `[value]` (pixel value) and `[band]` (1-based band number).
   - Update chips, presets (`[value] / 10000`, `[value] * 100`, `[value] * 1000`), validation and the preview evaluator.
   - On load, rewrite legacy bare `band` in pixelValues expressions to `[value]` so existing charts keep working.
2. Time-series band selection
   - Save 1-based `band` on `sources[0]` (number, or band name when known) instead of 0-based `bandIndex`.
   - Read old `bandIndex` on load and convert to `band = bandIndex + 1`; never write `bandIndex` again.
   - Time-series expressions keep canonical `band_N`/named references; check they match the client's accepted forms (`[B08]`, `band_4`).

## Phase 2 — Missing CSV options

3. Sort rows by X: a "Sort rows by X" toggle in Data Sources for Direct URL, From Service and Lookup URL, saving `sortRows: "x"`.
4. Error bars: an "Error bars (Y)" column picker per CSV trace in Styling, saving `errorY: "<column>"`, rendered in the preview.

## Phase 3 — Time-series performance and data options

5. A collapsed "Advanced sampling" section in Data Sources for pixel time series: Max samples, No-data value, Fallback CRS (Coordinate Reference System), Max unindexed reads, Max bytes per sample (default 4 MB shown as placeholder). Empty fields are omitted from the saved config.

## Phase 4 — Band names on COG data entries

6. Allow editing `bandNames` per COG data item (prefilled from detected metadata labels), and use them as chips/aliases in time-series expressions and index presets.

## Phase 5 — Workflow result charts (separate follow-up)

7. Add a "Charts" section to the workflow/algorithm editor that reuses the chart modal, with the source fixed to "Job result CSV" (no URL, x defaults to `date`, sorted). Scoped and planned separately once Phases 1–4 are verified.

## Technical details

- Every new field goes through `src/schemas/configSchema.ts`, `src/types/chart.ts` / `src/types/dataSource.ts`, and `src/hooks/useValidatedConfig.ts` together; verify persistence through download, JSON Apply and Preview builders.
- Expression parsing stays in `src/utils/charts/expression.ts`; add `[value]`/`[band]` as reserved spectral variables and a legacy-migration helper with tests.
- `bandIndex` → `band` conversion as a pure function used on load and in draft restore; unit tests for both directions of old configs.
- Preview (`PlotlyChartViewer.tsx`): implement `sortRows` and `errorY` across the applicable trace builders (CSV and Lookup URL).
- Tests: spectral variable evaluation, legacy migration, bandIndex conversion, sortRows ordering, errorY column mapping.
- Update AGENTS.md rules for spectral variables and the `band` field.

## Order

Phase 1 → user checks → Phase 2 → Phase 3 → Phase 4 → plan Phase 5.
