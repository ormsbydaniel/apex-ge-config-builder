import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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

  const updateLayout = (updates: Partial<ChartLayout>) => {
    onChange({ ...config, layout: { ...config.layout, ...updates } });
  };

  return (
    <section className="space-y-1" aria-label="Bar layout">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Label className="text-xs">Arrangement</Label>
        <ToggleGroup
          type="single"
          size="sm"
          value={barMode}
          onValueChange={(value) => value && updateLayout({ barmode: value as NonNullable<ChartLayout['barmode']> })}
          className="justify-start"
          aria-label="Bar arrangement"
        >
          <ToggleGroupItem value="group" aria-label="Grouped bars" className="h-7 px-3 text-xs">Grouped</ToggleGroupItem>
          <ToggleGroupItem value="stack" aria-label="Stacked bars" className="h-7 px-3 text-xs">Stacked</ToggleGroupItem>
          {(barMode === 'overlay' || barMode === 'relative') && (
            <ToggleGroupItem value={barMode} className="h-7 px-3 text-xs">
              {barMode === 'overlay' ? 'Overlaid' : 'Relative'}
            </ToggleGroupItem>
          )}
        </ToggleGroup>
      </div>

      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" size="sm" className="group h-7 px-1 text-xs text-muted-foreground">
            <ChevronRight className="mr-1 h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-90" />
            Spacing settings
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 px-1 pb-1 pt-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-xs">Between categories</Label>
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
              <Label className="text-xs">Between bars in a group</Label>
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
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
