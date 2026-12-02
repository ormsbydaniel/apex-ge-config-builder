import { ChartConfig } from '@/types/chart';
import { hexToRgba, extractHexColor } from '@/utils/colorPalettes';

export type ChartDisplayType = 'line' | 'area' | 'bar' | 'histogram' | 'pie' | 'donut';
export type ChartSourceKind = 'direct' | 'service' | 'pixelValues' | 'pixelTimeSeries' | 'fieldValues';

export interface ChartTypeRecipe {
  id: ChartDisplayType;
  label: string;
  description: string;
  /** Data sources this chart type can be built from. */
  sources: ChartSourceKind[];
  available: boolean;
}

export const SOURCE_BADGES: Record<ChartSourceKind, string> = {
  direct: 'CSV',
  service: 'Service',
  pixelValues: 'Pixel values',
  pixelTimeSeries: 'Time series',
  fieldValues: 'Field values',
};

const XY_SOURCES: ChartSourceKind[] = ['direct', 'service', 'pixelValues', 'pixelTimeSeries'];

/** Chart type cards shown on page 1 of the chart editor. New chart types are added here. */
export const CHART_TYPE_RECIPES: ChartTypeRecipe[] = [
  { id: 'line', label: 'Line', description: 'Trends and spectral signatures as connected lines.', sources: XY_SOURCES, available: true },
  { id: 'area', label: 'Area', description: 'Lines with the area beneath filled, for volumes over time.', sources: XY_SOURCES, available: true },
  { id: 'bar', label: 'Bar', description: 'Compare values across categories or bands.', sources: XY_SOURCES, available: true },
  { id: 'pie', label: 'Pie', description: 'Share of each field value for a clicked feature.', sources: ['fieldValues'], available: true },
  { id: 'histogram', label: 'Histogram', description: 'Distribution of values in bins.', sources: XY_SOURCES, available: false },
  { id: 'donut', label: 'Donut', description: 'A pie with a hollow centre.', sources: ['fieldValues'], available: false },
];

export function getChartRecipe(id: ChartDisplayType): ChartTypeRecipe | undefined {
  return CHART_TYPE_RECIPES.find((r) => r.id === id);
}

/** Pick the data source a chart type needs, keeping the current one when it fits. */
export function sourceForChartType(type: ChartDisplayType, current: ChartSourceKind): ChartSourceKind {
  const recipe = getChartRecipe(type);
  if (!recipe || recipe.sources.includes(current)) return current;
  return recipe.sources[0];
}

export function getDisplayType(config: ChartConfig): ChartDisplayType {
  if (config.chartType === 'pie' || config.pie) return 'pie';
  const firstTrace = config.traces?.[0];
  if (!firstTrace) return 'line';
  if (firstTrace.type === 'pie') return 'pie';
  if (firstTrace.type === 'bar') return 'bar';
  if (firstTrace.type === 'histogram') return 'histogram';
  if (firstTrace.fill && firstTrace.fill !== 'none') return 'area';
  return 'line';
}

export function convertChartType(config: ChartConfig, newType: ChartDisplayType): ChartConfig {
  const updatedConfig = { ...config };

  if (newType === 'pie' || newType === 'donut') {
    updatedConfig.chartType = 'pie';
    updatedConfig.pie = {
      labels: (typeof config.x === 'string' ? config.x : '') || '',
      values: config.traces?.[0]?.y || '',
      hole: newType === 'donut' ? 0.5 : 0,
      textinfo: 'percent',
    };
    return updatedConfig;
  }

  const wasPie = config.chartType === 'pie' || config.traces?.[0]?.type === 'pie';
  if (wasPie) {
    updatedConfig.chartType = 'xy';
    updatedConfig.x = config.pie?.labels || '';
    updatedConfig.traces = [{
      y: config.pie?.values || '',
      name: 'Series 1',
      type: 'scatter',
      mode: 'lines',
      line: { color: '#2563eb', width: 2 },
    }];
    delete updatedConfig.pie;
  }

  const traces = (updatedConfig.traces || []).map((trace) => {
    const updatedTrace = { ...trace };
    const lineColor = extractHexColor(trace.line?.color, '#2563eb');
    switch (newType) {
      case 'line':
        updatedTrace.type = 'scatter';
        updatedTrace.mode = 'lines';
        updatedTrace.fill = 'none';
        delete updatedTrace.fillcolor;
        break;
      case 'area':
        updatedTrace.type = 'scatter';
        updatedTrace.mode = 'lines';
        updatedTrace.fill = 'tozeroy';
        updatedTrace.fillcolor = hexToRgba(lineColor, 0.3);
        break;
      case 'bar':
      case 'histogram':
        updatedTrace.type = newType;
        delete updatedTrace.mode;
        delete updatedTrace.fill;
        delete updatedTrace.fillcolor;
        break;
    }
    return updatedTrace;
  });

  updatedConfig.traces = newType === 'histogram' && traces.length > 1 ? [traces[0]] : traces;
  if (newType === 'bar') {
    updatedConfig.layout = { ...updatedConfig.layout, barmode: 'group' };
  }
  return updatedConfig;
}
