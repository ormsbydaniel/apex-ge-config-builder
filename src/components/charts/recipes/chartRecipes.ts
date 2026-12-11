/** Guidance shown on the chart recipe page. Text and diagram flows live here so they stay in one place. */
export type ChartRecipeId = 'csv' | 'pixelValues' | 'pixelTimeSeries' | 'fieldValues';

export interface ChartRecipe {
  id: ChartRecipeId;
  title: string;
  summary: string;
  howItWorks: string;
  dataOrigins: { label: string; detail: string }[];
  requirements: string;
  chartTypes: string[];
  /** Steps drawn by the placeholder diagram, in order. */
  flow: string[];
}

export const CHART_RECIPES: ChartRecipe[] = [
  {
    id: 'csv',
    title: 'CSV file(s)',
    summary: 'A CSV by URL or from a configured service',
    howItWorks: 'The viewer reads a CSV table with a header row. Dates and numbers are detected, and you choose which columns to plot, optionally with error bars or expressions.',
    dataOrigins: [
      { label: 'One CSV for the whole layer', detail: 'A single CSV address, shown whenever the layer is charted.' },
      { label: 'A CSV link on each vector feature', detail: 'Each feature stores its own CSV address in a field; clicking a feature loads its CSV.' },
      { label: 'A configured service', detail: 'Pick a CSV file from one of the services set up in this configuration.' },
    ],
    requirements: 'A reachable CSV address, or a vector layer with a field holding CSV addresses.',
    chartTypes: ['Line', 'Scatter', 'Area', 'Bar', 'Column', 'Pie'],
    flow: ['Layer or feature', 'CSV table', 'Chart'],
  },
  {
    id: 'pixelValues',
    title: 'Pixel Values',
    summary: 'Spectral signature from COG bands',
    howItWorks: 'Clicking the map reads the value of every band at that pixel and plots them as a curve, such as a spectral signature.',
    dataOrigins: [{ label: 'The layer’s COG', detail: 'Values are read directly from the bands of the clicked pixel.' }],
    requirements: 'A multi-band Cloud Optimized GeoTIFF (COG) on this layer.',
    chartTypes: ['Line', 'Scatter', 'Bar'],
    flow: ['Map click', 'COG bands', 'Spectral curve'],
  },
  {
    id: 'pixelTimeSeries',
    title: 'Pixel Time Series',
    summary: 'One band over time from a COG time series',
    howItWorks: 'Clicking the map reads the same pixel from each dated COG on the layer and plots the values over time. Bands or index expressions such as NDVI can be plotted.',
    dataOrigins: [{ label: 'The layer’s dated COGs', detail: 'One value per date, read from each COG in the series.' }],
    requirements: 'More than one COG dataset with timestamps on this layer.',
    chartTypes: ['Line', 'Scatter', 'Area', 'Bar'],
    flow: ['Map click', 'Dated COGs', 'Time series'],
  },
  {
    id: 'fieldValues',
    title: 'Field Values',
    summary: 'Charts from vector data fields',
    howItWorks: 'The data is already on each vector feature. Clicking a feature charts the values of the fields you choose, for example land cover shares.',
    dataOrigins: [{ label: 'The feature’s own fields', detail: 'No extra file is needed; values come from the clicked feature’s properties.' }],
    requirements: 'A vector dataset (GeoJSON or FlatGeobuf) on this layer with numeric fields.',
    chartTypes: ['Pie', 'Bar', 'Horizontal bar'],
    flow: ['Vector feature', 'Properties', 'Chart'],
  },
];

export const TIME_SERIES_UNAVAILABLE =
  'This layer has only one dated COG. Add more dated COG datasets to use Pixel Time Series.';

export const getChartRecipe = (id: ChartRecipeId) => CHART_RECIPES.find((r) => r.id === id)!;
