import { ChartConfig } from '@/types/chart';

/** Deep-copies a chart so the copy shares no nested objects, and names it "<title> (Copy)". */
export function duplicateChartConfig(chart: ChartConfig, chartIndex: number): ChartConfig {
  const copy: ChartConfig = JSON.parse(JSON.stringify(chart));
  const base = chart.title?.trim() || `Chart ${chartIndex + 1}`;
  copy.title = `${base} (Copy)`;
  return copy;
}
