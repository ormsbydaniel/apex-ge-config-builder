import type { ChartConfig } from '@/types/chart';

/** The Explorer supplies the first CSV URL at execution time. Sample inputs never enter this payload. */
export function saveWorkflowChart(chart: ChartConfig): ChartConfig {
  const first = chart.sources?.[0] ?? {};
  const { url: _url, field: _field, ...settings } = first;
  return {
    ...chart,
    x: chart.x || 'date',
    sources: [{ ...settings, type: 'externalURL', format: 'csv' }, ...(chart.sources?.slice(1) ?? [])],
  };
}
