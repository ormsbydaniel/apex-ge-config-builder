# Plan: Guided chart recipe page (with placeholder diagrams)

## Goal
Turn the first page of Add/Edit Chart into a guided recipe picker. Clicking a recipe card now selects it and shows an explanation in the lower half of the dialog, instead of jumping straight to the editor. A **Next: Configure chart >** button then opens the editor. Each recipe gets a placeholder diagram for now; the real diagrams follow in a later step.

## Behaviour
- **Top half:** the four existing cards (CSV file(s), Pixel Values, Pixel Time Series, Field Values), with clear highlighting on the selected card.
- **Clicking a card** only selects it and updates the guidance panel. Double-clicking an available card goes straight to Next.
- **Pixel Time Series when the layer can't use it:** the card stays clickable but dimmed. Its guidance shows a warning ("This layer has only one dated COG. Add more dated COG datasets to use Pixel Time Series.") and Next is disabled.
- **Bottom half (guidance panel):** two columns.
  - Left: a placeholder diagram, the same size the real one will have, labelled with the recipe's flow (e.g. "Vector feature → Properties → Chart").
  - Right: **How it works**, **Where the data comes from** (for CSV: one CSV for the whole layer / a CSV link stored on each vector feature / a configured service), **What the layer needs**, **Chart types available**.
- **Footer:** Cancel and **Next: Configure chart >**.
- **Initial selection:** when editing, the saved recipe; for a new chart, CSV file(s), so the panel is never empty.
- Workflow charts are unchanged; they already skip this page.

## Technical details
- New `src/components/charts/recipes/chartRecipes.ts`: a typed list of recipe guidance (id, title, summary, how it works, data origins, requirements, chart types, placeholder flow steps). Text lives here so that the diagrams and wording stay in one place.
- New `src/components/charts/recipes/ChartRecipeGuide.tsx`: renders the panel. Diagrams go through a `RecipeDiagram` component with an `id` prop, so the later step only replaces how that component draws each diagram.
- `RecipeDiagramPlaceholder`: an inline SVG with a dashed frame, a box for each flow step, and arrows. It uses theme colours and `role="img"` with an aria-label.
- `ChartSourceForm.tsx` page 1: store the selection in `highlightedRecipe` state, separately from `sourceType`. Next calls the existing `pickSource(...)`, keeping the CSV direct/service mapping. Card logic and `canUseTimeSeries` are reused. No schema or saved-config changes.
- Tests (`ChartSourceForm.recipes.test.tsx`): clicking a card shows its guidance and does not advance; Next opens page 2 with that source type; when time series isn't available, Next is disabled and the warning is shown.
- Add an `AGENTS.md` rule: recipe guidance text and diagrams live in `src/components/charts/recipes/`.

## Later (not in this step)
- Replace the placeholders with real SVG diagram cards for each recipe, including the three CSV origin variants.
