import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Loader2, Plus } from 'lucide-react';
import type { DataSourceItem } from '@/types/dataSource';
import type { DetectedField } from '@/utils/fieldDetection';
import { detectFieldsFromDataSource } from '@/utils/stacAssetFormat';
import { toggleFieldSelection } from '@/utils/charts/fieldValues';

const NUMERIC = new Set(['int', 'integer', 'double', 'float', 'long', 'short', 'number']);
const fileName = (src: DataSourceItem, i: number) => src.url?.split('/').pop()?.split('?')[0] || `Dataset ${i + 1}`;

interface Props {
  vectorSources: DataSourceItem[];
  selected: string[];
  onChange: (fields: string[]) => void;
  /** Reports the dataset fields are read from, so the preview samples the same file. */
  onDatasetChange?: (index: number) => void;
}

/** Toggle list of detected vector fields for Field Values pie charts, like CSV "Columns to plot". */
export function FieldValuesFieldList({ vectorSources, selected, onChange, onDatasetChange }: Props) {
  const [datasetIndex, setDatasetIndex] = useState(0);
  const [detected, setDetected] = useState<DetectedField[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [custom, setCustom] = useState('');

  useEffect(() => { onDatasetChange?.(datasetIndex); }, [datasetIndex, onDatasetChange]);
  const source = vectorSources[datasetIndex] ?? vectorSources[0];
  const url = source?.url;
  const format = source?.format;

  // Keyed on url/format, not array identity, so re-renders don't cancel detection.
  useEffect(() => {
    if (!url || !format) { setDetected([]); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    detectFieldsFromDataSource(source)
      .then(f => { if (!cancelled) setDetected(f); })
      .catch(e => { if (!cancelled) { setDetected([]); setError(e?.message || 'Failed to detect fields'); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, format]);

  const detectedNames = detected.map(f => f.name);
  const extra = selected.filter(n => !detectedNames.includes(n));
  const rows: { name: string; type?: string }[] = [...detected, ...extra.map(name => ({ name }))];
  const allNames = rows.map(r => r.name);

  const toggle = (name: string, on: boolean) => onChange(toggleFieldSelection(allNames, selected, name, on));
  const numeric = detected.filter(f => NUMERIC.has(f.type.toLowerCase())).map(f => f.name);

  const addCustom = () => {
    const name = custom.trim();
    if (!name) return;
    if (!selected.includes(name)) onChange(toggleFieldSelection(allNames, selected, name, true));
    setCustom('');
  };

  return (
    <div className="space-y-3">
      {vectorSources.length > 1 && (
        <div className="flex items-center gap-3">
          <Label className="w-24 shrink-0">Vector dataset:</Label>
          <Select value={String(datasetIndex)} onValueChange={v => setDatasetIndex(Number(v))}>
            <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {vectorSources.map((src, i) => <SelectItem key={i} value={String(i)}>{fileName(src, i)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
      {vectorSources.length === 0 && (
        <div className="flex items-start gap-2 p-2 rounded-md border border-dashed text-xs text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          No GeoJSON or FlatGeoBuf source on this layer — add fields by name below.
        </div>
      )}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Fields to plot <span className="text-xs text-muted-foreground font-normal">({selected.length} on)</span></Label>
        <div className="flex items-center gap-1 text-xs">
          {numeric.length > 0 && (
            <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs"
              onClick={() => onChange(Array.from(new Set([...selected, ...numeric])).sort((a, b) => allNames.indexOf(a) - allNames.indexOf(b)))}>
              All numeric
            </Button>
          )}
          <span className="text-muted-foreground">|</span>
          <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => onChange([])}>All off</Button>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />Detecting fields…
        </div>
      ) : (
        <>
          {error && <p className="text-xs text-destructive">{error}</p>}
          {rows.length === 0 ? (
            <div className="p-3 border border-dashed rounded-md text-sm text-muted-foreground text-center">No fields found.</div>
          ) : (
            <div className="max-h-64 overflow-y-auto border rounded-md divide-y">
              {rows.map(r => (
                <div key={r.name} className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <span className="text-sm font-mono truncate">{r.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{r.type ?? 'custom'}</span>
                    <Switch checked={selected.includes(r.name)} onCheckedChange={on => toggle(r.name, on)} aria-label={`Plot ${r.name}`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <div className="flex items-center gap-2">
        <Input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Add field by name"
          className="h-8 text-sm" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} />
        <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={!custom.trim()}>
          <Plus className="h-3.5 w-3.5 mr-1" />Add
        </Button>
      </div>
    </div>
  );
}
