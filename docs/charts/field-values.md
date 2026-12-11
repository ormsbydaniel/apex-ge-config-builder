---
title: Field values
status: review
---
# Field values

The **Field Values** recipe builds a **Pie**, **Bar (vertical)** or **Bar (horizontal)** chart from numeric attributes of the clicked GeoJSON or FlatGeoBuf feature. There is no separate CSV; values come from the feature itself.

## When to use

- Features that carry several numeric breakdown fields (land-cover fractions, voting shares, sector mix).

## Configure

1. The layer needs a GeoJSON or FlatGeoBuf data source.
2. Choose **Field Values** on the recipe page and select **Next**.
3. In **Data Sources**, switch on each field to include. When the layer has several vector datasets, pick one from the dataset list first.
4. Choose Pie, Bar (vertical) or Bar (horizontal) in the type picker. Switching type keeps your fields and only saves the settings that apply.

Fields are saved as `sources[0].fields` with `type: "inline"`.

## Colours

Set a colour per field on the **Styling** tab. These are saved on the series (`marker.colors` for pies, a `marker.color` list for bars) and take priority. Without them, colours come from the layer's [categories](../layers/categories.md), matched by label or value.

## Pie options

Hole size, text shown on slices, sorting and slice borders are on the **Options** tab and saved on the first series. Small slices can be grouped into "Other" — see [Filters & grouping](filters.md).

## Preview

The preview reads up to 50 real features from the dataset. Use **Previous** and **Next** to step through them. These samples are never saved.

## Related

- [GeoJSON / FlatGeoBuf data sources](../data-sources/geojson-flatgeobuf.md)
- [Data Values (vector)](../layers/data-values-vector.md)
