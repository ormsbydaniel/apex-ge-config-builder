import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ChartTrace } from '@/types/chart';
import { extractHexColor, extractOpacity } from '@/utils/colorPalettes';

interface BarTraceEditorProps {
  trace: ChartTrace;
  onUpdate: (trace: ChartTrace) => void;
}

/** Bar-specific appearance controls; chart-wide layout lives in BarLayoutControls. */
export function BarTraceEditor({ trace, onUpdate }: BarTraceEditorProps) {
  const barColor = extractHexColor(trace.marker?.color || trace.line?.color, '#2563eb');
  const opacity = trace.marker?.opacity ?? extractOpacity(trace.marker?.color, 1);
  const borderColor = extractHexColor(trace.marker?.line?.color, barColor);
  const borderWidth = trace.marker?.line?.width ?? 0;

  const updateMarker = (updates: Partial<NonNullable<ChartTrace['marker']>>) => {
    onUpdate({
      ...trace,
      marker: {
        ...trace.marker,
        color: barColor,
        opacity,
        ...updates,
      },
    });
  };

  const updateBorder = (updates: Partial<NonNullable<NonNullable<ChartTrace['marker']>['line']>>) => {
    updateMarker({
      line: {
        ...trace.marker?.line,
        color: borderColor,
        width: borderWidth,
        ...updates,
      },
    });
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
      <div className="space-y-2">
        <Label className="text-xs font-medium">Bar colour</Label>
        <div className="flex items-center gap-2">
          <Input
            type="color"
            aria-label="Bar colour"
            value={barColor}
            onChange={(e) => updateMarker({ color: e.target.value })}
            className="w-9 h-8 p-1 cursor-pointer"
          />
          <span className="font-mono text-xs text-muted-foreground">{barColor}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">Opacity</Label>
          <span className="text-xs text-muted-foreground">{Math.round(opacity * 100)}%</span>
        </div>
        <Slider
          aria-label="Bar opacity"
          value={[Math.round(opacity * 100)]}
          onValueChange={([value]) => updateMarker({ opacity: value / 100 })}
          min={0}
          max={100}
          step={5}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-medium">Border colour</Label>
        <div className="flex items-center gap-2">
          <Input
            type="color"
            aria-label="Bar border colour"
            value={borderColor}
            onChange={(e) => updateBorder({ color: e.target.value })}
            className="w-9 h-8 p-1 cursor-pointer"
          />
          <span className="font-mono text-xs text-muted-foreground">{borderColor}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">Border width</Label>
          <span className="text-xs text-muted-foreground">{borderWidth} px</span>
        </div>
        <Slider
          aria-label="Bar border width"
          value={[borderWidth]}
          onValueChange={([value]) => updateBorder({ width: value })}
          min={0}
          max={5}
          step={0.5}
        />
      </div>

      <p className="sm:col-span-2 text-xs text-muted-foreground">
        Set the border width to 0 px for bars without an outline.
      </p>
    </div>
  );
}
