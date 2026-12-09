import type { Category } from '@/types/category';
import type { ChartTrace } from '@/types/chart';

/**
 * Slice colours from layer categories, matched to field names by label
 * (case-insensitive) or value, as the Explorer does. Null when nothing matches,
 * so trace marker colours apply instead.
 */
export function matchCategoryColors(fields: string[], categories?: Category[]): string[] | null {
  if (!categories?.length) return null;
  const find = (f: string) =>
    categories.find(c => c.label?.toLowerCase() === f.toLowerCase() || String(c.value) === f);
  const matched = fields.map(find);
  if (!matched.some(Boolean)) return null;
  return matched.map(c => c?.color ?? '#cccccc');
}

export type PieTraceStyle = Pick<ChartTrace, any> & {
  hole?: number;
  textinfo?: string;
  textposition?: 'auto' | 'inside' | 'outside';
  sort?: boolean;
  marker?: { line?: { color?: string; width?: number }; [k: string]: unknown };
};

/** Pie properties a saved trace passes to Plotly; categories win over marker colours. */
export function pieTraceProps(trace: PieTraceStyle | undefined, fields: string[], categories?: Category[]) {
  const t = trace || {};
  const colors = matchCategoryColors(fields, categories) ?? (t.marker as any)?.colors;
  const marker: any = { ...(t.marker || {}) };
  if (colors) marker.colors = colors;
  return {
    hole: t.hole ?? 0,
    textinfo: t.textinfo || 'percent',
    ...(t.textposition && t.textposition !== 'auto' ? { textposition: t.textposition } : {}),
    ...(t.sort === false ? { sort: false } : {}),
    ...(Object.keys(marker).length ? { marker } : {}),
  };
}
