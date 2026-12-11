---
title: CSV data
status: review
---
# CSV data

CSV charts read a table from a URL. The editor fetches the file once to detect its columns and fill the preview.

## Lookup URL: one CSV per feature

With **Option B** on the recipe page, choose the vector attribute field that holds each feature's CSV URL. The editor uses one sample feature's URL to detect columns and draw the preview, but only the field is saved:

```json
"sources": [{ "type": "lookupURL", "field": "csv_url" }]
```

The sample URL is never saved, so the Explorer always reads the URL from the clicked feature.

## Columns to plot

Every column found in the CSV is listed with a switch; **All on / All off** toggle them together. Choose the X column, and style each plotted column on the **Styling** tab.

## Sort rows by X

In **Data Sources**, **Sort rows by X** sorts the rows by the X column before plotting (saved as `sortRows: "x"` on the source). Useful when the CSV is not in date order.

## Error bars

On the **Styling** tab a series can show error bars taken from other CSV columns, symmetric or with separate plus and minus columns:

```json
{ "y": "mean", "error_y": { "type": "data", "array": "std", "visible": true } }
```

Add `"symmetric": false` and `"arrayminus": "<column>"` for different lower values.

## Date detection

A column is treated as dates when its values parse cleanly as ISO 8601 or `YYYY-MM-DD`. Mixed columns fall back to category.

## Numeric parsing

- Empty cells become gaps, not zeros.
- Thousands separators (`1,234.5`) are normalised before parsing.
- Only fully numeric columns are offered as series.

## Header handling

The first row is always the header. Header names are used as default series names and axis titles.

## Related

- [Chart editor](chart-editor.md)
- [Expressions](expressions.md)
