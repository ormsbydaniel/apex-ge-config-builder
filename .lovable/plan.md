# Load real workflow results into the algorithm chart editor

Yes: with the rule "the first CSV result of a run feeds the chart", there is enough to build a first version. Choosing between several outputs, or using COG outputs, can be added later without changing what is saved.

## What the user gets

In the algorithm chart editor, the sample panel gets a new option next to Upload / URL / Paste: **Use a previous run**.

```text
Sample data:  [Estimated ✓]  Previous run | Upload | URL | Paste
                               │
                               ▼
   Signed in?  no  → "Sign in to load results from your runs"  [Sign in]
               yes → list of your runs of THIS algorithm (newest first)
                     ┌──────────────────────────────────────────┐
                     │ 11 Dec 2026 14:02  · finished  · job a1b2 │ ← pick
                     │ 09 Dec 2026 10:15  · finished             │
                     │ 08 Dec 2026 09:40  · failed (disabled)    │
                     └──────────────────────────────────────────┘
                               │
                               ▼
   First CSV result of that run is downloaded and used as the preview sample
   "Real sample · run of 11 Dec 2026 14:02 · results.csv"
```

- Only finished runs can be picked; failed or running ones show greyed out.
- If a run has no CSV result, it says so and the estimated sample stays.
- Columns, defaults and All on / All off then work exactly as with an uploaded CSV.
- Nothing about the run is saved in the chart: the saved chart stays as it is today, with no result address, so the Explorer still fills in the current run's result.
- Revert to estimate works as it does today.

## Rules (first version)

1. The chart reads the first CSV result of a run (CSV by type or `.csv` name). Other outputs are ignored.
2. Runs are listed only for the current algorithm (matched on its service id).
3. The sign-in token and the downloaded results stay in memory only.

## Steps

1. **Check the dispatcher first**: from the preview, signed in, call the run list and one run's results with the token, and record the real response shape (fields for job id, service id, status, date, result files). If browser access is blocked, stop and report back; the current sample options stay as they are.
2. Add a small results client: list runs, filter to this algorithm, get a run's results, pick the first CSV, download it.
3. Add **Previous run** to the sample panel, with sign-in prompt, run list, loading and error states.
4. Tests for: picking the first CSV, ignoring non-CSV outputs, filtering runs to the algorithm, and checking the saved chart still has no result address.
5. Update CHARTS / workflow docs and the roadmap, leaving "choose output by name" and COG outputs as later items.

## Technical details

- New `src/utils/charts/workflowResults.ts`: `listAlgorithmRuns(context, token)` calling `https://${APEX_DISPATCHER_API_BASE_URL}/jobs_status`, `fetchRunResults(jobId, token)` calling `/unit_jobs/<id>/results`, `firstCsvAsset(results)` (pure, tested), then a plain fetch of the presigned asset href with no auth header.
- Token from `getKeycloak()` after `updateToken`, never persisted (AGENTS.md: Builder owns the Keycloak session).
- UI in `WorkflowChartData.tsx` as a fourth `mode` ('run'), passing the CSV through the existing `acceptCSV` path, so `ChartSourceForm` and `saveWorkflowChart` do not change.
- Response field names are confirmed in step 1 before the client is written; the pure helper is shaped around what is actually returned.
- AGENTS.md rule: workflow run results are loaded only through `workflowResults.ts`, the first CSV asset feeds charts, and run ids and hrefs are never saved.

## Later

- Choosing an output by asset name when a run has several.
- COG outputs feeding pixel charts.
