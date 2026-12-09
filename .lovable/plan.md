# Tidy the pie styling layout (Field Values charts)

## What changes
1. Remove the "Pie styling" and "Slice colours" headings.
2. Replace the two notes with one sentence above the badges, for example:
   - "Colours come from the layer categories — click a slice to change it."
   - "Custom colours — click a slice to change it." (when any slice is overridden)
   - "No layer categories match these fields, so default colours are used — click a slice to change it."
   The **Reset all** button stays on the same line, at the right, when any slice is custom.
3. Slice badges follow straight after the sentence, unchanged in behaviour (click to pick a colour, per-badge reset).
4. A new sub-heading **Chart options**, then one compact row per setting: label on the left, control on the right, same line:
   - Donut hole — slider (with % value)
   - Slice text — small dropdown
   - Label position — small dropdown (the "Inside avoids…" hint becomes a tooltip on the label)
   - Sort largest first — switch
   - Border colour — colour swatch + short hex input
   - Border width — narrow number input

```text
Colours come from the layer categories — click a slice to change it.   [Reset all]
[● Tree cover] [● Shrubland] [● Grassland] ...

Chart options
Donut hole        [=====o------] 40%
Slice text        [Percent      v]
Label position    [Auto         v]
Sort largest first            [on]
Border colour     [■] [#ffffff]
Border width      [ 1 ]
```

## Technical details
- Only `src/components/charts/PieStyleEditor.tsx` changes; saved trace fields and the preview are untouched.
- Rows use a shared `flex items-center justify-between gap-3` layout with `text-xs` labels, `h-8` controls and fixed control widths (~10rem).
- Existing pie tests should keep passing; update any that look for the removed headings.
