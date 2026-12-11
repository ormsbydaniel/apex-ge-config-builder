# Tutorial 9

- [x] Add Tutorial 9 overview and placeholder pages; move 4-5 as 9-3.
- [x] Update tutorial navigation and labels.
- [x] Rebuild and verify the guide.
- [x] Draft home page objectives ("Understand" wording) and add hero screenshot.
- [x] Draft 9-2 Key concepts (CRS definition, default EPSG:3857, reprojection, supported list incl. UTM ranges, custom CRS).
- [x] Add a runtime source-to-display CRS diagram to 9-2 and rebuild the guide.
- [x] Draft 9-4 Defining a custom CRS (EPSG:27700 walkthrough) and rebuild the guide.
- [x] Review tutorial Markdown for nested-list and numbered-step indentation; rebuild the guide.
- [x] Correct remaining nested lists in 9-4 and 3-5; audit all tutorials and rebuild the guide.
- [x] Add the swipe-comparison hero image to the Tutorial 9 index page; rebuild the guide.


# Tutorial numbering

- [x] Correct interrupted numbered lists across tutorial Markdown pages.
- [x] Build the guide in strict mode and inspect the corrected rendered lists.

# Per-dataset visualisation settings

- [x] Phase 1: dataset selector with Previous/Next in the multi-band editor; "Same as first" / own settings; Apply, Reset to same as first, Copy to all; layer-card count.
- [x] Phase 2 (composites): compute stretch per dataset (batch) with progress and failure count.
- [ ] Phase 2 (indices): per-dataset index range — needs index-value histograms (not yet built).
- [ ] Shortcut from each dataset row to the editor scoped to that dataset.
- [ ] "Add same COG again" shortcut for same-scene swipe comparisons.
- [ ] Phase 3: same pattern for colormaps/gradient, categories and vector styling.

# Index palettes

- [x] Apply six index-specific absolute colour-stop defaults with Advanced generic overrides and per-COG labelled export.
- [x] Add editable index colour stops, meanings, and named-ramp recolouring under Customise settings.
- [ ] Display exported index stop meanings in the separately hosted Geospatial Explorer viewer bundle (requires viewer-side support).

# Computed composites

- [x] Add a Computed Composites tab and barren-soil RGB recipe matching the supplied openEO graph, using definition presets without per-channel histograms.
- [x] Preserve per-dataset scope, save/reopen and exported rendering; verify formulas and schema persistence with focused tests.

## STAC asset formats
- [x] Phase 1–2: name-keyed `assetFormats` map with detection and manual selection
- [x] Replace the duplicated asset-name controls with one discovery-first selector, manual entry, rescan, and format override
- [x] Add shared in-memory inspection access and refine the row badge to show the asset format
- [x] Phase 2B: enable multi-band COG styling for mapped STAC assets using in-memory sample URLs
- [x] Phase 2A: gate vector styling, field detection, statistics and field-value charts on effective format with in-memory sample URLs
- [ ] Later: CSV assets and remaining format-specific tools (constraints, validation) on effective format

## STAC item queries
- [x] Replace the coupled range calendar with independent start/end popover calendars with month/year selection, retaining presets, open endpoints and optional times.
- [x] Assess queryables-driven support and scope the first release to core URL parameters.
- [x] Add guided bbox, datetime, and limit controls with URL-only persistence.
- [x] Simplify the STAC form with side-by-side asset fields, inline result limit, and badge-based date/bbox dialogs.
- [x] Move query actions before assets, make result limit an add action/badge, and move manual entry beside Asset name.
- [x] Show only the STAC root in the editable URL field and display the complete formulated URL after filter badges.
- [x] Collection queryables for CQL2 property filters.

## Configuration donor sources
- [x] Align Import Layer Card with Load Configuration by offering test/development and tutorial configs.
- [x] Make the Examples and Tutorials pickers use the full available dialog height.

## STAC dataset metadata
- [x] Add an (i) metadata action to STAC rows with Collection, Item, and Asset tabs plus file inspection.
- [x] Fix the dialog resizing by opening it at a fixed size matching the COG metadata dialog's scrolled footprint.

## Tutorial proofreading
- [x] Review all tutorials and correct typos, spelling and grammar without changing instructions.
- [x] Rebuild the guide in strict mode.

## Tutorial icon shots
- [x] Create and review exercise-context screenshots, including the replacement Export and Base Layers images.
- [x] Add approved shots beside the relevant exercise steps in both screenshot locations.
- [x] Rebuild and verify the guide with contextual screenshots.

## Tutorial 10
- [x] Write the overview, prerequisites and vector-data key concepts.
- [x] Write simple, categorised and graduated styling exercises.
- [x] Capture and add Tutorial 10 screenshots from the prerequisite configuration.
- [x] Rebuild and verify the guide in strict mode.
- [x] Add the transmission-network hero image to the Tutorial 10 index page; rebuild the guide.

# Tutorial 12: STAC as a data source

- [x] Write index, 12-1 prerequisites, 12-2 key concepts (two STAC usage modes: discovery catalogue vs direct data source).
- [x] Write 12-3 Inspecting STAC data sources (config load is step 1) and 12-4 STAC in the preview.
- [x] Register pages in mkdocs.yml and nav-groups.js; strict rebuild.
- [ ] Add contextual screenshots in a later pass.
- [x] Warn in 12-4 that the first preview load can take up to a minute; rebuild the guide.
- [x] JSON Style Editor in Data Visualisation (standard + swipe layers, statistics excluded)

- [x] Basemap Gallery (xyzservices) in Base Layers section
- [ ] Geospatial Explorer Apps: AI prompt engine (Build with AI) — next step

# Chart editor modal

- [x] Phase 1: chart add/edit opens in a landscape modal over the layer list (settings left, preview right).
- [ ] Phase 2: chart type registry, ready for a new type (type not yet chosen).
- [x] Phase 3: algorithm chart editing with per-algorithm definition inspection and in-memory CSV samples (authenticated execution selection tracked below).

# Bar and column data labels

- [x] Add native Plotly label fields to the chart schema, types, cleanup and preview traces.
- [x] Put Sort by largest and data-label controls in a compact Bar options section on Axes.
- [x] Test label choices, positioning, type switching, schema persistence and preview output.
- [x] Hide duplicate category-axis labels for category-based data labels, with a manual override and orientation switching.

# Chart value filtering and grouping

- [x] Preserve the agreed per-trace filter contract in validation and CSV pie saves.
- [x] Add per-series exclude, threshold and maximum-item controls, with tabular-only grouping.
- [x] Match preview filtering, grouped tooltips, colours and bucket-last sorting across data sources.
- [x] Test the rule pipeline, saved settings and preview output; document the contract.

# Dynamic workflow charts
- [x] Save the approved plan and implement conservative per-algorithm definition inspection with in-memory samples.
- [x] Add workflow chart management and connect the existing chart dialog.
- [x] Verify schema/persistence and focused chart/workflow tests.
- [x] Previous run picker: signed-in user's runs of the algorithm, first CSV result used as an in-memory sample.
- [ ] Later: choose a run output by asset name when there are several; COG outputs feeding pixel charts.
- [ ] Algorithm chart documentation page (deferred with the other chart docs).
