import React, { useEffect, useId, useState } from 'react';
import type { ChartConfig, ChartTraceFilter, TraceFilterGroup } from '@/types/chart';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TraceStyleSelector } from '@/components/charts/TraceStyleSelector';
import { DEFAULT_GROUP_COLOR, setChartTraceFilter } from '@/utils/charts/traceFilter';

interface Props { config: ChartConfig; onChange: (config: ChartConfig) => void }

/** Per-trace rules shared by tabular and sampled charts; pixel charts only drop items. */
export function TraceFilterEditor({ config, onChange }: Props) {
  const id = useId();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const traces = config.traces || [];
  const index = selectedIndex < Math.max(traces.length, 1) ? selectedIndex : 0;
  const filter = traces[index]?.filter || {};
  const pixel = ['pixelValues', 'pixelTimeSeries'].includes(config.sources?.[0]?.type || '');
  const excluded = filter.exclude?.values;
  const excludedText = (Array.isArray(excluded) ? excluded : excluded === undefined ? [] : [excluded]).join(', ');
  const [excludeText, setExcludeText] = useState(excludedText);
  useEffect(() => setExcludeText(excludedText), [excludedText, index]);
  const update = (patch: Partial<ChartTraceFilter>) => {
    const next = { ...filter, ...patch };
    for (const key of ['exclude', 'below', 'maxItems'] as const) if (!next[key]) delete next[key];
    onChange(setChartTraceFilter(config, index, next));
  };
  const row = 'flex items-center justify-between gap-3';
  const groupControls = (key: 'below' | 'maxItems', rule: TraceFilterGroup) => !pixel && (
    <div className="space-y-2">
      <div className={row}>
        <Label htmlFor={`${id}-${key}-group`} className="text-xs">Group removed categories</Label>
        <Switch id={`${id}-${key}-group`} checked={!!rule.groupAs} onCheckedChange={on => {
          const otherLabel = filter[key === 'below' ? 'maxItems' : 'below']?.groupAs;
          const defaultLabel = otherLabel === 'Other' ? (key === 'below' ? 'Minor' : 'Overflow') : 'Other';
          const next = { ...filter[key], groupAs: on ? defaultLabel : undefined, color: on ? rule.color : undefined };
          update({ [key]: next });
        }} />
      </div>
      {rule.groupAs && <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="space-y-1">
          <Label htmlFor={`${id}-${key}-label`} className="text-xs">Group label</Label>
          <Input id={`${id}-${key}-label`} className="h-8 text-xs" value={rule.groupAs}
            onChange={e => update({ [key]: { ...filter[key], groupAs: e.target.value.trim() ? e.target.value : 'Other' } })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-${key}-color`} className="text-xs">Group colour</Label>
          <Input id={`${id}-${key}-color`} type="color" className="h-8 w-12 p-1" value={rule.color || DEFAULT_GROUP_COLOR}
            onChange={e => update({ [key]: { ...filter[key], color: e.target.value } })} />
        </div>
      </div>}
    </div>
  );

  return <section className="space-y-3 border-t pt-3" aria-label="Value filtering">
    <h4 className="text-sm font-medium">Value filtering</h4>
    {pixel && (filter.below?.groupAs || filter.maxItems?.groupAs) && <p className="text-xs text-muted-foreground">Imported group settings are ignored for pixel charts; matching items are removed.</p>}
    {!pixel && filter.below?.groupAs && filter.below.groupAs === filter.maxItems?.groupAs && <p className="text-xs text-destructive">Use different labels for the two groups.</p>}
    {traces.length > 1 && <TraceStyleSelector traces={traces} selectedIndex={index} onSelect={setSelectedIndex} />}
    <div className={row}>
      <Label htmlFor={`${id}-exclude`} className="text-xs">Exclude values</Label>
      <Switch id={`${id}-exclude`} checked={!!filter.exclude} onCheckedChange={on => update({ exclude: on ? { values: [0] } : undefined })} />
    </div>
    {filter.exclude && <div className="space-y-1">
      <Label htmlFor={`${id}-values`} className="text-xs">Values to exclude</Label>
      <Input id={`${id}-values`} className="h-8 text-xs" placeholder="0, -9999" value={excludeText} onChange={e => {
        const text = e.target.value;
        setExcludeText(text);
        const entries = text.split(',').map(value => value.trim()).filter(Boolean);
        const values = entries.map(Number);
        if (values.every(Number.isFinite)) update({ exclude: { values } });
      }} onBlur={() => setExcludeText(excludedText)} />
    </div>}
    <div className={row}>
      <Label htmlFor={`${id}-below`} className="text-xs">Filter small values</Label>
      <Switch id={`${id}-below`} checked={!!filter.below} onCheckedChange={on => update({ below: on ? { percent: 2, ...(!pixel ? { groupAs: 'Other' } : {}) } : undefined })} />
    </div>
    {filter.below && <div className="space-y-2">
      <div className="flex gap-2">
        <Select value={filter.below.percent !== undefined ? 'percent' : 'value'} onValueChange={mode => {
          const { groupAs, color } = filter.below || {};
          update({ below: mode === 'percent' ? { percent: 2, groupAs, color } : { value: 0, groupAs, color } });
        }}>
          <SelectTrigger aria-label="Threshold type" className="h-8 flex-1 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="percent">Below percentage</SelectItem><SelectItem value="value">Below value</SelectItem></SelectContent>
        </Select>
        <Input type="number" aria-label="Small value threshold" className="h-8 w-24 text-xs"
          min={filter.below.percent !== undefined ? 0 : undefined} max={filter.below.percent !== undefined ? 100 : undefined} step="any"
          value={filter.below.percent ?? filter.below.value} onChange={e => {
            const number = Number(e.target.value);
            if (!e.target.value || !Number.isFinite(number)) return;
            const { groupAs, color } = filter.below || {};
            if (filter.below?.percent !== undefined) {
              if (number >= 0 && number <= 100) update({ below: { percent: number, groupAs, color } });
            } else update({ below: { value: number, groupAs, color } });
          }} />
      </div>
      {filter.below.percent !== undefined && <p className="text-xs text-muted-foreground">Percentage thresholds assume non-negative values.</p>}
      {groupControls('below', filter.below)}
    </div>}
    <div className={row}>
      <Label htmlFor={`${id}-max`} className="text-xs">Keep largest items</Label>
      <Switch id={`${id}-max`} checked={!!filter.maxItems} onCheckedChange={on => update({ maxItems: on ? { count: 8 } : undefined })} />
    </div>
    {filter.maxItems && <div className="space-y-2">
      <div className={row}>
        <Label htmlFor={`${id}-count`} className="text-xs">Maximum items</Label>
        <Input id={`${id}-count`} type="number" min={1} step={1} className="h-8 w-24 text-xs" value={filter.maxItems.count} onChange={e => {
          const count = Number(e.target.value);
          if (Number.isInteger(count) && count > 0) update({ maxItems: { ...filter.maxItems, count } });
        }} />
      </div>
      {groupControls('maxItems', filter.maxItems)}
    </div>}
  </section>;
}