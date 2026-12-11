---
title: Charts overview
status: review
---
# Charts overview

Charts are added per layer from the **Charts** tab in the Data Sources section of the layer card, and per algorithm from the **Charts** section of an algorithm card (see [Algorithm charts](../algorithms/charts.md)). They render with Plotly in the APEx Geospatial Explorer when a user opens the info panel or selects a feature.

## Adding a chart

**Add Chart** opens a dialog that starts on the recipe page. Pick one of the four recipes, read the guidance shown underneath, then select **Next** to open the [chart editor](chart-editor.md). See [Choosing a recipe](recipes.md).

| Recipe | Data comes from | Chart types |
|---|---|---|
| **CSV files** | A CSV URL in the layer config, or a URL held in a field on each vector feature | Line, Area, Bar (vertical), Bar (horizontal) |
| **Pixel Values** | All bands of one COG pixel | Line, Area, Bar (vertical), Bar (horizontal) |
| **Pixel Time Series** | The same pixel across dated COGs | Line, Area, Bar (vertical), Bar (horizontal) |
| **Field Values** | Numeric attributes on the clicked vector feature | Pie, Bar (vertical), Bar (horizontal) |

A **Histogram** button is shown greyed out in the chart type picker; it will become available in a future release.

The dialog keeps a fixed minimum height (that of the CSV recipe page) so it does not jump in size as you move between pages and tabs.

## Managing charts

Each chart in the list shows its type (**Line**, **Area**, **Bar (vertical)**, **Bar (horizontal)** or **Pie**) and how many series it plots. The buttons on each row are:

- **Edit** — reopens the chart editor.
- **Duplicate** — copies the chart, adds "(Copy)" to its title and places it directly below the original.
- **Delete** — removes the chart.
- **Up / down arrows** (shown when there are two or more charts) — move a chart one place. Double-click to send it to the top or bottom. The Explorer shows charts in this order.

## Related

- [Choosing a recipe](recipes.md)
- [Chart editor](chart-editor.md)
- [Filters & grouping](filters.md)
- [Expressions](expressions.md)
- [CSV data](csv-data.md)
