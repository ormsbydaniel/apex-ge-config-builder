import type { Category } from '@/types/category';
import type { ChartTrace } from '@/types/chart';
import { TRACE_COLORS } from '@/utils/colorPalettes';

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

/** True when the trace sets its own slice colours. */
export function hasCustomSliceColors(trace: PieTraceStyle | undefined): boolean {
  const c = (trace?.marker as any)?.colors;
  return Array.isArray(c) && c.length > 0;
}

/** Colour each slice shows: trace marker colours, else category colours, else the default palette. */
export function effectiveSliceColors(trace: PieTraceStyle | undefined, fields: string[], categories?: Category[]): string[] {
  const own: unknown[] = hasCustomSliceColors(trace) ? (trace!.marker as any).colors : [];
  const cats = matchCategoryColors(fields, categories);
  return fields.map((_, i) =>
    (typeof own[i] === 'string' && own[i]) as string || cats?.[i] || TRACE_COLORS[i % TRACE_COLORS.length]);
}

/** Full marker.colors array after changing one slice, so every slice keeps the colour it showed. */
export function setSliceColor(trace: PieTraceStyle | undefined, fields: string[], categories: Category[] | undefined, index: number, color: string): string[] {
  const next = effectiveSliceColors(trace, fields, categories);
  next[index] = color;
  return next;
}

/** Pie properties a saved trace passes to Plotly; trace marker colours win over categories, as in the Explorer. */
export function pieTraceProps(trace: PieTraceStyle | undefined, fields: string[], categories?: Category[]) {
  const t = trace || {};
  const colors = hasCustomSliceColors(t) ? (t.marker as any).colors : matchCategoryColors(fields, categories);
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

/** Colour a slice shows without any trace override: category colour, else the default palette. */
export function inheritedSliceColor(fields: string[], categories: Category[] | undefined, index: number): string {
  return matchCategoryColors(fields, categories)?.[index] || TRACE_COLORS[index % TRACE_COLORS.length];
}

/** True when this slice's shown colour differs from its inherited colour. */
export function isSliceOverridden(trace: PieTraceStyle | undefined, fields: string[], categories: Category[] | undefined, index: number): boolean {
  if (!hasCustomSliceColors(trace)) return false;
  return effectiveSliceColors(trace, fields, categories)[index].toLowerCase() !== inheritedSliceColor(fields, categories, index).toLowerCase();
}

/** marker.colors after resetting one slice; undefined once no slice differs from its inherited colour. */
export function resetSliceColor(trace: PieTraceStyle | undefined, fields: string[], categories: Category[] | undefined, index: number): string[] | undefined {
  const next = effectiveSliceColors(trace, fields, categories);
  next[index] = inheritedSliceColor(fields, categories, index);
  const anyOverride = next.some((c, i) => c.toLowerCase() !== inheritedSliceColor(fields, categories, i).toLowerCase());
  return anyOverride ? next : undefined;
}
