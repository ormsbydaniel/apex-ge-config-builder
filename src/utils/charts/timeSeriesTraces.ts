import type { ChartTrace } from '@/types/chart';
import { TRACE_COLORS, getNextColor } from '@/utils/colorPalettes';

/** Give a trace without a saved colour an explicit line and marker colour, so badges, editor and preview agree. */
export function withTraceColor(trace: ChartTrace, color: string): ChartTrace {
  if (trace.line?.color || trace.marker?.color) return trace;
  return { ...trace, line: { width: 2, ...trace.line, color }, marker: { size: 6, ...trace.marker, color } };
}

/** Normalise a saved band reference (number or string) to the select value used in the editor. */
export function normaliseBandRef(y: unknown, fallback = 'band_1'): string {
  if (typeof y === 'number' && Number.isFinite(y)) return `band_${y}`;
  if (typeof y === 'string' && y.trim()) return /^\d+$/.test(y.trim()) ? `band_${y.trim()}` : y.trim();
  return fallback;
}

/** Give every band (non-expression) trace its own `y`, using `fallback` where none was saved. */
export function assignBandRefs(traces: ChartTrace[], fallback: string): ChartTrace[] {
  return traces.map((t, i) => (typeof t.expression === 'string'
    ? t
    : withTraceColor({ ...t, y: normaliseBandRef(t.y, fallback) }, TRACE_COLORS[i % TRACE_COLORS.length])));
}

/** Append a band trace, choosing the first band not already plotted. */
export function addBandTrace(traces: ChartTrace[], bandCount: number, bandNames: string[] = []): ChartTrace[] {
  const used = new Set(traces.filter(t => typeof t.expression !== 'string').map(t => {
    const ref = normaliseBandRef(t.y);
    const idx = bandNames.indexOf(ref);
    return idx >= 0 ? `band_${idx + 1}` : ref;
  }));
  let n = 1;
  while (n < Math.max(bandCount, 1) && used.has(`band_${n}`)) n++;
  return [...traces, withTraceColor({ name: bandNames[n - 1]?.trim() || `Band ${n}`, type: 'scatter', mode: 'lines+markers', y: `band_${n}` }, getNextColor(traces))];
}
