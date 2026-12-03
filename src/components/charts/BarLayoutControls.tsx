import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ChartConfig, ChartLayout } from '@/types/chart';

interface BarLayoutControlsProps {
  config: ChartConfig;
  onChange: (config: ChartConfig) => void;
}

/** Chart-wide Plotly bar settings, shared by every bar series. */
export function BarLayoutControls({ config, onChange }: BarLayoutControlsProps) {
  const barMode = config.layout?.barmode || 'group';
  const categoryGap = config.layout?.bargap ?? 0.2;
  const groupGap = config.layout?.bargroupgap ?? 0;
  const orientation = config.traces?.find(trace => trace.type === 'bar')?.bar?.orientation || 'v';
  const hasBars = config.traces?.some(trace => trace.type === 'bar') ?? false;

  const updateLayout = (updates: Partial<ChartLayout>) => {
    onChange({ ...config, layout: { ...config.layout, ...updates } });
  };

  const updateOrientation = (value: 'v' | 'h') => {
    onChange({
      ...config,
      traces: (config.traces || []).map(trace => trace.type === 'bar'
        ? { ...trace, bar: { ...trace.bar, orientation: value } }
        : trace),
    });
  };

  return (
    <section className="space-y-4 rounded-md border bg-muted/20 p-4" aria-labelledby="bar-layout-heading">
      <div>
        <Label id="bar-layout-heading" className="text-sm font-medium">Bar layout</Label>
        <p className="text-xs text-muted-foreground mt-1">These settings apply to all plotted columns.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs">Arrangement</Label>
          <Select value={barMode} onValueChange={(value: NonNullable<ChartLayout['barmode']>) => updateLayout({ barmode: value })}>
            <SelectTrigger aria-label="Bar arrangement" className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="group">Grouped</SelectItem>
              <SelectItem value="stack">Stacked</SelectItem>
              {(barMode === 'overlay' || barMode === 'relative') && (
                <SelectItem value={barMode}>{barMode === 'overlay' ? 'Overlaid' : 'Relative'}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Orientation</Label>
          <Select value={orientation} onValueChange={(value: 'v' | 'h') => updateOrientation(value)} disabled={!hasBars}>
            <SelectTrigger aria-label="Bar orientation" className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="v">Vertical columns</SelectItem>
              <SelectItem value="h">Horizontal bars</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label className="text-xs">Spacing between categories</Label>
          <span className="text-xs text-muted-foreground">{Math.round(categoryGap * 100)}%</span>
        </div>
        <Slider
          aria-label="Spacing between categories"
          value={[categoryGap * 100]}
          onValueChange={([value]) => updateLayout({ bargap: value / 100 })}
          min={0}
          max={50}
          step={5}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label className="text-xs">Spacing between bars in a group</Label>
          <span className="text-xs text-muted-foreground">{Math.round(groupGap * 100)}%</span>
        </div>
        <Slider
          aria-label="Spacing between bars in a group"
          value={[groupGap * 100]}
          onValueChange={([value]) => updateLayout({ bargroupgap: value / 100 })}
          min={0}
          max={50}
          step={5}
          disabled={barMode !== 'group'}
        />
        {barMode !== 'group' && (
          <p className="text-xs text-muted-foreground">Available when bars are grouped.</p>
        )}
      </div>
    </section>
  );
}
