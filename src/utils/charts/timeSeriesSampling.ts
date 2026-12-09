/**
 * Pixel time-series sampling options (CHARTS.md source fields).
 * Empty values are never saved, so the Explorer's own defaults apply.
 */
export interface TimeSeriesSamplingOptions {
  nodata?: number;
  projection?: string;
  maxSamples?: number;
  maxUnknownReads?: number;
  maxSampleBytes?: number;
}

export const SAMPLING_KEYS = ['nodata', 'projection', 'maxSamples', 'maxUnknownReads', 'maxSampleBytes'] as const;
export const DEFAULT_MAX_SAMPLE_BYTES = 4 * 1024 * 1024;

/** Text form values, as typed by the user. */
export type SamplingDraft = Record<(typeof SAMPLING_KEYS)[number], string>;

export function samplingDraftFrom(source: Record<string, unknown> | undefined): SamplingDraft {
  const draft = {} as SamplingDraft;
  for (const key of SAMPLING_KEYS) {
    const v = source?.[key];
    draft[key] = v === undefined || v === null ? '' : String(v);
  }
  return draft;
}

/** Converts the draft to saved fields, dropping empty or invalid entries. */
export function samplingOptionsFromDraft(draft: SamplingDraft): TimeSeriesSamplingOptions {
  const out: TimeSeriesSamplingOptions = {};
  const projection = draft.projection.trim();
  if (projection) out.projection = projection;
  const nodata = draft.nodata.trim();
  if (nodata !== '' && Number.isFinite(Number(nodata))) out.nodata = Number(nodata);
  for (const key of ['maxSamples', 'maxUnknownReads', 'maxSampleBytes'] as const) {
    const raw = draft[key].trim();
    const n = Number(raw);
    if (raw !== '' && Number.isInteger(n) && n > 0) out[key] = n;
  }
  return out;
}
