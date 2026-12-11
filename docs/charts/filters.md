---
title: Filters & grouping
status: review
---
# Filters & grouping

Bar and pie series can hide unwanted values, or gather small values into one combined bar or slice, such as "Other". Set these on the **Options** tab. Rules are saved on each series as `traces[].filter`.

## Rules

They run in this order:

1. **Exclude values** — drop items whose value equals one of the listed numbers (for example a no-data value such as `0` or `-9999`).
2. **Below threshold** — items below a fixed **value** or below a **percent** of the total (choose one).
3. **Keep top N** (`maxItems`) — keep the largest N items.

For rules 2 and 3 you can either drop the matching items or group them under a name (`groupAs`) with an optional colour. A group is only created when at least two items match. Groups always appear last, and never count towards **Keep top N**. When a pie has a group, slices are sorted by size with the group last.

Empty and non-numeric values are always dropped; pies also drop zero and negative values.

## Pixel charts

For Pixel Values and Pixel Time Series, rules can only drop values; grouping is not offered.

## Percent thresholds

Percent thresholds compare each item with the total of the remaining items. With bar charts containing negative values this total can be misleading, so prefer a fixed value there.

## JSON

```json
"traces": [
  {
    "type": "pie",
    "filter": {
      "exclude": { "values": [0] },
      "below": { "percent": 5, "groupAs": "Other", "color": "#bdbdbd" },
      "maxItems": { "count": 6, "groupAs": "Other" }
    }
  }
]
```
