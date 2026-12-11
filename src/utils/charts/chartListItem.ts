import type { ChartConfig } from '@/types/chart';

/** Returns a copy of the chart list with one chart moved; out-of-range moves return the list unchanged. */
export function moveChartInList<T>(charts: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= charts.length || to >= charts.length) return charts;
  const next = [...charts];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Display name of a saved chart's type, using the chart picker's wording. */
export function chartTypeLabel(chart: ChartConfig): string {
  const trace = chart.traces?.[0] as any;
  if (chart.chartType === 'pie' || trace?.type === 'pie') return 'Pie';
  if (trace?.type === 'bar') return trace.orientation === 'h' || trace.bar?.orientation === 'h' ? 'Bar (horizontal)' : 'Bar (vertical)';
  if (trace?.type === 'histogram') return 'Histogram';
  if (trace?.fill && trace.fill !== 'none') return 'Area';
  return 'Line';
}
