/**
 * Chart type definitions for Plotly-based chart configurations
 * Note: Index signatures are added for Zod passthrough compatibility
 */

// Chart data source - can be external URL, field lookup, COG pixel values, or inline (vector fields)
export interface ChartSource {
  type?: 'externalURL' | 'lookupURL' | 'pixelValues' | 'pixelTimeSeries' | 'inline';
  url?: string;      // For externalURL type
  field?: string;    // For lookupURL type
  fields?: string[]; // For inline type — vector dataset properties to chart
  bandIndex?: number; // Deprecated (0-based); read on load and converted to trace `y`, never saved
  format?: 'csv' | 'json';
  label?: string;
  /** CSV/vector: sort rows by the X column before plotting */
  sortRows?: 'x';
  /** pixelTimeSeries sampling options; omitted when empty */
  nodata?: number;
  projection?: string;
  maxSamples?: number;
  maxUnknownReads?: number;
  maxSampleBytes?: number;
  [key: string]: unknown;
}

// Trace line styling
export interface TraceLine {
  color?: string;
  width?: number;
  dash?: string;
  shape?: string;
  [key: string]: unknown;
}

// Trace marker styling  
export interface TraceMarker {
  size?: number;
  color?: string | string[];
  symbol?: string;
  opacity?: number;
  line?: {
    color?: string;
    width?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

// Bar chart options
export interface TraceBar {
  orientation?: 'v' | 'h';
  width?: number;
  [key: string]: unknown;
}

// Histogram options
export interface TraceHistogram {
  nbinsx?: number;
  histnorm?: string;
  [key: string]: unknown;
}

// Plotly error_y (array/arrayminus are CSV column names in saved config)
export interface ErrorBarConfig {
  visible?: boolean;
  type?: 'data' | 'percent' | 'constant' | 'sqrt';
  symmetric?: boolean;
  array?: string | number[];
  arrayminus?: string | number[];
  value?: number;
  valueminus?: number;
  color?: string;
  thickness?: number;
  width?: number;
  [key: string]: unknown;
}

export interface TraceFilterGroup {
  groupAs?: string;
  color?: string;
}

export interface ChartTraceFilter {
  exclude?: { values: number | number[] };
  below?: TraceFilterGroup & ({ value: number; percent?: never } | { percent: number; value?: never });
  maxItems?: TraceFilterGroup & { count: number };
}

// Individual trace configuration
export interface ChartTrace {
  y?: string;  // Optional due to Zod passthrough behavior
  name?: string;
  type?: 'scatter' | 'bar' | 'histogram' | 'pie';
  mode?: 'lines' | 'markers' | 'lines+markers';
  fill?: 'none' | 'tozeroy' | 'tonexty';
  fillcolor?: string;
  line?: TraceLine;
  marker?: TraceMarker;
  bar?: TraceBar;
  histogram?: TraceHistogram;
  showlegend?: boolean;
  /** Arithmetic over CSV column names, computed per row instead of reading `y` */
  expression?: string;
  connectgaps?: boolean;
  /** Plotly-style error bars; `array`/`arrayminus` name CSV columns */
  error_y?: ErrorBarConfig;
  /** Native Plotly data-label placement and template (used by bar and pie traces). */
  textposition?: 'inside' | 'outside' | 'auto' | 'none';
  texttemplate?: string;
  filter?: ChartTraceFilter;
  [key: string]: unknown;
}

// Font styling
export interface ChartFont {
  size?: number;
  color?: string;
  family?: string;
  [key: string]: unknown;
}

// Axis title (Plotly v2 native shape: { text, font })
export interface ChartAxisTitle {
  text?: string;
  font?: ChartFont;
  [key: string]: unknown;
}

// Axis configuration
export interface ChartAxis {
  title?: ChartAxisTitle;
  tickfont?: ChartFont;
  tickformat?: string;
  ticksuffix?: string;
  tickprefix?: string;
  type?: 'date' | 'linear' | 'category' | '-';
  /** Plotly category order, e.g. 'total descending' for sort by largest. */
  categoryorder?: string;
  tickangle?: number;
  showgrid?: boolean;
  showticklabels?: boolean;
  range?: any[];  // Use any[] for flexibility with Zod passthrough
  [key: string]: unknown;
}

// Chart legend configuration
export interface ChartLegend {
  x?: number;
  y?: number;
  xanchor?: string;
  yanchor?: string;
  orientation?: 'h' | 'v';
  [key: string]: unknown;
}

// Chart layout options
export interface ChartLayout {
  height?: number;
  showlegend?: boolean;
  legend?: ChartLegend;
  barmode?: 'group' | 'stack' | 'overlay' | 'relative';
  bargap?: number;
  bargroupgap?: number;
  xaxis?: ChartAxis;
  yaxis?: ChartAxis;
  [key: string]: unknown;
}

// Pie chart specific config
export interface ChartPie {
  labels?: string;  // Optional due to Zod passthrough behavior
  values?: string;  // Optional due to Zod passthrough behavior
  hole?: number;
  textinfo?: string;
  textposition?: 'inside' | 'outside' | 'auto' | 'none';
  sort?: boolean;
  colors?: string[];
  marker?: TraceMarker;
  [key: string]: unknown;
}

// Main chart configuration interface
export interface ChartConfig {
  chartType?: 'xy' | 'pie';
  title?: string;
  subtitle?: string;
  x?: string | string[];  // String for field name, array for band labels (pixelValues)
  traces?: ChartTrace[];  // Optional for pie charts
  layout?: ChartLayout;
  pie?: ChartPie;
  sources?: ChartSource[];
  [key: string]: unknown;
}
