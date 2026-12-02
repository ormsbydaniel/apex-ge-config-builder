# Chart editor: two-page modal with chart type cards

## Goal
Make the chart pop-up work like Multi-band visualisation and Vector styling: page 1 shows chart type cards, and page 2 is the full chart editor with a "← Back to chart types" link.

## Behaviour
```text
Add chart ──► Page 1: chart type cards ──pick──► Page 2: chart editor
                        ▲                               │
                        └──── ← Back to chart types ────┘
Edit chart ───────────────────────────────────────► Page 2 (opens directly)
```

**Page 1: chart type cards**
- One card each for Line, Area, Bar and Pie, with an icon, a one-line description and badges for the data sources it works with (for example, "CSV / service", "Pixel values", "Time series" or "Field values").
- Histogram and Donut appear as greyed-out "Coming soon" cards, so the new chart type planned for Phase 2 has a place to go.
- Clicking a card opens page 2 with that type set up.
- Choosing Pie also selects the Field values data source, because Pie only works with that source today.

**Page 2: chart editor**
- The current editor keeps everything it has now: data source, settings on the left, live preview on the right, and Cancel / Add or Update Chart pinned at the bottom.
- The header shows the chosen type, for example "Add chart · Line", with "← Back to chart types" above it.
- The small chart type toggle row inside the editor is removed, because page 1 now does that job.
- Going back and picking another type keeps the data source, titles and series wherever they still apply, using the same conversion that the toggle uses today.
- Editing an existing chart opens straight on page 2 with its current type. The back link still lets the user change the type.

**Closing**
- Escape and the close button ask for confirmation, as they do now. On page 1 of a new chart nothing has been entered yet, so the pop-up closes without asking.

## Technical details
- `ChartEditorModal.tsx`: add a `page: 'types' | 'editor'` state, set when `open` changes inside a `useEffect` (`editor` when editing, `types` otherwise). This follows the project's dialog-state rule. The modal also renders the back link and the type in the title.
- New `src/components/charts/ChartTypeGallery.tsx`, modelled on `CompositeGallery.tsx`, with card data in `src/utils/charts/chartTypeRecipes.ts` (id, label, icon, description, compatible sources, available flag). Phase 2 will add its new type there.
- Move `getDisplayType` and `convertChartType` out of `ChartTypeSelector.tsx` into that utility, so the gallery and the editor share them. Deprecate `ChartTypeSelector.tsx` to `src/utils/deprecated/` and remove it from `ChartSourceForm.tsx`.
- `ChartSourceForm` gets an optional `initialChartType` prop. It applies `convertChartType` to its config on mount, and for Pie it starts with `sourceType = 'fieldValues'`. Switching type from page 2 keeps the form mounted and applies the conversion to the current config, so nothing already entered is lost.
- Algorithm charts (Phase 3) will use the same modal and pages without further changes.
- Add a small test for the card-to-config rules: Pie selects Field values, and switching between Line, Area and Bar keeps the series. Record the two-page modal rule in AGENTS.md.
