import type { DataSourceItem } from '@/types/config';

/**
 * Band names for a COG data entry, in band order. A `bandNames` set on the entry
 * takes precedence over labels detected from STAC `eo:bands` (CHARTS.md).
 */
export function getBandNames(item?: Pick<DataSourceItem, 'bandNames' | 'bandLabels'> | null): string[] {
  if (!item) return [];
  if (Array.isArray(item.bandNames) && item.bandNames.length > 0) return item.bandNames;
  return Array.isArray(item.bandLabels) ? item.bandLabels : [];
}

/** Trim names to the band count; returns undefined when every name is empty so nothing is saved. */
export function cleanBandNames(names: string[], bandCount: number): string[] | undefined {
  const trimmed = Array.from({ length: bandCount }, (_, i) => (names[i] ?? '').trim());
  return trimmed.some(Boolean) ? trimmed : undefined;
}

/** First duplicate non-empty name, since names must be unique to resolve. */
export function duplicateBandName(names: string[]): string | null {
  const seen = new Set<string>();
  for (const n of names.map(s => s.trim()).filter(Boolean)) {
    if (seen.has(n)) return n;
    seen.add(n);
  }
  return null;
}
