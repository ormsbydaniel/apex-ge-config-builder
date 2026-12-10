import React from 'react';
import { ChartConfig } from '@/types/chart';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Category } from '@/types/category';
import { sliceColorKey, effectiveSliceColors, hasCustomSliceColors, setSliceColor, isSliceOverridden, resetSliceColor } from '@/utils/charts/pieStyle';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PieStyleEditorProps {
  config: ChartConfig;
  onChange: (config: ChartConfig) => void;
  section: 'colors' | 'options';
  hasCategoryColors: boolean;
  fields?: string[];
  categories?: Category[];
}

/** Pie styling for Field Values traces and CSV pie configuration, matching each source's saved contract. */
export function PieStyleEditor({ config, onChange, section, hasCategoryColors, fields = [], categories }: PieStyleEditorProps) {
  const isCsvPie = !!config.pie && config.sources?.[0]?.type !== 'inline';
  const trace: any = isCsvPie ? config.pie : config.traces?.[0] || { y: 'value' };
  const line = trace.marker?.line || {};

  const update = (patch: Record<string, unknown>) => {
    const next = { ...trace, ...patch };
    if (isCsvPie) {
      onChange({ ...config, pie: next, traces: undefined });
      return;
    }
    next.y = 'value';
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
    const key = sliceColorKey(trace);
    if (colors) marker[key] = colors; else delete marker[key];
    update({ marker: Object.keys(marker).length ? marker : undefined });
  };

  const note = custom
    ? 'Custom slice colours'
    : hasCategoryColors
      ? 'Colours come from the layer categories'
      : 'No layer categories match these fields, so default colours are used';
  const row = 'flex items-center justify-between gap-3';
  const lbl = 'text-xs shrink-0';

  return (
    <section className="space-y-3 rounded-md border p-3">
      {section === 'colors' && (fields.length > 0 ? (
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{note} — click a slice to change it.</p>
            {custom && (
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs shrink-0" onClick={() => setColors(undefined)}>
                Reset all
              </Button>
            )}
          </div>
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
      ) : (
        <p className="text-xs text-muted-foreground">{note}.</p>
      ))}

      {section === 'options' && <>
      <h4 className="text-sm font-medium">Chart options</h4>
      <div className="space-y-2">
        <div className={row}>
          <Label className={lbl}>Donut hole</Label>
          <div className="flex items-center gap-2 w-40">
            <Slider value={[(trace.hole || 0) * 100]} onValueChange={([h]) => update({ hole: h ? h / 100 : undefined })}
              min={0} max={70} step={5} className="flex-1" aria-label="Donut hole" />
            <span className="text-xs text-muted-foreground w-8 text-right">{Math.round((trace.hole || 0) * 100)}%</span>
          </div>
        </div>

        <div className={row}>
          <Label className={lbl}>Slice text</Label>
          <Select value={trace.textinfo || 'percent'} onValueChange={v => update({ textinfo: v === 'percent' ? undefined : v })}>
            <SelectTrigger className="h-8 w-40 text-xs" aria-label="Slice text"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Percent</SelectItem>
              <SelectItem value="label+percent">Label and percent</SelectItem>
              <SelectItem value="value">Value</SelectItem>
              <SelectItem value="label">Label</SelectItem>
              <SelectItem value="none">None</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className={row}>
          <Label className={lbl} title="Inside avoids the stack of labels for very small slices.">Label position</Label>
          <Select value={trace.textposition || 'auto'} onValueChange={v => update({ textposition: v === 'auto' ? undefined : v })}>
            <SelectTrigger className="h-8 w-40 text-xs" aria-label="Label position"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="inside">Inside slices</SelectItem>
              <SelectItem value="outside">Outside slices</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className={row}>
          <Label htmlFor="pie-sort" className={lbl}>Sort largest first</Label>
          <Switch id="pie-sort" checked={trace.sort !== false} onCheckedChange={on => update({ sort: on ? undefined : false })} />
        </div>

        <div className={row}>
          <Label className={lbl}>Border colour</Label>
          <div className="flex gap-1.5 w-40">
            <input type="color" aria-label="Border colour" value={line.color || '#ffffff'}
              onChange={e => updateLine({ color: e.target.value })} className="h-8 w-9 rounded border shrink-0" />
            <Input value={line.color || ''} placeholder="none" className="h-8 text-xs font-mono"
              onChange={e => updateLine({ color: e.target.value })} />
          </div>
        </div>

        <div className={row}>
          <Label className={lbl}>Border width</Label>
          <Input type="number" min={0} max={10} className="h-8 w-20 text-xs" value={line.width ?? ''} placeholder="0" aria-label="Border width"
            onChange={e => updateLine({ width: e.target.value === '' ? undefined : Number(e.target.value) })} />
        </div>
      </div>
      </>}
    </section>
  );
}
