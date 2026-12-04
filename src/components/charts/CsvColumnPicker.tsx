import React, { useRef } from 'react';
import { ChartConfig, ChartTrace } from '@/types/chart';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getNextColor } from '@/utils/colorPalettes';

interface CsvColumnPickerProps {
  config: ChartConfig;
  columns: string[];
  numericColumns?: string[];
  onConfigChange: (config: ChartConfig) => void;
}

/**
 * Data-only column chooser: one X column plus a toggle per column to plot it.
 * Styling of the plotted columns happens elsewhere (Styling tab).
 */
export function CsvColumnPicker({ config, columns, numericColumns = [], onConfigChange }: CsvColumnPickerProps) {
  const traces = config.traces || [];
  // Remember styling of columns switched off, so switching back on restores it.
  const removedRef = useRef<Record<string, ChartTrace>>({});
  const numeric = new Set(numericColumns);
  const cols = columns.filter(c => c !== '');

  const setX = (column: string) => {
    onConfigChange({
      ...config,
      x: column,
      traces: traces.filter(t => t.y !== column),
    });
  };

  const toggle = (column: string, on: boolean) => {
    if (on) {
      const template = traces[0];
      const trace: ChartTrace = removedRef.current[column] ?? {
        y: column,
        name: column,
        type: template?.type ?? 'scatter',
        mode: template?.mode ?? 'lines',
        ...(template?.fill ? { fill: template.fill } : {}),
        line: { color: getNextColor(traces), width: 2 },
        showlegend: true,
      };
      onConfigChange({ ...config, traces: [...traces, trace] });
    } else {
      const existing = traces.find(t => t.y === column);
      if (existing) removedRef.current[column] = existing;
      onConfigChange({ ...config, traces: traces.filter(t => t.y !== column) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>X-axis column</Label>
        <Select value={typeof config.x === 'string' ? config.x : ''} onValueChange={setX}>
          <SelectTrigger className="h-8 font-mono text-xs"><SelectValue placeholder="Choose a column" /></SelectTrigger>
          <SelectContent>
            {cols.map(c => <SelectItem key={c} value={c} className="font-mono text-xs">{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Columns to plot</Label>
        <div className="border rounded-md divide-y max-h-[360px] overflow-y-auto">
          {cols.filter(c => c !== config.x).map(c => {
            const on = traces.some(t => t.y === c);
            return (
              <label key={c} className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs cursor-pointer hover:bg-muted/50">
                <span className="font-mono truncate">{c}</span>
                <span className="flex items-center gap-2 shrink-0">
                  {!numeric.has(c) && numericColumns.length > 0 && (
                    <span className="text-xs text-muted-foreground">not numeric</span>
                  )}
                  <Switch checked={on} onCheckedChange={(v) => toggle(c, v)} aria-label={`Plot ${c}`} className="scale-75 origin-right" />
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          {traces.filter(t => t.y).length} column{traces.filter(t => t.y).length !== 1 ? 's' : ''} plotted. Set colours and line styles in the Styling tab.
        </p>
      </div>
    </div>
  );
}
