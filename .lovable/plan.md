# Paste band labels as text

## What changes
In the "Customize Band Labels" pop-up (Pixel Values band setup), "Paste from CSV" currently reads the clipboard silently, which browsers often block, and nothing visible happens. Instead it will switch the band list into a text box you can paste into.

```text
[Band Numbers] [Wavelengths] [Paste from CSV ✓]

+-------------------------------------------+
| Paste labels: one per line, or separated  |
| by commas or tabs                         |
|                                           |
| 443                                       |
| 490                                       |
| 560 ...                                   |
+-------------------------------------------+
 12 values found · file has 224 bands
 (shows a warning when the counts differ)

                    [Back to list] [Apply labels]
```

- Clicking "Paste from CSV" replaces the search box and band list with a large text box, focused and ready to paste. It starts filled with the current labels, one per line, so the box can also be used to edit them all at once.
- A line below counts the values found and compares that with the number of bands. If there are fewer values, only the first bands change. Extra values are ignored, with a warning.
- "Apply labels" writes the values into the list and returns to it. "Back to list" leaves the labels as they were.
- Save Labels and Cancel at the bottom behave as before. Saving while the text box is open applies what's in it first.

## Technical details
- File: `src/components/layers/components/BandLabelEditorDialog.tsx` only.
- New state `pasteMode` and `pasteText`, both reset in the existing `open` effect.
- Remove the `navigator.clipboard.readText` call. Reuse the split regex `/[\n\r,\t]+/` with trim and filter in a small pure helper that returns the parsed values.
- Render a `Textarea` (shadcn) with `font-mono text-xs` in place of the search and virtualised list while in paste mode.
- No schema or config changes.
