import type { ChartTrace } from '@/types/chart';

/** Normalise a saved band reference (number or string) to the select value used in the editor. */
export function normaliseBandRef(y: unknown, fallback = 'band_1'): string {
  if (typeof y === 'number' && Number.isFinite(y)) return `band_${y}`;
  if (typeof y === 'string' && y.trim()) return /^\d+$/.test(y.trim()) ? `band_${y.trim()}` : y.trim();
  return fallback;
}

/** Give every band (non-expression) trace its own `y`, using `fallback` where none was saved. */
export function assignBandRefs(traces: ChartTrace[], fallback: string): ChartTrace[] {
  return traces.map(t => (typeof t.expression === 'string' ? t : { ...t, y: normaliseBandRef(t.y, fallback) }));
}

/** Append a band trace, choosing the first band not already plotted. */
export function addBandTrace(traces: ChartTrace[], bandCount: number): ChartTrace[] {
  const used = new Set(traces.filter(t => typeof t.expression !== 'string').map(t => normaliseBandRef(t.y)));
  let n = 1;
  while (n < Math.max(bandCount, 1) && used.has(`band_${n}`)) n++;
  return [...traces, { name: `Band ${n}`, type: 'scatter', mode: 'lines+markers', y: `band_${n}` }];
}
