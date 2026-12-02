- LocationPickerMap.tsx: old wizard mini-map, replaced by StartLocationControls.
- `ChartEditorDialog.tsx` — unused standalone chart dialog, superseded by `src/components/charts/ChartEditorModal.tsx` wrapping `ChartSourceForm`.

## ChartTypeSelector.tsx
Icon toggle for switching chart type inside the chart editor. Replaced by the chart type cards on page 1 of `ChartEditorModal` (`ChartTypeGallery`), with conversion logic in `src/utils/charts/chartTypeRecipes.ts`.
