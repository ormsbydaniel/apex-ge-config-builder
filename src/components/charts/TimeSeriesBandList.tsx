import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { ChartConfig, ChartTrace } from '@/types/chart';
import { bandDisplayName, bandNumberOf, toggleBandTrace } from '@/utils/charts/timeSeriesTraces';

interface Props {
  config: ChartConfig;
  bandCount: number;
  /** Band names from the data entries; override "Band N". */
  bandNames?: string[];
  onConfigChange: (c: ChartConfig) => void;
}

/** Toggle list of every band, like CSV "Columns to plot"; labels are overridden in Styling. */
export function TimeSeriesBandList({ config, bandCount, bandNames = [], onConfigChange }: Props) {
  const traces = config.traces || [];
  const count = Math.max(bandCount, 1);
  const remembered = useRef<Record<number, ChartTrace>>({});
  const traceFor = (n: number) =>
    traces.find(t => typeof t.expression !== 'string' && bandNumberOf(t.y, bandNames) === n);

  const toggle = (n: number, on: boolean) => {
    if (!on) {
      const t = traceFor(n);
      if (t) remembered.current[n] = t;
    }
    onConfigChange({ ...config, traces: toggleBandTrace(traces, n, on, bandNames, on ? remembered.current[n] : undefined) });
  };

  const setAll = (on: boolean) => {
    let next = traces;
    for (let n = 1; n <= count; n++) {
      if (!on) { const t = traceFor(n); if (t) remembered.current[n] = t; }
      next = toggleBandTrace(next, n, on, bandNames, on ? remembered.current[n] : undefined);
    }
    onConfigChange({ ...config, traces: next });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium">Bands to plot</p>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setAll(true)}>All on</Button>
          <span className="text-xs text-muted-foreground">|</span>
          <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setAll(false)}>All off</Button>
        </div>
      </div>
      <div className="rounded-md border divide-y max-h-64 overflow-y-auto">
        {Array.from({ length: count }, (_, k) => k + 1).map(n => {
          const t = traceFor(n);
          const color = t?.line?.color || t?.marker?.color;
          return (
            <label key={n} className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm cursor-pointer">
              <span className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0 border" style={{ background: (Array.isArray(color) ? color[0] : color) || 'transparent' }} />
                <span className="truncate">{bandDisplayName(n, bandNames)}</span>
              </span>
              <Switch aria-label={`Plot ${bandDisplayName(n, bandNames)}`} checked={!!t} onCheckedChange={v => toggle(n, v)} />
            </label>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Each band is sampled from every dated dataset. Rename series under Styling → Label; add formulas in Expressions.
      </p>
    </div>
  );
}
