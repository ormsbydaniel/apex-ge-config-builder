import React, { useRef } from 'react';
import { Plus, Trash2, Check, AlertCircle } from 'lucide-react';
import { ChartConfig, ChartTrace } from '@/types/chart';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { getNextColor } from '@/utils/colorPalettes';
import { formatColumnReference, validateExpression, type ExpressionPreset } from '@/utils/charts/expression';

interface ExpressionsEditorProps {
  config: ChartConfig;
  columns: string[];
  onConfigChange: (config: ChartConfig) => void;
  /** Insertable names; defaults to CSV columns other than X. */
  chips?: string[];
  /** One-click formulas; unavailable ones are shown disabled with their hint. */
  presets?: (ExpressionPreset & { available?: boolean })[];
  intro?: React.ReactNode;
  placeholder?: string;
  chipLabel?: string;
}

/** Calculated traces: standard arithmetic (+ - * / and parentheses) over CSV column names. */
export function ExpressionsEditor({ config, columns, onConfigChange, chips, presets, intro, placeholder, chipLabel }: ExpressionsEditorProps) {
  const traces = config.traces || [];
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const lastFocused = useRef<number | null>(null);
  const cols = chips ?? columns.filter(c => c !== '' && c !== config.x);
  const example = placeholder ?? '([B08_mean] - [B04_mean]) / ([B08_mean] + [B04_mean])';

  const update = (index: number, patch: Partial<ChartTrace>) => {
    const next = [...traces];
    next[index] = { ...next[index], ...patch };
    onConfigChange({ ...config, traces: next });
  };

  const add = (preset?: ExpressionPreset) => {
    const trace: ChartTrace = {
      type: 'scatter',
      mode: 'lines+markers',
      connectgaps: true,
      name: preset?.name ?? `Expression ${traces.filter(t => typeof t.expression === 'string').length + 1}`,
      expression: preset?.expression ?? '',
      line: { color: getNextColor(traces), width: 2 },
    };
    lastFocused.current = traces.length;
    onConfigChange({ ...config, traces: [...traces, trace] });
  };

  const remove = (index: number) => {
    onConfigChange({ ...config, traces: traces.filter((_, i) => i !== index) });
  };

  const insertColumn = (column: string) => {
    const index = lastFocused.current;
    if (index === null || !traces[index]) return;
    const el = inputRefs.current[index];
    const current = String(traces[index].expression ?? '');
    const start = el?.selectionStart ?? current.length;
    const end = el?.selectionEnd ?? current.length;
    const reference = formatColumnReference(column);
    const nextText = current.slice(0, start) + reference + current.slice(end);
    update(index, { expression: nextText });
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + reference.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const expressionIndices = traces
    .map((t, i) => (typeof t.expression === 'string' ? i : -1))
    .filter(i => i >= 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          {intro ?? <>Calculated series using column names with <span className="font-mono">+ − × ÷</span> and brackets.
          They appear in Styling alongside plotted columns.</>}
        </p>
        <Button type="button" size="sm" variant="outline" onClick={() => add()}>
          <Plus className="h-4 w-4 mr-1" /> Add expression
        </Button>
      </div>

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs text-muted-foreground mr-1">Presets</span>
          {presets.map(p => (
            <button
              key={p.label}
              type="button"
              disabled={p.available === false}
              title={p.available === false ? `${p.hint ?? ''} — bands could not be identified for this data` : p.hint}
              onClick={() => add(p)}
              className="rounded-full border px-2 py-0.5 text-[11px] hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {expressionIndices.length === 0 ? (
        <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          No expressions yet. Add one, e.g. <span className="font-mono">{example}</span>
        </div>
      ) : (
        expressionIndices.map(index => {
          const trace = traces[index];
          const expr = String(trace.expression ?? '');
          const check = expr.trim() ? validateExpression(expr, columns) : null;
          return (
            <div key={index} className="rounded-md border p-3 space-y-3">
              <div className="flex items-center gap-2">
                <Label className="w-20 shrink-0 text-xs">Name</Label>
                <Input
                  className="h-8"
                  value={String(trace.name ?? '')}
                  onChange={e => update(index, { name: e.target.value })}
                />
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive"
                  aria-label="Remove expression" onClick={() => remove(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Label className="w-20 shrink-0 text-xs">Formula</Label>
                <Input
                  ref={el => { inputRefs.current[index] = el; }}
                  className="h-8 font-mono text-xs"
                  placeholder={example}
                  value={expr}
                  onFocus={() => { lastFocused.current = index; }}
                  onChange={e => update(index, { expression: e.target.value })}
                />
              </div>
              {check && (
                <div className={`flex items-center gap-1 pl-[5.5rem] text-xs ${check.ok ? 'text-green-600' : 'text-destructive'}`}>
                  {check.ok ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                  {check.ok ? 'Valid' : check.error}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Label className="w-20 shrink-0 text-xs">Connect gaps</Label>
                <Switch
                  className="scale-75 origin-left"
                  checked={trace.connectgaps !== false}
                  onCheckedChange={v => update(index, { connectgaps: v })}
                />
              </div>
            </div>
          );
        })
      )}

      {expressionIndices.length > 0 && cols.length > 0 && (
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{chipLabel ?? 'Click a column to insert it into the formula'}</Label>
          <div className="flex flex-wrap gap-1">
            {cols.map(c => (
              <button
                key={c}
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => insertColumn(c)}
                className="rounded border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] hover:bg-muted"
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
