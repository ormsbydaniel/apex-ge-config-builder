/**
 * Plotly-style `error_y` on chart traces. Saved JSON names CSV columns in
 * `array` / `arrayminus`; this module resolves them into Plotly's numeric arrays.
 */
import type { ChartTrace, ErrorBarConfig } from '@/types/chart';
import { errorYValues } from './csvRows';

export const ERROR_BAR_DEFAULTS = { thickness: 2, width: 4 } as const;

/** True when the trace has error bars that should draw. */
export function hasErrorBars(trace: ChartTrace): boolean {
  const e = trace.error_y;
  return !!e && e.visible !== false && typeof e.array === 'string' && e.array !== '';
}

/** Returns the trace with `error_y` merged in, or removed when `patch` is null. */
export function setErrorBars(trace: ChartTrace, patch: Partial<ErrorBarConfig> | null): ChartTrace {
  const { error_y, ...rest } = trace;
  if (patch === null) return rest;
  const next: ErrorBarConfig = { type: 'data', visible: true, ...error_y, ...patch };
  if (next.symmetric !== false) delete next.arrayminus;
  return { ...rest, error_y: next };
}

/** Plotly error-bar object for the given CSV rows, or undefined when nothing to draw. */
export function toPlotlyErrorBar(trace: ChartTrace, rows: Record<string, unknown>[]): Record<string, unknown> | undefined {
  if (!hasErrorBars(trace)) return undefined;
  const e = trace.error_y!;
  const out: Record<string, unknown> = {
    type: 'data',
    visible: true,
    symmetric: e.symmetric !== false,
    array: errorYValues(rows, e.array as string),
    thickness: e.thickness ?? ERROR_BAR_DEFAULTS.thickness,
    width: e.width ?? ERROR_BAR_DEFAULTS.width,
  };
  if (e.symmetric === false && typeof e.arrayminus === 'string' && e.arrayminus) {
    out.arrayminus = errorYValues(rows, e.arrayminus);
  }
  if (e.color) out.color = e.color;
  return out;
}
