import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { algorithmSampleData, inspectAlgorithmDefinition, loadAlgorithmDefinition, type AlgorithmChartContext } from '@/utils/charts/algorithmDefinition';
import { parseCSV, type ParsedCSVData } from '@/utils/csvParser';
import { WorkflowRunPicker } from './WorkflowRunPicker';

interface Props {
  context: AlgorithmChartContext;
  onSample: (data: ParsedCSVData, defaultX?: string, label?: string) => void;
}
export function WorkflowChartData({ context, onSample }: Props) {
  const [definitionUrl, setDefinitionUrl] = useState('');
  const [parameters, setParameters] = useState('');
  const [csvUrl, setCsvUrl] = useState('');
  const [csvText, setCsvText] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [format, setFormat] = useState<string>();
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<'run' | 'upload' | 'url' | 'paste' | null>(null);
  const request = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = ++request.current;
    setLoading(true); setError(undefined); setStatus(''); setFormat(undefined);
    onSample({ columns: [], data: [] });
    (async () => {
      const overrides: unknown = parameters.trim() ? JSON.parse(parameters) : {};
      if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) throw new Error('Parameter values must be a JSON object.');
      const definition = await loadAlgorithmDefinition(context, definitionUrl);
      const inspection = inspectAlgorithmDefinition(definition, overrides as Record<string, unknown>);
      if (id !== request.current) return;
      setFormat(inspection.format);
      if (!inspection.columns.length) {
        setStatus(inspection.format && inspection.format.toUpperCase() !== 'CSV' ? `Definition output: ${inspection.format}. A CSV sample is required for this editor.` : 'Column names could not be inferred. Load a sample CSV.');
        return;
      }
      onSample(algorithmSampleData(inspection), inspection.defaultX, 'Synthetic sample · estimated from algorithm definition');
      setStatus(`Synthetic sample · ${inspection.columns.length} estimated columns`);
    })().catch(e => { if (id === request.current) setError(e instanceof Error ? e.message : 'Could not inspect this definition.'); })
      .finally(() => { if (id === request.current) setLoading(false); });
    return () => { request.current++; };
    // Definition URL and parameters are submitted with Inspect, not fetched on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.serviceId, context.serviceProvider, revision, onSample]);

  const acceptCSV = (text: string, label: string) => {
    const sample = parseCSV(text);
    sample.columns = sample.columns.filter(Boolean);
    if (sample.error || !sample.columns.length || !sample.data.length) throw new Error(sample.error || 'CSV must contain column names and at least one data row.');
    onSample(sample, undefined, label);
    setError(undefined); setStatus(label);
  };
  const loadCSV = async (getText: (signal: AbortSignal) => Promise<string>, label: string) => {
    const id = ++request.current;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    setLoading(true); setError(undefined);
    try { const text = await getText(controller.signal); if (id === request.current) acceptCSV(text, label); }
    catch (e) { if (id === request.current) setError(e instanceof Error ? e.message : 'Could not load sample CSV.'); }
    finally { clearTimeout(timer); if (id === request.current) setLoading(false); }
  };
  const sourceUsed = mode !== null && status !== '' && !status.startsWith('Synthetic');
  const fetchUrl = async (signal: AbortSignal) => {
    const url = new URL(csvUrl.trim());
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Sample URL must use HTTP or HTTPS.');
    const response = await fetch(url.href, { signal });
    if (!response.ok) throw new Error(`Could not load CSV (${response.status}).`);
    return response.text();
  };
  return <div className="space-y-3 rounded-md border p-3">
    <div className="flex items-center gap-2 text-sm font-medium">
      {context.serviceTitle || context.serviceId || 'Algorithm output'}
      {format && <Badge variant="outline">{format}</Badge>}
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    </div>
    {status && <p className="text-xs text-muted-foreground" role="status">{status}</p>}
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    {mode === null ? (
      <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setMode('run')}>Use real CSV sample instead</Button>
    ) : (
      <div className="space-y-2 border-t pt-3">
        <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Sample source">
          {(['run', 'upload', 'url', 'paste'] as const).map(m => (
            <Button key={m} type="button" size="sm" variant={mode === m ? 'secondary' : 'ghost'} className="h-7 px-3" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'run' ? 'Previous run' : m === 'upload' ? 'Upload' : m === 'url' ? 'URL' : 'Paste'}
            </Button>
          ))}
        </div>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" aria-label="Upload sample CSV" onChange={e => {
          const file = e.target.files?.[0];
          if (file) void loadCSV(() => file.text(), `Uploaded CSV sample · ${file.name}`);
          e.target.value = '';
        }} />
        {mode === 'run' && <WorkflowRunPicker algorithm={context} disabled={loading} onLoad={(load, label) => void loadCSV(load, label)} />}
        {mode === 'upload' && <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => fileRef.current?.click()} disabled={loading}><Upload className="h-4 w-4 mr-2" />Choose CSV file</Button>}
        {mode === 'url' && <div className="flex gap-2">
          <Input aria-label="Sample CSV URL" value={csvUrl} onChange={e => setCsvUrl(e.target.value)} placeholder="https://…/result.csv" />
          <Button type="button" variant="outline" disabled={loading || !csvUrl.trim()} onClick={() => void loadCSV(fetchUrl, 'Real CSV sample')}>Load</Button>
        </div>}
        {mode === 'paste' && <>
          <Textarea aria-label="CSV text" value={csvText} onChange={e => setCsvText(e.target.value)} className="font-mono text-xs" placeholder="date,B04_mean,…" />
          <Button type="button" variant="outline" size="sm" disabled={loading || !csvText.trim()} onClick={() => void loadCSV(async () => csvText, 'Pasted CSV sample')}>Use CSV text</Button>
        </>}
        <Button type="button" variant="ghost" size="sm" className="h-auto px-0 text-xs text-muted-foreground" onClick={() => { setMode(null); if (sourceUsed) setRevision(r => r + 1); }}>
          <RotateCcw className="h-3 w-3 mr-1" />{sourceUsed ? 'Revert to automatic estimate' : 'Cancel'}
        </Button>
      </div>
    )}
    <details className="text-xs">
      <summary className="cursor-pointer text-muted-foreground">Advanced: custom definition URL or parameter values</summary>
      <div className="space-y-2 pt-2">
        <Label htmlFor="workflow-definition">Definition URL</Label>
        <Input id="workflow-definition" value={definitionUrl} onChange={e => setDefinitionUrl(e.target.value)} placeholder="Catalogue definition (automatic)" />
        <Label htmlFor="workflow-parameters">Sample parameter values (JSON)</Label>
        <Textarea id="workflow-parameters" value={parameters} onChange={e => setParameters(e.target.value)} placeholder={'{"bands": ["B04", "B08"]}'} className="font-mono text-xs" />
        <Button type="button" variant="outline" size="sm" onClick={() => { setMode(null); setRevision(r => r + 1); }} disabled={loading}><RefreshCw className="h-4 w-4 mr-2" />Inspect definition</Button>
      </div>
    </details>
  </div>;
}
