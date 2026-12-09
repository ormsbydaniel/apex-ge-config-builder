import { TRACE_COLORS } from '@/utils/colorPalettes';
import { Fragment } from 'react';
import { hasErrorBars } from '@/utils/charts/errorBars';
import { ChartTrace } from '@/types/chart';
import { Button } from '@/components/ui/button';

interface TraceStyleSelectorProps {
  traces: ChartTrace[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  /** Adds a "± Error bars" badge after each trace that has error bars. */
  showErrorBars?: boolean;
  /** Trace index whose error-bar badge is selected. */
  selectedErrorBarIndex?: number | null;
  onSelectErrorBars?: (index: number) => void;
}

/** All plotted traces share the same styling selection, including expressions. */
export function TraceStyleSelector({ traces, selectedIndex, onSelect, showErrorBars, selectedErrorBarIndex, onSelectErrorBars }: TraceStyleSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Trace styling">
      {traces.map((trace, index) => {
        const active = selectedIndex === index && selectedErrorBarIndex == null;
        const name = String(trace.name || trace.y || `Trace ${index + 1}`);
        const color = trace.type === 'bar'
          ? trace.marker?.color || trace.line?.color
          : trace.line?.color || trace.marker?.color;
        const traceColor = typeof color === 'string' ? color : TRACE_COLORS[index % TRACE_COLORS.length];
        const errorActive = selectedErrorBarIndex === index;
        return (
          <Fragment key={index}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={active}
            onClick={() => onSelect(index)}
            title={name}
            className={`max-w-[14rem] gap-1.5 rounded-full border-2 px-3 py-1 h-auto text-xs text-foreground ${active ? 'shadow-sm' : 'opacity-80 hover:opacity-100'}`}
            style={{
              backgroundColor: `color-mix(in srgb, ${traceColor} 25%, transparent)`,
              borderColor: active ? `color-mix(in srgb, ${traceColor} 70%, hsl(var(--foreground)))` : 'transparent',
            }}
          >
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: traceColor }} />
            <span className="truncate">{name}</span>
          </Button>
          {showErrorBars && hasErrorBars(trace) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={errorActive}
              onClick={() => onSelectErrorBars?.(index)}
              title={`${name} error bars`}
              className={`max-w-[14rem] gap-1.5 rounded-full border-2 border-dashed px-3 py-1 h-auto text-xs text-foreground ${errorActive ? 'shadow-sm' : 'opacity-80 hover:opacity-100'}`}
              style={{ borderColor: errorActive ? `color-mix(in srgb, ${traceColor} 70%, hsl(var(--foreground)))` : `color-mix(in srgb, ${traceColor} 40%, transparent)` }}
            >
              <span aria-hidden>±</span>
              <span className="truncate">{name} error bars</span>
            </Button>
          )}
          </Fragment>
        );
      })}
    </div>
  );
}