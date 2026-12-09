import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import type { ChartConfig } from '@/types/chart';
import { addBandTrace, normaliseBandRef } from '@/utils/charts/timeSeriesTraces';

interface Props {
  config: ChartConfig;
  bandCount: number;
  /** Band names from the data entries; offered alongside band numbers. */
  bandNames?: string[];
  onConfigChange: (c: ChartConfig) => void;
}

/** One row per band series on a pixel time-series chart; formulas are added in Expressions. */
export function TimeSeriesBandList({ config, bandCount, bandNames = [], onConfigChange }: Props) {
  const traces = config.traces || [];
  const count = Math.max(bandCount, 1);
  const bandRows = traces.map((t, i) => ({ t, i })).filter(r => typeof r.t.expression !== 'string');
  const update = (i: number, patch: Partial<(typeof traces)[number]>) =>
    onConfigChange({ ...config, traces: traces.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const remove = (i: number) => onConfigChange({ ...config, traces: traces.filter((_, j) => j !== i) });

  const nameOf = (ref: string) => (/^band_\d+$/.test(ref) ? bandNames[Number(ref.slice(5)) - 1]?.trim() : undefined);
  const bandLabel = (ref: string) => nameOf(ref) || (ref.startsWith('band_') ? `Band ${ref.slice(5)}` : ref);
  const optionLabel = (ref: string) => {
    const n = nameOf(ref);
    return n ? `${n} (band ${ref.slice(5)})` : bandLabel(ref);
  };
  // Series still carrying an automatic name follow the band when it changes.
  const isDefaultName = (name: unknown, ref: string) =>
    !name || name === 'Value' || name === bandLabel(ref) || /^Band \d+$/.test(String(name));

  return (
    <div className="space-y-2">
      {bandRows.length === 0 && (
        <p className="text-xs text-muted-foreground">No band series — this chart only plots expressions.</p>
      )}
      {bandRows.map(({ t, i }) => {
        const value = normaliseBandRef(t.y);
        // A saved exact name maps onto its band so each band appears once, labelled with its name.
        const named = bandNames.indexOf(value);
        const selected = named >= 0 ? `band_${named + 1}` : value;
        const options = Array.from({ length: count }, (_, k) => `band_${k + 1}`);
        if (!options.includes(selected)) options.push(selected);
        return (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label="Series name"
              className="h-8 flex-1"
              value={t.name || ''}
              onChange={e => update(i, { name: e.target.value })}
            />
            <Select value={selected} onValueChange={v => update(i, { y: v, ...(isDefaultName(t.name, value) ? { name: bandLabel(v) } : {}) })}>
              <SelectTrigger aria-label="Band" className="h-8 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                {options.map(o => (
                  <SelectItem key={o} value={o}>{optionLabel(o)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button" variant="ghost" size="icon" className="h-8 w-8"
              aria-label="Remove series"
              disabled={traces.length <= 1}
              onClick={() => remove(i)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={() => onConfigChange({ ...config, traces: addBandTrace(traces, count, bandNames) })}>
        <Plus className="h-4 w-4 mr-1" /> Add band
      </Button>
      <p className="text-xs text-muted-foreground">
        Each series samples its own band from every dated dataset. Add formulas in the Expressions section.
      </p>
    </div>
  );
}
