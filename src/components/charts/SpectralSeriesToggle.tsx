import { useRef } from 'react';
import { ChartConfig, ChartTrace } from '@/types/chart';
import { Switch } from '@/components/ui/switch';

interface SpectralSeriesToggleProps {
  config: ChartConfig;
  onConfigChange: (config: ChartConfig) => void;
}

/** Omit raw traces rather than inventing a viewer-specific visibility setting. */
export function SpectralSeriesToggle({ config, onConfigChange }: SpectralSeriesToggleProps) {
  const remembered = useRef<ChartTrace[]>([]);
  const traces = config.traces ?? [];
  const originals = traces.filter(trace => typeof trace.expression !== 'string');
  const expressions = traces.filter(trace => typeof trace.expression === 'string');
  const enabled = originals.length > 0;

  const toggle = (checked: boolean) => {
    if (!checked) {
      if (expressions.length === 0) return;
      remembered.current = originals;
      onConfigChange({ ...config, traces: expressions });
    } else {
      const restored = remembered.current.length > 0
        ? remembered.current
        : [{ name: 'Reflectance', type: 'scatter', mode: 'lines' } satisfies ChartTrace];
      onConfigChange({ ...config, traces: [...restored, ...expressions] });
    }
  };

  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>Original data series</span>
      <Switch
        aria-label="Show original data series"
        checked={enabled}
        disabled={enabled && expressions.length === 0}
        onCheckedChange={toggle}
      />
    </label>
  );
}