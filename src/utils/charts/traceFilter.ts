import type { ChartConfig, ChartTraceFilter, TraceFilterGroup } from '@/types/chart';
import type { Category } from '@/types/category';
import { TRACE_COLORS } from '@/utils/colorPalettes';

export const DEFAULT_GROUP_COLOR = '#bdbdbd';
type PlotTrace = Record<string, any>;
interface Item { label: unknown; value: number; index?: number; color?: string; members?: Item[] }

/** Fixed pipeline; generated buckets are final and never count towards maxItems. */
export function filterTraceItems(labels: unknown[], values: unknown[], filter?: ChartTraceFilter, options: {
  pie?: boolean; pixel?: boolean; colors?: string[]; categories?: Category[];
} = {}) {
  let items: Item[] = values.map((value, index) => ({ label: labels[index],
    value: value === null || value === undefined || value === '' ? NaN : Number(value), index, color: options.colors?.[index] }));
  if (!options.pie && !filter) return { items, buckets: [] as Item[], total: 0 };
  items = items.filter(item => Number.isFinite(item.value) && (!options.pie || item.value > 0));
  const excluded = filter?.exclude?.values;
  const excludes = Array.isArray(excluded) ? excluded : excluded === undefined ? [] : [excluded];
  items = items.filter(item => !excludes.includes(item.value));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const buckets: Item[] = [];
  const apply = (matched: Item[], rule: TraceFilterGroup) => {
    const groupAs = !options.pixel ? rule.groupAs?.trim() : undefined;
    if (groupAs && matched.length < 2) return;
    const matchSet = new Set(matched);
    items = items.filter(item => !matchSet.has(item));
    if (groupAs && matched.length) {
      buckets.push({ label: groupAs, value: matched.reduce((sum, item) => sum + item.value, 0),
        color: rule.color || options.categories?.find(category => category.label === groupAs)?.color || DEFAULT_GROUP_COLOR,
        members: [...matched].sort((a, b) => b.value - a.value) });
    }
  };
  const below = filter?.below;
  if (below) apply(items.filter(item => below.value !== undefined
    ? item.value < below.value : total > 0 && item.value / total * 100 < (below.percent ?? 0)), below);
  const max = filter?.maxItems;
  if (max) apply([...items].sort((a, b) => b.value - a.value).slice(max.count), max);
  return { items, buckets, total };
}

function escapeLabel(value: unknown) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char));
}

/** Apply to resolved Plotly arrays, never to saved source data or sampled values. */
export function applyTraceFilter(trace: PlotTrace, filter?: ChartTraceFilter, options: { pixel?: boolean; categories?: Category[]; traceIndex?: number } = {}): PlotTrace {
  const pie = trace.type === 'pie';
  if (!pie && !filter) return trace;
  const horizontal = trace.orientation === 'h';
  const labelKey = pie ? 'labels' : horizontal ? 'y' : 'x';
  const valueKey = pie ? 'values' : horizontal ? 'x' : 'y';
  if (!Array.isArray(trace[valueKey])) return trace;
  const colorKey = pie ? 'colors' : 'color';
  const colors = trace.marker?.[colorKey];
  const { items, buckets, total } = filterTraceItems(trace[labelKey] || [], trace[valueKey], filter, {
    ...options, pie, colors: Array.isArray(colors) ? colors : undefined,
  });
  if (pie && buckets.length && trace.sort !== false) items.sort((a, b) => b.value - a.value);
  const output = [...items, ...buckets];
  const next = { ...trace, [labelKey]: output.map(item => item.label), [valueKey]: output.map(item => item.value) };
  // Keep all point-aligned data attached to its original item after removal/ranking.
  for (const key of ['text', 'texttemplate', 'textposition', 'customdata', 'hovertemplate', 'ids']) {
    if (Array.isArray(trace[key])) next[key] = output.map(item => item.index === undefined ? undefined : trace[key][item.index]);
  }
  for (const axis of ['error_x', 'error_y']) {
    if (!trace[axis]) continue;
    next[axis] = { ...trace[axis] };
    for (const key of ['array', 'arrayminus']) if (Array.isArray(trace[axis][key])) {
      next[axis][key] = output.map(item => item.index === undefined ? null : trace[axis][key][item.index]);
    }
  }
  if (Array.isArray(colors) || buckets.length) {
    next.marker = { ...trace.marker, [colorKey]: output.map(item => item.color ||
      (typeof colors === 'string' ? colors : pie ? TRACE_COLORS[(item.index ?? 0) % TRACE_COLORS.length]
        : trace.line?.color || TRACE_COLORS[(options.traceIndex ?? 0) % TRACE_COLORS.length])) };
  }
  if (buckets.length) {
    if (pie) next.sort = false;
    if (!trace.hovertemplate) {
      next.customdata = output.map(item => item.members?.map(member => {
        const percent = total > 0 ? member.value / total * 100 : 0;
        const share = percent > 0 && percent < 0.1 ? '< 0.1%' : `${percent.toFixed(1)}%`;
        return `${escapeLabel(member.label)} ${escapeLabel(share)}`;
      }).join('<br>') || '');
      next.hovertemplate = output.map(item => item.members
        ? pie ? '%{label} (%{percent})<br>%{customdata}<extra></extra>'
          : `${horizontal ? '%{y}: %{x}' : '%{x}: %{y}'}<br>%{customdata}<extra></extra>`
        : pie ? '%{label} (%{percent})<extra></extra>' : `${horizontal ? '%{y}: %{x}' : '%{x}: %{y}'}<extra></extra>`);
    }
    // Private in-memory metadata is removed before passing data to Plotly.
    next._filterBuckets = buckets.map(item => item.label);
  }
  return next;
}

/** Preserve user sorting for real categories while pinning grouped categories last. */
export function pinFilterBuckets(traces: PlotTrace[], layout: PlotTrace) {
  for (const axisKey of ['xaxis', 'yaxis']) {
    const horizontal = axisKey === 'yaxis';
    const bars = traces.filter(trace => trace.type === 'bar' && (trace.orientation === 'h') === horizontal);
    const buckets = [...new Set(bars.flatMap(trace => trace._filterBuckets || []))];
    if (!buckets.length) continue;
    const totals = new Map<unknown, number>();
    for (const trace of bars) (trace[horizontal ? 'y' : 'x'] || []).forEach((label: unknown, index: number) => {
      if (!buckets.includes(label)) totals.set(label, (totals.get(label) || 0) + Number(trace[horizontal ? 'x' : 'y'][index]));
    });
    const axis = layout[axisKey] || {};
    let labels = [...totals.keys()];
    const order = axis.categoryorder;
    if (order === 'total ascending' || order === 'total descending') {
      labels.sort((a, b) => ((totals.get(a) || 0) - (totals.get(b) || 0)) * (order === 'total ascending' ? 1 : -1));
    } else if (order === 'category ascending' || order === 'category descending') {
      labels.sort((a, b) => String(a).localeCompare(String(b)) * (order === 'category ascending' ? 1 : -1));
    } else if (order === 'array' && Array.isArray(axis.categoryarray)) {
      labels = [...axis.categoryarray.filter((label: unknown) => totals.has(label)), ...labels.filter(label => !axis.categoryarray.includes(label))];
    }
    // Horizontal category axes draw their first category at the bottom by default.
    const bucketFirst = horizontal && axis.autorange !== 'reversed';
    layout[axisKey] = { ...axis, categoryorder: 'array', categoryarray: bucketFirst ? [...buckets].reverse().concat(labels) : [...labels, ...buckets] };
  }
  for (const trace of traces) delete trace._filterBuckets;
}

/** CSV pies keep legacy presentation on pie, but the new filter always belongs to a trace. */
export function setChartTraceFilter(config: ChartConfig, index: number, filter?: ChartTraceFilter): ChartConfig {
  const traces = [...(config.traces || [])];
  const trace = { ...(traces[index] || (config.pie ? { type: 'pie' as const, y: config.pie.values } : {})) };
  if (filter && Object.keys(filter).length) trace.filter = filter; else delete trace.filter;
  traces[index] = trace;
  return { ...config, ...(config.pie?.labels ? { x: config.pie.labels } : {}), traces };
}