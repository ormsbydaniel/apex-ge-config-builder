# Chart documentation update plan

The chart pages under Charts in the docs are short drafts (about 210 lines in total). They describe the older single-page editor and a five-source list. Most of the recent chart work is not covered yet. This plan brings the docs up to date without changing the app.

## What is missing today

- The guided recipe page (four recipe cards, info panel, diagrams, Next button)
- The tabbed editor: Chart Title, Data Sources, Styling, Options, Axes (bar charts only), Legend, Advanced
- Value filters, grouping and the "Other" bucket (exclude, below threshold, max items)
- Bar ordering, data labels and the Options vs Axes split
- Expressions (`[B08_mean]` syntax), spectral index presets, original-series toggles
- Pixel Time Series band toggle list, sampled preview, Sampling options in Advanced
- Field Values: field toggle list, pie / Bar (vertical) / Bar (horizontal), per-field colours, sampled preview with Previous/Next
- CSV: Lookup URL per feature, Sort rows by X, error bars, All on / All off
- Chart list actions: Duplicate, reorder arrows, type badges
- Algorithm (workflow) charts: default chart vs custom charts, Use default chart, estimated sample, real CSV sample (Previous run, Upload, URL, Paste)
- The disabled Histogram button and the stable modal height (one line each)

## Page changes

```text
Charts
  Overview            rewrite: recipe flow, chart types, list actions
  Choosing a recipe   NEW: the four recipes, Option A / B for CSV, diagrams
  Chart editor        rename from "Visual editor", one section per tab
  Filters & grouping  NEW: exclude / below / maxItems, Other bucket, sort rules
  Expressions         NEW: syntax, presets, errors, original-series toggles
  CSV data            extend: Lookup URL, sort rows, error bars, column toggles
  Pixel values        extend: bandNames, expressions, presets
  Pixel time series   extend: band list, sampling, Advanced tab
  Field values        extend: field list, bar types, colours, preview
Algorithms
  Algorithm charts    NEW: default vs custom, samples, previous runs
Reference
  Release history     add the chart items still marked in progress
```

1. Overview: replace the five-row source table with the four recipes, and link each recipe page. Add a short "Managing charts" section covering Edit, Duplicate, Delete, the reorder arrows (double-click sends a chart to the top or bottom) and the type badges.
2. Choosing a recipe: one section per recipe using the wording from the in-app panels, with a screenshot of each diagram.
3. Chart editor: one section per tab, noting the preview on the right stays put while tabs change, and that Axes appears only for bar and line charts.
4. Filters & grouping: what each rule does, the order they run in, how "Other" sorts last, and why percentage thresholds can mislead with negative bars. Note that pixel rules only drop values.
5. Expressions: bracketed names, escaping `]]`, the operators allowed, and how band references are saved.
6. Source pages: add the items listed above, each with a short JSON example matching CHARTS.md.
7. Algorithm charts: missing `charts` means the Explorer's default chart, the Builder never writes an empty list, removing the last custom chart restores the default, and samples (estimated, previous run, uploaded) are never saved. Mention older configs that still hold `charts: []`.
8. Screenshots: take new ones of the recipe page, each editor tab, the filter panel and the algorithm Charts section, using `scripts/add-screenshot.sh` and kebab-case names. Remove the old `chart-add-source-types.png` image.

## Technical details

- Register new pages in `mkdocs.yml` and `docs/javascripts/nav-groups.js` (AGENTS.md rule). Rename `visual-editor.md` to `chart-editor.md` and update every link to it (`rg "visual-editor"`).
- Use "Bar (vertical)" / "Bar (horizontal)" throughout (memory rule) and "Coordinate Reference System" rather than "projection".
- Take JSON examples from the tests and utilities (`traceFilter`, `expression.ts`, `errorBars.ts`, `timeSeriesSampling.ts`, `pieStyle.ts`, `workflowResults.ts`) so they match the saved shape.
- Change `status: draft` to `status: review` on the pages that are updated.
- Check: `mkdocs build --strict` for broken links and navigation.

## Out of scope

- Choosing a result by asset name and COG workflow outputs (still on the roadmap)
- Changes to the app itself
