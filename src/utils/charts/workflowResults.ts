/**
 * Loads real results of previous algorithm runs from the APEx dispatcher, mirroring the
 * Geospatial Explorer: `/jobs_status` lists runs, `/unit_jobs/<id>/results` returns STAC-like
 * results, and the first `text/csv` asset feeds charts. Tokens, run ids and result hrefs stay
 * in memory only; nothing here is ever saved into a chart.
 */

export interface DispatcherJob {
  id?: string | number;
  job_id?: string | number;
  title?: string;
  status?: string;
  service?: { endpoint?: string; namespace?: string; application?: string };
  created?: string;
  created_at?: string;
  updated?: string;
  [key: string]: unknown;
}

export interface ResultAsset {
  key: string;
  href?: string;
  type?: string;
  title?: string;
  'auth:refs'?: string[];
  alternate?: { https?: { href?: string } };
}

export interface AlgorithmIdentity {
  serviceId?: string;
  application?: string;
  serviceDetails?: { application?: string };
}

export const jobId = (job: DispatcherJob) => String(job.id ?? job.job_id ?? '');
export const jobDate = (job: DispatcherJob) => (job.created ?? job.created_at ?? job.updated) as string | undefined;
export const isFinished = (job: DispatcherJob) => String(job.status ?? '').toLowerCase() === 'finished';

/** The final path segment of an application URL without `.json`, as the Explorer matches it. */
const applicationName = (application?: string) =>
  application ? (application.split('/').pop()?.split(/[?#]/)[0] ?? '').replace(/\.json$/i, '') || null : null;

/** Runs of this algorithm only, newest first (matched on application URL, else on its file name). */
export function runsForAlgorithm(jobs: DispatcherJob[] | undefined, algorithm: AlgorithmIdentity): DispatcherJob[] {
  const application = algorithm.serviceDetails?.application ?? algorithm.application;
  return (jobs ?? [])
    .filter(job => {
      const app = job.service?.application;
      if (!app) return false;
      if (application && app === application) return true;
      return !!algorithm.serviceId && applicationName(app) === algorithm.serviceId;
    })
    .sort((a, b) => Number(jobId(b)) - Number(jobId(a)));
}

const assetHref = (asset: ResultAsset) =>
  asset.href?.startsWith('s3://') ? asset.alternate?.https?.href ?? null : asset.href ?? null;

/** The first CSV asset in a run's results (top-level assets, then feature assets), or null. */
export function firstCsvAsset(results: unknown): (ResultAsset & { href: string }) | null {
  const r = results as { assets?: Record<string, Omit<ResultAsset, 'key'>>; features?: { assets?: Record<string, Omit<ResultAsset, 'key'>> }[] } | null;
  const entries = [
    ...Object.entries(r?.assets ?? {}),
    ...(r?.features ?? []).flatMap(f => Object.entries(f.assets ?? {})),
  ];
  for (const [key, asset] of entries) {
    const isCsv = (asset.type ?? '').toLowerCase().includes('text/csv')
      || (!asset.type && /\.csv([?#]|$)/i.test(asset.href ?? ''));
    const href = assetHref({ key, ...asset });
    if (isCsv && href) return { key, ...asset, href };
  }
  return null;
}

async function dispatcher(host: string, path: string, token: string, signal?: AbortSignal) {
  const response = await fetch(`https://${host}${path}`, { headers: { Authorization: `Bearer ${token}` }, signal });
  if (!response.ok) throw new Error(`The results service responded with ${response.status}.`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function listRuns(host: string, token: string, signal?: AbortSignal): Promise<DispatcherJob[]> {
  const body = await dispatcher(host, '/jobs_status', token, signal);
  return body?.processing_jobs ?? [];
}

/** Downloads the first CSV result of a run; signed assets are fetched with the sign-in token. */
export async function loadRunCsv(host: string, id: string, token: string, signal?: AbortSignal): Promise<{ text: string; name: string }> {
  const results = await dispatcher(host, `/unit_jobs/${encodeURIComponent(id)}/results`, token, signal);
  const asset = firstCsvAsset(results);
  if (!asset) throw new Error('This run has no CSV result to chart.');
  const signed = Array.isArray(asset['auth:refs']) && asset['auth:refs'].includes('signed_url_auth');
  const response = await fetch(asset.href, { signal, ...(signed ? { headers: { Authorization: `Bearer ${token}` } } : {}) });
  if (!response.ok) throw new Error(`Could not download the CSV result (${response.status}).`);
  return { text: await response.text(), name: asset.title || asset.key };
}
