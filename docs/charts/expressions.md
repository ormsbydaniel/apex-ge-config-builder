---
title: Expressions
status: review
---
# Expressions

An expression series calculates its values from other columns or bands, for example an index such as NDVI. Add one from the series list in **Data Sources**; it can then be styled like any other series.

## Syntax

- Standard arithmetic only: `+ - * /`, brackets and numbers.
- Every column or band name goes in square brackets, e.g. `[B08_mean]` or `[2025]`. Bare names are errors.
- A closing bracket inside a name is written `]]`.
- The editor flags unknown names and syntax errors as you type.

```text
([B08_mean] - [B04_mean]) / ([B08_mean] + [B04_mean])
```

## Per source

| Source | Names available | Saved as |
|---|---|---|
| CSV | Column names | `traces[].expression` |
| Pixel Values | `[value]` and `[band]` | `expression`, no `y` |
| Pixel Time Series | Bands, as `band_N` or their exact (case-sensitive) name | `expression`, no `y` |

Pixel Values offers one-click presets: **DN → reflectance** (`[value] / 10000`), **Percentage** (`[value] * 100`) and **× 1000** (`[value] * 1000`).

## Original series

When a chart has expressions, you can switch the original series off so only the calculated ones are plotted. Switched-off series are simply left out of the saved chart.
