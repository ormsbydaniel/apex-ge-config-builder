import type { Category } from '@/types/category';
import type { ChartConfig, ChartTrace } from '@/types/chart';
import { TRACE_COLORS } from '@/utils/colorPalettes';
import { carryCategoryAxisLabels } from '@/utils/charts/barStyle';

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
  textposition?: 'auto' | 'inside' | 'outside' | 'none';
  sort?: boolean;
  marker?: { line?: { color?: string; width?: number }; [k: string]: unknown };
};

/** True when the trace sets its own slice colours. */
export function hasCustomSliceColors(trace: PieTraceStyle | undefined): boolean {
  const c = (trace?.marker as any)?.[sliceColorKey(trace)];
  return Array.isArray(c) && c.length > 0;
}

/** Colour each slice shows: trace marker colours, else category colours, else the default palette. */
export function effectiveSliceColors(trace: PieTraceStyle | undefined, fields: string[], categories?: Category[]): string[] {
  const own: unknown[] = hasCustomSliceColors(trace) ? (trace!.marker as any)[sliceColorKey(trace)] : [];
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

export type FieldValuesChartType = 'pie' | 'bar' | 'bar-horizontal';

const PIE_ONLY_KEYS = ['hole', 'textinfo', 'sort'] as const;

/** Marker key that holds per-field colours: `colors` on pie traces, a `color` array on bar traces. */
export function sliceColorKey(trace: PieTraceStyle | undefined): 'colors' | 'color' {
  return (trace as any)?.type === 'bar' ? 'color' : 'colors';
}

/** Field Values chart type shown by the selector. */
export function fieldValuesChartType(config: { chartType?: string; traces?: any[] }): FieldValuesChartType {
  const t = config.traces?.[0];
  if (t?.type === 'bar') return t.orientation === 'h' ? 'bar-horizontal' : 'bar';
  return 'pie';
}

/** Switch a Field Values chart between pie and bar types, carrying per-field colours across. */
export function convertFieldValuesType<C extends { chartType?: string; traces?: any[]; x?: any }>(config: C, type: FieldValuesChartType): C {
  const t: any = { ...(config.traces?.[0] || {}) };
  const own = hasCustomSliceColors(t) ? [...(t.marker[sliceColorKey(t)])] : undefined;
  const marker: any = { ...(t.marker || {}) };
  delete marker.colors;
  if (Array.isArray(marker.color)) delete marker.color;
  delete t.orientation;
  delete t.bar;
  if (type === 'pie') {
    t.type = 'pie';
    delete t.texttemplate;
    if (own) marker.colors = own;
  } else {
    t.type = 'bar';
    if (type === 'bar-horizontal') t.orientation = 'h';
    if (own) marker.color = own;
  }
  t.marker = Object.keys(marker).length ? marker : undefined;
  if (!t.marker) delete t.marker;
  t.y = 'value';
  const next = { ...config, chartType: type === 'pie' ? 'pie' : 'xy', x: 'field', traces: [t, ...(config.traces || []).slice(1)] } as C;
  return carryCategoryAxisLabels(config as ChartConfig, next as ChartConfig) as C;
}

/** Trace as saved for a Field Values chart: keys belonging to the other chart type are dropped. */
export function cleanFieldValuesTrace(trace: any): any {
  const t = { ...trace, y: 'value' };
  if (t.type === 'bar') PIE_ONLY_KEYS.forEach(k => delete t[k]);
  else { delete t.orientation; delete t.bar; delete t.texttemplate; }
  return t;
}
