import { ChartConfig } from '@/types/chart';
import { hexToRgba, extractHexColor } from '@/utils/colorPalettes';

export type ChartDisplayType = 'line' | 'area' | 'bar' | 'histogram' | 'pie' | 'donut';

export type ChartSourceCard = 'csv' | 'pixelValues' | 'pixelTimeSeries' | 'fieldValues';
export type CsvOrigin = 'direct' | 'service' | 'algorithmOutput';

export interface ChartStyleOption { id: ChartDisplayType; label: string; available: boolean }

export const CHART_STYLES: ChartStyleOption[] = [
  { id: 'line', label: 'Line', available: true },
  { id: 'area', label: 'Area', available: true },
  { id: 'bar', label: 'Bar', available: true },
  { id: 'pie', label: 'Pie', available: true },
  { id: 'histogram', label: 'Histogram', available: false },
  { id: 'donut', label: 'Donut', available: false },
];

export interface ChartSourceRecipe {
  id: ChartSourceCard;
  label: string;
  description: string;
  /** Chart styles offered on page 2 for this source. */
  styles: ChartDisplayType[];
  available: boolean;
}

export interface CsvOriginRecipe { id: CsvOrigin; label: string; description: string; available: boolean }

const XY_STYLES: ChartDisplayType[] = ['line', 'area', 'bar', 'histogram'];

/** Data source cards shown on page 1 of the chart editor. New sources are added here. */
export const CHART_SOURCE_RECIPES: ChartSourceRecipe[] = [
  { id: 'csv', label: 'CSV', description: 'A chart from a table of values in a CSV file.', styles: XY_STYLES, available: true },
  { id: 'pixelValues', label: 'Pixel values', description: 'Band values for a clicked pixel, such as a spectral signature.', styles: XY_STYLES, available: true },
  { id: 'pixelTimeSeries', label: 'Time series', description: 'One band of a clicked pixel over time across COG datasets.', styles: XY_STYLES, available: true },
  { id: 'fieldValues', label: 'Field values', description: 'Properties of a clicked vector feature.', styles: ['pie', 'donut'], available: true },
];

export const CSV_ORIGIN_RECIPES: CsvOriginRecipe[] = [
  { id: 'direct', label: 'Direct URL', description: 'Enter the URL of a CSV file.', available: true },
  { id: 'service', label: 'URL from service', description: 'Pick a CSV from a configured service.', available: true },
  { id: 'algorithmOutput', label: 'CSV algorithm output', description: 'Use a CSV produced by an algorithm.', available: false },
];

/** Editor source kinds; CSV splits into its origins. */
export type ChartSourceKind = Exclude<CsvOrigin, 'algorithmOutput'> | Exclude<ChartSourceCard, 'csv'>;

export function cardForSource(kind: ChartSourceKind): ChartSourceCard {
  return kind === 'direct' || kind === 'service' ? 'csv' : kind;
}

export function getSourceRecipe(kind: ChartSourceKind): ChartSourceRecipe | undefined {
  return CHART_SOURCE_RECIPES.find((r) => r.id === cardForSource(kind));
}

export function stylesForSource(kind: ChartSourceKind): ChartStyleOption[] {
  const allowed = getSourceRecipe(kind)?.styles ?? [];
  return CHART_STYLES.filter((s) => allowed.includes(s.id));
}

/** Source kind of a saved chart, so Edit opens on the right card. */
export function getSourceKind(config: ChartConfig): ChartSourceKind {
  const t = config.sources?.[0]?.type;
  if (t === 'pixelValues') return 'pixelValues';
  if (t === 'pixelTimeSeries') return 'pixelTimeSeries';
  if (t === 'inline') return 'fieldValues';
  return 'direct';
}

/** Label for the modal title, e.g. "CSV · Direct URL". */
export function sourceLabel(kind: ChartSourceKind): string {
  const card = getSourceRecipe(kind)?.label ?? '';
  const origin = CSV_ORIGIN_RECIPES.find((o) => o.id === kind);
  return origin ? `${card} · ${origin.label}` : card;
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
