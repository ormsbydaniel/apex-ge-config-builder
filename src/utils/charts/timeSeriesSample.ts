import { bandAliases, evaluateExpression, parseExpression } from './expression';
import type { ChartTrace } from '@/types/chart';

/** Most dates sampled for the editor preview, so long time series stay quick to load. */
export const MAX_PREVIEW_SAMPLES = 20;

/** Evenly spaced indices (always including first and last) when there are more items than `max`. */
export function pickSampleIndices(count: number, max = MAX_PREVIEW_SAMPLES): number[] {
  if (count <= max) return Array.from({ length: count }, (_, i) => i);
  if (max <= 1) return [0];
  const out = new Set<number>();
  for (let i = 0; i < max; i++) out.add(Math.round((i * (count - 1)) / (max - 1)));
  return [...out].sort((a, b) => a - b);
}

/** Run async tasks with a concurrency cap, keeping result order; failed tasks yield null. */
export async function runLimited<T>(tasks: (() => Promise<T>)[], limit: number, onDone?: (done: number) => void): Promise<(T | null)[]> {
  const results: (T | null)[] = new Array(tasks.length).fill(null);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      try { results[i] = await tasks[i](); } catch { results[i] = null; }
      onDone?.(++done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

/**
 * Values for one trace from per-date band samples: band traces read their `y` band reference,
 * expression traces evaluate against `N`/`band_N` (and exact names). Missing samples give null.
 */
export function timeSeriesTraceValues(trace: ChartTrace, samples: (number[] | null)[], bandNames: string[] = []): (number | null)[] {
  const bandCount = Math.max(0, ...samples.map(s => s?.length ?? 0));
  const aliases = bandAliases(bandCount, bandNames);
  const rowFor = (s: number[]) => Object.fromEntries(aliases.map(a => [a.alias, s[a.band - 1]]));
  if (typeof trace.expression === 'string' && trace.expression.trim()) {
    let ast;
    try { ast = parseExpression(trace.expression); } catch { return samples.map(() => null); }
    return samples.map(s => (s ? evaluateExpression(ast, rowFor(s)) : null));
  }
  const ref = trace.y == null ? 'band_1' : String(trace.y);
  const band = aliases.find(a => a.alias === ref)?.band;
  return samples.map(s => (s && band ? (Number.isFinite(s[band - 1]) ? s[band - 1] : null) : null));
}
