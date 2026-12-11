import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, LogIn, RefreshCw } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { isFinished, jobDate, jobId, listRuns, loadRunCsv, runsForAlgorithm, type AlgorithmIdentity, type DispatcherJob } from '@/utils/charts/workflowResults';

interface Props {
  algorithm: AlgorithmIdentity;
  disabled?: boolean;
  /** Receives the run's first CSV result; the caller treats it like any other sample. */
  onLoad: (load: (signal: AbortSignal) => Promise<string>, label: string) => void;
}

const formatDate = (value?: string) => {
  const d = value ? new Date(value) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : null;
};

/** Lists the signed-in user's runs of one algorithm and loads a run's first CSV result as a sample. */
export function WorkflowRunPicker({ algorithm, disabled, onLoad }: Props) {
  const { ready, authenticated, login, getToken, env } = useAuth();
  const host = env.APEX_DISPATCHER_API_BASE_URL;
  const [runs, setRuns] = useState<DispatcherJob[] | null>(null);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!authenticated || !host) return;
    const controller = new AbortController();
    setLoading(true); setError(undefined);
    getToken()
      .then(token => listRuns(host, token, controller.signal))
      .then(jobs => setRuns(runsForAlgorithm(jobs, algorithm)))
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not list runs.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, host, algorithm.serviceId, revision]);

  if (!ready) return <p className="text-xs text-muted-foreground">Checking sign-in…</p>;
  if (!authenticated) return <div className="flex items-center justify-between gap-2 rounded-md border border-dashed p-3">
    <p className="text-xs text-muted-foreground">Sign in to load results from your runs of this algorithm.</p>
    <Button type="button" size="sm" variant="outline" onClick={() => void login()}><LogIn className="h-4 w-4 mr-1" />Sign in</Button>
  </div>;

  return <div className="space-y-2">
    <div className="flex items-center justify-between">
      <p className="text-xs text-muted-foreground">The first CSV result of the run is used as the preview sample.</p>
      <Button type="button" size="sm" variant="ghost" className="h-7 px-2" aria-label="Refresh runs" disabled={loading} onClick={() => setRevision(r => r + 1)}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
      </Button>
    </div>
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    {runs && runs.length === 0 && <p className="text-xs text-muted-foreground">No runs of this algorithm found for your account.</p>}
    {runs && runs.length > 0 && <ul className="max-h-48 overflow-y-auto rounded-md border divide-y" aria-label="Previous runs">
      {runs.map(job => {
        const id = jobId(job);
        const when = formatDate(jobDate(job));
        const finished = isFinished(job);
        const name = job.title || `Run ${id}`;
        return <li key={id}>
          <button type="button" disabled={!finished || disabled}
            className="w-full px-3 py-2 text-left text-xs hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-2"
            onClick={() => onLoad(async signal => {
              const token = await getToken();
              return (await loadRunCsv(host, id, token, signal)).text;
            }, `Real sample · ${name}${when ? ` · ${when}` : ''}`)}>
            <span className="truncate font-medium">{name}</span>
            <span className="shrink-0 text-muted-foreground">{when ? `${when} · ` : ''}{String(job.status ?? 'unknown').toLowerCase()}</span>
          </button>
        </li>;
      })}
    </ul>}
  </div>;
}
