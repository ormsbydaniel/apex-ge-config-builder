import type { ChartConfig } from './chart';

/**
 * Data source item and related configuration type definitions
 */

export interface DataSourceItem {
  url?: string;
  format: string;
  zIndex: number;
  isBaseLayer?: boolean; // Keep for backward compatibility during import
  layers?: string;
  level?: number;
  type?: string;
  serviceId?: string;
  // Negotiated WMTS protocol version
  version?: string;
  // Additional fields for enhanced data sources
  normalize?: boolean;
  style?: any;
  images?: Array<{ url: string }>;
  // Position field for comparison layers (swipe, mirror, spotlight)
  position?: 'left' | 'right' | 'background' | 'spotlight';
  // Zoom level constraints
  minZoom?: number;
  maxZoom?: number;
  // Optional STAC collection asset names/keys
  assets?: string[];
  // Formats of STAC assets, keyed by asset name
  assetFormats?: Record<string, 'cog' | 'geojson' | 'flatgeobuf' | 'csv' | 'xyz'>;
  // Band labels extracted from STAC eo:bands metadata (drives RGB composite recipes)
  bandLabels?: string[];
  // User-set band names in band order; take precedence over bandLabels (CHARTS.md)
  bandNames?: string[];
  // Temporal support
  timestamps?: number[]; // Array of Unix timestamps
  useTimeParameter?: boolean; // Use TIME parameter from WMS/WMTS service
  // Custom URL parameters (WMS only) — appended to outgoing tile/map requests.
  // Values may be strings, numbers, or booleans in real-world configs.
  parameters?: Record<string, unknown>;
  // Opacity support (0-1 range)
  opacity?: number;
  // Layer blend mode applied by the viewer when compositing this dataset
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'difference' | 'exclusion';
  // RGB composite rendering flag
  convertToRGB?: boolean;
  computedComposite?: {
    recipe: 'barren-soil';
    /** Blue, Red, NIR, SWIR1 (original COG band numbers). */
    bands: [number, number, number, number];
    inputScale: 'dn' | 'reflectance';
    noData?: number;
  };
  // Spectral index settings (editor metadata; the rendered expression lives in `style`)
  spectralIndex?: {
    recipe: string;
    bandA: number;
    bandB: number;
    colormap: string;
    reverse?: boolean;
    min: number;
    max: number;
    visibleMin?: number;
    visibleMax?: number;
    paletteMode?: 'recipe' | 'custom';
    legendStops?: Array<{ value: number; color: string; label: string }>;
  };
  // Per-dataset visualisation: absent/'first' = same as first dataset, 'own' = own settings, 'batch' = per-dataset computed stretch
  styleSource?: 'first' | 'own' | 'batch';
  // Stretch rule used when styleSource is 'batch'
  batchStretch?: { method: string };
  // Allow arbitrary additional properties (e.g., env, styles, time, transparent)
  [key: string]: any;
}

// Simplified - data is always an array
export type DataField = DataSourceItem[];

// Type guard function (simplified)
export function isDataSourceItemArray(data: DataField): data is DataSourceItem[] {
  return Array.isArray(data);
}

// Updated Swipe configuration interface to support multiple base sources
export interface SwipeConfig {
  clippedSourceName: string;
  baseSourceNames: string[]; // Changed from baseSourceName to array
}

// Temporal configuration
export type TimeframeType = 'None' | 'Time' | 'Days' | 'Months' | 'Years';

export interface TemporalConfig {
  timeframe: TimeframeType;
  defaultTimestamp?: number; // Default timestamp when timeframe is not 'None'
}

// Constraint source configuration
export interface ConstraintSourceItem {
  url: string;
  format: 'cog'; // Only COG supported for constraints
  label: string; // Display name for the constraint
  type: 'continuous' | 'categorical' | 'combined'; // Constraint type
  interactive: boolean; // Whether user can control this constraint
  // For continuous constraints
  min?: number;
  max?: number;
  units?: string;
  // For categorical constraints (values only) or combined (named ranges with min/max)
  constrainTo?: Array<{ label: string; value: number }> | Array<{ label: string; min: number; max: number }>;
  // Band selection
  bandIndex?: number;
}

// Service details (Shape B — e.g. Terradue / Geohazards-TEP)
export interface ServiceDetails {
  endpoint?: string;
  namespace?: string;
  application?: string;
  [key: string]: any;
}

// NOTE: "Workflow" in code === "Algorithm" in the UI. Internal symbols and the
// persisted `workflows` config key are kept for backwards compatibility with
// existing config JSON. Rename UI labels only.
// Workflow configuration — mirrors the full source surface (all optional)
// plus serviceId / serviceProvider / serviceTitle / serviceDetails. Source-shape
// fields are accepted via the index signature so this stays in sync with the
// canonical SourceShape in configSchema.ts without manual duplication.
export interface WorkflowItem {
  charts?: ChartConfig[];
  serviceId?: string;
  serviceProvider?: string;
  serviceTitle?: string;
  serviceDetails?: ServiceDetails;
  // Full optional source surface (data, meta, layout, statistics, charts,
  // constraints, layer-type flags, timeframe, etc.) accepted via passthrough.
  [key: string]: any;
}
