---
title: Chart editor
status: review
---
# Chart editor

After choosing a recipe, the chart editor opens with tabs along the top and a live preview on the right. The preview stays in place while you switch tabs, so you can see the effect of each change.

| Tab | Contains |
|---|---|
| **Chart Title** | Title and subtitle. |
| **Data Sources** | Where the data comes from: CSV URL or lookup field, bands, fields, columns to plot, and data-input settings such as **Sort rows by X**. |
| **Styling** | Colour, line, marker, fill and bar styling for each series; pie slice colours. |
| **Options** | Chart type options: [value filters and grouping](filters.md), bar ordering, data labels, and pie options (hole, text, sorting, slice borders). |
| **Axes** | Axis titles, types and ranges. Not shown for pie charts. |
| **Legend** | Legend visibility and position. |
| **Advanced** | Engine settings, such as Pixel Time Series sampling options. |

## Choosing series

- **CSV** — toggle each column under **Columns to plot**, with **All on / All off**. See [CSV data](csv-data.md).
- **Pixel Time Series** — toggle each band. See [Pixel time series](pixel-time-series.md).
- **Field Values** — toggle each detected field. See [Field values](field-values.md).
- **Expressions** — add a calculated series. See [Expressions](expressions.md).

## Styling series

The **Styling** tab lists every plotted series, including expressions, in one selector. Pick a series, then set:

- **Line** — colour, width, dash, shape (linear / spline / step), with or without markers.
- **Area** — fill to zero or to the previous series.
- **Bar (vertical)** / **Bar (horizontal)** — fill colour, border and opacity. The orientation is saved as `orientation: "v"` or `"h"`.

Series are saved in `charts[].traces[]`. Axis titles use Plotly's nested shape (`{ "text": "…" }`).

## Bar options

On the **Options** tab, bar charts can be sorted by largest value and can show data labels. Label text can be the value, value (%), category, or category + value, positioned inside, outside or automatically (saved as `textposition` and `texttemplate`). Category axis labels can be hidden when the data labels already name each bar.

## Related

- [Charts overview](overview.md)
- [Filters & grouping](filters.md)
