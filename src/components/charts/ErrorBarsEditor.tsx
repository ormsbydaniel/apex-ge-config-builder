import { ChartConfig, ChartTrace } from '@/types/chart';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { setErrorBars } from '@/utils/charts/errorBars';

interface ErrorBarsEditorProps {
  config: ChartConfig;
  /** Numeric CSV columns that can hold error sizes. */
  columns: string[];
  onConfigChange: (config: ChartConfig) => void;
}

const traceName = (t: ChartTrace, i: number) => String(t.name || t.y || `Trace ${i + 1}`);

/** Error bars tab: which series get error bars and which columns hold their sizes. */
export function ErrorBarsEditor({ config, columns, onConfigChange }: ErrorBarsEditorProps) {
  const traces = config.traces || [];
  const update = (i: number, next: ChartTrace) => {
    const t = [...traces];
    t[i] = next;
    onConfigChange({ ...config, traces: t });
  };

  if (traces.length === 0) {
    return <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">Add a data series or expression first.</p>;
  }
  if (columns.length === 0) {
    return <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">The CSV has no numeric columns to use as error values.</p>;
  }

  const columnSelect = (value: string | undefined, label: string, onChange: (v: string) => void) => (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className="h-8 text-xs" aria-label={label}><SelectValue placeholder="Choose column" /></SelectTrigger>
      <SelectContent>
        {columns.filter(c => c !== '').map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">Pick the column holding each series' error sizes. Style the bars in Styling.</p>
      {traces.map((trace, i) => {
        const e = trace.error_y;
        const enabled = !!e && e.visible !== false;
        const name = traceName(trace, i);
        return (
          <div key={i} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium truncate">{name}</span>
              <div className="flex items-center gap-2">
                <Label htmlFor={`eb-${i}`} className="text-xs">Error bars</Label>
                <Switch
                  id={`eb-${i}`}
                  aria-label={`Error bars for ${name}`}
                  checked={enabled}
                  onCheckedChange={(on) => update(i, on ? setErrorBars(trace, { visible: true }) : setErrorBars(trace, null))}
                />
              </div>
            </div>
            {enabled && (
              <div className="grid grid-cols-2 gap-2 items-end">
                <div>
                  <Label className="text-xs">{e?.symmetric === false ? 'Upper error column' : 'Error column (±)'}</Label>
                  {columnSelect(typeof e?.array === 'string' ? e.array : undefined, `Error column for ${name}`, v => update(i, setErrorBars(trace, { array: v })))}
                </div>
                <div className="flex items-center gap-2 pb-1.5">
                  <Switch
                    id={`eb-sym-${i}`}
                    checked={e?.symmetric !== false}
                    onCheckedChange={(sym) => update(i, setErrorBars(trace, { symmetric: sym }))}
                  />
                  <Label htmlFor={`eb-sym-${i}`} className="text-xs">Symmetric</Label>
                </div>
                {e?.symmetric === false && (
                  <div>
                    <Label className="text-xs">Lower error column</Label>
                    {columnSelect(typeof e.arrayminus === 'string' ? e.arrayminus : undefined, `Lower error column for ${name}`, v => update(i, setErrorBars(trace, { arrayminus: v })))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
