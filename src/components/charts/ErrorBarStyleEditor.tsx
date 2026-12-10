import { ChartTrace } from '@/types/chart';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { extractHexColor } from '@/utils/colorPalettes';
import { setErrorBars, ERROR_BAR_DEFAULTS } from '@/utils/charts/errorBars';

interface ErrorBarStyleEditorProps {
  trace: ChartTrace;
  onUpdate: (trace: ChartTrace) => void;
}

/** Colour, line thickness and cap width for one series' error bars. */
export function ErrorBarStyleEditor({ trace, onUpdate }: ErrorBarStyleEditorProps) {
  const e = trace.error_y || {};
  const matchSeries = !e.color;
  const seriesColor = extractHexColor(trace.line?.color || trace.marker?.color, '#2563eb');
  const thickness = e.thickness ?? ERROR_BAR_DEFAULTS.thickness;
  const width = e.width ?? ERROR_BAR_DEFAULTS.width;
  const patch = (p: Record<string, unknown>) => onUpdate(setErrorBars(trace, p));

  return (
    <div className="space-y-4 border-l px-4 pb-4 pt-1">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id="eb-match"
            checked={matchSeries}
            onCheckedChange={(c) => {
              if (c) { const { color: _c, ...rest } = e; onUpdate({ ...trace, error_y: rest }); }
              else patch({ color: seriesColor });
            }}
          />
          <Label htmlFor="eb-match" className="text-xs">Match series colour</Label>
        </div>
        <Input
          type="color"
          aria-label="Error bar colour"
          disabled={matchSeries}
          className="h-8 w-12 p-1"
          value={extractHexColor(e.color, seriesColor)}
          onChange={(ev) => patch({ color: ev.target.value })}
        />
      </div>
      <div>
        <Label className="text-xs">Line thickness: {thickness}px</Label>
        <Slider aria-label="Error bar thickness" min={0.5} max={8} step={0.5} value={[thickness]} onValueChange={([v]) => patch({ thickness: v })} />
      </div>
      <div>
        <Label className="text-xs">Cap width: {width}px {width === 0 && '(no cap)'}</Label>
        <Slider aria-label="Error bar cap width" min={0} max={20} step={1} value={[width]} onValueChange={([v]) => patch({ width: v })} />
      </div>
    </div>
  );
}
