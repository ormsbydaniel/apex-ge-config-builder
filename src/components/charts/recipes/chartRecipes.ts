/** Guidance shown on the chart recipe page. Text and diagram flows live here so they stay in one place. */
export type ChartRecipeId = 'csv' | 'pixelValues' | 'pixelTimeSeries' | 'fieldValues';

export interface ChartRecipe {
  id: ChartRecipeId;
  title: string;
  summary: string;
  howItWorks: string;
  dataOrigins: { label: string; detail: string }[];
  /** Omitted when every requirement is already stated inside the data source options. */
  requirements?: string;
  chartTypes: string[];
  /** Steps drawn by the placeholder diagram, in order. */
  flow: string[];
}

export const CHART_RECIPES: ChartRecipe[] = [
  {
    id: 'csv',
    title: 'CSV file(s)',
    summary: 'A CSV by URL or from a configured service',
    howItWorks: 'The viewer reads a tabular CSV file with a header row. Dates and numbers are detected automatically, and you select which columns to plot, with optional expressions, error bars, or value filtering.',
    dataOrigins: [
      { label: 'Option A: URL to CSV saved in layer config', detail: 'One CSV table plotted for the whole layer. Requires a URL to CSV (entered directly or chosen from a configured service).' },
      { label: 'Option B: URL to CSVs saved in field on each dataset feature', detail: 'Each map feature plots its own chart. Requires a vector layer with an attribute field containing a URL to CSV; clicking a feature fetches and plots its CSV.' },
    ],
    chartTypes: ['Line', 'Area', 'Bar (vertical)', 'Bar (horizontal)'],
    flow: ['Layer or feature', 'CSV table', 'Chart'],
  },
  {
    id: 'pixelValues',
    title: 'Pixel Values',
    summary: 'Spectral signature from COG bands',
    howItWorks: 'Clicking the map reads the value of every band at that pixel and plots them as a curve, with the band number or wavelength along the x-axis, such as a spectral signature.',
    dataOrigins: [{ label: 'The layer’s COG', detail: 'Values are read directly from the bands of the clicked pixel.' }],
    requirements: 'A multi-band Cloud Optimized GeoTIFF (COG) on this layer.',
    chartTypes: ['Line', 'Area', 'Bar (vertical)', 'Bar (horizontal)'],
    flow: ['Map click', 'COG bands', 'Spectral curve'],
  },
  {
    id: 'pixelTimeSeries',
    title: 'Pixel Time Series',
    summary: 'One band over time from a COG time series',
    howItWorks: 'Clicking the map reads the same pixel from each dated COG on the layer and plots the values over time. Each COG may have one or more bands, and each band becomes its own series in the chart. Index expressions such as NDVI can be calculated on the fly and plotted.',
    dataOrigins: [{ label: 'The layer’s dated COGs', detail: 'One value per date, read from each COG in the series.' }],
    requirements: 'More than one COG dataset with timestamps on this layer.',
    chartTypes: ['Line', 'Area', 'Bar (vertical)', 'Bar (horizontal)'],
    flow: ['Map click', 'Dated COGs', 'Time series'],
  },
  {
    id: 'fieldValues',
    title: 'Field Values',
    summary: 'Charts from vector data fields',
    howItWorks: 'The data is already on each vector feature. Clicking a feature charts the values of the fields you choose, for example land cover shares.',
    dataOrigins: [{ label: 'The feature’s own fields', detail: 'No extra file is needed; values come from the clicked feature’s properties.' }],
    requirements: 'A vector dataset (GeoJSON or FlatGeobuf) on this layer with numeric fields.',
    chartTypes: ['Pie', 'Bar (vertical)', 'Bar (horizontal)'],
    flow: ['Vector feature', 'Properties', 'Chart'],
  },
];

export const TIME_SERIES_UNAVAILABLE =
  'This layer has only one dated COG. Add more dated COG datasets to use Pixel Time Series.';

export const getChartRecipe = (id: ChartRecipeId) => CHART_RECIPES.find((r) => r.id === id)!;
