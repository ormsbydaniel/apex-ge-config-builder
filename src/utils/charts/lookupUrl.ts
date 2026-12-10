import type { FieldSample } from '@/utils/vectorStyle/sampleSourceData';

/** A vector attribute that may hold per-feature CSV URLs, with sampled values. */
export interface LookupFieldCandidate {
  name: string;
  /** Distinct sampled values that look like URLs (http/https or root-relative). */
  urls: string[];
  /** True when at least one sampled value looks like a URL. */
  looksLikeUrl: boolean;
}

const URL_PATTERN = /^(https?:\/\/|\/)\S+$/i;

export const isUrlLike = (value: string): boolean => URL_PATTERN.test(value.trim());

/**
 * Rank sampled vector fields for a "Lookup URL" chart: fields whose values look
 * like URLs come first (by number of URL samples), then other text fields.
 */
export function rankLookupFields(fields: FieldSample[]): LookupFieldCandidate[] {
  return fields
    .filter(f => f.type === 'string')
    .map(f => {
      const urls = (f.categories ?? []).map(c => c.value).filter(isUrlLike);
      return { name: f.name, urls, looksLikeUrl: urls.length > 0 };
    })
    .sort((a, b) => b.urls.length - a.urls.length || a.name.localeCompare(b.name));
}
