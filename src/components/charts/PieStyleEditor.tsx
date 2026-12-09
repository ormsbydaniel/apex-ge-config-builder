import React from 'react';
import { ChartConfig } from '@/types/chart';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Category } from '@/types/category';
import { effectiveSliceColors, hasCustomSliceColors, setSliceColor, isSliceOverridden, resetSliceColor } from '@/utils/charts/pieStyle';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PieStyleEditorProps {
  config: ChartConfig;
  onChange: (config: ChartConfig) => void;
  hasCategoryColors: boolean;
  fields?: string[];
  categories?: Category[];
}

/** Styling for Field Values pie charts; values live on traces[0], which the Explorer passes to Plotly. */
export function PieStyleEditor({ config, onChange, hasCategoryColors, fields = [], categories }: PieStyleEditorProps) {
  const trace: any = config.traces?.[0] || { y: 'value' };
  const line = trace.marker?.line || {};

  const update = (patch: Record<string, unknown>) => {
    const next = { ...trace, ...patch, y: 'value' };
    const rest = (config.traces || []).slice(1);
    onChange({ ...config, traces: [next, ...rest] });
  };
  const updateLine = (patch: Record<string, unknown>) => {
    const nextLine = { ...line, ...patch };
    Object.keys(nextLine).forEach(k => (nextLine[k] === undefined || nextLine[k] === '') && delete nextLine[k]);
    const marker = { ...(trace.marker || {}), line: nextLine };
    if (!Object.keys(nextLine).length) delete marker.line;
    update({ marker: Object.keys(marker).length ? marker : undefined });
  };

  const custom = hasCustomSliceColors(trace);
  const sliceColors = effectiveSliceColors(trace, fields, categories);
  const setColors = (colors: string[] | undefined) => {
    const marker = { ...(trace.marker || {}) };
    if (colors) marker.colors = colors; else delete marker.colors;
    update({ marker: Object.keys(marker).length ? marker : undefined });
  };

  return (
    <section className="space-y-4 rounded-md border p-3">
      <h4 className="text-sm font-medium">Pie styling</h4>
      <p className="text-xs text-muted-foreground">
        {custom
          ? 'Custom slice colours.'
          : hasCategoryColors
            ? 'Slice colours are inherited from the layer categories.'
            : 'No layer categories match these fields, so slices use the default colours.'}
      </p>

      {fields.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <Label className="text-sm">Slice colours</Label>
            {custom && (
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setColors(undefined)}>
                Reset all
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">Click a slice to change its colour.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fields.map((f, i) => {
              const overridden = isSliceOverridden(trace, fields, categories, i);
              return (
                <Popover key={`${f}-${i}`}>
                  <PopoverTrigger asChild>
                    <button type="button" aria-label={`Slice colour for ${f}`}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs hover:bg-accent">
                      <span className="h-3 w-3 rounded-full border" style={{ backgroundColor: sliceColors[i] }} />
                      <span className="truncate max-w-[10rem]">{f}</span>
                      {overridden && <span className="text-[10px] text-muted-foreground">custom</span>}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-60 space-y-3">
                    <p className="text-sm font-medium truncate">{f}</p>
                    <div className="flex gap-2">
                      <input type="color" aria-label={`Colour for ${f}`} value={sliceColors[i]}
                        onChange={e => setColors(setSliceColor(trace, fields, categories, i, e.target.value))}
                        className="h-9 w-10 rounded border" />
                      <Input value={sliceColors[i]} readOnly className="font-mono text-xs" />
                    </div>
                    {overridden && (
                      <Button type="button" variant="outline" size="sm" className="w-full"
                        onClick={() => setColors(resetSliceColor(trace, fields, categories, i))}>
                        {hasCategoryColors ? 'Reset to category colour' : 'Reset to default colour'}
                      </Button>
                    )}
                  </PopoverContent>
                </Popover>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <Label className="text-sm">Donut hole</Label>
        <div className="flex items-center gap-4 mt-2">
          <Slider value={[(trace.hole || 0) * 100]} onValueChange={([h]) => update({ hole: h ? h / 100 : undefined })}
            min={0} max={70} step={5} className="flex-1" aria-label="Donut hole" />
          <span className="text-sm text-muted-foreground w-12">{Math.round((trace.hole || 0) * 100)}%</span>
        </div>
      </div>

      <div>
        <Label className="text-sm">Slice text</Label>
        <Select value={trace.textinfo || 'percent'} onValueChange={v => update({ textinfo: v === 'percent' ? undefined : v })}>
          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="percent">Percent</SelectItem>
            <SelectItem value="label+percent">Label and percent</SelectItem>
            <SelectItem value="value">Value</SelectItem>
            <SelectItem value="label">Label</SelectItem>
            <SelectItem value="none">None</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm">Label position</Label>
        <Select value={trace.textposition || 'auto'} onValueChange={v => update({ textposition: v === 'auto' ? undefined : v })}>
          <SelectTrigger className="mt-1" aria-label="Label position"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto</SelectItem>
            <SelectItem value="inside">Inside slices</SelectItem>
            <SelectItem value="outside">Outside slices</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground mt-1">Inside avoids the stack of labels for very small slices.</p>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="pie-sort" className="text-sm">Sort slices largest first</Label>
        <Switch id="pie-sort" checked={trace.sort !== false} onCheckedChange={on => update({ sort: on ? undefined : false })} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-sm">Border colour</Label>
          <div className="flex gap-2 mt-1">
            <input type="color" aria-label="Border colour" value={line.color || '#ffffff'}
              onChange={e => updateLine({ color: e.target.value })} className="h-9 w-10 rounded border" />
            <Input value={line.color || ''} placeholder="none" onChange={e => updateLine({ color: e.target.value })} />
          </div>
        </div>
        <div>
          <Label className="text-sm">Border width</Label>
          <Input type="number" min={0} max={10} className="mt-1" value={line.width ?? ''} placeholder="0"
            onChange={e => updateLine({ width: e.target.value === '' ? undefined : Number(e.target.value) })} />
        </div>
      </div>
    </section>
  );
}
