---
title: Choosing a recipe
status: review
---
# Choosing a recipe

The first page of the **Add Chart** dialog shows four recipe cards. Selecting a card does not move on straight away: the lower half of the dialog explains the recipe with a diagram, the chart types it offers, how it works and what it needs. Select **Next** to continue to the [chart editor](chart-editor.md).

## CSV files

Plots columns from a CSV table. There are two ways to point at the CSV:

- **Option A: URL to CSV saved in layer config** — one CSV table plotted for the whole layer. Requires a URL to CSV, entered directly or chosen from a configured service.
- **Option B: URL to CSVs saved in field on each dataset feature** — each map feature plots its own chart. Requires a vector layer with an attribute field containing a URL to CSV; clicking a feature fetches and plots its CSV. See [Lookup URL](csv-data.md#lookup-url-one-csv-per-feature).

## Pixel Values

Reads every band of the clicked pixel from a multi-band COG and plots them as a curve, such as a spectral signature, with the band number or wavelength along the x-axis. See [Pixel values](pixel-values.md).

## Pixel Time Series

Reads the same pixel from each dated COG on the layer. Each COG may have one or more bands, and each band becomes its own series in the chart. Index expressions such as NDVI can be calculated on the fly and plotted. The recipe is unavailable, with a warning and **Next** disabled, until the layer has more than one dated COG. See [Pixel time series](pixel-time-series.md).

## Field Values

Builds a chart from numeric attributes of the clicked vector feature itself; no separate file is needed. See [Field values](field-values.md).
