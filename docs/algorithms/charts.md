---
title: Algorithm charts
status: review
---
# Algorithm charts

When an algorithm returns its results as a CSV, the Explorer can show them in a chart. Charts are set on the algorithm card, in the **Charts** section below **Controls**.

## Default chart or custom charts

- **Default chart** — with no custom charts, the Explorer shows a default chart whenever the algorithm returns data that can be charted. Nothing needs configuring.
- **Add Chart** — replaces the default with a custom chart, built with the same [chart editor](../charts/chart-editor.md) as layer charts.
- **Use default chart** — removes the custom charts and returns to the default.

Removing the last custom chart also returns to the default.

In the configuration, a missing `charts` key means the default chart. The Builder never writes an empty list. An older configuration containing `"charts": []` shows no chart at all; select **Use default chart** (or delete the key in the JSON) to restore the default.

## Sample data

To detect columns and draw the preview, the editor needs an example of the algorithm's results. A status card shows where the sample comes from:

- **Estimated** — built from the algorithm's published definition when it recognises the output (for example the statistic columns of `timeseries_statistics`). The algorithm is never run.
- **Use real CSV sample instead** — choose one of:
    - **Previous run** — when signed in, lists your runs of this algorithm, newest first. Only finished runs can be picked; the run's first CSV result is used.
    - **Upload**, **URL** or **Paste** a CSV.

Samples are kept only while editing and never saved. The saved chart has no URL in its first source; the Explorer fills in the result of whichever run the user performs:

```json
"workflows": [{
  "charts": [{
    "title": "NDVI statistics",
    "traces": [{ "y": "B08_mean", "name": "Mean" }],
    "sources": [{ "type": "externalURL", "x": "date" }]
  }]
}]
```

The X column defaults to `date`, and rows are sorted by it.

## Not yet supported

- Choosing a particular output when a run produces several files (the first CSV is used).
- Charts from COG outputs.
