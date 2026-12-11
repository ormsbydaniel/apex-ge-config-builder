---
title: Pixel time series
status: review
---
# Pixel time series

The **Pixel Time Series** recipe plots pixel values over time. When a user clicks the map, the Explorer reads the same pixel from every dated COG on the layer. Each COG may have one or more bands, and each band becomes its own series.

Contrast with [Pixel values](pixel-values.md), which plots all bands of a *single* COG at one moment.

## Prerequisites

The recipe is unavailable until the layer has **more than one COG dataset with timestamps** — see [Time series layers](../layers/time-series.md).

## Configure

1. Choose **Pixel Time Series** on the recipe page and select **Next**.
2. In **Data Sources**, switch on each band to plot. Bands are named from the COG's band names, else "Band N".
3. Optionally add [expressions](expressions.md), such as NDVI, from the bands.
4. Style each series on the **Styling** tab and set axis titles on **Axes**.

## Preview

The preview reads real pixel values at one map point from up to 20 evenly spaced dates. These samples are only used for the preview and are never saved.

## Advanced: sampling

The **Advanced** tab holds optional sampling settings, saved on the source. Leave a field empty to use the Explorer's default.

| Setting | Meaning |
|---|---|
| `nodata` | Value treated as no data. |
| `projection` | Coordinate Reference System of the COGs, when it cannot be read from the files. |
| `maxSamples` | Maximum number of dates sampled. |
| `maxUnknownReads` | Maximum reads of files without known dates. |
| `maxSampleBytes` | Maximum bytes read per sample (default 4 MB). |

## JSON

```json
"charts": [
  {
    "title": "Pixel time series",
    "traces": [
      { "name": "Red", "y": "band_1", "mode": "lines+markers" },
      { "name": "NIR", "y": "band_2", "mode": "lines+markers" },
      { "name": "NDVI", "expression": "([band_2] - [band_1]) / ([band_2] + [band_1])" }
    ],
    "sources": [{ "type": "pixelTimeSeries", "nodata": 0 }]
  }
]
```

Band series save `y` as `band_N` (or an exact band name); expression series save no `y`. The older `bandIndex` on the source is converted to a series `y` when a configuration is loaded. Dates come from the layer's datasets at runtime.

## Related

- [Time series layers](../layers/time-series.md)
- [Expressions](expressions.md)
